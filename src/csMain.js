console.info(`%cRoValk v${chrome.runtime.getManifest().version} has started!`, "color: orange");
import * as utilities from "./utilities";
import fuzzysort from "./fuzzysort";

utilities.refreshData(start, tradeDetailsLoadValues); //starts the refresh data cycle in utilities which allows utilities.getRolimonsData to be accessed.

function getValue(itemId, itemType = 1) {
    return utilities.getItemData(itemId, itemType)?.[3] ?? utilities.getItemData(itemId, itemType)?.[4] ?? -1;
}

function setTextDivValue(textDiv, value) {
    const valueSpan = textDiv.getElementsByClassName("valueSpan")[0];
    valueSpan.innerText = utilities.commafy(value);
}
function setTotalTextDivValue(totalTextDiv, totalValue) {
    if (totalTextDiv.getElementsByClassName("valueSpan")[0] === undefined) {
        utilities.createValuesSpans(totalTextDiv, { "large": true });
    }
    const valueSpan = totalTextDiv.getElementsByClassName("valueSpan")[0];
    valueSpan.innerText = utilities.commafy(totalValue);
}
async function processItems(offer, extraItemHeight) {
    await utilities.waitForElm(".item-card-container");
    const items = offer.querySelectorAll(".item-card-container");

    await utilities.waitForElm(".item-card-price");
    let totalValue = 0;
    let totalRAP = 0;
    for (item of items) {
        const textDiv = item.querySelector('.item-card-price');

            const itemLink = textDiv.parentElement.parentElement; //.getElementsByTagName("a")[0];
            const itemType = utilities.getItemTypeFromPath(itemLink.pathname);
            const itemId = utilities.getItemIdFromPath(itemLink.pathname);
        //create value spans
        if (textDiv.getElementsByClassName("valueSpan")[0] === undefined) {
            utilities.createValuesSpans(textDiv);
        }

        //item values
            let value = getValue(itemId, itemType); //the item's value or -1 if it doesn't have one
        const RAPSpan = textDiv.getElementsByClassName("text-robux")[0]; //there are two text-robux classes, one of which is the valueSpan, but the RAPSpan should always be the first.
        const RAP = parseInt(RAPSpan.innerText.replaceAll(',', ''));
        totalRAP += RAP;
        if (value === -1) {
            value = RAP;
        }
        setTextDivValue(textDiv, value);
        
        totalValue += value;
console.info(totalValue)
        extraItemHeight && (item.parentElement.parentElement.style.height = "250px");
    }

    return [totalValue, totalRAP];
}

function processCounterOfferItems(offer) {
    const items = offer.querySelectorAll('[ng-repeat="slot in offer.slots"]');
    let totalValue = 0;
    for (item of items) {
            const thumbnail = item.querySelector('[thumbnail-target-id]');
            const itemId = parseInt(thumbnail?.getAttribute("thumbnail-target-id"));
            const itemType = utilities.getItemTypeFromTradeElement(item);
        if (!isNaN(itemId)) {
            //the slot is not empty
            const textDiv = item.getElementsByClassName("item-value")[0];
            if (textDiv.getElementsByClassName("valueSpan")[0] === undefined) {
                utilities.createValuesSpans(textDiv, { "inline": true });
            }

                let value = getValue(itemId, itemType); //the item's value or -1 if it doesn't have one
            if (value === -1) {
                const RAPSpan = textDiv.getElementsByClassName("text-robux")[0]; //there are two text-robux classes, one of which is the valueSpan, but the RAPSpan should always be the first.
                const RAP = parseInt(RAPSpan.innerText.replaceAll(',', ''));
                value = RAP;
            }
            setTextDivValue(textDiv, value);
            totalValue += value;
        }
    }
    return totalValue;
}

