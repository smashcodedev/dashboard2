// import { useEffect, useState, useMemo } from "react";
// import { useForm } from "react-hook-form";
// import salesFields from "./components/config/salesFormConfig";
// import { calculateSalesValues } from "./components/utils/calculateSalesValues";
// import { DynamicForm } from "./components/form/DynamicForm";
// import { useAddSales } from "../../../hooks/Sales/useAddSales";
// import { transformCostingData } from "./components/utils/transformCosting";
// import { useInventory } from "../../../hooks/Inventory/useInventory";
// import { ArrowLeft } from "lucide-react";
// import { useNavigate } from "react-router-dom";

// export default function AddSales() {
//   const HIDE_FIELDS_BY_PLATFORM = {
//     self: [
//       "trackingId",
//       "darazCommission",
//       "handleFee",
//       "freeShipping",
//       "paymentFee",
//       "tax",
//       "additionalCost",
//       "additionalCostDesc",
//     ],
//   };

//   const { register, handleSubmit, watch, setValue, control } = useForm({
//     defaultValues: {
//       quantity: 1,
//       salesPrice: 0,
//       orderStatus: "order-confirm",
//       paymentStatus: "Pending",
//     },
//   });
//   const navigate = useNavigate();
//   const platform = watch("platform");

//   const values = watch();
//   const [computed, setComputed] = useState({});
//   const { addSales, isLoading } = useAddSales();
//   const { Inventory } = useInventory();
//   const [generatedCosting, setGeneratedCosting] = useState([]);

//   /* ===== INVENTORY COSTING ===== */
//   useEffect(() => {
//     if (!Inventory || !Inventory.length) return;

//     const newCosting = Inventory.map((item) => ({
//       id: item.id,
//       product: item.itemName,
//       cost: item.unitCost,
//       effectiveFrom: item.date,
//       createdAt: item.createdAt,
//     }));

//     setGeneratedCosting(newCosting);
//   }, [Inventory]);

//   const COSTING_CONFIG = useMemo(
//     () => transformCostingData(generatedCosting),
//     [generatedCosting]
//   );

//   /* ===== COMPUTE VALUES ===== */
//   useEffect(() => {
//     if (!COSTING_CONFIG.length) return;

//     const calculated = calculateSalesValues({
//       quantity: Number(values.quantity || 0),
//       salesPrice: Number(values.salesPrice || 0),
//       productType: values.productType,
//       platform: values.platform,
//       date: values.date,
//       handleFee: Number(values.handleFee || 0),
//       freeShipping: Number(values.freeShipping || 0),
//       paymentFee: Number(values.paymentFee || 0),
//       tax: Number(values.tax || 0),
//       additionalCost: Number(values.additionalCost || 0),
//       costingConfig: COSTING_CONFIG,
//       isSelf: values.platform === "self",
//     });

//     setComputed(calculated);

//     [
//       "totalAmount",
//       "productCost",
//       "designCost",
//       "darazCommission",
//       "paymentToReceive",
//       "netProfit",
//     ].forEach((field) =>
//       setValue(field, Number(calculated[field]?.toFixed(2) || 0), {
//         shouldValidate: false,
//         shouldDirty: false,
//       })
//     );
//   }, [
//     values.date,
//     values.productType,
//     values.platform,
//     values.quantity,
//     values.salesPrice,
//     values.handleFee,
//     values.freeShipping,
//     values.paymentFee,
//     values.tax,
//     values.additionalCost,
//     setValue,
//     COSTING_CONFIG,
//   ]);

//   const onSubmit = (data) => {
//     // addSales(data, {
//     //   onSuccess: () => alert("Sale added successfully!"),
//     //   onError: (err) => {
//     //     console.error(err);
//     //     alert("Error adding sale. Check console.");
//     //   },
//     // });
//     console.log(data);
//   };

//   return (
//     <div className="min-h-screen bg-slate-100 text-slate-900 py-6 sm:py-10 px-4">
//       <button
//         onClick={() => navigate(-1)}
//         className="w-full mb-4 md:w-auto bg-blue-600 text-white px-6 py-3 rounded-xl text-xs font-black uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/25 active:scale-95"
//       >
//         <ArrowLeft size={16} /> Back
//       </button>

//       <form
//         onSubmit={handleSubmit(onSubmit)}
//         className="max-w-6xl mx-auto bg-white rounded-xl shadow-md
//                    p-4 sm:p-6 lg:p-8 space-y-8"
//       >
//         {/* Header */}
//         <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
//           <h1 className="text-xl sm:text-2xl font-semibold text-slate-800">
//             Add Sale
//           </h1>
//         </div>

//         {/* Form */}
//         <DynamicForm
//           sections={salesFields}
//           register={register}
//           control={control}
//           computedValues={computed}
//         />

