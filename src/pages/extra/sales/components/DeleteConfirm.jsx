// import { Loader2, Trash2 } from "lucide-react";
// import { BaseModal } from "../../../../components/Modal/BaseModal";

// export const DeleteConfirmModal = ({
//   isOpen,
//   onClose,
//   onConfirm,
//   isDeleting = false,
//   title = "Confirm Delete",
//   description = "Are you sure you want to delete this item? This action cannot be undone.",
//   confirmText = "Delete",
// }) => {
//   return (
//     <BaseModal isOpen={isOpen} onClose={onClose} title={title}>
//       <div className="flex flex-col gap-4">
//         <p className="text-sm text-slate-600">{description}</p>

//         <div className="flex justify-end gap-3 pt-4">
//           <button
//             onClick={onClose}
//             disabled={isDeleting}
//             className="px-4 py-2 rounded-lg text-sm font-medium
//                        bg-blue-600 hover:bg-blue-300 transition
//                        disabled:opacity-60"
//           >
//             Cancel
//           </button>

//           <button
//             onClick={onConfirm}
//             disabled={isDeleting}
//             className="px-4 py-2 rounded-lg text-sm font-semibold
//                        text-white bg-red-600 hover:bg-red-500 transition
//                        flex items-center gap-2
//                        disabled:opacity-60"
//           >
//             {isDeleting ? (
//               <Loader2 className="w-4 h-4 animate-spin" />
//             ) : (
//               <Trash2 className="w-4 h-4" />
//             )}
//             {confirmText}
//           </button>
//         </div>
//       </div>
//     </BaseModal>
//   );
// };


import { Loader2, Trash2 } from "lucide-react";
import { BaseModal } from "../../../../components/Modal/BaseModal";

export const DeleteConfirmModal = ({
  isOpen,
  onClose,
  onConfirm,
  isDeleting = false,
  title = "Confirm Delete",
  description = "This action cannot be undone.",
  confirmText = "Delete",
}) => (
  <BaseModal isOpen={isOpen} onClose={onClose} title={title} size="short">
    <p className="text-sm text-slate-600">{description}</p>
    <div className="flex justify-end gap-3 pt-4">
      <button
        onClick={onClose}
        disabled={isDeleting}
        className="px-4 py-2 rounded-lg text-sm font-medium bg-blue-600 hover:bg-blue-500 transition disabled:opacity-60"
      >
        Cancel
      </button>
      <button
        onClick={onConfirm}
        disabled={isDeleting}
        className="px-4 py-2 rounded-lg text-sm font-semibold text-white bg-red-600 hover:bg-red-500 transition flex items-center gap-2 disabled:opacity-60"
      >
        {isDeleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
        {confirmText}
      </button>
    </div>
  </BaseModal>
);
