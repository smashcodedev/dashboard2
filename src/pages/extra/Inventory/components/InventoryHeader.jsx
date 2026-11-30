import { Folder, Plus, PlusCircle } from "lucide-react";
import { Link } from "react-router-dom";

function InventoryHeader({ setIsModalOpen }) {
  return (
    <div className="flex flex-col md:flex-row justify-between items-center mb-10 gap-4">
      <div>
        <h1 className="text-3xl font-black uppercase tracking-tighter text-slate-800 ">
          Inventory
        </h1>
        <p className="text-[10px] text-slate-800 font-bold uppercase tracking-widest mt-1">
          Stock Procurement System
        </p>
      </div>
      <div className="flex gap-4">
        <Link to="/inventory/sub">
          <button className="w-full md:w-auto bg-blue-900 text-white px-6 py-3 rounded-xl text-xs font-black uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/25 active:scale-95">
            <PlusCircle size={16} /> Sub Inventory
          </button>
        </Link>

        <Link to="/inventory/assests">
          <button className="w-full md:w-auto bg-blue-900 text-white px-6 py-3 rounded-xl text-xs font-black uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/25 active:scale-95">
            <Folder size={16} /> Assests
          </button>
        </Link>
      </div>
    </div>
  );
}

export default InventoryHeader;
