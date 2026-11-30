import { useState } from "react";
import { collection, writeBatch, doc, Timestamp } from "firebase/firestore";
import { db } from "../../firebase/firebase";
import { Loader2, FileJson, CheckCircle, AlertTriangle } from "lucide-react";

export default function FirestoreJsonUploader() {
  const [collectionName, setCollectionName] = useState("");
  const [jsonData, setJsonData] = useState(null);
  const [jsonFileName, setJsonFileName] = useState("");
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState(null);

  // ==========================================
  // 🔥 SAFE DATE NORMALIZER (FIXED FOR DD/MM/YYYY)
  // ==========================================
  const normalizeToTimestamp = (value) => {
    
    // 1. Already Firestore Timestamp
    if (value instanceof Timestamp) return value;

    // 2. JS Date Object
    if (value instanceof Date && !isNaN(value.getTime())) {
      return Timestamp.fromDate(value);
    }

    // 3. String handling
    if (typeof value === "string") {
      // 🚨 FIX: Check for DD/MM/YYYY or DD/MM/YY FIRST
      // This ensures 01/11/2025 is read as Day:1, Month:11 (Nov 1st)
      // instead of default JS behavior (Jan 11th)
      const dmyMatch = value.match(
        /^(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{2}|\d{4})$/,
      );

      if (dmyMatch) {
        let [, day, month, year] = dmyMatch.map(Number);

        // Handle 2-digit years (e.g., 25 -> 2025)
        if (year < 100) year += year < 50 ? 2000 : 1900;

        // Create date (Month is 0-indexed in JS, so subtract 1)
        const date = new Date(year, month - 1, day);

        if (!isNaN(date.getTime())) {
          return Timestamp.fromDate(date);
        }
      }

      // 4. Fallback to standard ISO / RFC date (e.g., 2025-11-01)
      if (!isNaN(Date.parse(value))) {
        return Timestamp.fromDate(new Date(value));
      }
    }

    // Fallback → return original value untouched
    return value;
  };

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

    if (jsonData.length > 500) {
      setStatus({
        type: "error",
        message: "Firestore batch limit exceeded (max 500 documents)",
      });
      return;
    }

    setLoading(true);

    try {
      const batch = writeBatch(db);
      const colRef = collection(db, collectionName.trim());

      jsonData.forEach((item, index) => {
        // 🧹 Clean invalid fields
        let cleanItem = Object.fromEntries(
          Object.entries(item || {}).filter(
            ([key, value]) => key && value !== undefined && value !== "",
          ),
        );

        // 🔥 Normalize common date fields
        ["date", "createdAt", "updatedAt"].forEach((field) => {
          if (cleanItem[field]) {
            cleanItem[field] = normalizeToTimestamp(cleanItem[field]);
          }
        });

        if (!Object.keys(cleanItem).length) {
          throw new Error(`Invalid document at index ${index}`);
        }

        const docRef = doc(colRef);
        batch.set(docRef, cleanItem);
      });

      await batch.commit();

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
