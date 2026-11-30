import React, { useState, useMemo, useEffect } from "react";
import { motion } from "framer-motion";
import DatePicker from "react-datepicker";
import {
  X,
  ChevronDown,
  Calendar,
  Tag,
  Hash,
  Coins,
  User,
  Phone,
  Mail,
  MapPin,
  Clipboard
} from "lucide-react";
import { FormField } from "./FormField";
import "react-datepicker/dist/react-datepicker.css";

const PRODUCT_TYPES = [
  "Simple Mug",
  "Magic Mug",
  "Window Mug",
  "Thermocol Sheet",
  "Single Flyer",
  "Double Flyer"
];

const PAYMENT_STATUS = ["Pending", "Completed", "Failed"];
const ORDER_STATUS = ["In-Progress", "Shipped", "Delivered", "Cancelled"];

const SalesModal = ({ isOpen, onClose, onSave, editData, isLoading }) => {
  const [form, setForm] = useState({
    date: new Date(),
    customerName: "",
    phone: "",
    email: "",
    city: "",
    productType: "Window Mug",
    quantity: "",
    salesPrice: "",
    productCost: "",
    tax: "",
    additionalCost: "",
    additionalCostDesc: "",
    designCost: "",
    darazCommission: "",
    paymentFee: "",
    handleFee: "",
    paymentStatus: "Pending",
    paymentToReceive: "",
    netProfit: "",
    totalAmount: "",
    freeShipping: "",
    trackingId: "",
    orderStatus: "In-Progress",
  });

  // SAFE DATE PARSING
  useEffect(() => {
    if (editData) {
      const parseDate = (d) => {
        if (!d) return new Date();
        if (typeof d.toDate === "function") return d.toDate();
        const attempt = new Date(d);
        return isNaN(attempt.getTime()) ? new Date() : attempt;
      };

      setForm({
        date: parseDate(editData.date),
        customerName: editData.customerName || "",
        phone: editData.phone || "",
        email: editData.email || "",
        city: editData.city || "",
        productType: editData.productType || "Window Mug",
        quantity: editData.quantity || "",
        salesPrice: editData.salesPrice || "",
        productCost: editData.productCost || "",
        tax: editData.tax || "",
        additionalCost: editData.additionalCost || "",
        additionalCostDesc: editData.additionalCostDesc || "",
        designCost: editData.designCost || "",
        darazCommission: editData.darazCommission || "",
        paymentFee: editData.paymentFee || "",
        handleFee: editData.handleFee || "",
        paymentStatus: editData.paymentStatus || "Pending",
        paymentToReceive: editData.paymentToReceive || "",
        netProfit: editData.netProfit || "",
        totalAmount: editData.totalAmount || "",
        freeShipping: editData.freeShipping || "",
        trackingId: editData.trackingId || "",
        orderStatus: editData.orderStatus || "In-Progress",
      });
    }
  }, [editData, isOpen]);

  const inputBaseStyle =
    "w-full pl-10 pr-4 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded text-sm outline-none focus:border-green-500 transition-all focus:ring-2 focus:ring-green-500/10";

  const totalAmount = useMemo(() => {
    return (
      Number(form.quantity || 0) * Number(form.salesPrice || 0) +
      Number(form.tax || 0) +
      Number(form.additionalCost || 0) +
      Number(form.paymentFee || 0) +
      Number(form.handleFee || 0)
    ).toFixed(2);
  }, [
    form.quantity,
    form.salesPrice,
    form.tax,
    form.additionalCost,
    form.paymentFee,
    form.handleFee,
  ]);

  const netProfit = useMemo(() => {
    return (
      totalAmount -
      (Number(form.productCost || 0) +
        Number(form.designCost || 0) +
        Number(form.darazCommission || 0) +
        Number(form.freeShipping || 0))
    ).toFixed(2);
  }, [
    totalAmount,
    form.productCost,
    form.designCost,
    form.darazCommission,
    form.freeShipping,
  ]);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({
      ...form,
      totalAmount,
      netProfit,
    });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-slate-950/40 backdrop-blur-sm"
      />
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 10 }}
        className="relative bg-white dark:bg-slate-900 w-full max-w-3xl rounded-xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-visible"
      >
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center">
          <h3 className="text-xs font-black uppercase tracking-widest text-slate-700 dark:text-slate-300">
            {editData ? "Modify Sale" : "New Sale"}
          </h3>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        <form className="p-6 space-y-5 grid grid-cols-1 md:grid-cols-2 gap-4" onSubmit={handleSubmit}>
          <FormField label="Date" icon={Calendar}>
            <DatePicker
              selected={form.date}
              onChange={(d) => setForm({ ...form, date: d })}
              className={inputBaseStyle}
              wrapperClassName="w-full"
              dateFormat="dd/MM/yyyy"
              popperClassName="z-[200]"
            />
          </FormField>

          <FormField label="Customer Name" icon={User}>
            <input
              type="text"
              value={form.customerName}
              onChange={(e) => setForm({ ...form, customerName: e.target.value })}
              className={inputBaseStyle}
            />
          </FormField>

          <FormField label="Phone" icon={Phone}>
            <input
              type="text"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className={inputBaseStyle}
            />
          </FormField>

          <FormField label="Email" icon={Mail}>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className={inputBaseStyle}
            />
          </FormField>

          <FormField label="City" icon={MapPin}>
            <input
              type="text"
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              className={inputBaseStyle}
            />
          </FormField>

          <FormField label="Product Type" icon={Tag}>
            <div className="relative w-full">
              <select
                value={form.productType}
                onChange={(e) => setForm({ ...form, productType: e.target.value })}
                className={`${inputBaseStyle} appearance-none pr-10 cursor-pointer`}
              >
                {PRODUCT_TYPES.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={14}/>
            </div>
          </FormField>

          <FormField label="Quantity" icon={Hash}>
            <input
              type="number"
              value={form.quantity}
              onChange={(e) => setForm({ ...form, quantity: e.target.value })}
              className={inputBaseStyle}
            />
          </FormField>

          <FormField label="Sales Price" icon={Coins}>
            <input
              type="number"
              step="0.01"
              value={form.salesPrice}
              onChange={(e) => setForm({ ...form, salesPrice: e.target.value })}
              className={inputBaseStyle}
            />
          </FormField>

          <FormField label="Tax" icon={Coins}>
            <input
              type="number"
              step="0.01"
              value={form.tax}
              onChange={(e) => setForm({ ...form, tax: e.target.value })}
              className={inputBaseStyle}
            />
          </FormField>

          <FormField label="Additional Cost" icon={Coins}>
            <input
              type="number"
              value={form.additionalCost}
              onChange={(e) => setForm({ ...form, additionalCost: e.target.value })}
              className={inputBaseStyle}
            />
          </FormField>

          <FormField label="Additional Cost Description" icon={Clipboard}>
            <input
              type="text"
              value={form.additionalCostDesc}
              onChange={(e) => setForm({ ...form, additionalCostDesc: e.target.value })}
              className={inputBaseStyle}
            />
          </FormField>

          <FormField label="Design Cost" icon={Coins}>
            <input
              type="number"
              value={form.designCost}
              onChange={(e) => setForm({ ...form, designCost: e.target.value })}
              className={inputBaseStyle}
            />
          </FormField>

          <FormField label="Daraz Commission" icon={Coins}>
            <input
              type="number"
              value={form.darazCommission}
              onChange={(e) => setForm({ ...form, darazCommission: e.target.value })}
              className={inputBaseStyle}
            />
          </FormField>

          <FormField label="Payment Fee" icon={Coins}>
            <input
              type="number"
              value={form.paymentFee}
              onChange={(e) => setForm({ ...form, paymentFee: e.target.value })}
              className={inputBaseStyle}
            />
          </FormField>

          <FormField label="Handle Fee" icon={Coins}>
            <input
              type="number"
              value={form.handleFee}
              onChange={(e) => setForm({ ...form, handleFee: e.target.value })}
              className={inputBaseStyle}
            />
          </FormField>

          <FormField label="Payment Status" icon={Tag}>
            <div className="relative w-full">
              <select
                value={form.paymentStatus}
                onChange={(e) => setForm({ ...form, paymentStatus: e.target.value })}
                className={`${inputBaseStyle} appearance-none pr-10 cursor-pointer`}
              >
                {PAYMENT_STATUS.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={14}/>
            </div>
          </FormField>

          <FormField label="Tracking ID" icon={Clipboard}>
            <input
              type="text"
              value={form.trackingId}
              onChange={(e) => setForm({ ...form, trackingId: e.target.value })}
              className={inputBaseStyle}
            />
          </FormField>

          <FormField label="Order Status" icon={Tag}>
            <div className="relative w-full">
              <select
                value={form.orderStatus}
                onChange={(e) => setForm({ ...form, orderStatus: e.target.value })}
                className={`${inputBaseStyle} appearance-none pr-10 cursor-pointer`}
              >
                {ORDER_STATUS.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={14}/>
            </div>
          </FormField>

          {/* TOTAL & NET PROFIT */}
          <div className="col-span-full p-4 bg-green-50/50 dark:bg-green-900/10 border border-green-100 dark:border-green-800/50 rounded-lg flex justify-between items-center">
            <span className="text-[10px] font-black uppercase text-green-600 tracking-widest">Total Amount</span>
            <span className="text-lg font-black text-green-700 dark:text-green-400">Rs. {totalAmount}</span>
          </div>

          <div className="col-span-full p-4 bg-blue-50/50 dark:bg-blue-900/10 border border-blue-100 dark:border-blue-800/50 rounded-lg flex justify-between items-center">
            <span className="text-[10px] font-black uppercase text-blue-600 tracking-widest">Net Profit</span>
            <span className="text-lg font-black text-blue-700 dark:text-blue-400">Rs. {netProfit}</span>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="col-span-full w-full py-3 bg-slate-900 dark:bg-green-600 text-white text-xs font-bold rounded uppercase tracking-widest hover:opacity-90 transition-all shadow-xl shadow-green-500/10"
          >
            {isLoading ? "Saving..." : editData ? "Update Sale" : "Save Sale"}
          </button>
        </form>
      </motion.div>
    </div>
  );
};

export default SalesModal;
