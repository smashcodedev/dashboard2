import { formatPkDate } from "../../../utils/pkTime";
import { useEffect, useMemo, useState } from "react";
import { Pencil, Check, X, Calendar as CalendarIcon, Loader2 } from "lucide-react";
import DatePicker from "../../../components/PkDatePicker";
import "react-datepicker/dist/react-datepicker.css";

import { useUpdateSales } from "../../../hooks/Sales/useUpdateSales";
import { useUpdateSaleSimple } from "../../../hooks/Sales/useUpdateSalesSimple";
import { useInventory } from "../../../hooks/Inventory/useInventory";
import { transformCostingData } from "../utils/transformCosting";
import { calculateSalesValues } from "../utils/calculateFinancials";
import { uploadImage } from "../../../api/UploadImage";

import websiteFields from "../config/websiteFields";
import { useSalesById } from "../../../hooks/Sales/useSaleById";
import { useMarketing } from "../../../hooks/Marketing/useMarketing";
import { useSales } from "../../../hooks/Sales/useSales";

const SalesDetailModal = ({ sale, onClose }) => {
  const { Sales } = useSales()
  const [isCalculating, setIsCalculating] = useState(false);
  const { sale: saleById, isLoading } = useSalesById(sale.id);
  const { Marketing } = useMarketing();
  const [editField, setEditField] = useState(null);
  const [formData, setFormData] = useState({ ...sale });
  const [tempFiles, setTempFiles] = useState([]);
  const [isUploading, setIsUploading] = useState(false);
  const [adId, setAdId] = useState(sale?.ad_id || "");
  const [adCost, setAdCost] = useState(0);

  const computeAdCost = (currentAdId, Marketing, Sales, sale) => {
    if (!currentAdId || !Marketing || !Sales) return 0;
    const marketingRecord = Marketing.find((m) => m.adId === currentAdId);
    if (!marketingRecord) return 0;
    const totalAmount = marketingRecord.amount || 0;

    let salesUsingAd = Sales.filter((s) => s.ad_id === currentAdId);
    if (sale && sale.ad_id !== currentAdId)
      salesUsingAd = [...salesUsingAd, sale];

    return salesUsingAd.length ? totalAmount / salesUsingAd.length : 0;
  };

  useEffect(() => {
    if (!adId) {
      setAdCost(0);
      return;
    }

    setIsCalculating(true);
    // simulate small delay for calculation indicator
    const timeout = setTimeout(() => {
      const cost = computeAdCost(adId, Marketing, Sales, sale);
      setAdCost(cost);
      setIsCalculating(false);
    }, 50); // you can reduce/remove delay if you want instant

    return () => clearTimeout(timeout);
  }, [adId, Marketing, Sales, sale]);

  const { Inventory } = useInventory();
  const COSTING_CONFIG = useMemo(() => {
    if (!Inventory || !Inventory.length) return [];
    const generatedCosting = Inventory.map((item) => ({
      id: item.id,
      product: item.itemName,
      cost: item.unitCost,
      effectiveFrom: item.date,
      createdAt: item.createdAt,
    }));
    return transformCostingData(generatedCosting);
  }, [Inventory]);

  const { updateSales, isLoading: isUpdatingSales } = useUpdateSales();
  const { updateSale, isLoading: isUpdatingSimple } = useUpdateSaleSimple();
  const isUpdating = isUpdatingSales || isUpdatingSimple;

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleFileChange = (e) => {
    const selected = Array.from(e.target.files || []);
    setTempFiles(selected);
  };

  const getInitialDate = (dateVal) => {
    if (!dateVal) return new Date();
    if (dateVal.seconds) return new Date(dateVal.seconds * 1000);
    return new Date(dateVal);
  };

  const formatDateDisplay = (dateObj) => formatPkDate(dateObj);

  const financials = useMemo(() => {
    return calculateSalesValues({
      quantity: formData.quantity,
      salesPrice: formData.salesPrice,
      productType: formData.productType,
      platform: formData.platform,
      date: formData.date,
      handleFee: formData.handleFee,
      freeShipping: formData.freeShipping,
      paymentFee: formData.paymentFee,
      tax: formData.tax,
      darazCommission: formData.darazCommission,
      additionalCost: formData.additionalCost || 0,
      COSTING_CONFIG,
      adCost,
      additionalCostUsed: formData.additionalCostUsed || 0
    });
  }, [formData, COSTING_CONFIG, adCost]);

  const getFieldValue = (field) => {
    if (field.type === "computed") return financials[field.name] ?? "-";
    return formData[field.name] ?? "-";
  };

  const saveField = async (field) => {
    if (!field || field.type === "computed" || field.disabled) return;
    // The salesman is only a label: save it on its own, never recalculate the cost or profit
    if (field.name === "saleman") {
      updateSale({ saleId: sale.id, saleman: formData.saleman || "" });
      setEditField(null);
      return;
    }
    try {
      if (field.type === "image" && tempFiles.length > 0) {
        setIsUploading(true);
        const links = await Promise.all(tempFiles.map((f) => uploadImage(f)));
        await updateSales({
          data: { saleId: sale.id, [field.name]: links },
          COSTING_CONFIG,
        });
        setFormData((prev) => ({ ...prev, [field.name]: links }));
        setTempFiles([]);
      }
      else if (field.name === "orderStatus") {
        const newStatus = formData[field.name];

        const DELIVERED_STATUSES = [
          "Delivered",
          "Reattempt-Delivered"
        ];

        const RETURN_STATUSES = [
          "Return",
          "Reattempt Returned",
          "Declined",
          "broken"
        ];

        const INPROGRESS_STATUSES = [
          "In-Progress",
          "Reattempt-In-Progress"
        ];

        const underAttemptStatuses = [
          "order-confirm",
          "design-done",
          "Pasting",
          "Packed",
          "Pasted",
          "Printed",
        ];

        const now = new Date()

        const updatePayload = {
          orderStatus: newStatus
        }

        const historyEntry = {
          status: newStatus,
          date: now
        };


        updatePayload.statusHistory = [
          ...(saleById.statusHistory || []),
          historyEntry
        ];


        // const currentStatus = sale.orderStatus;

        if (DELIVERED_STATUSES.includes(newStatus)) {
          updatePayload.deliveredAt = now;
        }

        if (RETURN_STATUSES.includes(newStatus)) {
          updatePayload.returnedAt = now;
        }

        if (INPROGRESS_STATUSES.includes(newStatus)) {
          updatePayload.inProgressAt = now;
        }

        if (underAttemptStatuses.includes(newStatus)) {
          updatePayload.underAttempt = now;
        }

        console.log("updatePayload")
        console.log(updatePayload)

        await updateSales({
          data: { saleId: sale.id, ...updatePayload },
          COSTING_CONFIG
        })
      }
      else {
        const value = formData[field.name];
        await updateSales({
          data: { saleId: sale.id, [field.name]: value },
          COSTING_CONFIG,
        });
      }
      setEditField(null);
    } catch (err) {
      console.error(err);
      alert("Failed to save. Try again!");
      setFormData({ ...formData, [field.name]: sale[field.name] });
      setTempFiles([]);
      setEditField(null);
    } finally {
      setIsUploading(false);
    }
  };

  const renderField = (field) => {
    const isEditing = editField === field.name;
    const value = getFieldValue(field);
    const platfrom = formData?.platform || sale?.platform
    const isSelf = platfrom === "self"
    const isdaraz = platfrom === "daraz"
    const isAds = field.name === "adCost"


    // NEW: derive crochet-ness straight from productType — no separate category
    // field exists in this modal, so re-derive it the same way calculateSalesValues does
    const productCategory = formData?.type || sale?.type;
    const isCrochet = productCategory === "Crochet";

    const hasImages =
      Array.isArray(value)
        ? value.filter(Boolean).length > 0
        : typeof value === "string"
          ? value.startsWith("http")
          : false;

    if (!isSelf && field.name === "description") return null;
    if (!isdaraz && (field.name === "darazCommission" || field.name === "handleFee")) return null

    // NEW: labour/packing cost only meaningful for crochet items
    if (!isCrochet && (field.name === "labourCost" || field.name === "packingCost")) return null;


    const displayLabel =
      field.name === "productCost"
        ? isCrochet ? "Product Cost" : "Mug Cost"
        : field.label;


        

    return (
      <div
        key={field.name}
        className="group relative p-4 border border-slate-200 rounded-xl bg-white transition-all hover:border-slate-300 hover:shadow-sm"
      >
        <p className="text-[10px] font-bold uppercase text-slate-400 tracking-wider mb-1">
          {displayLabel}
        </p>
        {/* <p className="text-[10px] font-bold uppercase text-slate-400 tracking-wider mb-1">
          {field.label}
        </p> */}

        <div className="flex flex-col justify-between min-h-[28px] gap-1">
          {isEditing ? (
            <>
              {field.type === "date" ? (
                <div className="relative w-full">
                  <CalendarIcon
                    size={14}
                    className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-400 z-10"
                  />
                  <DatePicker
                    selected={getInitialDate(value)}
                    onChange={(date) =>
                      setFormData((prev) => ({ ...prev, [field.name]: date }))
                    }
                    dateFormat="dd/MM/yyyy"
                    className={`w-full text-sm font-semibold border-b-2 focus:outline-none px-1 py-0.5 ${isUpdating
                      ? "bg-gray-100 cursor-not-allowed text-gray-500"
                      : "bg-slate-50 text-slate-900"
                      }`}
                    disabled={isUpdating}
                  />
                </div>
              ) : field.type === "image" ? (
                <div className="flex flex-col gap-2">
                  {hasImages &&
                    tempFiles.length === 0 &&
                    (Array.isArray(value) ? value : [value]).map((link, idx) => (
                      <a
                        key={idx}
                        href={link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-500 underline pl-2"
                      >
                        Image {idx + 1}: {link}
                      </a>
                    ))}
                  {tempFiles.length > 0 &&
                    tempFiles.map((file, idx) => (
                      <span key={idx} className="text-sm text-slate-600">
                        {file.name}
                      </span>
                    ))}
                  <input
                    type="file"
                    multiple
                    accept="image/*"
                    onChange={handleFileChange}
                  />
                </div>
              ) : field.type === "select" ? (
                <select
                  name={field.name}
                  value={value || ""}
                  onChange={handleInputChange}
                  disabled={isUpdating || field.disabled}
                  className={`w-full text-sm font-semibold border-b-2 focus:outline-none px-1 py-0.5 ${isUpdating
                    ? "bg-gray-100 cursor-not-allowed text-gray-500"
                    : "bg-slate-50 text-slate-900"
                    }`}
                >
                  <option value="">Select</option>
                  {(field.options && value && value !== "-" && !field.options.includes(value) ? [value, ...field.options] : field.options)?.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt === "Declined" ? "Reattempt Declined" : opt === "broken" ? "Reattempt Broken" : opt}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type={field.type}
                  name={field.name}
                  value={value || ""}
                  onChange={handleInputChange}
                  autoFocus
                  disabled={isUpdating || field.disabled}
                  className={`w-full text-sm font-semibold border-b-2 focus:outline-none px-1 py-0.5 ${isUpdating
                    ? "bg-gray-100 cursor-not-allowed text-gray-500"
                    : "bg-slate-50 text-slate-900"
                    }`}
                />
              )}

              <div className="flex gap-1 mt-1">
                <button
                  onClick={() => saveField(field)}
                  disabled={isUploading || isUpdating}
                  className="text-emerald-600 hover:bg-emerald-50 p-1 rounded"
                >
                  {isUploading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Check size={16} />
                  )}
                </button>
                <button
                  onClick={() => {
                    setEditField(null);
                    setFormData({ ...formData, [field.name]: sale[field.name] });
                    setTempFiles([]);
                  }}
                  className="text-slate-400 hover:bg-slate-100 p-1 rounded"
                >
                  <X size={16} />
                </button>
              </div>
            </>
          ) : (
            <>
              <span
                className={`text-sm font-semibold ${field.type === "computed" || field.disabled
                  ? "text-slate-500"
                  : "text-slate-800"
                  }`}
              >
                {field.name === "adCost" ? <p>{isCalculating ? "Calculating..." : adCost}</p> : field.type === "date"
                  ? formatDateDisplay(value)
                  : field.type === "image" && hasImages
                    ? (Array.isArray(value) ? value : [value]).map((link, idx) => (
                      <p key={idx}>
                        Image {idx + 1}:{" "}
                        <a
                          href={link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-blue-500 underline pl-2"
                        >
                          {link}
                        </a>
                      </p>
                    ))
                    : field.type === "image"
                      ? "No images uploaded"
                      : value ?? "-"}
              </span>
              {!field.disabled && field.type !== "computed" && (
                <button
                  onClick={() => setEditField(field.name)}
                  title="Edit"
                  className={`transition-opacity p-1 hover:text-slate-900 ${field.name === "saleman" ? "opacity-100 text-slate-500" : "opacity-0 group-hover:opacity-100 text-slate-300"}`}
                >
                  <Pencil size={14} />
                </button>
              )}
            </>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="px-1 bg-gray-50">
      {websiteFields.map((section) => (
        <div key={section.section} className="mb-6">
          <h2 className="text-sm font-bold uppercase text-slate-600 mb-2">
            {section.section}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {section.fields.map((field) => renderField(field))}
          </div>
        </div>
      ))}
    </div>
  );
};

export default SalesDetailModal;
