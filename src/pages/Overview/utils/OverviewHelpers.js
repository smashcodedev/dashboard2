  export const summaryByStatus = (Sales) => Sales.reduce((acc, sale) => {
    const status = sale.orderStatus || "Unknown";

    if (!acc[status]) {
      acc[status] = {
        orders: 0, // count of orders
        quantity: 0, // total quantity
        totalAmount: 0, // sum of totalAmount
        uids: [], // store uids of orders
      };
    }

    acc[status].orders += 1;
    acc[status].quantity += sale.quantity || 1;
    acc[status].totalAmount += sale.totalAmount || 0;

    // Only store uid if it's unknown status
    if (status === "Unknown" && sale.id) {
      acc[status].uids.push(sale.id);
    }

    return acc;
  }, {});

  // Optional: total summary for all orders
  export const totalOrders = Object.values(summaryByStatus).reduce(
    (acc, s) => {
      acc.orders += s.orders;
      acc.quantity += s.quantity;
      acc.totalAmount += s.totalAmount;
      return acc;
    },
    { orders: 0, quantity: 0, totalAmount: 0 },
  );