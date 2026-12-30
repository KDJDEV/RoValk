import * as utilities from "./utilities.js";
import optionsJSON from "./data/options.json";

(async () => {
  window.discordInvite.init({
    inviteCode: "AhFPsHJmym",
    title: "RoValk",
  });
  window.discordInvite.render();
})();

const tabs = document.getElementsByClassName("tab");
const windows = document.getElementsByClassName("window");
for (let x = 0; x < tabs.length; x++) {
  const tabElement = tabs[x];
  tabElement.addEventListener("click", (e) => {
    for (const thisTabElement of tabs) {
      thisTabElement.classList.remove("tab-active");
    }
    for (const thisWindowElement of windows) {
      thisWindowElement.style.display = "none";
    }
    tabElement.classList.add("tab-active");
    document.getElementById(`window-${x + 1}`).style.display = "block";
  });
}

let activatedOptions = false;
function getLastCategoryName(optionName) {
  let category;
  for (const entry of optionsJSON) {
    if (typeof entry === "string") category = entry;
    else if (entry.name === optionName) return category;
  }
}
function sendTestNotification(lineName) {
  return chrome.notifications.create("rovalkTestNotification" + Date.now(), {
    type: "basic",
    iconUrl: "assets/icons/logo128.png",
    title: "RoValk Notification",
    message: `${lineName} have been enabled`,
    priority: 2,
  });
}
async function updateOptions() {
  const featuresContainer = await utilities.waitForElm("#window-1");
  chrome.storage.local.get(utilities.optionNames, function (result) {
    optionsJSON.forEach(async (line) => {
      if (typeof line === "string") {
        if (!activatedOptions) {
          const headerHTML = `<h2>${utilities.sanitize(line)}</h2>`;
          featuresContainer.insertAdjacentHTML("beforeend", headerHTML);
        }
      } else {
        if (!activatedOptions) {
          const enabled = result[line.name] ?? line.enabledByDefault;
          const displayFeatureName = line.name === "Add Send Button" ? 'Add "Send" Button' : line.name;
          const id = `button-${line.name.replace(/\s/g, "")}`;
          const help = line.path
            ? `<a href="${utilities.getSiteURL()}/features/${line.path}" target="_blank" aria-label="About ${line.name}">&#9432;</a>`
            : "";
          const optionHTML = `
                        <div class="option">
                            <label for="${id}">${displayFeatureName}</label>${help}
                            <input type="checkbox" ${enabled ? "checked" : ""} id="${id}" />
                        </div>`;
          featuresContainer.insertAdjacentHTML("beforeend", optionHTML);
          const button = document.getElementById(id);
          button.addEventListener("click", async () => {
            if (line.name.endsWith("Notifications") && button.checked) {
              try {
                const granted = await chrome.permissions.request({ permissions: ["notifications"] });
                button.checked = granted;
                if (granted) await sendTestNotification(line.name);
              } catch (error) {
                button.checked = false;
                utilities.developerLog("Notification setup failed", error);
              }
            }
            await chrome.storage.local.set({ [line.name]: button.checked });

            chrome.tabs.query({}, function (tabs) {
              tabs.forEach((tab) => {
                chrome.tabs.sendMessage(tab.id, getLastCategoryName(line.name), {}, () => {
                  chrome.runtime.lastError; // Tabs outside Roblox have no content script.
                });
              });
            });
          });
        } else {
          const button = document.getElementById(`button-${line.name.replace(/\s/g, "")}`);
          if (button) button.checked = await utilities.getOption(line.name);
        }
      }
    });
    activatedOptions = true;
  });
  const restoreDefaultSettingsButton = await utilities.waitForElm("#restoreDefaultSettings");
  restoreDefaultSettingsButton.addEventListener("click", () => {
    utilities.setDefaultOptionValues(true);
    updateOptions();
  });
}
updateOptions();

document.getElementById("rovalkImage").src = utilities.getURL("/assets/icons/RoValk.svg");
document.getElementById("robloxGroupImage").src = utilities.getURL("/assets/icons/RobloxGroup.svg");
document.getElementById("chromeWebStoreImage").src = utilities.getURL("/assets/icons/chromeWebStore.png");
document.getElementById("buyUsACoffeeImage").src = utilities.getURL("/assets/icons/buyUsACoffee.jpg");
