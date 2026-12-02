import { useEffect, useState, useMemo } from "react";
import { confirmDialog, promptDialog } from "../../../components/Modal/dialogs";
import { oversellMessage } from "../../../api/StockHistory/stockLines";
import { useForm } from "react-hook-form";
import websiteFields from "./WebsiteOrderFields";
import { calculateSalesValues } from "../../sales/AddSales/utils/calculateSalesValues";
import { DynamicForm } from "../../sales/AddSales/form/DynamicForm";
import { transformCostingData } from "../../sales/AddSales/utils/transformCosting";
import { useInventory } from "../../../hooks/Inventory/useInventory";
import { buildWebsiteSales } from "../utils/buildWebsiteSales";
import { useSales } from "../../../hooks/Sales/useSales";

export default function WebsiteOrderModal({ editData, onSave }) {
  const { register, handleSubmit, watch, setValue, control, reset } = useForm({
    defaultValues: {
      quantity: 1,
      salesPrice: 0,
      orderStatus: "order-confirm",
      paymentStatus: "Pending",
      platform: "website",
      designCost: 0,
    },
  });

  const values = watch();

  const { Inventory } = useInventory();
  const { Sales } = useSales();

  const [generatedCosting, setGeneratedCosting] = useState([]);
  const [computed, setComputed] = useState({});

  useEffect(() => {
    if (!editData) return;

    const product = editData.products?.[0];

    reset({
      date: editData.createdAt?.toDate
        ? editData.createdAt.toDate()
        : new Date(),
      productType: product?.title || "",
      quantity: product?.quantity || 1,
      salesPrice: product?.price || 0,
      customerName: editData.username || "",
      phone: editData.phone || "",
      city: editData.city || "",
      email: editData.email || "",
      orderStatus: editData.status || "order-confirm",
      paymentStatus:
        editData?.paymentStatus?.charAt(0)?.toUpperCase() +
        editData.paymentStatus.slice(1) || "Pending",
      platform: "website",
      websiteOrderid: editData.id,
    });
  }, [editData, reset]);

  useEffect(() => {
    if (!Inventory?.length) return;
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
    [generatedCosting],
  );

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
    });

    setComputed(calculated);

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
      }),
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
    values.designCost,
    setValue,
    COSTING_CONFIG,
  ]);

  const alreadyAdded = useMemo(() => {
    if (!editData) return false;
    return Sales?.some((sale) => sale?.websiteOrderid === editData?.id);
  }, [Sales, editData]);

  const onSubmit = async (data) => {
    if (alreadyAdded) return;

    // one sale per product of the website order (all saved together, or none)
    const first = { ...data, id: editData?.id, websiteOrderid: editData?.id, ...computed };
    const { lines, problems } = buildWebsiteSales({ first, order: editData, costingConfig: COSTING_CONFIG });
    if (problems.length) {
      alert(problems.join(" "));
      return;
    }
    for (const l of lines) {
      const over = await oversellMessage({ product: l.productType, qty: l.quantity, kind: "new" });
      if (over && !(await confirmDialog({ title: over.title, message: over.message, confirmText: "Continue anyway" }))) return;
    }
    onSave({ ...first, lines });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
      {" "}
      <DynamicForm
        sections={websiteFields}
        register={register}
        control={control}
        computedValues={computed}
      />
      ```
      <button
        type="submit"
        disabled={!COSTING_CONFIG.length || alreadyAdded}
        className="w-full py-3 bg-blue-600 text-white text-xs font-bold rounded uppercase tracking-widest hover:opacity-90 transition-all disabled:opacity-50"
      >
        {alreadyAdded ? "Already Added" : "Add To Sales"}
      </button>
    </form>
  );
}
