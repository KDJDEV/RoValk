/*
This file handles the reminder that appears when you have the opportunity to accept or send a trade which contains Robux.
This reminder reminds the user of the 30% Robux fee present on trades.
*/

import * as utilities from "../utilities";

async function updateValueWarning() {
    if (!(await utilities.getOption("Post-Tax Trade Value"))) {
        return stripValueWarning();
    }

    const tradesContainer = document.querySelector(".trades-container");
    const infoSVG = '<svg class="infoSVG" style="height:20px;" xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32"><path fill="currentColor" d="M16 1.466C7.973 1.466 1.466 7.973 1.466 16c0 8.027 6.507 14.534 14.534 14.534c8.027 0 14.534-6.507 14.534-14.534c0-8.027-6.507-14.534-14.534-14.534zM14.757 8h2.42v2.574h-2.42V8zm4.005 15.622H16.1c-1.034 0-1.475-.44-1.475-1.496V15.26c0-.33-.176-.483-.484-.483h-.88V12.4h2.663c1.035 0 1.474.462 1.474 1.496v6.887c0 .31.176.484.484.484h.88v2.355z"/></svg>';

    if (utilities.getPageType() === "details") {
        const offers = tradesContainer.getElementsByClassName("trade-list-detail-offer");
        if (!offers[1]) return;
        const [totalValueWithoutRobux, addedRobux] = await utilities.calculateValueTotalDetails(offers[1], true);
        const valueWarningMessageHTML = `<div><div id="valueWarning" style="
        margin-top: 10px;
        background-color: ${utilities.getColorMode() === "dark" ? "#191b1d" : "#dee1e3"};
        padding: 3px;
        display:inline-flex;
        cursor:default;
        "><span style="font-size:18px;">Value received after Robux tax: ${utilities.commafy(Math.round(totalValueWithoutRobux + addedRobux * 0.7))}</span>${infoSVG}</div></div>`;

        stripValueWarning();
        if (addedRobux > 1) { //if the Robux added is 1, then the Roblox fee doesn't apply
            document.querySelector(".trade-buttons")?.insertAdjacentHTML('beforeend', valueWarningMessageHTML);
        }
    }

    if (utilities.getPageType() === "sendOrCounter") {
        const offers = document.getElementsByClassName("trade-request-window-offer");
        if (!offers[1]) return;
        const [totalValueWithoutRobux, addedRobux] = await utilities.calculateValueTotalSendOrCounter(offers[1], true);
        const valueWarningMessageHTML = `<div><div id="valueWarning" style="
        margin-top: 10px;
        background-color: ${utilities.getColorMode() === "dark" ? "#191b1d" : "#dee1e3"};
        padding: 3px;
        display:inline-flex;
        cursor:default;
        "><span style="font-size:15px;">Value received after Robux tax: ${utilities.commafy(Math.round(totalValueWithoutRobux + addedRobux * 0.7))}</span>${infoSVG}</div></div>`;

        stripValueWarning();
        if (addedRobux > 1) { //if the Robux added is 1, then the Roblox fee doesn't apply
            document.querySelector(".trade-request-window-offers").insertAdjacentHTML('beforeend', valueWarningMessageHTML);
        }
    }
    if (document.getElementById("valueWarning")) {
        utilities.addTooltip(document.getElementById("valueWarning").querySelector("svg"), "This is a reminder from RoValk that you will not receive the full amount of Robux present on the trade. This is because Roblox takes a 30% Robux fee. To disable this reminder, please disable the Post-Tax Trade Value feature in the extension options.")
        utilities.initTooltips();
    }
}

function stripValueWarning() {
    document.getElementById("valueWarning")?.remove();
}
export default updateValueWarning;