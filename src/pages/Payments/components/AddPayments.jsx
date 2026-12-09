// import { useForm } from "react-hook-form";
// import { useCallback, useMemo, useState, useEffect } from "react";
// import { DynamicForm } from "../../../components/form/DynamicForm";
// import { useAddPayments } from "../../../hooks/Payments/useAddPayments";
// import { useSales } from "../../../hooks/Sales/useSales";
// import { ArrowLeft } from "lucide-react";
// import { useNavigate } from "react-router-dom";

// export const paymentsFields = [
//   {
//     section: "Payment Details",
//     fields: [
//       { name: "date", label: "Date", type: "date", required: true },
//       {
//         name: "source",
//         label: "Source",
//         type: "select",
//         options: [
//           "insta",
//           "jazzcash",
//           "Daraz",
//           "easypaisa",
//           "PostEx Warehouse",
//         ],
//         required: true,
//       },
//       { name: "amount", label: "Amount", type: "number", required: true },
//       { name: "orderIds", label: "Order IDs", type: "tags" },
//       {
//         name: "paymentsToBeReceived",
//         label: "Payments to be received",
//         type: "computed",
//         disabled: true,
//       },
//       { name: "comments", label: "Other Comments", type: "text" },
//     ],
//   },
// ];

// export default function AddPayments() {
//   const { addPayment, isLoading } = useAddPayments();
//   const { Sales, isLoading: salesLoading } = useSales();
//   const navigate = useNavigate();
//   const { control, handleSubmit, reset, watch, setValue } = useForm({
//     defaultValues: {
//       date: new Date(),
//       source: "",
//       amount: 0,
//       orderIds: [],
//       paymentsToBeReceived: 0,
//       comments: "",
//     },
//   });

//   const [dropdownOpen, setDropdownOpen] = useState(false);

//   // watch orderIds from form
//   const watchedOrderIds = watch("orderIds") || [];

//   // stable array of selectedOrderIds to avoid useEffect warning
//   const selectedOrderIds = useMemo(() => watchedOrderIds, [watchedOrderIds]);

//   // Filter only pending sales
//   const pendingSales = useMemo(() => {
//     if (!Sales) return [];
//     return Sales.filter((sale) => sale.paymentStatus === "Pending");
//   }, [Sales]);

//   // Compute paymentsToBeReceived automatically
//   useEffect(() => {
//     const total = pendingSales
//       .filter((p) => selectedOrderIds.includes(p.orderId))
//       .reduce((sum, p) => sum + (p.paymentToReceive || 0), 0);

//     setValue("paymentsToBeReceived", total);
//   }, [selectedOrderIds, pendingSales, setValue]);

//   // handle checkbox toggle
//   const handleCheck = useCallback(
//     (orderId) => {
//       if (selectedOrderIds.includes(orderId)) {
//         setValue(
//           "orderIds",
//           selectedOrderIds.filter((v) => v !== orderId),
//         );
//       } else {
//         setValue("orderIds", [...selectedOrderIds, orderId]);
//       }
//     },
//     [selectedOrderIds, setValue],
//   );

//   // onSubmit: convert orderIds (displayed) to sales .id
//   const onSubmit = useCallback(
//     (data) => {
//       const selectedIds = pendingSales
//         .filter((p) => data.orderIds.includes(p.orderId))
//         .map((p) => p.id);

//       const submitData = {
//         ...data,
//         orderIds: selectedIds, // now contains the internal ids
//         amount: Number(data.amount),
//       };

//       console.log(submitData);
//       addPayment(submitData, { onSuccess: () => reset() });
//     },
//     [pendingSales, addPayment, reset],
//   );

//   console.log(pendingSales);

//   return (
//     <div className="min-h-screen bg-zinc-100 text-zinc-900 py-10 px-4">
//       <button
//         onClick={() => navigate(-1)}
//         className="w-full mb-4 md:w-auto bg-blue-600 text-white px-6 py-3 rounded-xl text-xs font-black uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/25 active:scale-95"
//       >
//         <ArrowLeft size={16} /> Back
//       </button>
//       <form
//         onSubmit={handleSubmit(onSubmit)}
//         className="max-w-4xl mx-auto space-y-6"
//       >
//         <div className="flex justify-between items-center mb-6">
//           <h1 className="text-2xl font-semibold">Add Payment</h1>
//         </div>

