export default function FullPageLoader({ text = "Loading" }) {
  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-white">
      <div className="flex flex-col items-center gap-4">
        {/* Spinner */}
        <div className="relative w-14 h-14">
          <div className="absolute inset-0 rounded-full border-4 border-slate-200" />
          <div className="absolute inset-0 rounded-full border-4 border-emerald-200 border-t-transparent animate-spin" />
        </div>

        {/* Text */}
        <p className="text-slate-500 text-sm tracking-wide">
          {text}
          <span className="animate-pulse">...</span>
        </p>
      </div>
    </div>
  );
}
