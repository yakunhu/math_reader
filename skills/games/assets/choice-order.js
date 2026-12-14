function choicesInSavedOrder(choices, order) {
  if (!Array.isArray(order) || order.length !== choices.length || new Set(order).size !== choices.length) return choices;
  const byId = new Map(choices.map(choice => [String(choice.value), choice]));
  return order.every(id => byId.has(id)) ? order.map(id => byId.get(id)) : choices;
}

function shuffleChoiceIds(choices, random = Math.random) {
  const previous = choices.map(choice => String(choice.value));
  const order = previous.slice();
  for (let index = order.length - 1; index > 0; index--) {
    const other = Math.floor(random() * (index + 1));
    [order[index], order[other]] = [order[other], order[index]];
  }
  if (order.length > 1 && order.every((id, index) => id === previous[index])) {
    [order[0], order[1]] = [order[1], order[0]];
  }
  return order;
}