async function tradeDetailsLoadValues() {
    console.log('Loading trade details values...');
    const offersContainer = await utilities.waitForElm('.trades-container [trades] [ng-if="data.trade"] .col-xs-12');
    if (offersContainer) {
        await utilities.waitForElm(".trade-list-detail-offer");
        const offers = offersContainer.getElementsByClassName("trade-list-detail-offer");
        for (offer of offers) {
            let [totalValue, totalRAP] = await processItems(offer, false);
            console.info(totalValue)
            totalValue = 0
            //below we take the RAPAndRobuxTotal and subtract from it our total from adding up the individual RAPs of each item. This yields the Robux added before fee.
            const totalTextDiv = offer.querySelector('.robux-line:not(.ng-hide):not([ng-show="offer && offer.robux && offer.robux > 0"])').querySelector(".robux-line-amount"); //queries are to make sure we don't get the robux added element
            const totalRAPAndAddedRobux = parseInt(totalTextDiv.getElementsByClassName("text-robux-lg")[0].innerText.replaceAll(',', ''));
            const addedRobux = totalRAPAndAddedRobux - totalRAP;
            const addedRobuxAfterFee = utilities.applyTax(addedRobux);
            totalValue += await utilities.getOption("Subtract Robux Fee From Value") ? addedRobuxAfterFee : addedRobux;
            setTotalTextDivValue(totalTextDiv, totalValue);
        }
    } else {
        throw "Cannot find the offers container element.";
    }
    updateTradeWinPercent();
    utilities.checkRoGoldInterference();
}
let userInventoryCache = {};

