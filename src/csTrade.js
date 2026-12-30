import * as utilities from "./utilities.js";
import updateAssetsLinks from "./features/assetLinks.js";
import updateWinLossStats from "./features/winLossStats.js";
import updateTradeDetailsValues from "./features/tradeDetailsValues.js";
import updateValueWarning from "./features/postTaxRobuxReminder.js";
import updateSendButton from "./features/sendButton.js";
import updateUserProfileLinks from "./features/userProfileLinks.js";
import updateFlags from "./features/flags.js";
import updateTradeListValues from "./features/tradeListValues.js";
import updateCopyLinks from "./features/copyLinks.js";

utilities.developerLog(
  `%c${utilities.getExtensionTitle()} v${chrome.runtime.getManifest().version} has started!`,
  "color: #0084DD",
);

// Roblox handles item selection on the parent card before the link receives the click.
for (const type of ["click", "auxclick", "pointerdown", "mousedown"]) {
  document.addEventListener(
    type,
    (event) => {
      if (event.target.closest?.(".rovalk-copy, .rovalk-item-link")) event.stopPropagation();
    },
    true,
  );
}

function updateTotals() {
  updateTradeDetailsValues();
  updateWinLossStats();
  updateValueWarning();
}

function update() {
  document.dispatchEvent(new Event("rovalk:trade-data"));
  updateCopyLinks();
  updateTotals();
  updateFlags();
  updateAssetsLinks();
  updateSendButton();
  updateUserProfileLinks();
  updateTradeListValues();
}

utilities.refreshData(update);
chrome.runtime.onMessage.addListener(() => update());
document.addEventListener("input", (event) => {
  if (event.target.matches('input[name="robux"]')) requestAnimationFrame(updateTotals);
});

const selector =
  ".trade-row, .trade-list-detail-offer, .trade-request-item, .item-card-container, .item-value, .item-card-price, .trade-inventory-panel, .limited-icon-container";
let timer;
new MutationObserver((records) => {
  const changed = records.some((record) => {
    if (record.type === "attributes") return record.target.matches("a.item-card-link");
    return [...record.addedNodes, ...record.removedNodes].some(
      (node) => node.matches?.(selector) || node.querySelector?.(selector),
    );
  });
  if (changed) {
    clearTimeout(timer);
    timer = setTimeout(update, 60);
  }
}).observe(document.body, { childList: true, subtree: true, attributeFilter: ["href"] });
