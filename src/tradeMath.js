export function afterFee(gross) {
  return Math.floor((gross * 7) / 10);
}

export function postTaxValue({ value, gross, net = afterFee(gross) }) {
  return value - gross + net;
}

export function totals(items, robux) {
  return items.reduce(
    (sum, item) => ({
      rap: sum.rap + item.rap,
      value: sum.value + item.value,
    }),
    { rap: robux, value: robux },
  );
}

export function difference(give, receive) {
  const change = receive - give;
  return [give ? Math.round((change / give) * 100) : receive ? Infinity : false, change];
}