async function updateTradeItemSearch(){
    const tradeItemSearch = await utilities.getOption("Trade Item Search");
    if (tradeItemSearch){
        counterLoadValues();
    }else{
        Array.from(document.getElementsByClassName("rovalk-search")).forEach(e => {
            e.parentElement.remove();
        });
    }
}
async function counterLoadValues() {
        proofBasedFlagging && rolimonsItemData?.[10] === 1 && (utilities.addFlag(flagBox, "proofBased"));
        rareFlagging && rolimonsItemData?.[8] === 1 && (utilities.addFlag(flagBox, "rare"));
        projectedFlagging && rolimonsItemData?.[7] === 1 && (utilities.addFlag(flagBox, "projected"));
    if (tradeItemSearch) {
        await utilities.waitForElm(".pager-next");
        async function addInventorySearchForPlayer(playerNum) {
            const index = playerNum - 1
            const pagerNext = document.getElementsByClassName("pager-next")[index];
            const pagerPrev = document.getElementsByClassName("pager-prev")[index];
            let autoScrolling = false;
            const assetName = utilities.getColorMode() === "dark" ? "xDark.svg" : "x.svg";
            const HTML = `<div style="display:flex;margin-top:5px;gap:5px;"><input type="text" placeholder="Search for item" class="rovalk-search form-control input-field" style="
        margin-left: 10px;
        margin-left: auto;
    "></input>
    <button type="button" class="input-dropdown-btn rovalk-search-x-button" style="
        width:40px;position:relative;display:none;
    ">${await utilities.getExtensionSVGElement("loading")}<img style="position:absolute;width:30px;top:3px;left:3px;" src="${utilities.getURL(`assets/${assetName}`)}"/>  </button>
    </div>`
            const inventoryDropdown = document.querySelectorAll(".inventory-type-dropdown:not(.ropro-trade-search-button)")[index];
            let searchBox = inventoryDropdown.getElementsByClassName("rovalk-search")[0];
            if (!searchBox) {
                inventoryDropdown.innerHTML += HTML;
                loadingSVG = inventoryDropdown.getElementsByTagName("svg")[0];
                loadingSVG.style.display = "none";
                loadingSVG.style.width = "30px";
                loadingSVG.style.position = "absolute";
                loadingSVG.style.top = "2px";
                loadingSVG.style.left = "2px";
                searchBox = inventoryDropdown.getElementsByClassName("rovalk-search")[0];
                async function removeItemHighlight() {
                    itemCards = document.getElementsByClassName("trade-inventory-panel")[index].getElementsByClassName("item-card-name-link");
                    for (let i = 0; i < itemCards.length; i++) {
                        itemCards[i].parentElement.parentElement.parentElement.style.removeProperty("background-color");
                    }
                }

                async function startSearchOver() {
                    searchBox.value = "";
                    removeItemHighlight();

                    const xButton = inventoryDropdown.getElementsByClassName("rovalk-search-x-button")[0];
                    xButton.style.display = "none";
                }
                inventoryDropdown.getElementsByClassName("rovalk-search-x-button")[0].addEventListener("click", startSearchOver);
                async function onScroll() {
                    if (!autoScrolling) {
                        startSearchOver();
                    }
                }
                pagerNext.addEventListener("click", onScroll);
                pagerPrev.addEventListener("click", onScroll);

                let inputText;
                searchBox.addEventListener("input", async () => {
                    removeItemHighlight();
                    inputText = searchBox.value;

                    const xButton = inventoryDropdown.getElementsByClassName("rovalk-search-x-button")[0];

                    if (inputText.replace(/\s/g, "") !== "") { //if contains chars other than whitespace
                        xButton.style.removeProperty("display");

                        let userId;
                        if (playerNum === 1) {
                            if (currentUserId == undefined) {
                                currentUserId = await utilities.getAuthenticatedUserId();
                            }
                            userId = currentUserId;
                        } else {
                            if (lastUserId == undefined) {
                                const URL = window.location.href;
                                lastUserId = parseInt(URL.split('/').find(part => !isNaN(parseInt(part))));
                            }
                            userId = lastUserId;
                        }

                        let collectibles = userInventoryCache[userId];
                        if (collectibles == undefined) {
                            userInventoryCache[userId] = "fetching";

                            xButton.getElementsByTagName("img")[0].style.display = "none";
                            loadingSVG.style.removeProperty("display");
                            collectibles = await utilities.getUserInventory(userId);
                            xButton.getElementsByTagName("img")[0].style.removeProperty("display");
                            loadingSVG.style.display = "none";

                            collectibles = collectibles.map((obj, index) => {
                                return { ...obj, index };
                            });
                            userInventoryCache[userId] = collectibles;
                        }
                        if (collectibles !== "fetching") {
                            const results = fuzzysort.go(inputText, collectibles, { key: 'name' })

                            let pageNum;
                            let targetItemId;
                            if (results.total > 0) {
                                const result = results[0];
                                pageNum = Math.floor(result.obj.index / 10) + 1;
                                targetItemId = result.obj.assetId;
                            }

                            if (pageNum) {
                                function changePage(text) {
                                    if (text === inputText) {
                                        const pageNumberElement = pagerNext.parentElement.getElementsByClassName("ng-binding")[0];
                                        const pageNumber = parseInt(pageNumberElement.innerText.split(" ")[1]);
                                        if (pageNumber !== pageNum) {
                                            autoScrolling = true;
                                            if (pageNumber < pageNum) {
                                                pagerNext.getElementsByTagName("button")[0].click();
                                            } else {
                                                pagerPrev.getElementsByTagName("button")[0].click();
                                            }
                                            setTimeout(() => {
                                                changePage(text);
                                            }, 100);
                                        } else {
                                            itemCards = document.getElementsByClassName("trade-inventory-panel")[index].getElementsByClassName("item-card-name-link");
                                            for (let i = 0; i < itemCards.length; i++) {
                                                const href = itemCards[i].parentElement.href;
                                                const startPattern = "catalog/";
                                                const endPattern = "/";
                                                const itemId = parseInt(href.substring(href.indexOf(startPattern) + startPattern.length, href.indexOf(endPattern, href.indexOf(startPattern) + startPattern.length)));
                                                if (itemId === targetItemId) {
                                                    itemCards[i].parentElement.parentElement.parentElement.style.backgroundColor = "#4608AD";
                                                    break;
                                                }
                                            }
                                            autoScrolling = false;
                                        }
                                    }
                                }
                                changePage(inputText);
                            }
                        }
                    } else {
                        xButton.style.display = "none";
                    }
                });
            }
        }
        addInventorySearchForPlayer(1)
        addInventorySearchForPlayer(2)
    }

    const inventoryPanelHolder = await utilities.waitForElm(".inventory-panel-holder");
    const inventories = inventoryPanelHolder.getElementsByClassName("hlist item-cards item-cards-stackable");

    for (inventory of inventories) {
        processItems(inventory, true);
    }

    const offers = inventoryPanelHolder.parentElement.getElementsByClassName("trade-request-window-offer");
    for (offer of offers) { //there should just be 2, one for each side
        let totalValue = processCounterOfferItems(offer);
        const robuxAddedInputAfterFee = offer.getElementsByClassName("text-secondary robux-line-value")[0];
        const addedRobuxAfterFee = parseInt(robuxAddedInputAfterFee.innerText.replaceAll(',', ''));
        const robuxAddedInput = offer.querySelector('[name="robux"]');
        let addedRobux = parseInt(robuxAddedInput.value);
        isNaN(addedRobux) && (addedRobux = 0); //Since the input can be empty, the value could be NaN after parseInt processes a blank string value
        robuxAddedInput.parentElement.classList.contains("form-has-error") && (addedRobux = 0); //Checks to make sure that input isn't errored

        totalValue += await utilities.getOption("Subtract Robux Fee From Value") ? addedRobuxAfterFee : addedRobux;
        const totalTextDiv = offer.querySelector('.robux-line:not([ng-show="offer.robux && offer.robux > 0"])').querySelector(".robux-line-amount"); //queries are to make sure we don't get the robux added element

        setTotalTextDivValue(totalTextDiv, totalValue);
    }
    updateTradeWinPercent();
    utilities.checkRoGoldInterference();
}

