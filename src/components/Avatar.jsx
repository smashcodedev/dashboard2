const initials = (name) =>
  String(name || "?").split(/[\s._-]+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("") || "?";

export default function Avatar({ name, size = "w-6 h-6 text-[10px]" }) {
  return (
    <span aria-hidden="true" className={`${size} shrink-0 rounded-full bg-blue-600 text-white font-bold inline-flex items-center justify-center`}>
      {initials(name)}
    </span>
  );
}
