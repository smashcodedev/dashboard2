import { Timestamp } from "firebase/firestore";

export const prepareWebsiteOrderForSales = (order) => {
  const firstProduct = order?.products?.[0] || {};
  const now = Timestamp.now();

  const price = Number(order?.totalPrice || 0);

  return {
    // core sale info
    platform: "website",
    productType: firstProduct.title || "",
    quantity: 1,
    salesPrice: price,

    // customer
    customerName: order?.username || "Website Customer",
    email: order?.email || "",
    phone: order?.phone || "",
    city: order?.city || "",
    address: order?.address || "",

    // ids
    orderId: order?.id,
    trackingId: order?.id,

    // status
    orderStatus: "order-confirm",
    paymentStatus: "Pending",

    // accounting defaults
    additionalCost: 0,
    additionalCostDesc: "",
    darazCommission: 0,
    freeShipping: 0,
    handleFee: 0,
    paymentFee: 0,
    tax: 0,
    designCost: 0,

    // calculated placeholders (your hook recalculates later anyway)
    totalAmount: price,
    paymentToReceive: price,
    productCost: 0,
    netProfit: 0,

    // timestamps
    date: now,
    createdAt: now,

    // staff
    saleman: "",
  };
};
