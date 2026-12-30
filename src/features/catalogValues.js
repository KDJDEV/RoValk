import * as utilities from "../utilities.js";

async function updateCatalogValues() {
  if (utilities.getPageType() === "catalog" || utilities.getPageType() === "itemProfile") {
    if (!(await utilities.getOption("Values on Catalog Pages"))) {
      return stripCatalogValues();
    }
    if (utilities.getPageType() === "itemProfile") {
      updateItemProfilePageValues();
    } else {
      updateCatalogPageValues();
    }
  }

  if (utilities.getPageType() === "userInventory") {
    if (!(await utilities.getOption("Values on User Pages"))) {
      return stripCatalogValues();
    }

    updateCatalogPageValues();
  }
}

function stripCatalogValues() {
  document.querySelector(".value-price-info")?.remove();
  document.querySelector(".value-price-label")?.remove();

  for (const element of document.querySelectorAll(".valueSpan")) {
    element.parentElement.getElementsByTagName("br")[0]?.remove();
    element.parentElement.getElementsByClassName("icon-rolimons")[0]?.remove();
    element.remove();
  }
}

async function updateItemProfilePageValues() {
  const itemType = utilities.getItemTypeFromPath(window.location.pathname);
  const itemId = utilities.getItemIdFromPath(window.location.pathname);
  if (utilities.getItemData(itemId, itemType) !== undefined) {
    const priceContainer = await utilities.waitForElm(".price-container-text");
    if (priceContainer.querySelector(".icon-rolimons") === null) {
      priceContainer.insertAdjacentHTML(
        "beforeend",
        '<div class="text-label field-label price-label value-price-label row-label" style="width: 150px;">Value</div>',
      );
      priceContainer.insertAdjacentHTML(
        "beforeend",
        `
                <div class="price-info value-price-info">
                    <div class="icon-text-wrapper clearfix icon-robux-price-container">
                        <span style="margin-top:0px;" class="icon-rolimons icon-robux-16x16 wait-for-i18n-format-render"></span>
                        <span class="valueSpan text-robux-lg wait-for-i18n-format-render"></span>
                    </div>
                </div>
                `,
      );

      priceContainer.querySelector(".item-info-row-container").style.marginBottom = "5px";
    }
    const rolimonsIcon = priceContainer.querySelector(".icon-rolimons");
    rolimonsIcon.style.setProperty(
      "background-image",
      `url(${utilities.getURL("assets/icons/logo.svg")})`,
      "important",
    );
    rolimonsIcon.style.backgroundSize = "cover";
    rolimonsIcon.style.backgroundPosition = "center";

    const valueSpan = priceContainer.querySelector(".valueSpan");
    let value = utilities.getValueOrRAP(itemId, itemType);
    valueSpan.innerText = utilities.commafy(value);
  }
}

async function updateCatalogPageValues() {
  function setTextDivValue(textDiv, value) {
    const valueSpan = textDiv.getElementsByClassName("valueSpan")[0];
    valueSpan.innerText = utilities.commafy(value);
  }

  await utilities.waitForElm(".item-card-price");
  const textDivs = document.getElementsByClassName("item-card-price");
  for (const textDiv of textDivs) {
    const item = utilities.readCard(textDiv.closest(".item-card-container") || textDiv.parentElement);
    if (!item) continue;
    const { id: itemId, type: itemType } = item;
    if (utilities.getItemData(itemId, itemType) !== undefined) {
      if (textDiv.getElementsByClassName("valueSpan")[0] === undefined) {
        utilities.createValuesSpans(textDiv);
      }

      let value = utilities.getValueOrRAP(itemId, itemType);
      setTextDivValue(textDiv, value);
    }
  }
  for (const element of document.getElementsByClassName("list-item")) {
    element.style.marginBottom = "35px";
  }
}

export default updateCatalogValues;
