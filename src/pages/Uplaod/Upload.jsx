import { useState } from "react";
import { confirmDialog, promptDialog } from "../../components/Modal/dialogs";
import { Timestamp } from "firebase/firestore";
import { tracedBulk } from "../../api/trace/tracedWrite";
import { normalizeToTimestamp } from "./normalizeDate";
import { Loader2, FileJson, CheckCircle, AlertTriangle } from "lucide-react";

const UPLOAD_COLLECTIONS = ["sales", "payments", "marketing", "damag", "inventory", "assests", "things", "costing", "ordersFromWebsite"];

export default function FirestoreJsonUploader() {
  const [collectionName, setCollectionName] = useState("");
  const [jsonData, setJsonData] = useState(null);
  const [jsonFileName, setJsonFileName] = useState("");
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState(null);

  // ==========================================
  // 🔥 SAFE DATE NORMALIZER (FIXED FOR DD/MM/YYYY)
  // ==========================================
  // ==========================================
  // 📂 READ JSON FILE
  // ==========================================
  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setJsonFileName(file.name);
    setStatus(null);

    const reader = new FileReader();

    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target.result);

        if (!Array.isArray(parsed)) {
          throw new Error("JSON must be an array of objects");
        }

        setJsonData(parsed);
        setStatus({
          type: "info",
          message: `Loaded ${parsed.length} records from ${file.name}`,
        });
      } catch (err) {
        setJsonData(null);
        setJsonFileName("");
        setStatus({
          type: "error",
          message: "Invalid JSON file. Must be an array of objects",
        });
      }
    };

    reader.readAsText(file);
  };

  // ==========================================
  // 🚀 UPLOAD TO FIRESTORE
  // ==========================================
  const handleSubmit = async () => {
    setStatus(null);

    if (!collectionName.trim()) {
      setStatus({ type: "error", message: "Collection name is required" });
      return;
    }

    if (!jsonData?.length) {
      setStatus({ type: "error", message: "JSON file is empty or missing" });
      return;
    }

    if (!UPLOAD_COLLECTIONS.includes(collectionName.trim())) {
      setStatus({ type: "error", message: `Collection must be one of: ${UPLOAD_COLLECTIONS.join(", ")}` });
      return;
    }

    if (jsonData.length > 450) {
      setStatus({
        type: "error",
        message: "Firestore batch limit exceeded (max 450 documents)",
      });
      return;
    }

    setLoading(true);

    try {
      const items = [];

      const delivWarn = [];
      jsonData.forEach((item, index) => {
        // 🧹 Clean invalid fields
        let cleanItem = Object.fromEntries(
          Object.entries(item || {}).filter(
            ([key, value]) => key && value !== undefined && value !== "",
          ),
        );

        // Normalize date fields. A value that is not a real date stops the whole upload (nothing is saved), instead of saving junk.
        ["date", "createdAt", "updatedAt", "deliveredAt", "returnedAt", "inProgressAt", "underAttempt"].forEach((field) => {
          if (cleanItem[field] !== undefined) {
            const ts = normalizeToTimestamp(cleanItem[field]);
            if (!ts) throw new Error(`Row ${index + 1}: "${field}" is not a valid date (${JSON.stringify(cleanItem[field])}). Nothing was saved.`);
            cleanItem[field] = ts;
          }
        });
        if (cleanItem.deliveredAt && cleanItem.date && cleanItem.deliveredAt.toMillis() < cleanItem.date.toMillis()) delivWarn.push(index + 1);

        if (!Object.keys(cleanItem).length) {
          throw new Error(`Invalid document at index ${index}`);
        }

        items.push({ data: cleanItem });
      });

      if (delivWarn.length && !(await confirmDialog({ title: "Delivered before it was ordered", message: `Rows ${delivWarn.slice(0, 20).join(", ")}${delivWarn.length > 20 ? " ..." : ""} have a delivered date earlier than the order date. Upload anyway?`, confirmText: "Upload anyway" }))) { setStatus({ type: "error", message: "Upload cancelled. Nothing was saved." }); return; }
      // 450 or fewer: one group, so all of it is saved or none of it
      await tracedBulk({
        tab: "Upload",
        action: "add",
        collection: collectionName.trim(),
        items,
        label: (n) => `Upload: added ${n} ${collectionName.trim()} ${n === 1 ? "record" : "records"}`,
      });

      setStatus({
        type: "success",
        message: `Uploaded ${jsonData.length} documents successfully`,
      });

      setJsonData(null);
      setJsonFileName("");
      setCollectionName("");
    } catch (err) {
      setStatus({
        type: "error",
        message: err.message || "Failed to upload data to Firestore",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto p-6 space-y-5 bg-gray-300  border border-gray-800 rounded-xl shadow-lg">
      <h1 className="text-xl font-semibold text-gray-800">
        Firestore JSON Bulk Upload
      </h1>

      {/* STATUS */}
      {status && (
        <div
          className={`flex items-start gap-2 p-3 rounded-md text-sm border ${
            status.type === "success"
              ? "bg-green-900/20 border-green-700 text-green-700"
              : status.type === "error"
                ? "bg-red-900/20 border-red-700 text-red-700"
                : "bg-blue-100/20 border-blue-700 text-blue-700"
          }`}
        >
          {status.type === "success" && <CheckCircle size={16} />}
          {status.type === "error" && <AlertTriangle size={16} />}
          {status.type === "info" && <FileJson size={16} />}
          <span>{status.message}</span>
        </div>
      )}

      {/* Collection Name */}
      <div>
        <label className="text-sm text-gray-800 font-bold">
          Collection Name
        </label>
        <input
          value={collectionName}
          onChange={(e) => setCollectionName(e.target.value)}
          placeholder="e.g. sales"
          className="w-full mt-1  border border-gray-700 text-gray-800 rounded px-3 py-2"
        />
      </div>

      {/* JSON File */}
      <div>
        <label className="text-sm text-gray-900 font-bold">JSON File</label>
        <input
          type="file"
          accept="application/json"
          onChange={handleFileUpload}
          className="w-full mt-1 text-gray-300"
        />

        {jsonFileName && (
          <div className="flex items-center gap-2 mt-2 text-sm text-gray-300">
            <FileJson size={16} />
            <span>{jsonFileName}</span>
            <span className="text-gray-500">({jsonData?.length} docs)</span>
          </div>
        )}
      </div>

      {/* Submit */}
      <button
        onClick={handleSubmit}
        disabled={loading}
        className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded disabled:opacity-60"
      >
        {loading && <Loader2 className="animate-spin" size={18} />}
        {loading ? "Uploading..." : "Upload JSON"}
      </button>

      <p className="text-xs text-gray-500">
        Firestore batch limit: 500 documents
      </p>
    </div>
  );
}
