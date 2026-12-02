// const websiteFields = [
//   {
//     section: "Order Info",
//     fields: [
//       { name: "date", label: "Order Date", type: "date", required: true },
//       {
//         name: "platform",
//         label: "Platform",
//         type: "select",
//         options: ["daraz", "website", "whatsapp", "self"],
//         disabled: true,
//       },
//       { name: "orderId", label: "Order ID", type: "text", required: true },
//       {
//         name: "trackingId",
//         label: "Tracking ID",
//         type: "text",
//         required: true,
//       },
//     ],
//   },
//   {
//     section: "Customer",
//     fields: [
//       {
//         name: "customerName",
//         label: "Customer Name",
//         type: "text",
//         required: true,
//       },
//       { name: "phone", label: "Phone", type: "tel" },
//       { name: "city", label: "City", type: "text" },
//       { name: "email", label: "Email", type: "email" },
//     ],
//   },
//   {
//     section: "Product",
//     fields: [
//       {
//         name: "productType",
//         label: "Product Type",
//         type: "select",
//         options: ["Simple Mug", "Magic Mug", "Window Mug"],
//         required: true,
//       },
//       {
//         name: "quantity",
//         label: "Quantity",
//         type: "number",
//         required: true,
//         defaultValue: 1,
//       },
//       {
//         name: "salesPrice",
//         label: "Sales Price",
//         type: "number",
//         required: true,
//         defaultValue: 0,
//       },
//       { name: "totalAmount", label: "Total Amount", type: "computed" },
//     ],
//   },
//   {
//     section: "Costs",
//     fields: [
//       { name: "handleFee", label: "Handling Fee", type: "number" },
//       { name: "freeShipping", label: "Delievery Fee | Free Shipping Charges ", type: "number" },
//       { name: "paymentFee", label: "Payment Fee", type: "number" },
//       { name: "tax", label: "Tax", type: "number" },
//       { name: "additionalCost", label: "Additional Cost", type: "number" },
//       { name: "additionalCostUsed", label: "Additional Cost Used", type: "number" },
//       { name: "adCost", label: "Ads Cost", type: "number", disabled: true, },
//       // {
//       //   name: "saleman",
//       //   label: "Sales Man",
//       //   type: "select",
//       //   options: ["Sundus", "Usama", "Abdullah", "Manaf"],
//       //   required: true,
//       // },
//       {
//         name: "additionalCostDesc",
//         label: "Additional Cost Description",
//         type: "text",
//       },
//       { name: "productCost", label: "Mug Cost", type: "computed" },
//       { name: "designCost", label: "Design Cost", type: "computed" },
//       { name: "darazCommission", label: "Daraz Commision", type: "computed" },
//       { name: "description", label: "Order Description", type: "text" },
//     ],
//   },
//   {
//     section: "Summary",
//     fields: [
//       {
//         name: "paymentToReceive",
//         label: "Payment To Receive",
//         type: "computed",
//       },
//       {
//         name: "orderStatus",
//         label: "Order Status",
//         type: "select",
//         options: [
//           "order-confirm",
//           "design-done",
//           "Printed",
//           "Pasted",
//           "Packed",
//           "Delivered",
//           "In-Progress",
//           "Return",
//           "Reattempt-In-Progress",
//           "Reattempt-Delivered",
//           "Reattempt Returned",
//           "Declined",
//           "broken"
//         ],
//       },
//       {
//         name: "paymentStatus",
//         label: "Payment Status",
//         type: "select",
//         options: ["Pending", "Received"],
//         defaultValue: "Pending",
//         disabled: true,
//       },
//       { name: "netProfit", label: "Net Profit", type: "computed" },
//       {
//         name: "packedImageLinks",
//         label: "Packed Images",
//         type: "image",
//       },
//       // {
//       //   name: "packedImageLink",
//       //   label: "Packed Images",
//       //   type: "image",
//       // },
//     ],
//   },
// ];

// export default websiteFields;




import { SALESMANS } from "../Constants";

const websiteFields = [
  {
    section: "Order Info",
    fields: [
      { name: "date", label: "Order Date", type: "date", required: true },
      {
        name: "platform",
        label: "Platform",
        type: "select",
        options: ["daraz", "website", "whatsapp", "self"],
        disabled: true,
      },
      { name: "orderId", label: "Order ID", type: "text", required: true },
      {
        name: "trackingId",
        label: "Tracking ID",
        type: "text",
        required: true,
      },
      { name: "saleman", label: "Sales Man", type: "select", options: SALESMANS },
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
        disabled: true, // read-only — set at creation, decides productType options
      },
      {
        name: "productType",
        label: "Product Type",
        type: "select",
        options: [
          "Simple Mug",
          "Magic Mug",
          "Window Mug",
          "Crochet shoulder bag",
          "Crochet ruffle bag",
          "Crochet mesh bag",
          "Crochet rose flower bag",
          "Crochet gajras",
          "Crochet keyrings",
        ],
        required: true, // back to editable, as it originally was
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
    ],
  },
  {
    section: "Costs",
    fields: [
      { name: "handleFee", label: "Handling Fee", type: "number" },
      { name: "freeShipping", label: "Delievery Fee | Free Shipping Charges ", type: "number" },
      { name: "paymentFee", label: "Payment Fee", type: "number" },
      { name: "tax", label: "Tax", type: "number" },
      { name: "additionalCost", label: "Additional Cost", type: "number" },
      { name: "additionalCostUsed", label: "Additional Cost Used", type: "number" },
      { name: "adCost", label: "Ads Cost", type: "number", disabled: true },
      {
        name: "additionalCostDesc",
        label: "Additional Cost Description",
        type: "text",
      },
      { name: "productCost", label: "Mug Cost", type: "computed" },
      { name: "designCost", label: "Design Cost", type: "computed" },
      { name: "labourCost", label: "Labour Cost", type: "computed" },
      { name: "packingCost", label: "Packing and Invoice", type: "computed" },
      { name: "darazCommission", label: "Daraz Commision", type: "computed" },
      { name: "description", label: "Order Description", type: "text" },
      {
        name: "saleman",
        label: "Sales Man",
        type: "select",
        options: ["Mahir", "Usama"],
        required: true,
      },
    ],
  },
  {
    section: "Summary",
    fields: [
      { name: "paymentToReceive", label: "Payment To Receive", type: "computed" },
      {
        name: "orderStatus",
        label: "Order Status",
        type: "select",
        options: [
          "order-confirm", "design-done", "Printed", "Pasted", "Packed",
          "Delivered", "In-Progress", "Return", "Reattempt-In-Progress",
          "Reattempt-Delivered", "Reattempt Returned", "Declined", "broken"
        ],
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
      { name: "packedImageLinks", label: "Packed Images", type: "image" },
    ],
  },
];

export default websiteFields;