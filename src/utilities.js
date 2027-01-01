import { totals } from "./tradeMath.js";
import optionsJSON from "./data/options.json";

const logSetting = "Developer Logs";
let logging = chrome.storage.local.get(logSetting).then(
  (settings) => settings[logSetting] === true,
  () => false,
);

chrome.storage.local.onChanged.addListener((changes) => {
  if (changes[logSetting]) {
    logging = Promise.resolve(changes[logSetting].newValue === true);
  }
});

export async function developerLog(...args) {
  if (await logging) console.log(...args);
}

export async function getData() {
  async function fetchItemDetails(url) {
    const response = await fetch(url, {
      headers: {
        "From-Extension": true,
      },
    });
    if (response.status !== 200) {
      return null;
    }
    return await response.json();
  }

  const [v3Result, v2Result] = await Promise.allSettled([
    fetchItemDetails("https://api.rolimons.com/items/v3/itemdetails"),
    fetchItemDetails("https://api.rolimons.com/items/v2/itemdetails"),
  ]);
  const v3Data = v3Result.status === "fulfilled" ? v3Result.value : null;
  const v2Data = v2Result.status === "fulfilled" ? v2Result.value : null;
  const data = v3Data ?? v2Data;
  if (!data) {
    return null;
  }
  const normalized = normalizeItemDetailsData(data);
  if (v3Data && v2Data?.items) {
    // Some items in playerassets use an ID that v3 doesn't have (only v2 does), so add them here so they aren't skipped when totaling values.
    for (const [itemId, itemData] of Object.entries(v2Data.items)) {
      if (normalized.assets[itemId] === undefined) {
        normalized.assets[itemId] = itemData;
        normalized.items[getItemKey(1, itemId)] = itemData;
        normalized.items[itemId] = itemData;
      }
    }
  }
  return normalized;
}

let rolimonsData;
export function refreshData(update) {
  let messageName = "getData";
  if (rolimonsData !== undefined) {
    messageName = "getDataPeriodic";
  }
  chrome.runtime.sendMessage(messageName, function (response) {
    rolimonsData = response;
    rolimonsData && update();
    setTimeout(() => refreshData(update), 1000 * 60);
  });
}
export function getRolimonsData() {
  return rolimonsData;
}
export function getItemKey(itemType, itemId) {
  return `${itemType}:${itemId}`;
}

export function getItemTypeFromPath(pathname) {
  const cleanPath = removeTwoLetterPath(pathname || "");
  if (cleanPath.includes("/bundle/") || cleanPath.includes("/bundles/")) {
    return 2;
  }
  return 1;
}

export function getItemIdFromPath(pathname) {
  const cleanPath = removeTwoLetterPath(pathname || "");
  const matches = cleanPath.match(/\/(?:catalog|item|bundle|bundles)\/(\d+)/);
  if (matches) {
    return parseInt(matches[1]);
  }
  return parseInt(cleanPath.substring(nthIndex(cleanPath, "/", 2) + 1, nthIndex(cleanPath, "/", 3)));
}

export function getItemData(itemId, itemType = 1, valueData = rolimonsData) {
  if (!valueData) {
    return undefined;
  }
  const itemKey = getItemKey(itemType, itemId);
  return (
    valueData.items?.[itemKey] ??
    valueData.items?.[itemId] ??
    valueData.assets?.[itemId] ??
    valueData.bundles?.[itemId] ??
    valueData.rolimons?.items?.[itemKey] ??
    valueData.rolimons?.items?.[itemId]
  );
}

export function findRolimonsEntryByName(name, valueData = rolimonsData) {
  if (!valueData || !name) {
    return null;
  }

  const normalizedName = name.toString().trim().toLowerCase();
  const candidates = [
    valueData.bundles,
    valueData.assets,
    valueData.items,
    valueData.rolimons?.bundles,
    valueData.rolimons?.items,
    valueData.rolimons?.assets,
  ].filter(Boolean);

  const readEntryName = (entry) => {
    if (Array.isArray(entry)) {
      return entry[0];
    }
    return entry?.name ?? entry?.[0] ?? entry?.item_name ?? entry?.title;
  };

  for (const candidateMap of candidates) {
    for (const [id, entry] of Object.entries(candidateMap)) {
      const entryName = readEntryName(entry);
      if (!entryName) {
        continue;
      }

      const normalizedEntryName = entryName.toString().trim().toLowerCase();
      if (
        normalizedEntryName === normalizedName ||
        normalizedEntryName.includes(normalizedName) ||
        normalizedName.includes(normalizedEntryName)
      ) {
        return {
          id,
          entry,
          itemType:
            candidateMap === valueData.bundles || candidateMap === valueData.rolimons?.bundles ? 2 : 1,
        };
      }
    }
  }

  return null;
}