//         {/* External Dropdown */}
//         {/* <div className="mb-4 relative">
//           <button
//             type="button"
//             onClick={() => setDropdownOpen((prev) => !prev)}
//             className="bg-slate-700 text-white px-3 py-2 rounded-md text-sm"
//           >
//             {dropdownOpen ? "Close Pending Orders" : "Select Pending Orders"}
//           </button>
//           {dropdownOpen && (
//             <div className="absolute z-10 mt-2 w-full max-h-60 overflow-y-auto bg-zinc-900 border border-slate-700 rounded-md p-2">
//               {salesLoading && (
//                 <div className="text-sm text-slate-400">Loading...</div>
//               )}
//               {!salesLoading && pendingSales.length === 0 && (
//                 <div className="text-sm text-slate-400">No pending orders</div>
//               )}
//               {!salesLoading &&
//                 pendingSales.map((p) => (
//                   <label
//                     key={p.id}
//                     className="flex items-center gap-2 text-sm cursor-pointer mb-1"
//                   >
//                     <input
//                       type="checkbox"
//                       checked={selectedOrderIds.includes(p.orderId)}
//                       onChange={() => handleCheck(p.orderId)}
//                       className="accent-green-500"
//                     />
//                     <span>
//                       {p.orderId} - {p.customerName}
//                     </span>
//                   </label>
//                 ))}
//             </div>
//           )}
//         </div> */}

//         {/* DynamicForm */}
//         <DynamicForm
//           sections={paymentsFields}
//           control={control}
//           register={(name, rules) => control.register(name, rules)}
//           computedValues={{
//             paymentsToBeReceived: watch("paymentsToBeReceived"),
//           }}
//         />

//         <button
//           type="submit"
//           disabled={isLoading}
//           className="bg-green-600 hover:bg-green-500 disabled:opacity-50 transition px-6 py-2 rounded-md text-sm font-semibold"
//         >
//           {isLoading ? "Saving..." : "Save"}
//         </button>
//       </form>
//     </div>
//   );
// }




import { useForm } from "react-hook-form";
import { useCallback, useMemo, useState, useEffect } from "react";
import { DynamicForm } from "../../../components/form/DynamicForm";
import { useAddPayments } from "../../../hooks/Payments/useAddPayments";
import { useSales } from "../../../hooks/Sales/useSales";
import { ArrowLeft } from "lucide-react";
import PaymentAdvanceNote from "./PaymentAdvanceNote";
import { checkPaymentAgainstOrders } from "../utils/advanceCheck";
import { useNavigate } from "react-router-dom";

export const paymentsFields = [
  {
    section: "Payment Details",
    fields: [
      { name: "date", label: "Date", type: "date", required: true },
      {
        name: "source",
        label: "Source",
        type: "select",
        options: [
          "insta",
          "jazzcash",
          "Daraz",
          "easypaisa",
          "PostEx",
          "PK-Dex"
        ],
        required: true,
      },
      { name: "amount", label: "Amount", type: "number", required: true },
      { name: "orderIds", label: "Order IDs", type: "tags" },
      {
        name: "paymentsToBeReceived",
        label: "Payments to be received",
        type: "computed",
        disabled: true,
      },
      { name: "comments", label: "Other Comments", type: "text" },
    ],
  },
];

