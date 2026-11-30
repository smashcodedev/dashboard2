import { Wallet } from "lucide-react";

function SalesTableFooter({ grandTotal, entries }) {
  return (
    <div className="mt-6 p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl shadow-slate-200/50 dark:shadow-none flex flex-col md:flex-row justify-between items-center gap-4">
      <div className="flex items-center gap-4">
        <div className="p-3 bg-green-50 dark:bg-green-500/10 rounded-xl text-green-600">
          <Wallet size={24} />
        </div>
        <div>
          <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest">
            Total Sales Amount
          </p>
          <p className="text-2xl font-black text-slate-900 dark:text-white tracking-tighter">
            Rs. {grandTotal.toLocaleString()}
          </p>
        </div>
      </div>
      <div className="text-right">
        <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest">
          Total Orders
        </p>
        <p className="text-xl font-black text-green-600">{entries.length}</p>
      </div>
    </div>
  );
}

export default SalesTableFooter;
