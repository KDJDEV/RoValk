import { getOption, getURL, waitForElm } from "../utilities.js";
import priorities from "../data/roliBadgePriorities.json";
import names from "../data/roliBadgeNames.json";

let revision = 0;
const placement = new MutationObserver(([{ target }]) => {
  // Roblox inserts profile sections asynchronously, even after the badges have loaded.
  const section = target.querySelector(":scope > #roli-badges-container");
  if (section && section !== target.lastElementChild) target.append(section);
});

function removeBadges() {
  placement.disconnect();
  document.getElementById("roli-badges-container")?.remove();
}

export default async function updateUserProfileRoliBadges(userId) {
  const request = ++revision;
  const enabled = await getOption("Show User RoliBadges");
  if (request !== revision) return;
  if (!enabled) return removeBadges();
  const data = await chrome.runtime.sendMessage({ title: "getUserProfileData", userId });
  if (request !== revision) return;
  const badges = priorities.filter((key) => data?.rolibadges?.[key] != null && names[key]);
  if (!badges.length) return removeBadges();

  const profile = await waitForElm(".profile-content, #roblox-badges-container");
  if (request !== revision) return;
  const key = [userId, ...badges].join(":");
  if (profile.querySelector(":scope > #roli-badges-container")?.dataset.badges === key) return;

  const section = document.createElement("section");
  section.id = "roli-badges-container";
  section.dataset.badges = key;
  const href = "https://www.rolimons.com/playerrolibadges/" + userId;
  section.innerHTML = `
    <a href="${href}" class="items-center inline-flex" style="margin:16px 0">
      <h2 class="content-emphasis text-heading-small padding-none inline-block">RoliBadges</h2>
      <span class="icon-chevron-heavy-right" aria-hidden="true"></span>
    </a>
    <div style="display:flex;gap:12px;overflow:auto"></div>`;
  for (const key of badges) {
    const link = document.createElement("a");
    link.href = href;
    link.style.cssText = "flex:0 0 110px;text-align:center";
    const image = new Image(86, 86);
    image.src = getURL("assets/roliBadges/" + key + ".svg");
    image.alt = names[key];
    image.style.cssText = "display:block;margin:auto";
    link.append(image, names[key]);
    section.lastElementChild.append(link);
  }
  removeBadges();
  profile.append(section);
  placement.observe(profile, { childList: true });
}
