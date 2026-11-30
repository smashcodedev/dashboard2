import { Plus } from "lucide-react";

function SubInventoryHeader({setIsModalOpen}) {
  return (
    <div className="flex flex-col md:flex-row justify-between items-center mb-10 gap-4">
      <div>
        <h1 className="text-3xl font-black uppercase tracking-tighter text-slate-800 ">
          Sub Inventory
        </h1>
        <p className="text-[10px] text-slate-800 font-bold uppercase tracking-widest mt-1">
          Stock Production System
        </p>
      </div>
      <button
        onClick={() => setIsModalOpen(true)}
        className="w-full md:w-auto bg-blue-600 text-white px-6 py-3 rounded-xl text-xs font-black uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/25 active:scale-95"
      >
        <Plus size={16} /> Add New Entry
      </button>
    </div>
  );
}

export default SubInventoryHeader;
