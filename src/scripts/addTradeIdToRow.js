(() => {
  // React keeps the copy ID on the item, not on the catalog link.
  function propsFor(element, key) {
    const keyName = Object.keys(element).find((name) => name.startsWith("__reactFiber$"));
    let fiber = element[keyName];
    for (let i = 0; fiber && i < 16; i++, fiber = fiber.return) {
      const props = fiber.memoizedProps;
      if (props?.[key]) return props[key];
    }
  }

  document.addEventListener("rovalk:trade-data", () => {
    for (const row of document.querySelectorAll(".trade-row")) {
      const id = propsFor(row, "trade")?.id;
      if (id) row.setAttribute("rolimonsTradeId", id);
      else row.removeAttribute("rolimonsTradeId");
    }
    for (const card of document.querySelectorAll(".item-card-container")) {
      const item = propsFor(card, "item");
      const id = item?.collectibleItemInstanceId;
      if (id) card.dataset.rovalkCopy = id;
      else delete card.dataset.rovalkCopy;
      const offer = card.closest(".trade-list-detail-offer");
      const gross = offer && propsFor(card, "offer")?.robux;
      if (offer && Number.isInteger(gross)) offer.dataset.rovalkGross = gross;
    }
  });
})();
