import { cardAmounts, commafy, createValuesSpans, getOption, tradeOffers } from "../utilities.js";

function showValue(parent, value, options) {
  if (!parent) return;
  if (!parent.querySelector(".valueSpan")) createValuesSpans(parent, options);
  parent.querySelector(".valueSpan").textContent = commafy(value);
}

export default async function updateTradeDetailsValues() {
  if (!(await getOption("Values on Trading Window"))) {
    for (const span of document.querySelectorAll(".valueSpan")) {
      span.parentElement.querySelector("br")?.remove();
      span.parentElement.querySelector(".icon-rolimons")?.remove();
      span.remove();
    }
    return;
  }
  for (const card of document.querySelectorAll(".item-card-container, .trade-request-item")) {
    const item = cardAmounts(card);
    if (!item) continue;
    showValue(card.querySelector(".item-card-price, .item-value"), item.value, {
      inline: card.matches(".trade-request-item"),
    });
  }
  for (const offer of tradeOffers()) {
    const total = offer.element.querySelector(".text-robux-lg.robux-line-value");
    showValue(total?.parentElement, offer.value, { large: true });
  }
}
