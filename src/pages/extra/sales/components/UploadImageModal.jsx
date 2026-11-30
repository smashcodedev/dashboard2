// import { useState } from "react";
// import { BaseModal } from "../../../../components/Modal/BaseModal";
// import { uploadImage } from "../../../../api/UploadImage";
// import { Loader2 } from "lucide-react";

// export const UploadImageModal = ({ isOpen, onUpload, onClose }) => {
//   const [file, setFile] = useState(null);
//   const [isUploading, setIsUploading] = useState(false);
//   const [error, setError] = useState("");

//   const handleFileChange = (e) => {
//     setFile(e.target.files[0]);
//     setError("");
//   };

//   const handleUpload = async () => {
//     if (!file) {
//       setError("Please select an image");
//       return;
//     }

//     setIsUploading(true);

//     try {
//       const link = await uploadImage(file);
//       onUpload(link); // send link to parent component
//     } catch (err) {
//       console.error(err);
//       setError("Upload failed. Try again.");
//     } finally {
//       setIsUploading(false);
//     }
//   };

//   return (
//     <BaseModal
//       isOpen={isOpen}
//       onClose={() => onClose()}
//       title="Upload Packed Image"
//     >
//       <div className="flex flex-col gap-4">
//         <input type="file" accept="image/*" onChange={handleFileChange} />
//         {error && <p className="text-red-600 text-sm">{error}</p>}
//         <button
//           onClick={handleUpload}
//           disabled={isUploading}
//           className="bg-blue-600 text-white px-4 py-2 rounded"
//         >
//           {isUploading ? (
//             <Loader2 className="w-4 h-4 animate-spin inline" />
//           ) : (
//             "Upload"
//           )}
//         </button>
//       </div>
//     </BaseModal>
//   );
// };

import { useState, useEffect } from "react";
import { BaseModal } from "../../../../components/Modal/BaseModal";
import { uploadImage } from "../../../../api/UploadImage";
import { Loader2, X } from "lucide-react";

export const MultiImageUploadModal = ({
  isOpen,
  onClose,
  onUpload,
  maxImages = 1,
  title = "Upload Images",
}) => {
  const [files, setFiles] = useState([]);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isOpen) {
      setFiles([]);
      setError("");
      setIsUploading(false);
    }
  }, [isOpen]);

  // const handleFileChange = (e) => {
  //   const selected = Array.from(e.target.files || []);

  //   if (selected.length > maxImages) {
  //     setError(`You can upload only ${maxImages} image(s).`);
  //     return;
  //   }

  //   setFiles(selected);
  //   setError("");
  // };

  const handleFileChange = (e) => {
    const selected = Array.from(e.target.files || []);

    if (selected.length === 0) return;

    setFiles((prev) => {
      const combined = [...prev, ...selected];

      if (combined.length > maxImages) {
        setError(`You can upload only ${maxImages} image(s).`);
        return prev;
      }

      setError("");
      return combined;
    });

    // reset input so same file can be selected again if needed
    e.target.value = "";
  };

  const removeFile = (index) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleUpload = async () => {
    if (files.length === 0) {
      setError("Please select image(s)");
      return;
    }

    if (files.length !== maxImages) {
      setError(`Please upload exactly ${maxImages} image(s).`);
      return;
    }

    setIsUploading(true);

    try {
      const links = await Promise.all(files.map((file) => uploadImage(file)));

      onUpload(links); // 🔥 always array
    } catch (err) {
      console.error(err);
      setError("Failed to upload images. Try again.");
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <BaseModal isOpen={isOpen} onClose={onClose} title={title}>
      <div className="flex flex-col gap-4">
        <input
          type="file"
          accept="image/*"
          multiple
          onChange={handleFileChange}
        />

        {files.length > 0 && (
          <div className="flex flex-col gap-2">
            {files.map((file, index) => (
              <div
                key={index}
                className="flex items-center justify-between border px-2 py-1 rounded"
              >
                <span className="text-sm truncate text-gray-500">
                  {file.name}
                </span>
                <button
                  onClick={() => removeFile(index)}
                  className="text-red-500"
                >
                  <X size={16} />
                </button>
              </div>
            ))}
          </div>
        )}

        <p className="text-sm text-gray-500">Required images: {maxImages}</p>

        {error && <p className="text-red-600 text-sm">{error}</p>}

        <button
          onClick={handleUpload}
          disabled={isUploading}
          className="bg-blue-600 text-white px-4 py-2 rounded disabled:opacity-60"
        >
          {isUploading ? (
            <Loader2 className="w-4 h-4 animate-spin inline" />
          ) : (
            "Upload"
          )}
        </button>
      </div>
    </BaseModal>
  );
};