//         <button
//           type="submit"
//           disabled={isLoading || !COSTING_CONFIG.length}
//           className={`px-6 py-2 rounded-lg text-sm font-semibold text-white
//               bg-blue-600 hover:bg-blue-500 transition
//               ${
//                 isLoading || !COSTING_CONFIG.length
//                   ? "opacity-60 cursor-not-allowed"
//                   : ""
//               }`}
//         >
//           {isLoading || !COSTING_CONFIG.length ? "Saving..." : "Save"}
//         </button>
//       </form>
//     </div>
//   );
// }

// import { useEffect, useState, useMemo } from "react";
// import { useForm } from "react-hook-form";
// import salesFields from "./components/config/salesFormConfig";
// import { calculateSalesValues } from "./components/utils/calculateSalesValues";
// import { DynamicForm } from "./components/form/DynamicForm";
// import { useAddSales } from "../../../hooks/Sales/useAddSales";
// import { transformCostingData } from "./components/utils/transformCosting";
// import { useInventory } from "../../../hooks/Inventory/useInventory";
// import { ArrowLeft } from "lucide-react";
// import { useNavigate } from "react-router-dom";

// export default function AddSales() {
//   /* ===============================
//      PLATFORM FIELD VISIBILITY RULES
//   =============================== */
//   const HIDE_FIELDS_BY_PLATFORM = {
//     self: [
//       "trackingId",
//       "orderId",
//       "darazCommission",
//       "handleFee",
//       "freeShipping",
//       "paymentFee",
//       "tax",
//       "additionalCost",
//       "additionalCostDesc",
//       "customerName",
//       "phone",
//       "city",
//       "email",
//     ],
//   };

//   /* ===============================
//      FORM
//   =============================== */
//   const { register, handleSubmit, watch, setValue, control } = useForm({
//     defaultValues: {
//       quantity: 1,
//       salesPrice: 0,
//       orderStatus: "order-confirm",
//       paymentStatus: "Pending",
//     },
//   });

//   const navigate = useNavigate();

//   const platform = watch("platform");
//   const values = watch();

//   const [computed, setComputed] = useState({});
//   const { addSales, isLoading } = useAddSales();
//   const { Inventory } = useInventory();
//   const [generatedCosting, setGeneratedCosting] = useState([]);

//   /* ===============================
//      INVENTORY → COSTING
//   =============================== */
//   useEffect(() => {
//     if (!Inventory || !Inventory.length) return;

//     const newCosting = Inventory.map((item) => ({
//       id: item.id,
//       product: item.itemName,
//       cost: item.unitCost,
//       effectiveFrom: item.date,
//       createdAt: item.createdAt,
//     }));

//     setGeneratedCosting(newCosting);
//   }, [Inventory]);

//   const COSTING_CONFIG = useMemo(
//     () => transformCostingData(generatedCosting),
//     [generatedCosting]
//   );

//   /* ===============================
//      COMPUTE VALUES
//   =============================== */
//   useEffect(() => {
//     if (!COSTING_CONFIG.length) return;

//     const calculated = calculateSalesValues({
//       quantity: Number(values.quantity || 0),
//       salesPrice: Number(values.salesPrice || 0),
//       productType: values.productType,
//       platform: values.platform,
//       date: values.date,

//       handleFee: Number(values.handleFee || 0),
//       freeShipping: Number(values.freeShipping || 0),
//       paymentFee: Number(values.paymentFee || 0),
//       tax: Number(values.tax || 0),
//       additionalCost: Number(values.additionalCost || 0),

//       costingConfig: COSTING_CONFIG,
//       isSelf: values.platform === "self",
//     });

//     setComputed(calculated);

//     [
//       "totalAmount",
//       "productCost",
//       "designCost",
//       "darazCommission",
//       "paymentToReceive",
//       "netProfit",
//     ].forEach((field) =>
//       setValue(field, Number(calculated[field]?.toFixed(2) || 0), {
//         shouldValidate: false,
//         shouldDirty: false,
//       })
//     );
//   }, [
//     values.date,
//     values.productType,
//     values.platform,
//     values.quantity,
//     values.salesPrice,
//     values.handleFee,
//     values.freeShipping,
//     values.paymentFee,
//     values.tax,
//     values.additionalCost,
//     setValue,
//     COSTING_CONFIG,
//   ]);

//   /* ===============================
//      PLATFORM-BASED FIELD FILTERING
//   =============================== */
//   const visibleSalesFields = useMemo(() => {
//     if (!platform) return salesFields;

//     const hiddenFields = HIDE_FIELDS_BY_PLATFORM[platform] || [];

//     return salesFields.map((section) => ({
//       ...section,
//       fields: section.fields.filter(
//         (field) => !hiddenFields.includes(field.name)
//       ),
//     }));
//   }, [platform]);