let loadedTrades = [];
let tradeListCursor;
let tradeListLoadValuesDebounce = true;
window.onpageshow = function (event) { //this is to handle the case where the user clicks the browser back button; this can cause problems for Trade List Values because the page doesn't refresh
    if (event.persisted) {
        window.location.reload();
    }
};
async function tradeListLoadValues() {
    if (tradeListLoadValuesDebounce) {
        tradeListLoadValuesDebounce = false;
        console.log('Loading trade list values...');
        chrome.runtime.sendMessage("getTradeListData", async function (tradeListData) {
            const tradeListScrollContainer = document.getElementById("trade-row-scroll-container");
            const tradeListContainer = tradeListScrollContainer.querySelector(".simplebar-content");
            let tradeRowDetails = tradeListContainer.querySelectorAll(".trade-row-details");
            const tradeListValuesBoxHTML = await utilities.getExtensionElement("tradeListValuesBox");

            if (loadedTrades.length < tradeRowDetails.length) {
                const response = await fetch(`https://trades.roblox.com/v1/trades/Inbound?sortOrder=Asc&limit=10${tradeListCursor ? ("&cursor=" + tradeListCursor) : ""}`, {
                    method: "GET",
                    'credentials': 'include'
                });
                if (response.status === 200) {
                    const loadedTradesData = await response.json();
                    tradeListCursor = loadedTradesData.nextPageCursor;
                    loadedTrades = loadedTrades.concat(loadedTradesData.data);
                } else {
                    tradeListLoadValuesDebounce = true;
                    setTimeout(5000, tradeDetailsLoadValues);
                    return;
                }
            }
            const subtractRobuxFeeFromValue = await utilities.getOption("Subtract Robux Fee From Value");
            for (x = 0; x < tradeRowDetails.length && x < loadedTrades.length; x++) {
                const tradeData = loadedTrades[x];
                const row = tradeRowDetails[x];
                const extraTradeData = tradeListData.find((data) => data.id === tradeData.id)?.extraData;

                if (extraTradeData !== undefined) {
                    if (row.getElementsByClassName("tradeListValuesBox")[0] === undefined) {
                        row.insertAdjacentHTML("beforeend", tradeListValuesBoxHTML);
                    }
                    const totals = utilities.calculateTotalsFromExtraData(extraTradeData, utilities.getRolimonsData(), subtractRobuxFeeFromValue);
                    row.querySelector(".amount-1").innerText = utilities.commafy(totals[0]);
                    row.querySelector(".amount-2").innerText = utilities.commafy(totals[1]);
                    if (utilities.getColorMode() === "light") {
                        row.getElementsByClassName("tradeListValuesBox")[0].style.backgroundColor = "rgb(217 219 220)";
                    } else if (utilities.getColorMode() === "dark") {
                        row.getElementsByClassName("tradeListValuesBox")[0].style.backgroundColor = "rgb(52 54 56)";
                    }

                    if (totals[0] < totals[1]) {
                        //win
                        row.querySelector(".glowBar").style.backgroundColor = 'rgb(60 150 77)';
                    } else if (totals[0] > totals[1]) {
                        //loss
                        row.querySelector(".glowBar").style.backgroundColor = 'rgb(149 61 62)';
                    }
                }
            }
            tradeListLoadValuesDebounce = true;
            tradeRowDetails = tradeListContainer.querySelectorAll(".trade-row-details");
            if (loadedTrades.length < tradeRowDetails.length) {
                tradeListLoadValues(); //if there are still more trades then we will keep loading
            }
        });
    }
}

