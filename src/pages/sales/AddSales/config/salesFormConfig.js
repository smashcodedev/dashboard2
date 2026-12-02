const salesFields = [
  {
    section: "Order Info",
    fields: [
      { name: "date", label: "Order Date", type: "date", required: true },
      {
        name: "platform",
        label: "Platform",
        type: "select",
        options: ["daraz", "website", "whatsapp", "self"],
        required: true,
      },
      { name: "orderId", label: "Order ID", type: "text", required: true },
      {
        name: "trackingId",
        label: "Tracking ID",
        type: "text",
        required: true,
      },
    ],
  },
  {
    section: "Customer",
    fields: [
      {
        name: "customerName",
        label: "Customer Name",
        type: "text",
        required: true,
      },
      { name: "phone", label: "Phone", type: "tel" },
      { name: "city", label: "City", type: "text" },
      { name: "email", label: "Email", type: "email" },
    ],
  },
  {
    section: "Product",
    fields: [
      {
        name: "type",
        label: "Product Category",
        type: "select",
        options: ["Mug", "Crochet"],
        required: true,
      },
      {
        name: "productType",
        label: "Product Type",
        type: "select",
        options: ["Simple Mug", "Magic Mug", "Window Mug", "Crochet shoulder bag", "Crochet ruffle bag", "Crochet mesh bag", "Crochet rose flower bag", "Crochet gajras", "Crochet keyrings"],
        required: true,
      },

      {
        name: "quantity",
        label: "Quantity",
        type: "number",
        required: true,
        defaultValue: 1,
      },
    
      {
        name: "salesPrice",
        label: "Sales Price",
        type: "number",
        required: true,
        defaultValue: 0,
      },
      { name: "totalAmount", label: "Total Amount", type: "computed" },
        { name: "labourCost", label: "Labour Cost", type: "computed" },
      { name: "packingCost", label: "Packing and Invoice", type: "computed" },
      { name: "productCost", label: "Product Cost", type: "computed" },
    ],
  },
  {
    section: "Costs",
    fields: [
      { name: "darazCommission", label: "Daraz Commission", type: "computed" },
      { name: "description", label: "Order Description", type: "text" },
      { name: "handleFee", label: "Handling Fee", type: "number" },
      { name: "freeShipping", label: "Free Shipping Charges", type: "number" },
      { name: "paymentFee", label: "Payment Fee", type: "number" },
      { name: "tax", label: "Tax", type: "number" },
      { name: "additionalCost", label: "Additional Cost Charged to Client", type: "number", },
      {
        name: "additionalCostUsed",
        label: "Addtional Cost Used",
        type: "number",
      },
      {
        name: "additionalCostDesc",
        label: "Additional Cost Description",
        type: "text",
      },
      { name: "productCost", label: "Mug Cost", type: "computed" },
      { name: "designCost", label: "Design Cost", type: "computed" },
       {
   name: "saleman",
        label: "Sales Man",
         type: "select",
         options: ["Usama", "Mahir"],
         required: true,
       },
    ],
  },
  {
    section: "Summary",
    fields: [
      {
        name: "paymentToReceive",
        label: "Payment To Receive",
        type: "computed",
      },
      {
        name: "orderStatus",
        label: "Order Status",
        type: "select",
        options: [
          "In-Progress",
          "Pending",
          "Shipped",
          "Delivered",
          "order-confirm",
          "declined"
        ],
        defaultValue: "order-confirm",
        disabled: true,
      },
      {
        name: "paymentStatus",
        label: "Payment Status",
        type: "select",
        options: ["Pending", "Received"],
        defaultValue: "Pending",
        disabled: true,
      },
      { name: "netProfit", label: "Net Profit", type: "computed" },
    ],
  },
];

export default salesFields;