function normalizeItemDetailsData(data) {
  if (data.items && data.assets && data.bundles) {
    return data;
  }

  const normalized = { ...data };
  const items = {};

  const assets = data.assets ?? data.items ?? data?.rolimons?.items ?? {};
  const bundles = data.bundles ?? {};

  Object.entries(assets).forEach(([itemId, itemData]) => {
    items[getItemKey(1, itemId)] = itemData;
    items[itemId] = itemData;
  });

  Object.entries(bundles).forEach(([itemId, itemData]) => {
    items[getItemKey(2, itemId)] = itemData;
  });

  normalized.assets = assets;
  normalized.bundles = bundles;
  normalized.items = items;
  normalized.rolimons = normalized.rolimons ?? {};
  normalized.rolimons.items = items;
  return normalized;
}

export function getItemTypeFromAssetData(asset) {
  const itemType = asset?.itemType ?? asset?.assetType ?? asset?.itemTarget?.itemType;
  return itemType === 2 || itemType === "Bundle" ? 2 : 1;
}

export function getTradeOfferItems(offer) {
  return offer?.userAssets ?? offer?.items ?? [];
}

export function getTradeOffers(extraData) {
  if (extraData?.offers) {
    return extraData.offers;
  }

  return [extraData?.participantAOffer, extraData?.participantBOffer].filter(Boolean);
}

export function getItemTypeFromTradeElement(element) {
  const bundleLink = element?.querySelector('a[href*="/bundle/"], a[href*="/bundles/"]');
  if (bundleLink) {
    return 2;
  }

  const typeElement =
    element?.querySelector("[thumbnail-type]") ||
    element?.querySelector(".thumbnail-2d-container[thumbnail-type]");
  if (typeElement?.getAttribute("thumbnail-type") === "Bundle") {
    return 2;
  }

  return 1;
}

export function getURL(URL) {
  return chrome.runtime.getURL(URL);
}

export function waitForElm(selector, parent) {
  const root = parent ?? document;
  return new Promise((resolve) => {
    function check() {
      const element = root.querySelector(selector);
      if (!element) return;
      observer.disconnect();
      resolve(element);
    }
    const observer = new MutationObserver(check);
    observer.observe(parent ?? document.body, { childList: true, subtree: true });
    check();
  });
}

export function nthIndex(str, pat, n) {
  var L = str.length,
    i = -1;
  while (n-- && i++ < L) {
    i = str.indexOf(pat, i);
    if (i < 0) break;
  }
  return i;
}

export function commafy(x) {
  return x.toString().replace(/\B(?<!\.\d*)(?=(\d{3})+(?!\d))/g, ",");
}

export function getOption(name) {
  return new Promise((resolve) => {
    chrome.storage.local.get([name], function (result) {
      if (chrome.runtime.lastError) {
        developerLog(chrome.runtime.lastError);
      }
      resolve(result?.[name]);
    });
  });
}

export function setOption(name, value) {
  return new Promise((resolve) => {
    chrome.storage.local.set({ [name]: value }, function () {
      if (chrome.runtime.lastError) {
        developerLog(chrome.runtime.lastError);
      }
      resolve();
    });
  });
}

