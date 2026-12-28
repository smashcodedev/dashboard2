import { useMemo, useState } from "react";
import DatePicker from "react-datepicker";
import { ArrowLeft, Download, Loader2, RefreshCw, Search } from "lucide-react";
import toast from "react-hot-toast";
import { fetchTraceDay } from "../../api/trace/getTrace";
import { useAuth } from "../../context/AuthContext";
import { useTrace } from "../../hooks/Auth/useTrace";
import { useUsers } from "../../hooks/Auth/useUsers";
import { pkDay } from "../../utils/pkTime";
import { can, personName } from "../../utils/roles";
import TraceStory from "./TraceStory";
import { groupStories, toCsv } from "./utils/timeline";

const TABS = {
  Sales: [],
  Payments: [],
  Marketing: ["Tag sales"],
  Inventory: ["Stock History", "Sub-inventory", "Assets"],
  Damage: [],
  "Website orders": ["Add to Sales"],
  Repair: ["Fix sales", "Data fix"],
  Upload: [],
  Users: ["Roles"],
};
const ACTIONS = [
  ["add", "Added"], ["edit", "Edited"], ["delete", "Deleted"], ["sign-in", "Signed in"], ["sign-up", "Signed up"],
];

const inputCls = "w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white text-slate-800 font-normal";
const labelCls = "text-xs font-semibold text-slate-600 flex flex-col gap-1";
const buttonCls = "flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-sm font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200 disabled:opacity-60";

const dayTitle = (day) => {
  const text = new Date(`${day}T12:00:00Z`).toLocaleDateString("en-GB", {
    weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC",
  });
  return day === pkDay(Date.now()) ? `Today, ${text}` : text;
};

const EMPTY = { from: "", to: "", uid: "", tab: "", subTab: "", action: "", search: "" };
const startFilters = () => ({ ...EMPTY, from: pkDay(Date.now()), to: pkDay(Date.now()) });

// The picker works with local dates, the filters with "YYYY-MM-DD" days
const toDate = (day) => new Date(`${day}T00:00:00`);
const toDay = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

function DateRange({ from, to, onChange }) {
  const [start, setStart] = useState(null); // first day clicked, waiting for the second
  return (
    <DatePicker
      selectsRange
      startDate={start || toDate(from)}
      endDate={start ? null : toDate(to)}
      onChange={([a, b]) => {
        setStart(b ? null : a);
        if (b) onChange(toDay(a), toDay(b));
      }}
      onCalendarClose={() => {
        // Only one day was picked: show that day
        if (start) onChange(toDay(start), toDay(start));
        setStart(null);
      }}
      maxDate={toDate(pkDay(Date.now()))}
      dateFormat="d MMM yyyy"
      wrapperClassName="w-full"
      className={inputCls}
    />
  );
}

