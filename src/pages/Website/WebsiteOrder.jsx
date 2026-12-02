import { useState, useCallback, useMemo } from "react";
import { confirmDialog, promptDialog } from "../../components/Modal/dialogs";
import { Loader2 } from "lucide-react";
import { EditableSmartTable } from "../../components/Table/Table";
import { useWebsiteOrders } from "../../hooks/website/useWebsiteOrders";
import { useAddWebsiteSales } from "../../hooks/Sales/useAddWebsiteSales";
import { findPossibleDuplicate } from "../sales/utils/possibleDuplicate";
import { BaseModal } from "../../components/Modal/BaseModal";
import WebsiteOrderModal from "./components/WebsiteModal";
import { getWebsiteOrderColumns } from "./utils/Columns";
import { useSales } from "../../hooks/Sales/useSales";
import { useUpdateWebsiteOrder } from "../../hooks/website/useEditWebsiteOrder";
import toast from "react-hot-toast";
import { sendOrderEmail } from "./utils/sendOrderEmail";

const PRODUCTS = ["Simple Mug", "Magic Mug", "Window Mug"];

function WebsiteOrder() {
  const { orderWebsite, isLoading } = useWebsiteOrders();
  const { addWebsiteSales, isLoading: isAdding } = useAddWebsiteSales();
  const { Sales, isLoading: isSaling } = useSales();
  const { updateOrder, isUpdating } = useUpdateWebsiteOrder();

  const [selectedOrder, setSelectedOrder] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [addingId, setAddingId] = useState(null);

  const [designOrder, setDesignOrder] = useState(null);
  const [designModalOpen, setDesignModalOpen] = useState(false);

  console.log(orderWebsite);

  const handleAddToSales = useCallback(
    async (order) => {
      if (!order || addingId) return;
      const { lines, ...rest } = order; // one sale per product of the website order
      if (!lines?.length) return;

      const dup = findPossibleDuplicate(lines[0], Sales, { by: "date" });
      if (
        dup &&
        !(await confirmDialog({ title: "Possible duplicate", message: "A sale with the same phone, product and amount was already added from another website order at almost the same time. Add this one too?", confirmText: "Add this one too" }))
      ) {
        return;
      }

      setAddingId(order.id);

      addWebsiteSales(lines, {
        onSuccess: async () => {
          toast.success(`${lines.length} sale${lines.length > 1 ? "s" : ""} added successfully!`);
          const totalAmount = lines.reduce((t, l) => t + (Number(l.totalAmount) || 0), 0);
          await sendOrderEmail({ ...rest, totalAmount }, selectedOrder);
          setAddingId(null);
          setIsModalOpen(false);
        },
        onError: (err) => {
          console.error(err);
          alert(err?.name === "DuplicateSaleError" ? err.message : "Failed to add sale");
          setAddingId(null);
        },
      });
    },
    [addWebsiteSales, addingId, selectedOrder, Sales],
  );

  const columns = useMemo(
    () =>
      getWebsiteOrderColumns({
        onAddClick: (row) => {
          setSelectedOrder(row);
          setIsModalOpen(true);
        },
        onDesignClick: (row) => {
          setDesignOrder(row);
          setDesignModalOpen(true);
        },
        onActivate: (row) => {
          updateOrder({ id: row.id, active: true });
        },
        onDeactivate: (row) => {
          updateOrder({ id: row.id, active: false });
        },
        addingId,
        Sales,
        isUpdating,
      }),
    [addingId, Sales, isUpdating, updateOrder],
  );

  const handleDownload = async (url) => {
    try {
      const res = await fetch(url);
      const blob = await res.blob();

      const blobUrl = window.URL.createObjectURL(blob);

      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = "product-img.jpg";
      document.body.appendChild(a);
      a.click();

      a.remove();
      window.URL.revokeObjectURL(blobUrl);
    } catch (err) {
      console.error("Download failed", err);
    }
  };

  if (isLoading && (!orderWebsite || orderWebsite.length === 0)) {
    return (
      <div className="w-full h-80 flex flex-col items-center justify-center">
        <Loader2 className="w-8 h-8 text-blue-600 animate-spin mb-3" />
        <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">
          Loading Website Orders...
        </p>
      </div>
    );
  }

  return (
    <div className="p-6">
      <EditableSmartTable
        columns={columns}
        data={orderWebsite || []}
        searchKeys={["email", "address", "username", "phone"]}
        enablePagination
        pageSize={20}
      />

      <BaseModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Add TO Sales "
      >
        <WebsiteOrderModal
          onSave={handleAddToSales}
          editData={selectedOrder}
          categories={PRODUCTS}
          isLoading={isAdding || isSaling}
        />
      </BaseModal>

      <BaseModal
        isOpen={designModalOpen}
        onClose={() => setDesignModalOpen(false)}
        title="Design Instructions"
        size="default"
      >
        <div className="space-y-6 text-gray-800">
          <div className="overflow-y-auto max-h-[60vh]">
            <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">
              {designOrder?.designInstruction || "No instructions provided."}
            </p>
          </div>



          {/* {(designOrder?.designImage || designOrder?.designImages) && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {[]
                .concat(designOrder.designImage || [])
                .concat(designOrder.designImages || [])
                .map((img, index) => (
                  <div key={index} className="flex flex-col items-start">
                    
                    <a
                      href={img}
                      target="_blank"
                      rel="noreferrer"
                      className="text-indigo-600 hover:text-indigo-800 underline text-sm mb-1"
                    >
                      View Full Image
                    </a>

                   
                    <button
                      onClick={() => handleDownload(img)}
                      className="px-3 py-1 bg-indigo-600 text-white rounded text-xs hover:bg-indigo-700 transition"
                    >
                      Download Image
                    </button>
                  </div>
                ))}
            </div>
          )} */}


          {/* {designOrder?.designImages?.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {designOrder.designImages.flatMap((item) => {
                const productTitle = item.product?.title || "Product"; // fallback title
                
                return (item.images || []).map((img, idx) => ({
                  url: img,
                  label: `Image for ${productTitle} – Image ${idx + 1}`,
                }));
              }).map((imgObj, index) => (
                <div key={index} className="flex flex-col items-start">
                 
                  <span className="text-gray-600 text-sm font-semibold mb-1">
                    {imgObj.label}
                  </span>

                 
                  <a
                    href={imgObj.url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-indigo-600 hover:text-indigo-800 underline text-sm mb-1"
                  >
                    View Full Image
                  </a>

               
                  <button
                    onClick={() => handleDownload(imgObj.url)}
                    className="px-3 py-1 bg-indigo-600 text-white rounded text-xs hover:bg-indigo-700 transition"
                  >
                    Download Image
                  </button>
                </div>
              ))}
            </div>
          )} */}


          {(designOrder?.designImage || designOrder?.designImages)?.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {[
                // 1️⃣ Handle single designImage (string or array)
                ...(Array.isArray(designOrder.designImage)
                  ? designOrder.designImage
                  : designOrder.designImage
                    ? [designOrder.designImage]
                    : []),

                // 2️⃣ Handle designImages (mixed array)
                ...(Array.isArray(designOrder.designImages)
                  ? designOrder.designImages.flatMap((item, idx) => {
                    // Case: item is a string
                    if (typeof item === "string") {
                      return { url: item, label: `Image ${idx + 1}` };
                    }

                    // Case: item is an object with images array
                    if (Array.isArray(item.images)) {
                      const productTitle = item.product?.title || "Product";
                      return item.images.map((img, i) => ({
                        url: img,
                        label: `Image for ${productTitle} – ${i + 1}`,
                      }));
                    }

                    return [];
                  })
                  : []),
              ].map((imgObj, index) => {
                // If imgObj is just a string (from designImage or string in designImages), convert to object
                const finalObj =
                  typeof imgObj === "string" ? { url: imgObj, label: `Image ${index + 1}` } : imgObj;

                return (
                  <div key={index} className="flex flex-col items-start">
                    {/* Image label */}
                    <span className="text-gray-600 text-sm font-semibold mb-1">
                      {finalObj.label}
                    </span>

                    {/* View full image link */}
                    <a
                      href={finalObj.url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-indigo-600 hover:text-indigo-800 underline text-sm mb-1"
                    >
                      View Full Image
                    </a>

                    {/* Download button */}
                    <button
                      onClick={() => handleDownload(finalObj.url)}
                      className="px-3 py-1 bg-indigo-600 text-white rounded text-xs hover:bg-indigo-700 transition"
                    >
                      Download Image
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </BaseModal>
    </div>
  );
}

export default WebsiteOrder;
