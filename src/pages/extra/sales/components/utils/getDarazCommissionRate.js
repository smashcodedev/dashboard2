// import {getCostingByDate} from "./getCostingByDate"
// export const getDarazCommissionRate = (date) => {
//   const costing = getCostingByDate(date);
//   console.log(costing)
//   if (!costing || !costing.darazCommission) return 0;

//   const rateStr = costing.darazCommission;
//   if (typeof rateStr === "string" && rateStr.includes("%")) {
//     return parseFloat(rateStr.replace("%", "")) / 100;
//   }

//   return Number(rateStr) || 0;
// };


import { getCostingByDate } from "./getCostingByDate";

export const getDarazCommissionRate = (date, costingConfig) => {
  const costing = getCostingByDate(date, costingConfig);
  if (!costing || !costing.darazCommission) return 0;

  const rateStr = costing.darazCommission;
  if (typeof rateStr === "string" && rateStr.includes("%")) {
    return parseFloat(rateStr.replace("%", "")) / 100;
  }

  return Number(rateStr) || 0;
};
