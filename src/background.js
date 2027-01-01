import * as utilities from "./utilities.js";
import "./cachingSystem.js";

const siteURL = utilities.getSiteURL();

chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === "install") {
    utilities.developerLog("Extension has been installed!");
    chrome.tabs.create({ url: siteURL + "/installed" });
  } else if (details.reason === "update") {
    const thisVersion = chrome.runtime.getManifest().version;
    if (details.previousVersion !== thisVersion) {
      utilities.developerLog("Updated from " + details.previousVersion + " to " + thisVersion + "!");
      chrome.tabs.create({ url: siteURL + "/updates?upgraded=true" });
    }
  }

  utilities.setDefaultOptionValues();
});

async function loadItemData(periodic) {
  const { data, lastRequestForData } = await chrome.storage.local.get(["data", "lastRequestForData"]);
  // Multiple tabs share this cache. Periodic refreshes can reuse older data.
  const maxAge = periodic ? 5 * 60_000 : 59_000;
  if (data !== undefined && Date.now() - lastRequestForData < maxAge) return data;

  await utilities.setOption("lastRequestForData", Date.now());
  const fresh = await utilities.getData();
  if (fresh !== null) await chrome.storage.local.set({ data: fresh });
  return fresh;
}

async function loadPlayerData(userId) {
  const response = await fetch(`https://api.rolimons.com/players/v1/playerinfo/${userId}`, {
    headers: { "From-Extension": true },
  });
  return response.ok ? response.json() : null;
}

async function loadPlayerAssets(userId) {
  const response = await fetch(`https://api.rolimons.com/players/v1/playerassets/${userId}`, {
    headers: { "From-Extension": true },
  });
  return response.ok ? response.json() : null;
}

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  let result;
  if (request === "getData" || request === "getDataPeriodic") {
    result = loadItemData(request === "getDataPeriodic");
  } else if (request?.title === "getUserProfileData") {
    result = loadPlayerData(request.userId);
  } else if (request?.title === "getUserAssets") {
    result = loadPlayerAssets(request.userId);
  } else {
    return;
  }

  result.then(sendResponse, (error) => {
    utilities.developerLog("RoValk data request failed", error);
    sendResponse(null);
  });
  // Keep Chrome's response channel open until the fetch finishes.
  return true;
});
