export const FormField = ({ label, icon: Icon, children }) => (
  <div className="flex flex-col gap-1 w-full">
    <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 ml-0.5">
      {label}
    </label>
    <div className="relative flex items-center">
      {Icon && <Icon size={14} className="absolute left-3 text-slate-400 z-10 pointer-events-none" />}
      {children}
    </div>
  </div>
);

export default FormField
