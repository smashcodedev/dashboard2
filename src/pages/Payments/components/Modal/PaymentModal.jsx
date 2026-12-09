import { useCallback, useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { DynamicForm } from "../../../../components/form/DynamicForm";
import { paymentsFields } from "../AddPayments";
import PaymentAdvanceNote from "./../PaymentAdvanceNote";
import { checkPaymentAgainstOrders } from "../../utils/advanceCheck";

const PaymentsModal = ({
  isOpen,
  onClose,
  onSave,
  editData,
  isLoading,
  Sales,
}) => {
  const { control, handleSubmit, reset, watch, setValue } = useForm({
    defaultValues: {
      date: new Date(),
      source: "",
      amount: 0,
      orderIds: [],
      comments: "",
    },
  });

  const [dropdownOpen, setDropdownOpen] = useState(false);

  useEffect(() => {
    if (editData) {
      const mappedOrderIds = editData.orderIds.map((id) => {
        const sale = Sales?.find((s) => s.id === id);
        return sale ? sale.orderId : id;
      });

      reset({
        date: editData.date?.toDate
          ? editData.date.toDate()
          : new Date(editData.date),
        source: editData.source,
        amount: editData.amount,
        orderIds: mappedOrderIds,
        comments: editData.comments || "",
      });
    } else {
      reset({
        date: new Date(),
        source: "",
        amount: 0,
        orderIds: [],
        comments: "",
      });
    }
  }, [editData, reset, Sales]);

  const onSubmit = (data) => {

    // const selectedDocIds = Sales
    //   ? Sales.filter((s) => data.orderIds.includes(s.orderId)).map((s) => s.id)
    //   : data.orderIds;
    const normalizedOrderIds = new Set(data.orderIds.map(String));

    const selectedDocIds = Sales
      ? Sales
        .filter((s) => normalizedOrderIds.has(String(s.orderId)))
        .map((s) => s.id)
      : data.orderIds;

    // Pass doc IDs to parent save handler
    onSave({ ...data, orderIds: selectedDocIds, amount: Number(data.amount) });
  };

  const pendingSales = useMemo(() => {
    if (!Sales) return [];
    return Sales.filter((sale) => sale.paymentStatus === "Pending");
  }, [Sales]);

  const watchedOrderIds = watch("orderIds") || [];

  const selectedOrderIds = useMemo(() => watchedOrderIds, [watchedOrderIds]);
  const amountCheck = checkPaymentAgainstOrders({ amount: watch("amount"), selectedOrderIds, sales: Sales });

  const handleCheck = useCallback(
    (orderId) => {
      if (selectedOrderIds.includes(orderId)) {
        setValue(
          "orderIds",
          selectedOrderIds.filter((v) => v !== orderId),
        );
      } else {
        setValue("orderIds", [...selectedOrderIds, orderId]);
      }
    },
    [selectedOrderIds, setValue],
  );

  if (!isOpen) return null;

  const filteredSections = paymentsFields.map((section) => ({
    ...section,
    fields: section.fields.filter((f) => f.name !== "paymentsToBeReceived"),
  }));

  return (
    <div className="p-6">
      <div className="mb-4 relative">
        <button
          type="button"
          onClick={() => setDropdownOpen((prev) => !prev)}
          className="bg-gray-800 text-white px-4 py-2 rounded-md text-sm"
        >
          {dropdownOpen ? "Close Pending Orders" : "Select Pending Orders"}
        </button>
        {dropdownOpen && (
          <div className="absolute z-10 mt-2 w-full max-h-60 overflow-y-auto bg-slate-400 border border-gray-300 rounded-md p-2 shadow-md">
            {isLoading && (
              <div className="text-sm text-gray-500">Loading...</div>
            )}
            {!isLoading && pendingSales.length === 0 && (
              <div className="text-sm text-gray-500">No pending orders</div>
            )}
            {!isLoading &&
              pendingSales.map((p) => (
                <label
                  key={p.id}
                  className="flex items-center gap-2 text-sm cursor-pointer mb-1"
                >
                  <input
                    type="checkbox"
                    checked={selectedOrderIds.includes(p.orderId)}
                    onChange={() => handleCheck(p.orderId)}
                    className="accent-green-500"
                  />
                  <span>
                    {p.orderId} - {p.customerName}
                  </span>
                </label>
              ))}
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <DynamicForm
          sections={filteredSections}
          control={control}
          register={(name, rules) => control.register(name, rules)}
          computedValues={{}}
        />

        <div className="flex justify-end mt-4">
          <button
            type="submit"
            disabled={isLoading}
            className="bg-blue-600 text-white px-6 py-2 rounded-md hover:opacity-90"
          >
            {editData ? "Update Payment" : "Add Payment"}
          </button>
        </div>
        <PaymentAdvanceNote check={amountCheck} />
      </form>
    </div>
  );
};

export default PaymentsModal;
