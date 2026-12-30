import { postTaxValue } from "../tradeMath.js";
import { commafy, getOption, tradeOffers } from "../utilities.js";

export default async function updateValueWarning() {
  const enabled = await getOption("Post-Tax Trade Value");
  document.getElementById("valueWarning")?.remove();
  const received = tradeOffers()[1];
  if (!enabled || !received?.gross) return;
  const notice = document.createElement("div");
  notice.id = "valueWarning";
  notice.style.cssText = "margin:10px 0;padding:3px;font-size:15px";
  notice.textContent = "Value received after Robux tax: " + commafy(postTaxValue(received));
  notice.title = "Roblox deducts 30% from incoming Robux. The main trade totals show Robux before the fee.";
  received.element.after(notice);
}
