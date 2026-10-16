/*
This is the Content Script (that is the CS in csTrade.js) that runs on trade pages. 
This file initializes and updates all of the features associated with those pages.
See the "content_scripts" property of manifest.json to know exactly which pages this script runs on.
*/
import * as utilities from "./utilities";
import updateAssetsLinks from "./features/assetLinks";
import updateWinLossStats from "./features/winLossStats";
import updateTradeDetailsValues from "./features/tradeDetailsValues";
import updateValueWarning from "./features/postTaxRobuxReminder";
import updateSendButton from "./features/sendButton";
import updateUserProfileLinks from "./features/userProfileLinks";
import updateFlags from "./features/flags.js"
import updateTradeListValues from "./features/tradeListValues";
console.info(`%c${utilities.getExtensionTitle()} v${chrome.runtime.getManifest().version} has started!`, "color: #0084DD");

utilities.refreshData(update); //starts the refresh data cycle in utilities which allows utilities.getRolimonsData to be accessed.

function update() {
    updateAssetsLinks();
    updateWinLossStats();
    updateTradeDetailsValues();
    updateValueWarning();
    updateSendButton();
    updateUserProfileLinks();
    updateFlags();
    updateTradeListValues();

    tryAddingRobuxHandler();
}

(async () => {
    /*
        This observer checks for when new key elements are loaded into the page.
    */
    const config = { attributes: true, childList: true, subtree: true };
    const observer = new MutationObserver((mutationList) => {
        for (const mutation of mutationList) {
            if (mutation.type === "childList") {
                if (mutation.addedNodes) {
                    for (node of mutation.addedNodes) {
                        if (node.classList?.contains("trade-item-card")) {
                            //general trade card added
                            return update();
                        }
                        if (node.classList?.contains("trade-row")) {
                            //trade row added in the trade list
                            return updateTradeListValues();
                        }
                        if (node.classList?.contains("loading") || node.classList?.contains("trade-request-item")) {
                            // changes on trade send / counter page
                            updateWinLossStats();
                            updateTradeDetailsValues();
                            updateValueWarning();
                            updateUserProfileLinks();
                            updateAssetsLinks();
                            updateTradeListValues();
                            return;
                        }
                    }
                }
            }
        }
    });
    observer.observe(await utilities.waitForElm(".trades-container"), config);
})();

async function tryAddingRobuxHandler() {
    /*
    This function adds an event handler that updates features when you add or remove Robux from a trade.
    */
    async function onRobuxUpdated() {
        updateWinLossStats();
        updateTradeDetailsValues();
        updateValueWarning();
    }
    const robuxInputs = document.querySelectorAll('[name="robux"]');
    if (!robuxInputs[0]) return; //if there isn't any robuxInputs, then we are probably not a trade details page, so we can move on
    for (robuxInput of robuxInputs) {
        robuxInput.addEventListener("input", onRobuxUpdated);
    }

    //we don't need to do any event cleanup because the robuxInputs will just be removed from the DOM.
}

chrome.runtime.onMessage.addListener(function (request, sender) {
    update();
    // Don't call sendResponse, don't return anything
});