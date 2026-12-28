// Sub-inventory "Used / Left": each order uses a fixed amount of an item.
export const calculateInventoryUsage = (inventoryItem, sales) => {
  const unitsPurchased = Number(inventoryItem.unitsPurchased || 0);
  const perOrder = Number(inventoryItem.perOrder || 0);
  const totalOrders = sales.length;

  if (!unitsPurchased || !perOrder) {
    return {
      used: 0,
      left: unitsPurchased,
      maxOrders: 0,
    };
  }

  const used = totalOrders * perOrder;
  const left = Math.max(unitsPurchased - used, 0);
  const maxOrders = Math.floor(unitsPurchased / perOrder);

  return { used, left, maxOrders };
};
