/*
This file handles win/loss stats.
*/
import * as utilities from "../utilities";

async function updateWinLossStats() {
    if (!(await utilities.getOption("Trade Win/Loss Stats"))) {
        return stripWinLossStats();
    }
    const showRAP = !await utilities.getOption("Disable Win/Loss Stats RAP")
    let parent;
    if (utilities.getPageType() === "details") {
        await utilities.waitForElm(".trade-offer-divider");
        const divider = document.getElementsByClassName("trade-offer-divider")[1];
        divider.style.position = "relative";
        divider.style.overflow = "visible";
        divider.style.setProperty("background-color", "transparent", "important");
        parent = divider;
    }

    if (utilities.getPageType() === "sendOrCounter") {
        //for the counter there is no divider element, but rather the divider line is just some border on the second tradeInventoryPanel
        await utilities.waitForElm(".trade-inventory-panel");
        const tradeInventoryPanel = document.getElementsByClassName("trade-inventory-panel")[1];
        parent = tradeInventoryPanel;
    }
    const winLossStatsContainer = document.createElement("div");
    winLossStatsContainer.id = "winLossStatsContainer";
    winLossStatsContainer.style.position = "absolute";
    winLossStatsContainer.style.top = "0";
    winLossStatsContainer.style.width = "100%";
    winLossStatsContainer.style.display = "flex";
    winLossStatsContainer.style.flexWrap = "wrap";
    winLossStatsContainer.style.gap = "15px";
    winLossStatsContainer.style.justifyContent = "center";
    winLossStatsContainer.style.padding = "1px";
    parent.style.paddingTop = "40px";
    parent.style.borderTop = "0px";
    stripWinLossStats();
    parent.appendChild(winLossStatsContainer);

    const [percentWinRAP, absoluteWinRAP] = await getRAPWin();
    const [percentWinValue, absoluteWinValue] = await getValueWin();

    function getTooltipText(valueType, win, finite, absolute) { //valueType can be "value" or "RAP", win and finite are true/false
        let absoluteWin;
        let percentWin;
        if (valueType === "value") {
            absoluteWin = absoluteWinValue;
            percentWin = percentWinValue;
        }
        if (valueType === "RAP") {
            absoluteWin = absoluteWinRAP;
            percentWin = percentWinRAP;
        }

        const tooltipTexts = {
            win: {
                start: `You are gaining ${utilities.commafy(absoluteWin)} ${valueType} on this trade`,
                endFinite: `, and winning in ${valueType} by ${percentWin}%.`,
                endInfinite: "."
            },
            loss: {
                start: `You are losing ${utilities.commafy(Math.abs(absoluteWin))} ${valueType} on this trade`,
                endFinite: `, and losing in ${valueType} by ${Math.abs(percentWin)}%.`,
                endInfinite: "."
            },
            equal: {
                start: `This trade is equal in ${valueType}`,
                endFinite: ``,
                endInfinite: ""
            }
        };
        if (absolute === 0) {
            return tooltipTexts["equal"]["start"];
        }
        if (win) {
            if (finite) {
                return tooltipTexts["win"]["start"] + tooltipTexts["win"]["endFinite"];
            } else {
                return tooltipTexts["win"]["start"] + tooltipTexts["win"]["endInfinite"];
            }
        } else {
            if (finite) {
                return tooltipTexts["loss"]["start"] + tooltipTexts["loss"]["endFinite"];
            } else {
                return tooltipTexts["loss"]["start"] + tooltipTexts["loss"]["endInfinite"];
            }
        }
    }
    const finite = isFinite(percentWinRAP);
    const winColor = "#20d742";
    const lossColor = "#d72020";
    const upArrow = '<svg xmlns="http://www.w3.org/2000/svg" style="transform:scale(1.3);margin-right:3px;" width="24" height="24" viewBox="0 0 24 24"><path fill="currentColor" d="M15 20H9v-8H4.16L12 4.16L19.84 12H15v8Z"/></svg>';
    let downArrow = '<svg xmlns="http://www.w3.org/2000/svg" style="transform:scale(1.3);margin-right:3px;" width="24" height="24" viewBox="0 0 24 24"><g transform="translate(0 24) scale(1 -1)"><path fill="currentColor" d="M15 20H9v-8H4.16L12 4.16L19.84 12H15v8Z"/></g></svg>';
    if (percentWinRAP || percentWinRAP === 0) { //if there are items added to the trade
        const RAPBox = createWinLossStatBox();
        RAPBox.querySelector("span").innerHTML = `${absoluteWinRAP > 0 ? upArrow + "+" : (absoluteWinRAP < 0 ? downArrow + "" : "=")}${absoluteWinRAP !== 0 ? (utilities.commafy(absoluteWinRAP) + " RAP " + (finite ? `(${percentWinRAP > 0 ? "+" : ""}${percentWinRAP}%)` : "")) : ""}`;
        const ValueBox = createWinLossStatBox();
        ValueBox.querySelector("span").innerHTML = `${absoluteWinValue > 0 ? upArrow + "+" : (absoluteWinValue < 0 ? downArrow + "" : "=")}${absoluteWinValue !== 0 ? (utilities.commafy(absoluteWinValue) + " Value " + (finite ? `(${percentWinValue > 0 ? "+" : ""}${percentWinValue}%)` : "")) : ""}`;

        let wonRAP = absoluteWinRAP > 0;
        let wonValue = absoluteWinValue > 0;
        utilities.addTooltip(RAPBox, getTooltipText("RAP", wonRAP, finite, absoluteWinRAP));
        utilities.addTooltip(ValueBox, getTooltipText("value", wonValue, finite, absoluteWinValue));

        RAPBox.querySelector("svg")?.style.setProperty("color", wonRAP ? winColor : lossColor);
        ValueBox.querySelector("svg")?.style.setProperty("color", wonValue ? winColor : lossColor);

        if (showRAP)
            winLossStatsContainer.appendChild(RAPBox);
        winLossStatsContainer.appendChild(ValueBox);

        utilities.initTooltips();
    }
}

