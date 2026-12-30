import * as utilities from "../utilities.js";

async function updateUserProfileValues(userId) {
  document.getElementById("totalValue")?.parentElement.parentElement.remove();
  document.getElementById("totalRAP")?.parentElement.parentElement.remove();

  const userProfileValuesEnabled = await utilities.getOption("Values on User Pages");
  if (!userProfileValuesEnabled) return;

  const detailsInfo = document.querySelector(".flex-nowrap.gap-small.flex");

  if (!detailsInfo) return;
  const loadingSVG = await (await fetch(utilities.getURL(`/assets/loading.svg`))).text();
  if (!document.getElementById("totalValue")) {
    detailsInfo.insertAdjacentHTML(
      "beforeend",
      `<a aria-disabled="false" class="relative clip group/interactable focus-visible:outline-focus disabled:outline-none cursor-pointer relative flex justify-center items-center radius-circle stroke-none padding-left-medium padding-right-medium height-800 text-label-medium bg-shift-300 content-action-utility" href="https://www.rolimons.com/player/${userId}" style="text-decoration: none;"><div role="presentation" class="absolute inset-[0] transition-colors group-hover/interactable:bg-[var(--color-state-hover)] group-active/interactable:bg-[var(--color-state-press)] group-disabled/interactable:bg-none"></div><span class="text-no-wrap text-truncate-end" id="totalRAP"></span></a>`,
    );

    detailsInfo.insertAdjacentHTML(
      "beforeend",
      `<a aria-disabled="false" class="relative clip group/interactable focus-visible:outline-focus disabled:outline-none cursor-pointer relative flex justify-center items-center radius-circle stroke-none padding-left-medium padding-right-medium height-800 text-label-medium bg-shift-300 content-action-utility" href="https://www.rolimons.com/player/${userId}" style="text-decoration: none;"><div role="presentation" class="absolute inset-[0] transition-colors group-hover/interactable:bg-[var(--color-state-hover)] group-active/interactable:bg-[var(--color-state-press)] group-disabled/interactable:bg-none"></div><span class="text-no-wrap text-truncate-end" id="totalValue"></span></a>`,
    );
  }

  const inventory = await utilities.getUserInventory(userId);
  if (inventory) {
    const rolimonsData = utilities.getRolimonsData();
    let totalValue = 0;
    let totalRAP = 0;
    for (const item of inventory) {
      let itemId = item.assetId ?? item.bundleId ?? item.itemTarget?.targetId;
      let itemType =
        item.assetId === undefined && (item.bundleId !== undefined || item.itemTarget?.targetId !== undefined)
          ? 2
          : utilities.getItemTypeFromAssetData(item);

      if (itemId === undefined) {
        continue;
      }

      const directItemData = utilities.getItemData(parseInt(itemId), itemType, rolimonsData);
      if (!directItemData && item?.name) {
        const nameMatch = utilities.findRolimonsEntryByName(item.name);
        if (nameMatch?.id !== undefined) {
          itemId = nameMatch.id;
          itemType = rolimonsData?.bundles?.[nameMatch.id] !== undefined ? 2 : 1;
        }
      }

      totalValue += utilities.getValueOrRAP(parseInt(itemId), itemType, rolimonsData);
      totalRAP += utilities.getRAP(parseInt(itemId), itemType, rolimonsData);
    }
    const totalValueElement = document.getElementById("totalValue");
    const totalRAPElement = document.getElementById("totalRAP");
    if (totalValueElement && totalRAPElement) {
      totalValueElement.innerText = utilities.commafy(totalValue) + " Value";
      totalValueElement.title = "The total amount of value this player has in their inventory";
      totalRAPElement.innerText = utilities.commafy(totalRAP) + " RAP";
      totalRAPElement.title = "The total amount of RAP this player has in their inventory";
    }
  } else {
    const totalValueElement = document.getElementById("totalValue");
    const totalRAPElement = document.getElementById("totalRAP");
    if (totalValueElement && totalRAPElement) {
      totalValueElement.innerText = "Private";
      totalValueElement.title = "This user's inventory is private so value cannot be detected";
      totalRAPElement.innerText = "Private";
      totalRAPElement.title = "This user's inventory is private so RAP cannot be detected";
    }
  }
}

export default updateUserProfileValues;
