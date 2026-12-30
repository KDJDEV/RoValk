import * as utilities from "../utilities.js";

export default async function updateFlags() {
  const rare = await utilities.getOption("Flag Rare Items");
  const projected = await utilities.getOption("Flag Projected Items");
  for (const card of document.querySelectorAll(".item-card-container, .trade-request-item")) {
    const item = utilities.readCard(card);
    const data = item && utilities.getItemData(item.id, item.type);
    const target = card.querySelector(".item-card-thumb-container, .thumbnail-2d-container") || card;
    card.querySelector(".flagBox")?.remove();
    if (!((rare && data?.[8] === 1) || (projected && data?.[7] === 1))) continue;
    target.style.position = "relative";
    createFlagBox(target);
    const box = target.querySelector(".flagBox");
    box.style.zIndex = "2";
    if (rare && data[8] === 1) addFlag(box, "rare");
    if (projected && data[7] === 1) addFlag(box, "projected");
  }
}

const images = {
  rare: utilities.getURL("assets/rare.png"),
  projected: utilities.getURL("assets/projected.png"),
};

function createFlagBox(item) {
  const flagBox = document.createElement("div");
  flagBox.style.backgroundColor = "rgba(0,0,0,0.2)";
  flagBox.style.maxWidth = "54px";
  flagBox.style.borderRadius = "8px";
  flagBox.style.position = "absolute";
  flagBox.style.top = "0px";
  flagBox.style[document.querySelector(".ropro-icon") ? "right" : "left"] = "0px";
  flagBox.className = "flagBox";
  item.appendChild(flagBox);
}

const flagTooltipText = {
  rare: "This item is rare.",
  projected: "This item is projected.",
};
function addFlag(flagBox, flagName) {
  const div = document.createElement("div");
  div.style.display = "inline-block";
  div.style.cursor = "help";
  div.className = `${flagName}-flag`;
  const img = document.createElement("img");
  img.src = images[flagName];
  img.style.height = "27px";
  img.style.width = "27px";
  img.style.padding = "3px";
  div.appendChild(img);
  flagBox.appendChild(div);
  div.title = flagTooltipText[flagName];
}