export default function AddPayments() {
  const { addPayment, isLoading } = useAddPayments();
  const { Sales } = useSales();
  const navigate = useNavigate();
  const { control, handleSubmit, reset, watch, setValue } = useForm({
    defaultValues: {
      date: new Date(),
      source: "",
      amount: "",
      orderIds: [],
      paymentsToBeReceived: 0,
      comments: "",
    },
  });

  const watchedOrderIds = watch("orderIds") || [];
  const selectedOrderIds = useMemo(() => watchedOrderIds, [watchedOrderIds]);
  const amountCheck = checkPaymentAgainstOrders({ amount: watch("amount"), selectedOrderIds, sales: Sales });

  const pendingSales = useMemo(() => {
    if (!Sales) return [];
    return Sales.filter((sale) => sale.paymentStatus === "Pending");
  }, [Sales]);

  useEffect(() => {
    const total = pendingSales
      .filter((p) => selectedOrderIds.includes(p.orderId))
      .reduce((sum, p) => sum + (p.paymentToReceive || 0), 0);

    setValue("paymentsToBeReceived", total);
  }, [selectedOrderIds, pendingSales, setValue]);

  const handleCheck = useCallback(
    (orderId) => {
      if (selectedOrderIds.includes(orderId)) {
        setValue(
          "orderIds",
          selectedOrderIds.filter((v) => v !== orderId)
        );
      } else {
        setValue("orderIds", [...selectedOrderIds, orderId]);
      }
    },
    [selectedOrderIds, setValue]
  );

  const onSubmit = useCallback(
    (data) => {
      const selectedIds = pendingSales
        .filter((p) => data.orderIds.includes(p.orderId))
        .map((p) => p.id);

      const submitData = {
        ...data,
        orderIds: selectedIds,
        amount: Number(data.amount),
      };

      addPayment(submitData, { onSuccess: () => reset() });
    },
    [pendingSales, addPayment, reset]
  );

  return (
    <div className="min-h-screen bg-gray-50 py-10 px-4 font-sans text-gray-900">
      {/* Back Button */}
      <button
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-2 mb-6 bg-blue-600 hover:bg-blue-700 text-white px-5 py-2 rounded-xl text-sm font-semibold shadow-md transition transform active:scale-95"
      >
        <ArrowLeft size={16} /> Back
      </button>

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="max-w-4xl mx-auto bg-white p-8 rounded-2xl shadow-lg space-y-8"
      >
        {/* Header */}
        <h1 className="text-3xl font-bold text-gray-800 border-b pb-3 mb-6">
          Add Payment
        </h1>

        {/* Optional: Pending Orders Dropdown */}
        {/*
        <div className="mb-4 relative">
          <button
            type="button"
            onClick={() => setDropdownOpen((prev) => !prev)}
            className="bg-gray-800 text-white px-4 py-2 rounded-md text-sm"
          >
            {dropdownOpen ? "Close Pending Orders" : "Select Pending Orders"}
          </button>
          {dropdownOpen && (
            <div className="absolute z-10 mt-2 w-full max-h-60 overflow-y-auto bg-white border border-gray-300 rounded-md p-2 shadow-md">
              {salesLoading && <div className="text-sm text-gray-500">Loading...</div>}
              {!salesLoading && pendingSales.length === 0 && <div className="text-sm text-gray-500">No pending orders</div>}
              {!salesLoading &&
                pendingSales.map((p) => (
                  <label key={p.id} className="flex items-center gap-2 text-sm cursor-pointer mb-1">
                    <input
                      type="checkbox"
                      checked={selectedOrderIds.includes(p.orderId)}
                      onChange={() => handleCheck(p.orderId)}
                      className="accent-green-500"
                    />
                    <span>{p.orderId} - {p.customerName}</span>
                  </label>
                ))}
            </div>
          )}
        </div>
        */}

        {/* Dynamic Form */}
        <DynamicForm
          sections={paymentsFields}
          control={control}
          register={(name, rules) => control.register(name, rules)}
          computedValues={{
            paymentsToBeReceived: watch("paymentsToBeReceived"),
          }}
          className="space-y-6"
        />

        <PaymentAdvanceNote check={amountCheck} />

        {/* Submit Button */}
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isLoading}
            className="bg-green-600 hover:bg-green-500 disabled:opacity-50 transition-all px-6 py-3 rounded-xl text-white font-semibold shadow-md"
          >
            {isLoading ? "Saving..." : "Save Payment"}
          </button>
        </div>
      </form>

      {/* Footer */}
      {/* <div className="max-w-4xl mx-auto mt-10 text-center text-gray-400 text-sm">
        &copy; {new Date().getFullYear()} Your Company. All rights reserved.
      </div> */}
    </div>
  );
}
