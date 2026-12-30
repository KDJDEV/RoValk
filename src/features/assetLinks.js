import * as utilities from "../utilities.js";

async function updateAssetsLinks() {
  if (!(await utilities.getOption("Add Item Profile Links"))) {
    return stripAssetLinks();
  }
  if (utilities.getPageType() === "itemProfile") updateItemProfilePageAssetLinks();

  const acceptedPageTypes = ["details", "sendOrCounter", "catalog", "userInventory"];
  if (acceptedPageTypes.indexOf(utilities.getPageType()) !== -1) updateGeneralAssetLinks();
}

function stripAssetLinks() {
  document.querySelectorAll(".rovalk-item-link").forEach((link) => link.remove());
}

function createRolimonsIconLink(href, size, translateY = "-2px") {
  let link = document.createElement("a");
  link.href = href;
  link.className = "rovalk-item-link";
  link.title = "View on Rolimon's";
  link.addEventListener("click", (event) => event.stopPropagation());
  link.setAttribute("aria-label", link.title);
  link.target = "_blank";
  link.style.display = "inline-block";
  link.style.paddingLeft = "2px";
  link.style.transform = `translateY(${translateY})`;

  let linkSpan = document.createElement("span");
  const assetName = utilities.getColorMode() === "dark" ? "rolimonsLink.svg" : "rolimonsLinkDark.svg";
  linkSpan.style.backgroundImage = `url(${utilities.getURL(`assets/${assetName}`)})`;
  linkSpan.className = "icon icon-link";
  linkSpan.style.display = "inline-block";
  linkSpan.style.verticalAlign = "bottom";
  linkSpan.style.backgroundSize = "cover";
  linkSpan.style.width = size;
  linkSpan.style.height = size;
  linkSpan.style.cursor = "pointer";
  linkSpan.style.transition = "filter 0.2s";
  linkSpan.style.backgroundColor = "transparent";
  linkSpan.onmouseover = () => {
    linkSpan.style.filter = "brightness(50%)";
  };
  linkSpan.onmouseout = () => {
    linkSpan.style.filter = "";
  };
  link.appendChild(linkSpan);
  return link;
}

async function updateItemProfilePageAssetLinks() {
  await utilities.waitForElm(".item-name-container");
  const itemNameH1 = document.querySelector(".item-name-container").getElementsByTagName("h1")[0];
  if (itemNameH1.querySelector(".icon-link") === null) {
    const itemType = utilities.getItemTypeFromPath(window.location.pathname);
    const itemId = utilities.getItemIdFromPath(window.location.pathname);
    const itemData = utilities.getItemData(itemId, itemType);
    if (itemData !== undefined) {
      const link = createRolimonsIconLink(
        itemType === 2
          ? `https://www.rolimons.com/bundle/${itemId}`
          : `https://www.rolimons.com/item/${itemId}`,
        "0.85em",
        "0",
      );
      link.style.display = "inline-flex";
      link.style.verticalAlign = "middle";
      link.style.marginLeft = "4px";
      itemNameH1.appendChild(link);
    }
  }
}

function updateGeneralAssetLinks() {
  for (const price of document.querySelectorAll(".item-card-price, .item-value")) {
    const card = price.closest(".item-card-container, .trade-request-item") || price.parentElement;
    const item = utilities.readCard(card);
    const old = price.querySelector(".rovalk-item-link");
    if (!item || !utilities.getItemData(item.id, item.type)) {
      old?.remove();
      continue;
    }
    const href = "https://www.rolimons.com/" + (item.type === 2 ? "bundle/" : "item/") + item.id;
    if (old?.href === href) continue;
    old?.remove();
    price.style.overflow = "visible";
    price.append(createRolimonsIconLink(href, "18px"));
  }
}

export default updateAssetsLinks;