//   /* ===============================
//      AUTO CUSTOMER NAME & ORDER STATUS FOR SELF PLATFORM
//   =============================== */
//   useEffect(() => {
//     if (values.platform === "self") {
//       setValue("customerName", "Self", { shouldValidate: false });
//       setValue("orderStatus", "Delivered", { shouldValidate: false });
//     }
//   }, [values.platform, setValue]);

//   /* ===============================
//      SUBMIT
//   =============================== */
//   const onSubmit = (data) => {
//     console.log("FINAL SUBMIT DATA:", data);

//     addSales(data, {
//       onSuccess: () => alert("Sale added successfully!"),
//       onError: (err) => {
//         console.error(err);
//         alert("Error adding sale. Check console.");
//       },
//     });
//   };

//   /* ===============================
//      UI
//   =============================== */
//   return (
//     <div className="min-h-screen bg-slate-100 text-slate-900 py-6 sm:py-10 px-4">
//       <button
//         onClick={() => navigate(-1)}
//         className="w-full mb-4 md:w-auto bg-blue-600 text-white px-6 py-3 rounded-xl text-xs font-black uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/25 active:scale-95"
//       >
//         <ArrowLeft size={16} /> Back
//       </button>

//       <form
//         onSubmit={handleSubmit(onSubmit)}
//         className="max-w-6xl mx-auto bg-white rounded-xl shadow-md
//                    p-4 sm:p-6 lg:p-8 space-y-8"
//       >
//         <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
//           <h1 className="text-xl sm:text-2xl font-semibold text-slate-800">
//             Add Sale
//           </h1>
//         </div>

//         <DynamicForm
//           sections={visibleSalesFields}
//           register={register}
//           control={control}
//           computedValues={computed}
//         />

//         <button
//           type="submit"
//           disabled={isLoading || !COSTING_CONFIG.length}
//           className={`px-6 py-2 rounded-lg text-sm font-semibold text-white
//             bg-blue-600 hover:bg-blue-500 transition
//             ${
//               isLoading || !COSTING_CONFIG.length
//                 ? "opacity-60 cursor-not-allowed"
//                 : ""
//             }`}
//         >
//           {isLoading || !COSTING_CONFIG.length ? "Saving..." : "Save"}
//         </button>
//       </form>
//     </div>
//   );
// }

import { useEffect, useState, useMemo } from "react";
import { useForm } from "react-hook-form";
import salesFields from "./components/config/salesFormConfig";
import { calculateSalesValues } from "./components/utils/calculateSalesValues";
import { DynamicForm } from "./components/form/DynamicForm";
import { useAddSales } from "../../../hooks/Sales/useAddSales";
import { transformCostingData } from "./components/utils/transformCosting";
import { useInventory } from "../../../hooks/Inventory/useInventory";
import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";

