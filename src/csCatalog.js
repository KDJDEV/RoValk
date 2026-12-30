import * as utilities from "./utilities.js";
import updateCatalogValues from "./features/catalogValues.js";
import updateFlags from "./features/flags.js";
import updateAssetsLinks from "./features/assetLinks.js";

utilities.developerLog(
  `%c${utilities.getExtensionTitle()} v${chrome.runtime.getManifest().version} has started!`,
  "color: #0084DD",
);
utilities.refreshData(update);

function update() {
  updateCatalogValues();
  updateAssetsLinks();
  updateFlags();
}

let timer;
new MutationObserver((records) => {
  const selector = ".item-card-price, .item-card-container";
  if (
    records.some((record) =>
      [...record.addedNodes].some((node) => node.matches?.(selector) || node.querySelector?.(selector)),
    )
  ) {
    clearTimeout(timer);
    timer = setTimeout(update, 100);
  }
}).observe(document.body, { childList: true, subtree: true });

const updateListenerCategories = ["Values", "Item Flags", "Links"];
chrome.runtime.onMessage.addListener(function (request, sender) {
  if (updateListenerCategories.indexOf(request) !== -1) {
    update();
  }
});
