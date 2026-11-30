import emailjs from "@emailjs/browser";

export const sendOrderEmail = async (order, selectedOrder) => {
  try {
    console.log("ORDER BEING SENT:", order);
    console.log("ORDER BEING SENT:", selectedOrder);

    const productsHtml = (selectedOrder.products || [])
      .map(
        (p) => `
        <tr>
          <td style="padding:12px;border-bottom:1px solid #ddd;">${p.title || p.productId}</td>
          <td style="padding:12px;border-bottom:1px solid #ddd;">${p.quantity || 1}</td>
          <td style="padding:12px;border-bottom:1px solid #ddd;text-align:right;">
            Rs ${(p.price * (p.quantity || 1)).toFixed(2)}
          </td>
        </tr>`,
      )
      .join("");

    const templateParams = {
      to_email: order.email,
      customer_name: order.customerName || "Customer",
      order_id: selectedOrder.count_id,
      phone: order.phone || "N/A",
      city: order.city || "N/A",
      total_price: order.totalAmount || 0,
      products: productsHtml,
      design_instruction: selectedOrder.designInstruction || "None",
    };

    console.log("TEMPLATE PARAMS:", templateParams);

    const res = await emailjs.send(
      import.meta.env.VITE_EMAILJS_SERVICE_ID,
      import.meta.env.VITE_EMAILJS_TEMPLATE_ID,
      templateParams,
      import.meta.env.VITE_EMAILJS_PUBLIC_KEY,
    );

    // console.log("EMAILJS RESPONSE:", res);
    // alert("EMAIL SENT");
  } catch (err) {
    console.error("FULL ERROR:", err);
    // alert("EMAIL FAILED — CHECK CONSOLE (F12)");
  }
};
