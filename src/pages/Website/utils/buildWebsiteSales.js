import { calculateSalesValues } from "../../sales/AddSales/utils/calculateSalesValues";
import { PRODUCTS } from "../../sales/Constants";

const norm = (s) => String(s ?? "").trim().toLowerCase();
// Firestore refuses fields whose value is undefined (for example a customer with no email)
const dropUndefined = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined));

/**
 * One sale per product line of a website order (same website order id, line 1, 2, 3 ...).
 * - line 1 is what is on the screen (the staff may have changed price, fees, status);
 * - every other line takes the customer, date and status from line 1, its own product, quantity and price from the order,
 *   and NO handling/shipping/payment fee or tax (those belong to the parcel once, on line 1).
 * Returns { lines, problems }. A product title that is not one of the known products is a problem (the sale would get cost 0).
 */
export function buildWebsiteSales({ first, order, costingConfig }) {
  const products = Array.isArray(order?.products) && order.products.length ? order.products : [];
  const websiteOrderid = first.websiteOrderid || order?.id;
  const total = Math.max(products.length, 1);
  const lines = [{ ...first, websiteOrderid, websiteLine: 1, websiteLines: total }];
  const problems = [];

  products.slice(1).forEach((p, i) => {
    const productType = PRODUCTS.find((k) => norm(k) === norm(p.title));
    if (!productType) { problems.push(`"${p.title}" is not a known product, so its sale can't be created.`); return; }
    const base = {
      platform: "website",
      date: first.date,
      customerName: first.customerName, phone: first.phone, city: first.city, email: first.email,
      orderStatus: first.orderStatus, paymentStatus: first.paymentStatus,
      websiteOrderid, websiteLine: i + 2, websiteLines: total,
      productType,
      quantity: Number(p.quantity) || 1,
      salesPrice: Number(p.price) || 0,
      handleFee: 0, freeShipping: 0, paymentFee: 0, tax: 0, additionalCost: 0,
    };
    const computed = calculateSalesValues({
      quantity: base.quantity, salesPrice: base.salesPrice, productType, platform: "website", date: base.date,
      handleFee: 0, freeShipping: 0, paymentFee: 0, tax: 0, additionalCost: 0, costingConfig, userDesignCost: 0, isSelf: false,
    });
    lines.push(dropUndefined({ ...base, ...computed }));
  });

  return { lines, problems };
}