export function getPageType() {
  if (window.location.pathname.includes("/bundle/") || window.location.pathname.includes("/bundles/")) {
    return "itemProfile";
  }

  const tradesPageElement = document.querySelector("#trades-web-app");
  if (tradesPageElement) {
    if (tradesPageElement.querySelector(".trade-request-react")) {
      return "sendOrCounter";
    } else {
      return "details";
    }
  }
  const resultsContainer = document.querySelector(".results-container");
  if (resultsContainer) {
    return "catalog";
  }

  if (
    document.querySelector("[data-internal-page-name]")?.getAttribute("data-internal-page-name") ===
    "CatalogItem"
  ) {
    return "itemProfile";
  }
  const dataUserProfile = document.querySelector('meta[data-internal-page-name="Profile"]');
  if (dataUserProfile) {
    return "userProfile";
  }
  const userInventoryBody = document.querySelector('meta[data-internal-page-name="Inventory"]');
  if (userInventoryBody) {
    return "userInventory";
  }
}
export function getValueOrRAP(itemId, itemType = 1, valueData = rolimonsData) {
  return getItemData(itemId, itemType, valueData)?.[4] ?? getItemData(itemId, itemType, valueData)?.[3] ?? -1;
}
export function getRAP(itemId, itemType = 1, valueData = rolimonsData) {
  return getItemData(itemId, itemType, valueData)?.[2] ?? -1;
}

export function readCard(card) {
  const path = card.querySelector(
    'a[href*="/catalog/"], a[href*="/bundles/"], a[href*="/bundle/"]',
  )?.pathname;
  if (!path) return;
  const id = getItemIdFromPath(path);
  if (id) return { id, type: getItemTypeFromPath(path) };
}

export function calculateTotalsFromExtraData(data, valueData) {
  return getTradeOffers(data).map((offer) => {
    const items = getTradeOfferItems(offer).map((asset) => {
      const id = asset.assetId ?? asset.itemTarget?.targetId;
      const rap = asset.recentAveragePrice ?? 0;
      const value = getValueOrRAP(id, getItemTypeFromAssetData(asset), valueData);
      return { rap, value: value > 0 ? value : rap };
    });
    return totals(items, Number(offer.robux) || 0).value;
  });
}

export function getSiteURL() {
  const siteURL = "https://rovalk.com";
  return siteURL;
}
export function getExtensionTitle(full) {
  if (full) {
    return chrome.runtime.getManifest().name;
  } else {
    return chrome.runtime.getManifest()["short_name"];
  }
}
export function getColorMode() {
  return document.getElementById("rbx-body").classList.contains("light-theme") ? "light" : "dark";
}
export function calculateTimeEstimate(tradeCount, i) {
  function toHHMMSS(str) {
    var sec_num = parseInt(str, 10);
    var hours = Math.floor(sec_num / 3600);
    var minutes = Math.floor((sec_num - hours * 3600) / 60);
    var seconds = sec_num - hours * 3600 - minutes * 60;
    return (
      (hours !== 0 ? hours + "h " : "") +
      (minutes !== 0 ? minutes + "m " : "") +
      (seconds !== 0 ? seconds + "s" : "")
    );
  }

  let seconds = 60 * (tradeCount / 12) - i;
  if (seconds < 60) {
    seconds = 60;
  }
  return toHHMMSS(String(seconds));
}

export async function getUserInventory(userId) {
  const inventory = await chrome.runtime.sendMessage({ title: "getUserAssets", userId });
  if (!inventory?.success || inventory.playerPrivacyEnabled) return false;
  return inventory.playerAssets;
}

export async function getAuthenticatedUserId() {
  userId = parseInt(document.querySelector('meta[name="user-data"]').getAttribute("data-userid"));
  return userId;
}

export function checkIfAssetTypeIsOnRolimons(assetType) {
  let assetTypesOnRolimons = [
    8, // hat
    17, // head
    18, // face
    19, // gear
    27, // torso
    28, // right arm
    29, // left arm
    30, // left leg
    31, // right leg
    41, // hair accessory
    42, // face accessory
    43, // neck accessory
    44, // shoulder accessory
    45, // front accessory
    46, // back accessory
    47, // waist accessory
    48, // climb animation
    49, // death animation
    50, // fall animation
    51, // idle animation
    52, // jump animation
    53, // run animation
    54, // swim animation
    55, // walk animation
    56, // pose animation
    61, // emote animation
    64, // t-shirt accessory
    65, // shirt accessory
    66, // pants accessory
    67, // jacket accessory
    68, // sweater accessory
    69, // shorts accessory
    70, // left shoe accessory
    71, // right shoe accessory
    72, // dress skirt accessory
    76, // eyebrow accessory
    77, // eyelash accessory
    78, // mood animation
    79, // dynamic head
  ];

  if (assetTypesOnRolimons.indexOf(assetType) !== -1) {
    return true;
  } else {
    return false;
  }
}

