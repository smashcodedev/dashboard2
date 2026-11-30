import { motion, AnimatePresence } from "framer-motion";
import { X } from "lucide-react";

export const BaseModal = ({ isOpen, onClose, title, children, size = "default" }) => {
  // Determine width based on size prop
  const maxWidthClass = size === "short" ? "max-w-md" : "max-w-6xl";

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center p-4">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-gray-200/40 backdrop-blur-sm"
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            className={`
              relative bg-white ${maxWidthClass} w-full max-h-[90vh]
              rounded-2xl shadow-2xl overflow-y-auto border border-gray-300 flex flex-col
            `}
          >
            {/* Header */}
            <div className="px-6 py-4 border-b border-gray-300 flex justify-between items-center sticky top-0 bg-white z-10">
              <h3 className="text-xs font-black uppercase tracking-widest text-gray-700">{title}</h3>
              <button onClick={onClose} className="text-gray-400 hover:text-gray-900 transition">
                <X size={18} />
              </button>
            </div>

            {/* Content */}
            <div className="p-6 flex-1">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
