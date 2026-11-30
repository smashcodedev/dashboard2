// import { getCostingByDate } from "./getCostingByDate";

// export const getProductCost = ({ date, productType }) => {
//   if (!date || !productType) return 0;

//   // ✅ ensure Date object
//   const orderDate = date instanceof Date ? date : new Date(date);
//   if (isNaN(orderDate.getTime())) return 0;

//   const costing = getCostingByDate(orderDate);

//   // ✅ trim & normalize productType string
//   const key = productType?.toString().trim();
//   return costing?.products?.[key] || 0;
// };


import { getCostingByDate } from "./getCostingByDate";

export const getProductCost = ({ date, productType }) => {
  const costing = getCostingByDate(date);
  return Number(costing?.products?.[productType] || 0);
};