export function sanitize(string) {
  const map = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#x27;",
    "/": "&#x2F;",
  };
  const reg = /[&<>"'/]/gi;
  return string.replace(reg, (match) => map[match]);
}

// Strings in options.json are section headings, not storage keys.
const options = optionsJSON.filter((entry) => typeof entry !== "string");
export const optionNames = options.map((option) => option.name);

export function setDefaultOptionValues(override = false) {
  chrome.storage.local.get(optionNames, (saved) => {
    for (const { name, enabledByDefault } of options) {
      if (override || saved[name] === undefined) {
        chrome.storage.local.set({ [name]: enabledByDefault });
      }
    }
  });
}

export function removeTwoLetterPath(url) {
  return url
    .split("/")
    .filter((segment) => segment.length !== 2)
    .join("/");
}

function amount(text) {
  return Number(text?.replace(/[^0-9]/g, "")) || 0;
}

export function cardAmounts(card) {
  const item = readCard(card);
  if (!item) return;
  const price = card.querySelector(".text-robux-tile, .item-value .text-robux:not(.valueSpan)");
  const rap = price ? amount(price.textContent) : Math.max(0, getRAP(item.id, item.type));
  const value = getValueOrRAP(item.id, item.type);
  return { rap, value: value > 0 ? value : rap };
}

export function tradeOffers() {
  const offers = document.querySelectorAll(".trade-list-detail-offer, .trade-request-window-offer");
  return [...offers].map((element) => {
    const input = element.querySelector('input[name="robux"]');
    const cards = element.querySelectorAll(input ? ".trade-request-item" : ".item-card-container");
    const items = [...cards].map(cardAmounts).filter(Boolean);
    const feeLine = element.querySelector(".text-label.robux-line-value");
    const net = !input && feeLine ? amount(feeLine.textContent) : undefined;
    const native = element.querySelector(".text-robux-lg.robux-line-value");
    const itemRap = items.reduce((sum, item) => sum + item.rap, 0);
    // The displayed fee line is rounded down, so it cannot recover the original Robux amount.
    const gross = input
      ? input.matches("[aria-invalid=true], .form-has-error input")
        ? 0
        : amount(input.value)
      : Number(element.dataset.rovalkGross ?? Math.max(0, amount(native?.textContent) - itemRap));
    return { element, gross, net, ...totals(items, gross) };
  });
}

export function createValuesSpans(parent, options) {
  function insert(element, parent) {
    const iconLink = parent.querySelector(".icon-link");
    if (iconLink) {
      parent.insertBefore(element, iconLink.parentElement);
    } else {
      parent.appendChild(element);
    }
  }
  if (!options?.large) parent.style.height = "44px";

  if (!options?.inline) {
    const br = document.createElement("br");
    insert(br, parent);
  }
  const imageSpan = document.createElement("span");
  imageSpan.className = "icon icon-rolimons";
  imageSpan.style.backgroundImage = `url(${getURL("assets/icons/logo.svg")})`;
  imageSpan.style.display = "inline-block";
  imageSpan.style.backgroundSize = "cover";
  imageSpan.style.width = options?.large ? "21px" : "19px";
  imageSpan.style.height = imageSpan.style.width;
  imageSpan.style.marginTop = options?.inline ? "-4px" : "0px";
  imageSpan.style.marginRight = options?.inline ? "3px" : "6px";
  imageSpan.style.marginLeft = options?.inline ? "5px" : "0px";
  imageSpan.style.verticalAlign = options?.inline && "middle";
  imageSpan.style.transform = options?.large ? "translateY(4px)" : "translateY(2px)";
  imageSpan.style.backgroundColor = "transparent";
  insert(imageSpan, parent);
  const valueSpan = document.createElement("span");
  valueSpan.className = `valueSpan ${options?.large ? "text-robux-lg" : "text-robux"}`;
  valueSpan.innerHTML = "";
  insert(valueSpan, parent);
}

export async function fetchIDFromName(username) {
  const response = await fetch("https://users.roblox.com/v1/usernames/users", {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      usernames: [username],
      excludeBannedUsers: false,
    }),
  });

  const data = await response.json();
  return data.data[0].id;
}
