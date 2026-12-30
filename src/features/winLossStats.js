import { difference } from "../tradeMath.js";
import * as utilities from "../utilities.js";

async function updateWinLossStats() {
  if (!(await utilities.getOption("Trade Win/Loss Stats"))) {
    return stripWinLossStats();
  }
  const showRAP = !(await utilities.getOption("Disable Win/Loss Stats RAP"));
  const [give, receive] = utilities.tradeOffers();
  if (!give || !receive) return stripWinLossStats();
  let parent;
  if (utilities.getPageType() === "details") {
    await utilities.waitForElm(".trade-offer-divider");
    const divider = document.getElementsByClassName("trade-offer-divider")[1];
    if (!divider) return;
    divider.style.position = "relative";
    divider.style.overflow = "visible";
    divider.style.setProperty("background-color", "transparent", "important");
    parent = divider;
  }

  if (utilities.getPageType() === "sendOrCounter") {
    // Counteroffers use the second inventory panel as the divider.
    await utilities.waitForElm(".trade-inventory-panel");
    const tradeInventoryPanel = document.getElementsByClassName("trade-inventory-panel")[1];
    parent = tradeInventoryPanel;
  }
  if (!parent) return;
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

  function addStat(label, giveAmount, receiveAmount) {
    const [percent, delta] = difference(giveAmount, receiveAmount);
    if (percent === false) return;
    const box = createWinLossStatBox();
    const sign = delta > 0 ? "+" : "";
    const change = sign + utilities.commafy(delta);
    const ratio = Number.isFinite(percent) ? ` (${percent > 0 ? "+" : ""}${percent}%)` : "";
    const text = box.querySelector("span");
    text.textContent = delta ? change + " " + label + ratio : "= " + label;
    if (delta) {
      const arrow = document.createElement("span");
      arrow.style.cssText = "margin-right:5px;font-weight:bold";
      arrow.style.color = delta > 0 ? "#20d742" : "#d72020";
      arrow.textContent = delta > 0 ? "\u2191" : "\u2193";
      text.prepend(arrow);
    }
    box.title = delta ? `${label} change before tax: ${change}${ratio}` : `Equal ${label}`;
    winLossStatsContainer.append(box);
  }
  if (showRAP) addStat("RAP", give.rap, receive.rap);
  addStat("Value", give.value, receive.value);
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

export default updateWinLossStats;
