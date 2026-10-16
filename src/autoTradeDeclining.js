import * as utilities from "./utilities.js";

async function getTrades(trades, cursor, decliningData) { //gets trades in descending order
    !trades && (trades = []);

    console.info(cursor)
    let response = {};
    try {
        let type;
        if (decliningData) {
            decliningData.target === "Inbounds" && (type = "Inbound");
            decliningData.target === "Outbounds" && (type = "Outbound");
            response = await fetch(`https://trades.roblox.com/v1/trades/${type}?sortOrder=Asc&limit=100${cursor ? ("&cursor=" + cursor) : ""}`);
        } else {
            response.status = "failed";
        }
    } catch (e) {
        response.status = "failed";
    }

    if (response.status === 200) {
        const tradesData = await response.json();

        function containsTrade(testTrade) {
            for (trade of trades) {
                console.info(trade.id === testTrade.id)
                if (trade.id === testTrade.id) {
                    return false;
                }
            }
            return true;
        }
        trades = (tradesData.data.filter(containsTrade)).concat(trades); //concats more trades but filters out ones that already exist in the trades array
        console.info(trades)
        return { rateLimited: false, trades: trades, cursor: tradesData.nextPageCursor };
    } else {
        console.info('rate limited')
        return { rateLimited: true, trades: trades, cursor: cursor };
    }
}

const tradeNumberPerPeriod = 12;
async function tryDeclineTrade(num, subtractRobuxFeeFromValue, rolimonsData, decliningData, declinedNum, trades, fetchedNum) {
    if (!declinedNum) {
        declinedNum = 0;
    }
    if (!fetchedNum) {
        fetchedNum = 0;
    }
    if (!trades) {
        trades = await utilities.getOption("tradesDeclining");
    }
    let cachedTrades = await utilities.getOption("trades");
    const tradeData = trades.find((tradeData) => tradeData.checked === undefined); //get first trade that hasn't been checked yet
    console.log(tradeData)
    if (tradeData !== undefined) {
        const cachedData = cachedTrades.find((cachedTradeData) => cachedTradeData.id === tradeData.id);
        let extraTradeData;
        if (cachedData !== undefined && cachedData.extraData !== undefined) {
            console.info('using cache');
            extraTradeData = cachedData.extraData;
        } else {
            console.info('fetching');
            fetchedNum++;
            let response = {};
            try {
                response = await fetch(`https://trades.roblox.com/v2/trades/${tradeData.id}`);
            } catch (e) {
                response.status = "failed";
            }
            if (response.status === 200) {
                extraTradeData = await response.json();
            }
        }
        if (extraTradeData) {
            const totals = utilities.calculateTotalsFromExtraData(extraTradeData, rolimonsData, subtractRobuxFeeFromValue);
            let shouldDecline = false;
            if (decliningData.declineAll) {
                shouldDecline = true;
            } else {
                const percent = Math.round((totals[1] / totals[0] - 1) * 100) / 100;
                if (percent < decliningData.minimumWinPercent) {
                    shouldDecline = true;
                }
            }

            if (shouldDecline) {
                console.log('declining ' + tradeData.id);
                declinedNum++;
                let token = await utilities.getOption("token");
                let resp = await fetch(`https://trades.roblox.com/v1/trades/${tradeData.id}/decline`, {
                    method: "POST",
                    headers: {
                        "X-CSRF-TOKEN": token
                    }
                });
                if (resp.status === 403) {
                    token = await utilities.retrieveCSRFToken();
                    await utilities.setOption("token", token);
                    resp = await fetch(`https://trades.roblox.com/v1/trades/${tradeData.id}/decline`, {
                        method: "POST",
                        headers: {
                            "X-CSRF-TOKEN": token
                        }
                    });
                    if (resp.status === 200) {
                        tradeData.checked = true;
                        num++;
                    }
                } else if (resp.status === 200) {
                    tradeData.checked = true;
                    num++;
                }
            } else {
                tradeData.checked = true;
                num++;
            }
        }

        if (fetchedNum < tradeNumberPerPeriod - 1) {
            await tryDeclineTrade(num, subtractRobuxFeeFromValue, rolimonsData, decliningData, declinedNum, trades, fetchedNum);
        } else {
            await utilities.setOption("tradesCheckedCount", ((await utilities.getOption("tradesCheckedCount")) || 0) + num);
            await utilities.setOption("tradesDeclinedCount", ((await utilities.getOption("tradesDeclinedCount")) || 0) + declinedNum);
            await utilities.setOption("tradesDeclining", trades);
            //done with current checking

            chrome.runtime.sendMessage("updatePopup", () => {
                chrome.runtime.lastError; //suppress error if tab does not have injected content script
            });
        }
    } else {
        //we are done
        await utilities.setOption("tradesDeclining", trades);

        if (await utilities.getOption("decliningTrades")) {
            const tradesCheckedCount = ((await utilities.getOption("tradesCheckedCount")) || 0) + num;
            const tradesDeclinedCount = ((await utilities.getOption("tradesDeclinedCount")) || 0) + declinedNum;
            await utilities.setOption("tradesCheckedCount", tradesCheckedCount);
            await utilities.setOption("tradesDeclinedCount", tradesDeclinedCount);
            console.log('done declining');
            await utilities.setOption("decliningTrades", false);
            await utilities.setOption("decliningTradesInitialized", false);
            chrome.runtime.sendMessage("updatePopup");

            if (decliningData.notifyOnFinished) {
                chrome.notifications.create(String(Date.now()), { //Date.now() is the id
                    type: 'basic',
                    iconUrl: chrome.runtime.getURL("/assets/logo128.png"),
                    title: 'Auto Trade Decliner has finished',
                    message: `${utilities.commafy(tradesCheckedCount)} ${tradesCheckedCount === 1 ? "trade" : "trades"} scanned and ${utilities.commafy(tradesDeclinedCount)} ${tradesDeclinedCount === 1 ? "trade" : "trades"} declined`,
                    priority: 2
                });
            }
        }
        return;
    }
}


