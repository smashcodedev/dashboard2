// utils/CostingFormConfig.js
const costingFields = [
  {
    section: "Costing Details",
    fields: [
      { name: "effectiveFrom", label: "Effective From", type: "date" },
      {
        name: "productName",
        label: "Product Name",
        type: "select",
        options: [
          "Simple Mug",
          "Magic Mug",
          "Window Mug",
          "Design cost",
          "Daraz commission",
        ],
      },
      { name: "cost", label: "Cost", type: "text" },
    ],
  },
];

export default costingFields;
