import * as utilities from "../utilities";
async function updateTradeListValues() {
    const tradeListValuesEnabled = await utilities.getOption("Values on Trade Lists");
    if (!tradeListValuesEnabled) return stripTradeListValues();

    await utilities.waitForElm(".trade-row");
    chrome.runtime.sendMessage("getTradeListData", async function (tradeListData) {
        const tradeRows = document.querySelectorAll(".trade-row");
        for (let i = 0; i < tradeRows.length; i++) {
            const row = tradeRows[i];
            if (!row.getAttribute("rolimonsTradeId")) {
                if (!document.getElementById("rolimonsAddTradeIdToRowScript")) {
                    const s = document.createElement("script");
                    s.id = "rolimonsAddTradeIdToRowScript";
                    s.src = utilities.getURL("scripts/addTradeIdToRow.js"); //this script connects to Angular to add a rolimonsTradeId attribute to trade rows
                    s.onload = function () {
                        document.dispatchEvent(new CustomEvent("addTradeIdToRow", {
                            detail: i,
                        }));
                    };
                    (document.head || document.documentElement).appendChild(s);
                } else {
                    document.dispatchEvent(new CustomEvent("addTradeIdToRow", {
                        detail: i,
                    }));
                }
            }


            setTimeout(() => {
                const tradeId = row.getAttribute("rolimonsTradeId");
                const tradeData = tradeListData[tradeId];
                if (tradeData) {
                    const totals = utilities.calculateTotalsFromExtraData(tradeData, utilities.getRolimonsData(), false);
                    const give = totals[0] ?? 0;
                    const receive = totals[1] ?? 0;

                    const winColor = "#20d742";
                    const lossColor = "#d72020";

                    row.querySelector(".tradeListValuesBox")?.remove();

                    const tradeListValuesBoxHTML = `
                        <div class="tradeListValuesBox" style="height: 60%;padding:2px;z-index: 0;border-top-left-radius: 7px;overflow: visible;position: absolute; bottom: 0;right:0;">
                        <div class="glowBar" style="margin-top:2%;margin-left:3%;height: 90%;width: 15px;float: left;background-color: ${(give === receive && "rgb(79, 81, 82)") || (give > receive && lossColor) || winColor};border-top-left-radius: 7px;"></div>
                        <div class="rapElement" style="font-family: HCo Gotham SSm, Helvetica Neue, Helvetica, Arial, Lucida Grande,sans-serif; font-weight: bold; font-size: 15px; line-height: 1.5; color: rgb(255, 255, 255); z-index: 1001;margin-left: 25px;padding-right:3px;">
                           <span class="amount-1 text-robux">${utilities.commafy(give)}</span>
                           <br>
                           <hr style='float: right;width:80%; background-color: black; opacity: 0.2; height: 2px; border: 0px;margin:0px;'>
                           <span class="amount-2 text-robux">${utilities.commafy(receive)}</span>
                        </div>
                        </div>`;
                    if (!row.querySelector(".tradeListValuesBox"))
                        row.querySelector(".trade-row-details").insertAdjacentHTML("beforeend", tradeListValuesBoxHTML);
                }
            }, 50); //allow time for custom event dispatch to complete; 50ms should be more than enough
        }
    });
}

function stripTradeListValues() {
    for (element of document.querySelectorAll(".tradeListValuesBox")) {
        element.parentElement.parentElement.parentElement.removeAttribute("rolimonsTradeId");
        element.remove();
    }
}

export default updateTradeListValues;