async function updateFlags() { //will also remove flags if not enabled
    console.log('Updating flags...');
    const proofBasedFlagging = await utilities.getOption("Flag Proof Based");
    const rareFlagging = await utilities.getOption("Flag Rare");
    const projectedFlagging = await utilities.getOption("Flag Projecteds");

    function flagItem(item) {
        //create value spans
        const textDiv = item.querySelector('.item-card-price');
            const itemLink =  textDiv.parentElement.parentElement; //.getElementsByTagName("a")[0];
            const itemType = utilities.getItemTypeFromPath(itemLink.pathname);
            const itemId = utilities.getItemIdFromPath(itemLink.pathname);

        if (item.getElementsByClassName("flagBox")[0] === undefined) {
            const itemCardLink = item.querySelector(".item-card-link");
            itemCardLink.style.position = "relative";
            utilities.createFlagBox(itemCardLink);
        }
        const flagBox = item.getElementsByClassName("flagBox")[0];
        flagBox.replaceChildren();
        proofBasedFlagging && rolimonsItemData?.[10] === 1 && (utilities.addFlag(flagBox, "proofBased"));
        rareFlagging && rolimonsItemData?.[8] === 1 && (utilities.addFlag(flagBox, "rare"));
        projectedFlagging && rolimonsItemData?.[7] === 1 && (utilities.addFlag(flagBox, "projected"));
        for (hlist of document.getElementsByClassName("hlist")) {
            hlist.style.cssText += ';overflow:visible !important;';
        }
    }
    if (utilities.getPageType() === "details") {
        const offersContainer = await utilities.waitForElm('.trades-container [trades] [ng-if="data.trade"] .col-xs-12');
        if (offersContainer) {
            await utilities.waitForElm(".trade-list-detail-offer");
            const offers = offersContainer.getElementsByClassName("trade-list-detail-offer");
            for (offer of offers) {
                await utilities.waitForElm(".item-card-container");
                const items = offer.querySelectorAll(".item-card-container");
                for (item of items) {
                    flagItem(item);
                }
            }
        }
    }
    if (utilities.getPageType() === "counter") {
        const inventoryPanelHolder = await utilities.waitForElm(".inventory-panel-holder");
        const inventories = inventoryPanelHolder.getElementsByClassName("hlist item-cards item-cards-stackable");

        for (inventory of inventories) {
            await utilities.waitForElm(".item-card-container");
            const items = inventory.querySelectorAll(".item-card-container");
            for (item of items) {
                flagItem(item);
            }
        }
    }
}

