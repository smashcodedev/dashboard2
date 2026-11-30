//fro debugging use these consoles

// console.log(Sales)
// console.log(Sales.filter((sale) => sale.productType === "Simple Mug"));

// console.log("Summary by status:", () => summaryByStatus(Sales));
// console.log("Total summary:", totalOrders);

//   const summaryByStatusFilter = filteredSales.reduce((acc, sale) => {
//     const status = sale.orderStatus || "Unknown";

//     if (!acc[status]) {
//       acc[status] = {
//         orders: 0, // count of orders
//         quantity: 0, // total quantity
//         totalAmount: 0, // sum of totalAmount
//         uids: [], // store uids of orders
//       };
//     }

//     acc[status].orders += 1;
//     acc[status].quantity += sale.quantity || 1;
//     acc[status].totalAmount += sale.totalAmount || 0;

//     // Only store uid if it's unknown status
//     if (status === "Unknown" && sale.id) {
//       acc[status].uids.push(sale.id);
//     }

//     return acc;
//   }, {});
