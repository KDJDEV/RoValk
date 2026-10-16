import * as utilities from "./utilities.js";
import cachingSystem from "./cachingSystem.js"; //start caching system
const siteURL = utilities.getSiteURL();


chrome.runtime.onInstalled.addListener((details) => {
    if (details.reason == "install") {
        console.info("Extension has been installed!");
        chrome.tabs.create({ url: siteURL + "/installed" });
    } else if (details.reason == "update") {
        var thisVersion = chrome.runtime.getManifest().version;
        if (details.previousVersion !== thisVersion) {
            console.log("Updated from " + details.previousVersion + " to " + thisVersion + "!");
            chrome.tabs.create({ url: siteURL + "/updates?upgraded=true" });
        }
    }


    utilities.setDefaultOptionValues();


});

chrome.runtime.onMessage.addListener(
    function (request, sender, sendResponse) {
        if (request === "getData" || request === "getDataPeriodic") {

            chrome.storage.local.get(["data", "lastRequestForData"], async function (result) {
                const minTime = (request === "getDataPeriodic" ? 1000 * 60 * 5 : 1000 * 59); //if it's the periodic auto update then it must have been at least 10 minutes; otherwise it must have been at least 59 seconds


                if (result.data !== undefined && Date.now() - result.lastRequestForData < minTime) {
                    sendResponse(result.data);
                } else {
                    await utilities.setOption("lastRequestForData", Date.now());
                    utilities.getData().then((responseData) => {
                        if (responseData !== null) {

                            chrome.storage.local.set({ data: responseData }, function () {
                                sendResponse(responseData);
                            });
                        } else {


                            sendResponse(null);
                        }
                    });
                }
            });
        }

        if (request.title === "getUserProfileData") {
            (async () => {
                const response = await fetch(`https://api.rolimons.com/players/v1/playerinfo/${request.userId}`, {
                    headers: {
                        "From-Extension": true
                    },
                });
                const rolimonsPlayerData = await response.json();
                sendResponse(rolimonsPlayerData);
            })();
        }


        return true;
    }
);