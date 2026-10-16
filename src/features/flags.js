/*
This file handles the extension flags: flag rare, flag projected, etc.
The flag box is the little box that contains all of the flags.
*/
import * as utilities from "../utilities";

async function updateFlags() {
    const rareFlagging = await utilities.getOption("Flag Rare Items");
    const projectedFlagging = await utilities.getOption("Flag Projected Items");

    function flagItem(item) {
        const textDiv = item.querySelector(".item-card-price");
        /*
        The next line contains two different selectors that try to find the <a></a> tag containing the item URL href. 
        Unfortunately the relation between .item-card-price and the <a></a> tag is different for the catalog vs trade pages.
        The first condition is for the trade page case, the second is for the catalog.
        */
        const aTag = textDiv?.parentElement?.querySelector(":scope > a") || textDiv?.parentElement?.parentElement;

        const pathname = utilities.removeTwoLetterPath(aTag.pathname);
        const itemType = utilities.getItemTypeFromPath(pathname);
        const itemId = utilities.getItemIdFromPath(pathname);
        if (item.getElementsByClassName("flagBox")[0] === undefined) { //if flag box does not already exist
            const itemCardLink = item.querySelector(".item-card-link");
            itemCardLink.style.position = "relative";
            createFlagBox(itemCardLink);
        }

        const flagBox = item.getElementsByClassName("flagBox")[0];
        flagBox.replaceChildren(); //remove children
        const rolimonsItemData = utilities.getItemData(itemId, itemType);
        if (rolimonsItemData) {
            rareFlagging && rolimonsItemData[8] === 1 && (addFlag(flagBox, "rare"));
            projectedFlagging && rolimonsItemData[7] === 1 && (addFlag(flagBox, "projected"));
            for (hlist of document.getElementsByClassName("hlist")) { //makes sure flags don't get cut off
                hlist.style.cssText += ";overflow:visible !important;";
            }
        }
    }
    if (utilities.getPageType() === "details") {
        const offersContainer = await utilities.waitForElm(".trades-list-detail");
        if (offersContainer) {
            await utilities.waitForElm(".trade-list-detail-offer");
            const offers = offersContainer.getElementsByClassName("trade-list-detail-offer");
            for (offer of offers) {
                await utilities.waitForElm(".item-card-container");
                const items = offer.querySelectorAll(".item-card-container");
                for (item of items) {
                    flagItem(item);
                }
            }
        }
    }
    if (utilities.getPageType() === "sendOrCounter") {
        const inventoryPanelHolder = await utilities.waitForElm(".inventory-panel-holder");
        await utilities.waitForElm(".hlist", inventoryPanelHolder);
        const inventories = inventoryPanelHolder.querySelectorAll(".hlist");
        for (inventory of inventories) {
            await utilities.waitForElm(".item-card-container"); //wait for the first item card container to load in; they all load in at the same time, so this check if sufficient
            const items = inventory.querySelectorAll(".item-card-container");
            for (item of items) {
                flagItem(item);
            }
        }
    }

    if (utilities.getPageType() === "catalog") {
        await utilities.waitForElm(".item-card-container");
        await utilities.waitForElm(".item-card-price");
        const items = document.querySelectorAll(".item-card-container");
        for (item of items) {
            flagItem(item);
        }
    }

    utilities.initTooltips();
}

const images = {
    rare: utilities.getURL("assets/rare.png"),
    projected: utilities.getURL("assets/projected.png")
};

async function createFlagBox(item) {
    var flagBox = document.createElement("div");
    flagBox.style.backgroundColor = "rgba(0,0,0,0.2)";
    flagBox.style.maxWidth = "54px";
    flagBox.style.borderRadius = "8px";
    flagBox.style.position = "absolute";
    flagBox.style.top = "0px";
    if (document.getElementsByClassName("ropro-icon")[0] === undefined) { //look for RoPro; if RoPro is enabled move flagBox out of the way
        flagBox.style.left = "0px";
    } else {
        flagBox.style.right = "0px";
    }
    flagBox.className = "flagBox";
    item.appendChild(flagBox);
}

const flagTooltipText = {
    rare: "This item is rare.",
    projected: "This item is projected."
};
function addFlag(flagBox, flagName) {
    let div = document.createElement("div");
    div.style.display = "inline-block";
    div.style.cursor = "help";
    div.className = `${flagName}-flag`;
    let img = document.createElement("img");
    img.src = images[flagName];
    img.style.height = "27px";
    img.style.width = "27px";
    img.style.padding = "3px";
    div.appendChild(img);
    flagBox.appendChild(div);
    utilities.addTooltip(flagBox.querySelector(`.${flagName}-flag`), flagTooltipText[flagName]);
}

export default updateFlags;