let lastUserId;
let currentUserId;
async function updateLinks() {
    console.log('Updating links...');
    const assetLinksEnabled = await utilities.getOption("Asset Links");
    const copySpecificLinksEnabled = await utilities.getOption("Copy Specific Links");
    const userProfileLinksEnabled = await utilities.getOption("User Profile Links");

    const textDivs = document.getElementsByClassName("item-card-price");
    for (textDiv of textDivs) {
        for (oldLink of textDiv.querySelectorAll('.icon-link')) oldLink.parentElement.remove(); //remove old

        if (assetLinksEnabled) {
            const pathname = utilities.removeTwoLetterPath( textDiv.parentElement.parentElement);
            const itemId = parseInt(pathname.substring(utilities.nthIndex(pathname, "/", 2) + 1, utilities.nthIndex(pathname, "/", 3)));

            let link = document.createElement("a");
            link.href = `https://www.rolimons.com/item/${itemId}`;
            link.target = "_blank";
            link.style.display = "inline-block";
            link.style.paddingLeft = "2px";
            link.setAttribute("data-tooltip", "Quick link to this item's page on rolimons.com");
            link.setAttribute("data-tooltip-location", "top");
            let linkSpan = document.createElement("span");
            const assetName = utilities.getColorMode() === "dark" ? "rolimonsLink.svg" : "rolimonsLinkDark.svg";
            linkSpan.style.backgroundImage = `url(${utilities.getURL(`assets/${assetName}`)})`;
            linkSpan.className = "icon icon-link";
            linkSpan.style.display = "inline-block";
            linkSpan.style.verticalAlign = "bottom";
            linkSpan.style.backgroundSize = "cover";
            linkSpan.style.width = "18px";
            linkSpan.style.height = "18px";
            linkSpan.style.cursor = "pointer";
            linkSpan.style.transition = "filter 0.2s";
            linkSpan.style.backgroundColor = "transparent";
            linkSpan.onmouseover = () => { linkSpan.style.filter = "brightness(50%)" };
            linkSpan.onmouseout = () => { linkSpan.style.filter = "" };
            link.appendChild(linkSpan);
            textDiv.appendChild(link);
            textDiv.style.overflow = "visible";
        } else {
            stripAssetLinks();
        }

        if (copySpecificLinksEnabled) {
            const copyId = parseInt(textDiv.parentElement.parentElement.getAttribute("data-userassetid"));
            const iconContainer = textDiv.parentElement.parentElement.querySelector('.limited-icon-container:not(.infocardbutton)');
            iconContainer.style.cursor = "pointer";
            iconContainer.style.display = "flex";
            iconContainer.style.alignItems = "center";
            iconContainer.onclick = () => {
                window.open(`https://www.rolimons.com/uaid/${copyId}`, '_blank').focus();
            }
            iconContainer.setAttribute("data-tooltip", "Quick link to this specific copy's page on rolimons.com");
            iconContainer.setAttribute("data-tooltip-location", "bottom");
        } else {
            stripCopySpecificLinks();
        }
        if (userProfileLinksEnabled && utilities.getPageType() === "details") {
            const pathname = utilities.removeTwoLetterPath(document.querySelector(".trade-row.selected").querySelector(".avatar-card-link").pathname);
            const userId = parseInt(pathname.substring(utilities.nthIndex(pathname, "/", 2) + 1, utilities.nthIndex(pathname, "/", 3)));
            lastUserId = userId;
            const tradesListController = document.querySelector('[ng-controller="tradesListController"]');
            const tradesHeader = tradesListController.querySelector(".trades-header-nowrap");

            const pairedName = tradesHeader.querySelector(".paired-name");
            const charCount = pairedName.innerText.length;
            pairedName.style.position = "relative";
            for (oldLink of pairedName.querySelectorAll('.icon-link')) oldLink.parentElement.remove(); //remove old

            let link = document.createElement("a");
            link.href = `https://www.rolimons.com/player/${userId}`;
            link.target = "_blank";
            link.style.display = "inline-block";
            console.info(charCount)
            if (charCount > 35){
                link.style.display = "block";
            }
            link.style.paddingLeft = "4px";
            link.setAttribute("data-tooltip", "Quick link to this user's profile page on rolimons.com");
            link.setAttribute("data-tooltip-location", "left");
            let linkSpan = document.createElement("span");
            const assetName = utilities.getColorMode() === "dark" ? "rolimonsLink.svg" : "rolimonsLinkDark.svg";
            linkSpan.style.backgroundImage = `url(${utilities.getURL(`assets/${assetName}`)})`;
            linkSpan.style.display = "inline-block";
            linkSpan.style.verticalAlign = "bottom";
            linkSpan.style.backgroundSize = "cover";
            linkSpan.style.width = "28px";
            linkSpan.style.height = "28px";
            linkSpan.style.cursor = "pointer";
            linkSpan.style.transition = "filter 0.2s";
            link.style.backgroundColor = "transparent";
            linkSpan.className = "icon icon-link user-profile-link";
            linkSpan.onmouseover = () => { linkSpan.style.filter = "brightness(50%)" };
            linkSpan.onmouseout = () => { linkSpan.style.filter = "" };

            link.appendChild(linkSpan);
            pairedName.appendChild(link);

            function checkVisible(elm) {
                var rect = elm.getBoundingClientRect();
                var viewHeight = Math.max(document.documentElement.clientWidth, window.innerWidth);
                return !(rect.left < 0 || rect.right - viewHeight >= 0);
            }
            if (!checkVisible(document.querySelector(".user-profile-link"))) {
                document.querySelector(".user-profile-link").parentElement.style.display = "block";
            }
        } else {
            stripUserProfileLinks();
        }
    }
}

