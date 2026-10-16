/*
This feature corrects Roblox's currently "not very good" user interface for mobile, to include the "Trade Items" button on player profile pages for mobile.
*/
import * as utilities from "../utilities";

async function updateMobileTradeItemsButton(userId) {
    const mobileTradeItemsButtonEnabled = await utilities.getOption("Mobile Trade Items Button");
    const canTradeWith = (await (await fetch(`https://trades.roblox.com/v1/users/${userId}/can-trade-with`, {credentials:"include"})).json()).canTrade;
    if (!mobileTradeItemsButtonEnabled || !canTradeWith) {
        return;
    }
    async function addTradeItemsButton() {
        const blockUserButton = await utilities.waitForElm("#profile-block-user");

        /*
        The idea with the first condition in this if statement is that if the block user button exists, then we should be able to send a trade to this person. 
        The "can-trade-with" check already should take care of this, but this is just a second check.

        The second part of the condition checks to make sure the button isn't already added to the DOM.

        Getting a reference to the blockUserButton also allows us to insert the "Trade Items" button before the block button, which is normally where it is located.
        */
        if (blockUserButton && document.getElementById("profile-trade-items") === null) {
            blockUserButton.parentElement.parentElement.insertAdjacentHTML("afterbegin",
            `<li ng-show="profileHeaderLayout.canTrade">
            <button role="button" ng-click="tradeItems()" id="profile-trade-items" ng-bind="'Action.TradeItems' | translate" class="ng-binding">Trade Items</button>
            </li>`);
        }
    }
    const popoverLink = document.getElementById("popover-link"); //this is the little button that opens up the menu that includes the "Trade Items" button.
    if (popoverLink) {
        popoverLink.onclick = () => {
            addTradeItemsButton();
        }
    }
}

export default updateMobileTradeItemsButton;