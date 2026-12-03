export const MARKETING_TYPES = ["Meta Ad", "Daraz Ad", "Other"];

export const marketingFields = [
  {
    section: "Marketing Details",
    fields: [
      {
        label: "Date",
        name: "date",
        type: "date",
        required: true,
      },
      {
        label: "Expense Type",
        name: "expenseType",
        type: "select",
        options: MARKETING_TYPES,
        required: true,
      },
      {
        label: "Ad ID",
        name: "adId",
        type: "text",
        required: true,
      },
      {
        label: "Amount",
        name: "amount",
        type: "number",
        required: true,
      },
    ],
  },
  {
    section: "Order Date Range (auto-tag sales)",
    fields: [
      {
        label: "From (order date)",
        name: "startDate",
        type: "date",
        clearable: true,
        placeholder: "No range",
      },
      {
        label: "To (order date)",
        name: "endDate",
        type: "date",
        clearable: true,
        placeholder: "No range",
      },
    ],
  },
];
