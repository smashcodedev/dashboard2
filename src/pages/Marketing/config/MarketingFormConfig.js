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
        options: ["Meta Ad", "Daraz Ad", "Other"],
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
];