export default function AddSales() {
  /* ===============================
     PLATFORM FIELD VISIBILITY RULES
  =============================== */
  const HIDE_FIELDS_BY_PLATFORM = {
    self: [
      "trackingId",
      "orderId",
      "darazCommission",
      "handleFee",
      "freeShipping",
      "paymentFee",
      "tax",
      "additionalCost",
      "additionalCostDesc",
      "customerName",
      "phone",
      "city",
      "email",
      "saleman"
    ],
  };

  /* ===============================
     FORM
  =============================== */
  const { register, handleSubmit, watch, setValue, control } = useForm({
    defaultValues: {
      quantity: 1,
      salesPrice: 0,
      orderStatus: "order-confirm",
      paymentStatus: "Pending",
      statusHistory:[],
      designCost: 0, // default for editable field
    },
  });

  const navigate = useNavigate();
  const platform = watch("platform");
  const values = watch();

  const [computed, setComputed] = useState({});
  const { addSales, isLoading } = useAddSales();
  const { Inventory } = useInventory();
  const [generatedCosting, setGeneratedCosting] = useState([]);

  /* ===============================
     INVENTORY → COSTING
  =============================== */
  useEffect(() => {
    if (!Inventory || !Inventory.length) return;

    const newCosting = Inventory.map((item) => ({
      id: item.id,
      product: item.itemName,
      cost: item.unitCost,
      effectiveFrom: item.date,
      createdAt: item.createdAt,
    }));

    setGeneratedCosting(newCosting);
  }, [Inventory]);

  const COSTING_CONFIG = useMemo(
    () => transformCostingData(generatedCosting),
    [generatedCosting]
  );



  /* ===============================
     COMPUTE VALUES
  =============================== */
  useEffect(() => {
    if (!COSTING_CONFIG.length) return;

    const calculated = calculateSalesValues({
      quantity: Number(values.quantity || 0),
      salesPrice: Number(values.salesPrice || 0),
      productType: values.productType,
      platform: values.platform,
      date: values.date,
      handleFee: Number(values.handleFee || 0),
      freeShipping: Number(values.freeShipping || 0),
      paymentFee: Number(values.paymentFee || 0),
      tax: Number(values.tax || 0),
      additionalCost: Number(values.additionalCost || 0),
      costingConfig: COSTING_CONFIG,
      userDesignCost: Number(values.designCost || 0),
      isSelf: values.platform === "self",
      additionalCostUsed: Number(values.additionalCostUsed || 0)
    });

    setComputed(calculated);

    // designCost is now editable for self, do not overwrite
    [
      "totalAmount",
      "productCost",
      "darazCommission",
      "paymentToReceive",
      "netProfit",
    ].forEach((field) =>
      setValue(field, Number(calculated[field]?.toFixed(2) || 0), {
        shouldValidate: false,
        shouldDirty: false,
      })
    );
  }, [
    values.date,
    values.productType,
    values.platform,
    values.quantity,
    values.salesPrice,
    values.handleFee,
    values.freeShipping,
    values.paymentFee,
    values.tax,
    values.additionalCost,
    setValue,
    COSTING_CONFIG,
    values.designCost,
    values.additionalCostUsed
  ]);

  useEffect(() => {
    console.log(values.additionalCostUsed)
    console.log(values.additionalCost)
    if (values.additionalCostUsed > values.additionalCost) {
      setValue("additionalCostUsed", Number(0))
      toast.error("AddtionCost Used can not be greater than adtional Cost")
    }
  }, [values.additionalCostUsed, values.additionalCost,
    setValue,])

  /* ===============================
     PLATFORM-BASED FIELD FILTERING
  =============================== */
  const visibleSalesFields = useMemo(() => {
    if (!platform) return salesFields;

    const hiddenFields = HIDE_FIELDS_BY_PLATFORM[platform] || [];

    return salesFields.map((section) => ({
      ...section,
      fields: section.fields.filter(
        (field) => !hiddenFields.includes(field.name)
      ),
    }));
  }, [platform]);

  /* ===============================
     MAKE DESIGNCOST EDITABLE ONLY FOR SELF
  =============================== */
  const finalSalesFields = useMemo(() => {
    return visibleSalesFields.map((section) => ({
      ...section,
      fields: section.fields.map((field) => {
        if (field.name === "designCost") {
          return {
            ...field,
            type: platform === "self" ? "number" : "computed",
          };
        }
        return field;
      }),
    }));
  }, [visibleSalesFields, platform]);

  /* ===============================
     AUTO CUSTOMER NAME & ORDER STATUS FOR SELF PLATFORM
  =============================== */
  useEffect(() => {
    if (values.platform === "self") {
      setValue("customerName", "Self", { shouldValidate: false });
      setValue("orderStatus", "Delivered", { shouldValidate: false });
    } else {
      setValue("customerName", "", { shouldValidate: false });
      setValue("orderStatus", "order-confirm", { shouldValidate: false });
    }
  }, [values.platform, setValue]);

  /* ===============================
     SUBMIT
  =============================== */
  const onSubmit = (data) => {
    console.log("FINAL SUBMIT DATA:", data);

    const dataWithHistory = {
      ...data,
      statusHistory:[{data:data.date, status:"order-confirm"}],
      underAttempt:data.date
    }

    addSales(dataWithHistory, {
      onSuccess: () => alert("Sale added successfully!"),
      onError: (err) => {
        console.error(err);
        alert("Error adding sale. Check console.");
      },
    });
  };

  /* ===============================
     UI
  =============================== */
  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 py-6 sm:py-10 px-4">
      <button
        onClick={() => navigate(-1)}
        className="w-full mb-4 md:w-auto bg-blue-600 text-white px-6 py-3 rounded-xl text-xs font-black uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/25 active:scale-95"
      >
        <ArrowLeft size={16} /> Back
      </button>

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="max-w-6xl mx-auto bg-white rounded-xl shadow-md
                   p-4 sm:p-6 lg:p-8 space-y-8"
      >
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <h1 className="text-xl sm:text-2xl font-semibold text-slate-800">
            Add Sale
          </h1>
        </div>

        <DynamicForm
          sections={finalSalesFields}
          register={register}
          control={control}
          computedValues={computed}
        />

        <button
          type="submit"
          disabled={isLoading || !COSTING_CONFIG.length}
          className={`px-6 py-2 rounded-lg text-sm font-semibold text-white
            bg-blue-600 hover:bg-blue-500 transition
            ${isLoading || !COSTING_CONFIG.length
              ? "opacity-60 cursor-not-allowed"
              : ""
            }`}
        >
          {isLoading || !COSTING_CONFIG.length ? "Saving..." : "Save"}
        </button>
      </form>
    </div>
  );
}
