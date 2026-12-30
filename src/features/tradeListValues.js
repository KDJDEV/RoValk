import * as utilities from "../utilities.js";

async function updateTradeListValues() {
  const tradeListValuesEnabled = await utilities.getOption("Values on Trade Lists");
  if (!tradeListValuesEnabled) return stripTradeListValues();

  const rows = document.querySelectorAll(".trade-row[rolimonsTradeId]");
  if (!rows.length) return;
  const data = await utilities.getOption("cachedTrades");
  for (const row of rows) {
    const tradeData = data?.[row.getAttribute("rolimonsTradeId")];
    const details = row.querySelector(".trade-row-details");
    if (!tradeData || !details) continue;
    const totals = utilities.calculateTotalsFromExtraData(tradeData, utilities.getRolimonsData());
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
    details.insertAdjacentHTML("beforeend", tradeListValuesBoxHTML);
  }
}

function stripTradeListValues() {
  document.querySelectorAll(".tradeListValuesBox").forEach((box) => box.remove());
}

export default updateTradeListValues;