async function updateTradeWinPercent() { //this function additionally handles Absolute Trade Win
    console.log("Updating trade win percent...")
    document.getElementById("tradeWinPercentBox")?.remove();
    const tradeWinPercentEnabled = await utilities.getOption("Trade Win Percent");
    const absoluteTradeWinEnabled = await utilities.getOption("Absolute Trade Win");
    if ((tradeWinPercentEnabled || absoluteTradeWinEnabled) && await utilities.getOption("Trade Values") && document.getElementsByClassName("valueSpan text-robux-lg")[0] !== undefined) {
        document.getElementById("tradeWinPercentBox")?.remove();
        if (utilities.getPageType() === "details") {
            await utilities.waitForElm(".trade-list-detail-offer");
            const tradesListDetail = document.getElementsByClassName("trade-list-detail-offer")[1]; //get second
            const divider = await utilities.waitForElm(".rbx-divider", tradesListDetail);
            divider.style.position = "relative";
            divider.style.overflow = "visible";
            const tradeWinPercentBox = document.createElement("div");
            tradeWinPercentBox.id = "tradeWinPercentBox";
            tradeWinPercentBox.style.height = "30px";
            tradeWinPercentBox.style.backgroundColor = "#4f5152";
            tradeWinPercentBox.style.borderRadius = "7px";
            tradeWinPercentBox.style.position = "absolute";
            tradeWinPercentBox.style.left = "50%";
            tradeWinPercentBox.style.top = "50%";
            tradeWinPercentBox.style.transform = "translate(-50%, -50%)";
            tradeWinPercentBox.style.display = "flex";
            tradeWinPercentBox.style.alignItems = "center";
            tradeWinPercentBox.style.padding = "5px";
            const tradeWinPercentText = document.createElement("span");

            divider.appendChild(tradeWinPercentBox);
            tradeWinPercentBox.appendChild(tradeWinPercentText);
        }
        if (utilities.getPageType() === "counter") {
            //for the counter there is no divider element, but rather the divider line is just some border on the tradeInventoryPanel
            await utilities.waitForElm(".trade-inventory-panel");
            const tradeInventoryPanel = document.getElementsByClassName("trade-inventory-panel")[1]; //get second

            const tradeWinPercentBox = document.createElement("div");
            tradeWinPercentBox.id = "tradeWinPercentBox";
            tradeWinPercentBox.style.height = "30px";
            tradeWinPercentBox.style.backgroundColor = "#4f5152";
            tradeWinPercentBox.style.borderRadius = "7px";
            tradeWinPercentBox.style.position = "absolute";
            tradeWinPercentBox.style.left = "50%";
            tradeWinPercentBox.style.top = "0";
            tradeWinPercentBox.style.transform = "translate(-50%, -50%)";
            tradeWinPercentBox.style.display = "flex";
            tradeWinPercentBox.style.alignItems = "center";
            tradeWinPercentBox.style.padding = "5px";
            const tradeWinPercentText = document.createElement("span");
            tradeInventoryPanel.appendChild(tradeWinPercentBox);
            tradeWinPercentBox.appendChild(tradeWinPercentText);
        }
        const totalElements = document.getElementsByClassName("valueSpan text-robux-lg");
        let string = "";
        const give = parseInt(totalElements[totalElements.length - 1 - 1].innerText.replaceAll(',', '')); //we want the 1st element if there are 2 and the 3rd if there are 4
        const receive = parseInt(totalElements[totalElements.length - 1].innerText.replaceAll(',', ''));//we want the 2nd element if there are 2 and the 4th if there are 4
        const absoluteWin = utilities.commafy((receive - give));
        let percent = Math.round((receive / give - 1) * 100);
        if (isNaN(percent)) {
            percent = "Win/Loss";
        }
        let tooltipString;
        if (tradeWinPercentEnabled) {
            string += (percent === 0 ? "0%" : `${percent > 0 ? "+" : ""}${percent}%`);
            tooltipString = "The percentage you are winning by in value";
        }
        if (absoluteTradeWinEnabled) {
            string += (" " + (receive - give > 0 ? "+" : "") + absoluteWin);
            tooltipString = "The absolute amount you are winning by in value";
        }
        if (tradeWinPercentEnabled && absoluteTradeWinEnabled) {
            tooltipString = "The percentage you are winning by in value, followed by the absolute amount you are winning by in value";
        }
        const tradeWinPercentBox = document.getElementById("tradeWinPercentBox");
        tradeWinPercentBox.getElementsByTagName("span")[0].innerText = string;
        tradeWinPercentBox.setAttribute("data-tooltip", tooltipString);
        tradeWinPercentBox.setAttribute("data-tooltip-location", "top");
        tradeWinPercentBox.style.cursor = "help";

        if (receive - give > 0) {
            //win
            tradeWinPercentBox.style.backgroundColor = 'rgb(60 150 77)';
        }
        if (receive - give < 0) {
            //loss
            tradeWinPercentBox.style.backgroundColor = 'rgb(149 61 62)';
        }
    }
}

