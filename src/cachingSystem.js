import { developerLog } from "./utilities.js";
import { alertMessage, openTrade, sendAlert, settings } from "./tradeNotifications.js";

function registerClicks() {
  const clicks = chrome.notifications?.onClicked;
  if (clicks && !clicks.hasListener(openTrade)) clicks.addListener(openTrade);
}
registerClicks();
chrome.permissions.onAdded.addListener(registerClicks);

const alarm = "cachingSystem";
async function ensureAlarm() {
  if (!(await chrome.alarms.get(alarm))) {
    await chrome.alarms.create(alarm, { delayInMinutes: 0, periodInMinutes: 1 });
  }
}
ensureAlarm();
chrome.runtime.onStartup.addListener(ensureAlarm);

async function getJSON(url) {
  const response = await fetch(url, { credentials: "include" });
  if (!response.ok) throw new Error("Roblox returned " + response.status);
  return response.json();
}

const tradesURL = "https://trades.roblox.com/";
const week = 7 * 24 * 60 * 60 * 1000;

async function pollTrades() {
  const options = await chrome.storage.local.get(["Values on Trade Lists", ...Object.values(settings)]);
  const showValues = options["Values on Trade Lists"];
  const alerts =
    Object.values(settings).some((key) => options[key]) &&
    (await chrome.permissions.contains({ permissions: ["notifications"] }));
  if (!showValues && !alerts) return;

  const { id } = await getJSON("https://users.roblox.com/v1/users/authenticated");
  if (!id) return;
  const now = Date.now();
  const state = await chrome.storage.local.get(["tradeMonitor", "lastReset", "cachedTrades"]);
  const monitor = state.tradeMonitor?.userId === id ? state.tradeMonitor : { userId: id, seen: {} };
  const reset = state.tradeMonitor?.userId !== id || !state.lastReset || now - state.lastReset > week;
  const cache = reset ? {} : (state.cachedTrades ?? {});
  const pending = [];

  // Detect changes from list summaries even when the details budget is exhausted.
  for (const type of ["inbound", "outbound", "completed", "inactive"]) {
    try {
      const { data } = await getJSON(tradesURL + "v1/trades/" + type + "?limit=100&sortOrder=Desc");
      for (const trade of data) {
        const previous = monitor.seen[trade.id]?.type;
        if (alerts && options[settings[type]]) {
          const message = alertMessage(trade, type, previous, monitor.since ?? now - 120000);
          if (message) {
            try {
              await sendAlert(trade.id, message);
            } catch (error) {
              developerLog("Trade notification failed", error);
              continue;
            }
          }
        }
        monitor.seen[trade.id] = { type, at: now };
        const old = cache[trade.id];
        if (showValues && (old?.status !== trade.status || old?.tradeType !== type)) {
          pending.push({ trade, type });
        }
      }
      if (type === "inbound") monitor.since = now - 120000;
    } catch (error) {
      developerLog("Could not check " + type + " trades", error);
    }
  }
  for (const [key, entry] of Object.entries(monitor.seen)) {
    if (now - entry.at > week) delete monitor.seen[key];
  }
  await chrome.storage.local.set({
    tradeMonitor: monitor,
    ...(reset && { cachedTrades: {}, lastReset: now }),
  });

  for (const { trade, type } of pending.slice(0, 20)) {
    try {
      const details = await getJSON(tradesURL + "v2/trades/" + trade.id);
      if (details.participantBOffer?.user?.id === id) {
        [details.participantAOffer, details.participantBOffer] = [
          details.participantBOffer,
          details.participantAOffer,
        ];
      }
      cache[trade.id] = { ...details, tradeType: type };
    } catch (error) {
      developerLog("Could not load trade details", error);
    }
  }
  if (pending.length) await chrome.storage.local.set({ cachedTrades: cache });
  for (const tab of await chrome.tabs.query({})) {
    chrome.tabs.sendMessage(tab.id, "Values").catch(() => {});
  }
}

let polling = false;
chrome.alarms.onAlarm.addListener(async (event) => {
  if (event.name !== alarm || polling) return;
  polling = true;
  try {
    await pollTrades();
  } catch (error) {
    developerLog("Trade check failed", error);
  } finally {
    polling = false;
  }
});
