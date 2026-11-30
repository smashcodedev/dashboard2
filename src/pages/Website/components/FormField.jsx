// export const FormField = ({ label, icon: Icon, children }) => (
//   <div className="flex flex-col gap-1 w-full">
//     <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 ml-0.5">
//       {label}
//     </label>
//     <div className="relative flex items-center">
//       {Icon && <Icon size={14} className="absolute left-3 text-slate-400 z-10 pointer-events-none" />}
//       {children}
//     </div>
//   </div>
// );

// export default FormField

import React from "react";

export const FormField = ({ label, icon: Icon, error, children }) => {
  // inject error styling into the child input/select automatically
  const childWithProps = React.cloneElement(children, {
    className: `${children.props.className || ""} ${
      error
        ? "border-red-500 focus:border-red-500 focus:ring-red-200"
        : "border-gray-300 dark:border-gray-700"
    }`,
  });

  return (
    <div className="space-y-1">
      {/* LABEL */}
      <label className="text-xs font-semibold flex items-center gap-1 text-gray-700 ">
        <Icon size={14} />
        {label}
        {error && <span className="text-red-500 ml-1">*</span>}
      </label>

      {/* INPUT */}
      {childWithProps}

      {/* ERROR TEXT */}
      {error && (
        <p className="text-xs text-red-500 mt-1 animate-pulse">
          {error}
        </p>
      )}
    </div>
  );
};
