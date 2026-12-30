import * as utilities from "./utilities.js";
import updateUserProfileValues from "./features/userProfileValues.js";
import updateUserProfileLinks from "./features/userProfileLinks.js";
import updateCatalogValues from "./features/catalogValues.js";
import updateAssetsLinks from "./features/assetLinks.js";
import updateUserProfileRoliBadges from "./features/userProfileRoliBadges.js";

utilities.developerLog(
  `%c${utilities.getExtensionTitle()} v${chrome.runtime.getManifest().version} has started!`,
  "color: #0084DD",
);
utilities.refreshData(update);

async function update() {
  if (utilities.getPageType() === "userProfile") {
    const userId = Number(location.pathname.match(/\/users\/(\d+)/)?.[1]);
    if (!userId) return;
    updateUserProfileValues(userId);
    updateUserProfileLinks(userId);
    updateUserProfileRoliBadges(userId);
  }
  if (utilities.getPageType() === "userInventory") {
    updateCatalogValues();
    updateAssetsLinks();
  }
}

if (utilities.getPageType() === "userInventory") {
  utilities.waitForElm("#assetsItems").then((container) => {
    const observer = new MutationObserver((records) => {
      const addedPrice = records.some((record) =>
        [...record.addedNodes].some((node) => node.classList?.contains("item-card-price")),
      );
      if (addedPrice) update();
    });
    observer.observe(container, { childList: true, subtree: true });
  });
}

const updateListenerCategories = ["Values", "Links", "Other"];
chrome.runtime.onMessage.addListener(function (request, sender) {
  if (updateListenerCategories.indexOf(request) !== -1) {
    update();
  }
});