export default function TraceUser() {
  const { user } = useAuth();
  const me = user?.user;
  const seesAll = can(me?.role, "viewAllTrace");
  const [filters, setFilters] = useState(startFilters);
  const [search, setSearch] = useState("");
  const [exporting, setExporting] = useState(null);
  const [history, setHistory] = useState(null); // the story whose full history is open
  const { users } = useUsers();

  // The rules refuse other people's lines to a normal admin, so ask only for their own
  const mine = seesAll ? {} : { uid: me?.uid };
  const wanted = { ...filters, ...mine };
  const { lines, isLoading, isError, hasMore, loadMore, isLoadingMore, refresh, isRefreshing } = useTrace(
    history ? { ...EMPTY, search: history.recordId, ...mine } : wanted
  );
  const nameOf = useMemo(() => {
    const byId = new Map(users.map((u) => [u.uid, u]));
    return (line) => personName(byId.get(line.uid) || line);
  }, [users]);
  const days = useMemo(
    () => groupStories(
      history ? lines.filter((l) => l.recordId === history.recordId && l.collection === history.collection && !l.count) : lines,
      nameOf,
      !!history
    ),
    [lines, nameOf, history]
  );

  const set = (key) => (e) => {
    const { value } = e.target;
    setFilters((f) => ({ ...f, [key]: value }));
  };
  const reset = () => {
    setSearch("");
    setFilters(startFilters());
  };

  const exportDay = async (day) => {
    setExporting(day);
    try {
      const csv = toCsv(await fetchTraceDay(wanted, day));
      const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = `trace-${day}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.warn("Trace export failed:", err.code);
      toast.error("Could not export this day.");
    } finally {
      setExporting(null);
    }
  };

  const start = startFilters();
  const changed = Object.keys(start).some((k) => filters[k] !== start[k]);
  const subTabs = TABS[filters.tab] || [];

  return (
    <div className="space-y-6 max-w-5xl">
      {history ? (
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={() => setHistory(null)} className={buttonCls}>
            <ArrowLeft size={16} /> Back
          </button>
          <p className="text-sm text-slate-600">
            {seesAll ? "Everything that happened to " : "Everything you did to "}
            <b className="text-slate-800">{history.title[0]}</b>, from first to last. Bulk actions are not included.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {!seesAll && <p className="text-sm text-slate-600">This is your own activity. Only a super admin sees everyone&apos;s.</p>}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setFilters((f) => ({ ...f, search: search.trim() }));
            }}
            className={`grid gap-3 items-end sm:grid-cols-2 ${seesAll ? "xl:grid-cols-[15rem_1fr_1fr_1.4fr]" : "lg:grid-cols-[15rem_1fr_1.4fr]"}`}
          >
            {/* Not a <label>: a click in the calendar would focus the box and open it again */}
            <div className={labelCls}>
              Date range
              <DateRange from={filters.from} to={filters.to} onChange={(from, to) => setFilters((f) => ({ ...f, from, to }))} />
            </div>
            {seesAll && (
              <label className={labelCls}>
                Person
                <select value={filters.uid} onChange={set("uid")} className={inputCls}>
                  <option value="">Everyone</option>
                  {users.map((u) => <option key={u.uid} value={u.uid}>{personName(u)} ({u.email || u.uid})</option>)}
                </select>
              </label>
            )}
            <label className={labelCls}>
              Action
              <select value={filters.action} onChange={set("action")} className={inputCls}>
                <option value="">All actions</option>
                {ACTIONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </label>
            <div className="flex gap-2 items-end">
              <label className={`${labelCls} flex-1 min-w-0`}>
                Search
                <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Order or product" title="Finds whole words" className={inputCls} />
              </label>
              <button type="submit" aria-label="Search" className="px-3 h-[38px] rounded-lg text-white bg-blue-600 hover:bg-blue-700">
                <Search size={16} />
              </button>
              <button type="button" aria-label="Refresh" title="Refresh" onClick={() => refresh()} disabled={isRefreshing} className={`${buttonCls} h-[38px]`}>
                <RefreshCw size={16} className={isRefreshing ? "animate-spin" : ""} />
              </button>
            </div>
          </form>
          {changed && <button type="button" onClick={reset} className="text-sm font-semibold text-blue-600">Clear filters</button>}

          <div className="border-b border-slate-200">
            <div role="tablist" aria-label="Part of the dashboard" className="flex flex-wrap">
              {["", ...Object.keys(TABS)].map((t) => (
                <button
                  key={t || "all"}
                  type="button"
                  role="tab"
                  aria-selected={filters.tab === t}
                  onClick={() => setFilters((f) => ({ ...f, tab: t, subTab: "" }))}
                  className={`px-2 py-2.5 text-sm font-semibold whitespace-nowrap border-b-2 ${
                    filters.tab === t ? "border-blue-600 text-blue-600" : "border-transparent text-slate-600"
                  }`}
                >
                  {t === "Website orders" ? "Website" : t || "All"}
                </button>
              ))}
            </div>
          </div>
          {subTabs.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {["", ...subTabs].map((t) => (
                <button
                  key={t || "all"}
                  type="button"
                  aria-pressed={filters.subTab === t}
                  onClick={() => setFilters((f) => ({ ...f, subTab: t }))}
                  className={`px-3 py-1 rounded-full text-xs font-semibold ${
                    filters.subTab === t ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  {t || `All ${filters.tab}`}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {isLoading ? (
        <div className="h-60 flex flex-col items-center justify-center gap-3 text-sm text-slate-500">
          <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
          Loading activity...
        </div>
      ) : isError ? (
        <p className="p-10 text-center text-red-600">Could not load the activity. If this is a new setup, the Firestore indexes may still be building.</p>
      ) : days.length === 0 ? (
        <div className="rounded-xl bg-white border border-slate-200 p-10 text-center text-sm text-slate-500">
          {hasMore ? "Nothing on this page matches. Load more to keep looking." : "Nothing was recorded for these filters."}
        </div>
      ) : (
        days.map(({ day, stories }) => (
          <section key={day} className="space-y-3">
            {!history && (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-bold text-slate-800">{dayTitle(day)}</h2>
                <button type="button" onClick={() => exportDay(day)} disabled={!!exporting} className={buttonCls}>
                  {exporting === day ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
                  CSV
                </button>
              </div>
            )}
            <ul className="space-y-3">
              {stories.map((s) => (
                <TraceStory key={s.key} story={s} nameOf={nameOf} onHistory={history ? null : setHistory} withDate={!!history} />
              ))}
            </ul>
          </section>
        ))
      )}

      {hasMore && !isLoading && (
        <button type="button" onClick={() => loadMore()} disabled={isLoadingMore} className={`${buttonCls} w-full py-3`}>
          {isLoadingMore && <Loader2 size={16} className="animate-spin" />}
          Load older activity
        </button>
      )}
    </div>
  );
}
