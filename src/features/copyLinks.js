import { getOption } from "../utilities.js";

const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

export default async function updateCopyLinks() {
  const enabled = await getOption("Copy History Links");
  for (const card of document.querySelectorAll(".item-card-container")) {
    const icon = card.querySelector(".limited-icon-container, .icon-shop-limited, .icon-shop-limited-unique");
    if (!icon) continue;
    const old = icon.querySelector(".rovalk-copy");
    const id = card.dataset.rovalkCopy;
    if (enabled === false || !uuid.test(id)) {
      old?.remove();
      continue;
    }
    const href = "https://www.rolimons.com/ciiid/" + id;
    if (old?.href === href) continue;
    old?.remove();
    const link = document.createElement("a");
    link.className = "rovalk-copy";
    link.href = href;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.title = "View this copy on Rolimon's";
    link.setAttribute("aria-label", link.title);
    if (getComputedStyle(icon).position === "static") icon.style.position = "relative";
    link.style.cssText = "position:absolute;inset:0;z-index:3;pointer-events:auto;cursor:pointer";
    icon.append(link);
  }
}
