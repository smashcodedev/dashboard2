import { Wallet } from "lucide-react";

function InventoryTableFooter({ grandTotal, entries }) {
  return (
    <div className="mt-6 p-6 bg-white  border border-slate-200  rounded-2xl shadow-xl shadow-slate-200/50 dark:shadow-none flex flex-col md:flex-row justify-between items-center gap-4">
      <div className="flex items-center gap-4">
        <div className="p-3 bg-blue-50  rounded-xl text-blue-600">
          <Wallet size={24} />
        </div>
        <div>
          <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest">
            Grand Total Investment
          </p>
          <p className="text-2xl font-black text-slate-900  tracking-tighter">
            Rs. {grandTotal.toLocaleString()}
          </p>
        </div>
      </div>
      {/* <div className="text-right">
        <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest">
          Total Active Records
        </p>
        <p className="text-xl font-black text-blue-600">{entries.length}</p>
      </div> */}
    </div>
  );
}

export default InventoryTableFooter;