async function start() {
    let lastAlarm = await utilities.getOption("lastAlarm");
    lastAlarm === undefined && (lastAlarm = 0);
    await utilities.setOption("lastAlarm", Date.now());
    let decliningTradesInitialized = await utilities.getOption("decliningTradesInitialized");

    let requestFailureAtStart = false;
    if (decliningTradesInitialized === false) {
        await refresh();
        let cursor = await utilities.getOption("tradesInitializedCursorDeclining");
        let trades = await utilities.getOption("tradesDeclining");
        const decliningData = await utilities.getOption("decliningData");
        let rateLimited;
        do {
            const resp = await getTrades(trades, cursor, decliningData);
            rateLimited = resp.rateLimited;
            console.info(rateLimited);

            trades = resp.trades;
            cursor = resp.cursor;
            console.info(trades);

            if (rateLimited && cursor === null) { //if rate limited on the first try
                requestFailureAtStart = true;
            }

        } while (rateLimited === false && cursor !== null);
        await new Promise((resolve) => {
            chrome.storage.local.set({ tradesDeclining: trades, tradesInitializedCursorDeclining: cursor, decliningTradesInitialized: true }, function () {
                if (chrome.runtime.lastError) {
                    console.info(chrome.runtime.lastError);
                }
                resolve();
            });
        });
        if (cursor === null) {
            decliningTradesInitialized = true;
        }
    }

    if (decliningTradesInitialized === true) { //if all trades have been fetched
        const subtractRobuxFeeFromValue = await utilities.getOption("Subtract Robux Fee From Value");
        chrome.storage.local.get(['data', 'decliningData'], async function (result) {
            if (result.data === undefined) { //if data hasn't yet been initialized
                responseData = await utilities.getData();
                chrome.storage.local.set({ data: responseData, lastRequestForData: Date.now() });
                result.data = responseData;
            }
            if (result.data !== undefined && result.decliningData !== undefined) {
                await tryDeclineTrade(0, subtractRobuxFeeFromValue, result.data, result.decliningData);
            }

            if (requestFailureAtStart && result.decliningData.notifyOnFinished) {
                chrome.notifications.create(String(Date.now()), { //Date.now() is the id
                    type: 'basic',
                    iconUrl: chrome.runtime.getURL("/assets/logo128.png"),
                    title: 'Auto Trade Decliner initial request failure',
                    message: "Check your internet connection",
                    priority: 2
                });
            }
        });
    }
}

async function refresh() {
    return new Promise((resolve) => {
        chrome.storage.local.set({ tradesDeclining: [], tradesCheckedCount: 0, tradesDeclinedCount: 0, tradesInitializedCursorDeclining: null }, function () {
            resolve();
        });
    });
}

chrome.runtime.onMessage.addListener(
    function (request, sender, sendResponse) {
        if (request === "getTradesRemaining") {
            (async () => {
                const tradesCheckedCount = await utilities.getOption("tradesCheckedCount") || 0;
                let type;
                const decliningData = await utilities.getOption("decliningData");
                if (decliningData) {
                    decliningData.target === "Inbounds" && (type = "Inbound");
                    decliningData.target === "Outbounds" && (type = "Outbound");
                    const resp = await fetch(`https://trades.roblox.com/v1/trades/${type}/count`);
                    if (resp.status === 200) {
                        const jsonData = await resp.json();
                        sendResponse(jsonData.count - tradesCheckedCount);
                    }
                }
            })();
            return true;
        }
    }
);

export default { start };