async function getRAPWin() {
    const totalRAPElements = document.querySelectorAll(".text-robux-lg:not(.valueSpan)");
    const give = parseInt(totalRAPElements[totalRAPElements.length - 2].innerText.replaceAll(',', '')); //we want the 1st element if there are 2 and the 3rd if there are 4
    const receive = parseInt(totalRAPElements[totalRAPElements.length - 1].innerText.replaceAll(',', '')); //we want the 2nd element if there are 2 and the 4th if there are 4

    const absoluteWin = receive - give;
    let percent = Math.round((absoluteWin / give * 100));
    if (isNaN(percent)) { //no items are added on either side
        percent = false;
    }

    return [percent, absoluteWin];
}


async function getValueWin() {
    const tradesContainer = await utilities.waitForElm(".trades-container");
    let offers = tradesContainer.getElementsByClassName("trade-list-detail-offer"); //these are the offers if we are on the trade details page
    if (!offers[0]) //if we couldn't find those offers, i.e. we are on a send or counter page
        offers = document.getElementsByClassName("trade-request-window-offer"); //these are the offers if we are on the trade send or counter pages

    const give = await calculateValueTotal(offers[0]);
    const receive = await calculateValueTotal(offers[1]);

    const absoluteWin = receive - give;
    let percent = Math.round((absoluteWin / give * 100));
    if (isNaN(percent)) { //no items are added on either side
        percent = false;
    }

    return [percent, absoluteWin];
}

function createWinLossStatBox() {
    const box = document.createElement("div");
    box.style.height = "30px";
    box.style.backgroundColor = utilities.getColorMode() === "dark" ? "#2D2F30" : "#DEE1E3";
    box.style.alignItems = "center";
    box.style.padding = "5px";
    box.style.cursor = "default";
    box.style.flexGrow = "1";
    box.style.display = "flex";
    box.style.justifyContent = "center";
    box.style.fontSize = "20px";
    const text = document.createElement("span");
    text.style.display = "flex";
    box.appendChild(text);

    return box;
}
function stripWinLossStats() {
    document.getElementById("winLossStatsContainer")?.remove();
}

async function calculateValueTotal(offerElement) {
    if (utilities.getPageType() === "details") {
        return await utilities.calculateValueTotalDetails(offerElement);
    }
    if (utilities.getPageType() === "sendOrCounter") {
        return await utilities.calculateValueTotalSendOrCounter(offerElement);
    }
}

export default updateWinLossStats;