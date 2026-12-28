import { useState } from "react";
import {
  AlertTriangle, ChevronDown, Globe, LogIn, Megaphone, Package, ShoppingCart, Upload, User, Wallet, Wrench,
} from "lucide-react";
import Avatar from "../../components/Avatar";
import { formatPkDate } from "../../utils/pkTime";
import { amount, changeText, fieldName, pkTime, showValue, signed } from "./utils/timeline";

const ICONS = {
  Sales: ShoppingCart, Payments: Wallet, Marketing: Megaphone, Inventory: Package, Damage: AlertTriangle,
  "Website orders": Globe, Repair: Wrench, Upload, Users: User,
};
const PILLS = {
  add: ["Added", "bg-green-50 text-green-700"],
  edit: ["Edited", "bg-blue-50 text-blue-700"],
  delete: ["Deleted", "bg-red-50 text-red-700"],
  "sign-in": ["Signed in", "bg-slate-100 text-slate-600"],
  "sign-up": ["Signed up", "bg-slate-100 text-slate-600"],
};
const SHOWN_STEPS = 5;

/** For these, going up is bad news, so the colours are swapped. */
const COSTS = /cost|return|expense/i;
const isGood = (i) => (i.change > 0) !== COSTS.test(i.stat);

function Pill({ action }) {
  const [text, style] = PILLS[action] || PILLS.edit;
  return <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${style}`}>{text}</span>;
}

const Who = ({ name }) => (
  <span className="inline-flex items-center gap-2 min-w-0 text-sm font-semibold text-slate-700">
    <Avatar name={name} />
    <span className="truncate max-w-[10rem]" title={name}>{name}</span>
  </span>
);

/** A list whose items hang from one line, like branches of a tree. */
const Tree = ({ children }) => <ul className="ml-3.5">{children}</ul>;
function Branch({ last, children }) {
  return (
    <li className="relative pl-6">
      <span aria-hidden="true" className={`absolute left-0 top-0 w-0.5 bg-blue-500 ${last ? "h-[21px]" : "h-full"}`} />
      <span aria-hidden="true" className="absolute left-0 top-5 w-4 h-0.5 bg-blue-500" />
      {children}
    </li>
  );
}

function Fields({ changes, action }) {
  return (
    <ul className="space-y-1">
      {changes.map((c) => (
        <li key={c.field} className="break-words">
          {fieldName(c.field)}:{" "}
          <b className="text-slate-700">
            {action === "edit" ? `${showValue(c.before)} → ${showValue(c.after)}` : showValue(c.after ?? c.before)}
          </b>
        </li>
      ))}
    </ul>
  );
}

/** What one step did: the saved fields, then each tab whose numbers moved. */
function Details({ line }) {
  const items = line.effect?.items || [];
  const missing = line.effect?.notMeasured || [];
  const notes = line.effect?.notes || [];
  const noTotals = items.some((i) => i.before === null || i.after === null);
  const nodes = [
    [
      line.count ? `${line.count} records` : line.action === "edit" ? "What was changed" : "Saved details",
      line.records ? (
        <ul className="space-y-2 max-h-72 overflow-y-auto">
          {line.records.map((r, i) => (
            <li key={`${r.label}-${i}`}>
              {r.label}
              {r.changes && <Fields changes={r.changes} action="edit" />}
            </li>
          ))}
        </ul>
      ) : line.changes?.length ? <Fields changes={line.changes} action={line.action} /> : "Saved without changing any field.",
    ],
    ...[...new Set(items.map((i) => i.tab))].map((tab) => [
      `${tab} numbers`,
      <ul key={tab} className="divide-y divide-slate-100">
        {items.filter((i) => i.tab === tab).map((i) => (
          <li key={i.stat} className="py-1.5 grid grid-cols-[1fr_auto] sm:grid-cols-[13rem_8rem_1fr] gap-x-4">
            <span>{i.stat}</span>
            <b className={`text-right ${isGood(i) ? "text-green-700" : "text-red-700"}`}>{signed(i.change, i.unit)}</b>
            <span className="col-span-2 sm:col-span-1 text-slate-500">
              {i.before !== null && i.after !== null && `${amount(i.before, i.unit)} → ${amount(i.after, i.unit)}`}
            </span>
          </li>
        ))}
      </ul>,
    ]),
    ...(!items.length && !missing.length ? [["Numbers", "No numbers changed."]] : []),
    ...(missing.length ? [["Not measured", missing.join(", ")]] : []),
    ...(notes.length || noTotals
      ? [["Good to know", [...notes, ...(noTotals ? ["Totals are missing where the full lists were not open at that moment."] : [])].join(" ")]]
      : []),
  ];
  return (
    <Tree>
      {nodes.map(([title, body], i) => (
        <Branch key={title} last={i === nodes.length - 1}>
          <div className="py-2.5 text-sm text-slate-600">
            <p className="font-bold text-slate-800 mb-1">{title}</p>
            {body}
          </div>
        </Branch>
      ))}
    </Tree>
  );
}

/** One action: what happened, when, and (opened) its effect. */
function Step({ line, who, withDate }) {
  const [open, setOpen] = useState(false);
  const canOpen = line.action !== "sign-in" && line.action !== "sign-up";
  const text = changeText(line);

  return (
    <>
      <div className="py-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
        <Pill action={line.action} />
        {text && <span className="text-slate-800 break-words min-w-0">{text}</span>}
        {canOpen && (
          <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="inline-flex items-center gap-1 font-semibold text-blue-600">
            Effect
            <ChevronDown size={14} className={open ? "rotate-180" : ""} />
          </button>
        )}
        <span className="ml-auto flex items-center gap-3">
          {who && <Who name={who} />}
          <time className="text-slate-500 whitespace-nowrap">{withDate && `${formatPkDate(line.at)}, `}{pkTime(line.at)}</time>
        </span>
      </div>
      {open && <Details line={line} />}
    </>
  );
}

/** One record as a card: what it is and who worked on it, then its steps. */
export default function TraceStory({ story, nameOf, onHistory, withDate }) {
  const [all, setAll] = useState(false);
  const { steps, title: [main, rest], tab } = story;
  const Icon = story.signIns ? LogIn : ICONS[tab] || Package;
  const people = [...new Set(steps.map(nameOf))];
  const hidden = all ? 0 : Math.max(0, steps.length - SHOWN_STEPS);

  return (
    <li className="rounded-xl bg-white border border-slate-200 px-4 py-3">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 pb-1">
        <div className="flex items-center gap-2.5 min-w-0">
          <Icon size={20} className="shrink-0 text-slate-600" aria-hidden="true" />
          <p className="min-w-0 break-words">
            <b className="text-base text-slate-800">{main}</b>
            {rest && <span className="text-sm text-slate-500"> {rest}</span>}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          {onHistory && story.hasHistory && (
            <button type="button" onClick={() => onHistory(story)} className="text-sm font-semibold text-slate-500 hover:text-blue-600">
              Full history
            </button>
          )}
          {people.map((name) => <Who key={name} name={name} />)}
        </div>
      </div>
      <Tree>
        {hidden > 0 && (
          <Branch>
            <button type="button" onClick={() => setAll(true)} className="py-2.5 text-sm font-semibold text-blue-600">
              Show {hidden} earlier
            </button>
          </Branch>
        )}
        {steps.slice(hidden).map((l, i, shown) => (
          <Branch key={l.id} last={i === shown.length - 1}>
            <Step line={l} who={people.length > 1 ? nameOf(l) : null} withDate={withDate} />
          </Branch>
        ))}
      </Tree>
    </li>
  );
}
