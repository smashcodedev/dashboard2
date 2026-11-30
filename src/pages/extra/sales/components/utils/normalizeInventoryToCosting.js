// utils/normalizeInventoryToCosting.js

export const normalizeInventoryToCosting = (inventory = []) => {
  return inventory
    .filter(item => item.itemName && item.unitCost && item.date)
    .map(item => ({
      product: item.itemName,
      cost: item.unitCost,
      effectiveFrom: item.date, // firestore timestamp
    }));
};