async function updateSendButton() {
    console.log("Updating send button...")
    document.querySelector(".sendButton")?.remove();
    if (await utilities.getOption("Send Button")) {
        document.querySelector(".sendButton")?.remove();
        const button = document.createElement("button");
        button.type = "button";
        button.className = "btn-control-md ng-binding sendButton";
        button.innerText = "Send";

        const tradeButtons = await utilities.waitForElm(".trade-buttons");
        tradeButtons.style.padding = "5px";
        const counterButton = tradeButtons.querySelector('[ng-click="counterTrade(data.trade)"]');
        counterButton.parentNode.insertBefore(button, counterButton.nextSibling);

        button.setAttribute("data-tooltip", "Send a brand new trade to this user");
        button.setAttribute("data-tooltip-location", "top");

        button.onclick = () => {
            const pathname = utilities.removeTwoLetterPath((document.querySelector(".trade-row.selected").querySelector(".avatar-card-link").pathname);
            const userId = parseInt(pathname.substring(utilities.nthIndex(pathname, "/", 2) + 1, utilities.nthIndex(pathname, "/", 3)));
            window.location.href = `https://www.roblox.com/users/${userId}/trade`;
        }

        for (element of document.querySelectorAll(".btn-control-md, .btn-cta-md")) {
            element.style.marginBottom = "5px";
        }
    }
}

async function tradeListRefresh() {
    loadedTrades = [];
    tradeListCursor = undefined;
    debounce = true;
}
function stripValues() {
    //removes all values from page
    for (element of document.querySelectorAll(".valueSpan")) {
        element.parentElement.getElementsByTagName("br")[0]?.remove();
        element.parentElement.getElementsByClassName("icon-rolimons")[0]?.remove();
        element.remove();
    }
    document.getElementById("tradeWinPercentBox")?.remove();
}
function stripTradeListValues() {
    //removes all trade list values from page
    for (element of document.querySelectorAll(".tradeListValuesBox")) {
        element.remove();
    }
}
function stripAssetLinks() {
    for (element of document.querySelectorAll(".icon-link")) {
        element.parentElement.remove(); //parentElement is the encapsulating <a> tag
    }
}

function stripCopySpecificLinks() {
    for (element of document.querySelectorAll(".limited-icon-container")) {
        element.onclick = '';
        element.removeAttribute("data-tooltip");
        element.removeAttribute("data-tooltip-location");
        element.style.cursor = "auto";
    }
}
function stripUserProfileLinks() {
    for (element of document.querySelectorAll(".user-profile-link")) {
        element.parentElement.remove();
    }
}
function start() {
    utilities.detectLoads(tradeDetailsLoadValues, counterLoadValues, tradeListLoadValues, tradeListRefresh, updateFlags, updateLinks, updateSendButton);

    chrome.runtime.onMessage.addListener(
        async function (request, sender, sendResponse) {
            if (request === "updateValues") {
                if (await utilities.getOption("Trade Values")) {
                    utilities.getPageType() === "details" && tradeDetailsLoadValues();
                    utilities.getPageType() === "counter" && counterLoadValues();
                    return;
                } else {
                    stripValues();
                    return;
                }
            }
            if (request === "updateTradeListValues") {
                if (await utilities.getOption("Trade List Values")) {
                    const counterButton = document.querySelector('[ng-click="counterTrade(data.trade)"]'); //if counter button is visible then we are on inbounds
                    if (counterButton && !counterButton.classList.contains("ng-hide")) {
                        tradeListLoadValues();
                    }
                    return;
                } else {
                    stripTradeListValues();
                    return;
                }
            }
            if (request === "updateFlags") {
                updateFlags();
            }
            if (request === "updateLinks") {
                updateLinks();
            }
            if (request === "updateTradeWinPercent") {
                updateTradeWinPercent();
            }
            if (request === "updateSendButton") {
                updateSendButton();
            }
            if (request === "updateTradeItemSearch") {
                updateTradeItemSearch();
            }
        }
    );
}