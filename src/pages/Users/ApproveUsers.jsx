import { useMemo, useState } from "react";
import { Check, Loader2, Search, UserMinus } from "lucide-react";
import { BaseModal } from "../../components/Modal/BaseModal";
import { useAuth } from "../../context/AuthContext";
import { useSetUserRole, useUsers } from "../../hooks/Auth/useUsers";
import { ROLES, can } from "../../utils/roles";
import { formatPkDateTime, toMillis } from "../../utils/pkTime";
import CreateAccount from "./components/CreateAccount";

const byNewest = (a, b) => (toMillis(b.createdAt) || 0) - (toMillis(a.createdAt) || 0);
const softButton = "flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-60";

function UserList({ title, users, empty, children }) {
  return (
    <section className="rounded-xl bg-white border border-slate-200 overflow-hidden">
      <h2 className="px-4 py-3 border-b border-slate-200 text-sm font-bold text-slate-700">
        {title} ({users.length})
      </h2>
      {users.length === 0 ? (
        <p className="p-8 text-center text-sm text-slate-500">{empty}</p>
      ) : (
        <ul>
          {users.map((u) => (
            <li key={u.uid} className="flex flex-col sm:flex-row sm:items-center gap-3 px-4 py-3 border-t border-slate-100 first:border-t-0">
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-slate-800 break-all">{u.email || u.uid}</p>
                <p className="text-xs text-slate-500">
                  {u.name ? `${u.name} · ` : ""}
                  Created: {formatPkDateTime(u.createdAt, "not recorded")}
                </p>
              </div>
              {children(u)}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default function ApproveUsers() {
  const { user } = useAuth();
  const myUid = user?.user?.uid;
  const iAmSuper = can(user?.user?.role, "viewAllTrace");
  const { users, isLoading, isError } = useUsers();
  const { setRole, isSaving, savingUid } = useSetUserRole();
  const [search, setSearch] = useState("");
  const [demoting, setDemoting] = useState(null);

  const { pending, admins } = useMemo(() => {
    const term = search.trim().toLowerCase();
    const shown = users
      .filter((u) => !term || `${u.email || ""} ${u.name || ""}`.toLowerCase().includes(term))
      .sort(byNewest);
    return {
      pending: shown.filter((u) => !can(u.role, "dashboard")),
      admins: shown.filter((u) => can(u.role, "dashboard")),
    };
  }, [users, search]);

  if (isLoading) {
    return (
      <div className="h-80 flex flex-col items-center justify-center gap-3 text-slate-500 text-sm">
        <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
        Loading users...
      </div>
    );
  }
  if (isError) return <p className="p-10 text-center text-red-600">Could not load the users. Please refresh the page.</p>;

  const noMatch = search.trim() ? "Nobody matches your search." : null;
  const spinner = (u, Icon) => (savingUid === u.uid ? <Loader2 size={16} className="animate-spin" /> : <Icon size={16} />);

  return (
    <div className="space-y-6 max-w-4xl">
      <p className="text-sm text-slate-500">
        Only a super admin can create accounts. An account without approval sees nothing; approving makes it an admin with full access.
      </p>

      {iAmSuper && <CreateAccount />}

      <label className="relative block max-w-md">
        <span className="sr-only">Search users</span>
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by email or name"
          className="w-full border border-slate-300 rounded-lg pl-9 pr-3 py-2 text-sm bg-white text-slate-800"
        />
      </label>

      <UserList title="Waiting for approval" users={pending} empty={noMatch || "Nobody is waiting for approval."}>
        {(u) => (
          <button
            type="button"
            disabled={isSaving}
            onClick={() => setRole({ uid: u.uid, role: "admin" })}
            className="flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold text-white bg-green-600 hover:bg-green-700 disabled:opacity-60"
          >
            {spinner(u, Check)}
            Approve as admin
          </button>
        )}
      </UserList>

      <UserList title="Admins" users={admins} empty={noMatch || "No admins found."}>
        {(u) =>
          u.uid === myUid ? (
            <span className="text-xs font-semibold text-slate-500">
              You, {ROLES[u.role].label.toLowerCase()} (someone else can change this)
            </span>
          ) : u.role === "super-admin" && !iAmSuper ? (
            <span className="text-xs font-semibold text-slate-500">Super admin</span>
          ) : u.role === "super-admin" ? (
            <button type="button" disabled={isSaving} onClick={() => setRole({ uid: u.uid, role: "admin" })} className={softButton}>
              {spinner(u, UserMinus)}
              Super admin: change to admin
            </button>
          ) : (
            <button type="button" disabled={isSaving} onClick={() => setDemoting(u)} className={softButton}>
              {spinner(u, UserMinus)}
              Change to visitor
            </button>
          )
        }
      </UserList>

      <BaseModal isOpen={!!demoting} onClose={() => setDemoting(null)} title="Remove admin access" size="short">
        <p className="text-sm text-slate-600">
          <b className="break-all">{demoting?.email}</b> will lose access to the dashboard at once, even if they are using it now. You can approve them again later.
        </p>
        <div className="flex justify-end gap-3 pt-5">
          <button type="button" onClick={() => setDemoting(null)} className="px-4 py-2 rounded-lg text-sm font-medium bg-slate-100 text-slate-700 hover:bg-slate-200">
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              setRole({ uid: demoting.uid, role: "visitor" });
              setDemoting(null);
            }}
            className="px-4 py-2 rounded-lg text-sm font-semibold text-white bg-red-600 hover:bg-red-500"
          >
            Change to visitor
          </button>
        </div>
      </BaseModal>
    </div>
  );
}
