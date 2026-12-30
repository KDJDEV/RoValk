export const settings = {
  inbound: "Inbound Trade Notifications",
  completed: "Completed Trade Notifications",
  inactive: "Declined Trade Notifications",
};

export function alertMessage(trade, type, previous, since) {
  const name = trade.user?.displayName || trade.user?.name || "another user";
  if (type === "inbound" && !previous && Date.parse(trade.created) >= since) {
    return "Trade received from " + name;
  }
  if (type === "completed" && (previous === "outbound" || previous === "inbound")) {
    return "Trade with " + name + " has been completed";
  }
  if (type === "inactive" && previous === "outbound" && trade.status === "Declined") {
    return "Trade sent to " + name + " has been declined";
  }
}

const prefix = "rovalkTradeNotification";

export function openTrade(notificationId) {
  if (notificationId.startsWith(prefix)) {
    chrome.tabs.create({ url: "https://www.roblox.com/trades" });
  }
}

export async function sendAlert(id, message) {
  await chrome.notifications.create(prefix + id, {
    type: "basic",
    title: "RoValk Trade Notification",
    iconUrl: chrome.runtime.getURL("assets/icons/logo128.png"),
    message,
    priority: 2,
  });
}
