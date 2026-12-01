import DatePicker from "react-datepicker";
import { DATE_FILTERS } from "../utils/OverviewDateHelpers";
import { formatPkDate, pickerDayStart } from "../../../utils/pkTime";

export default function DatesController({ setDateFilter, setCustomRange, dateFilter, startDate, endDate, platform, setPlatform, showMarketing, setShowMarketing, showDamage, setShowDamage }) {
    return (
        <>
            <div className="flex gap-3 mb-4 flex-wrap items-center">
                {DATE_FILTERS.map(({ key: f, label }) => (
                    <button
                        key={f}
                        onClick={() => {
                            setDateFilter(f);
                            setCustomRange([null, null]);
                        }}
                        className={`px-4 py-2 rounded border font-medium ${dateFilter === f && !startDate
                            ? "bg-black text-white"
                            : "bg-gray-100 text-gray-800"
                            }`}
                    >
                        {label}
                    </button>
                ))}

                <div className="flex gap-3 items-center ml-4 flex-wrap">
                    <DatePicker
                        selectsRange
                        startDate={startDate}
                        endDate={endDate}
                        onChange={(update) => setCustomRange(update)}
                        isClearable
                        placeholderText="Select date range"
                        className="border rounded px-3 py-1 bg-white text-black"
                        dateFormat="yyyy-MM-dd"
                    />

                    {startDate && endDate && (
                        <span className="text-sm text-gray-700">
                            {formatPkDate(pickerDayStart(startDate))} → {formatPkDate(pickerDayStart(endDate))}
                        </span>
                    )}
                </div>
            </div>

            <div className="flex gap-3 mb-4 flex-wrap items-center">
                {["daraz", "website", "whatsapp", "self", "all"].map((f) => (
                    <button
                        key={f}
                        onClick={() => {
                            setPlatform(f);
                            f !== "all" && setShowMarketing(false);
                            f !== "all" && setShowDamage(false);
                            f === "all" && setShowMarketing(true);
                            f === "all" && setShowDamage(true);
                        }}
                        className={`px-4 py-2 rounded border font-medium ${platform === f
                            ? "bg-black text-white"
                            : "bg-gray-100 text-gray-800 user-select-none"
                            }`}
                    >
                        {f === "all" ? "All Platforms" : f.charAt(0).toUpperCase() + f.slice(1)}
                    </button>
                ))}
            </div>


            {platform !== "all" &&
                <div className="flex gap-3 mb-4 flex-wrap items-center text-slate-500">
                    <input type="checkbox" checked={showMarketing} onChange={(e) => setShowMarketing(e.target.checked)} /> Show Marketing
                    <input type="checkbox" checked={showDamage} onChange={(e) => setShowDamage(e.target.checked)} /> Show Damage
                </div>}
        </>
    )
}
