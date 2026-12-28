import { useState } from "react";
import { Loader2, ShieldCheck } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useMakeSuperAdmin, useUsers } from "../../hooks/Auth/useUsers";
import { personName } from "../../utils/roles";

const inputCls = "w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm bg-white text-slate-800 font-normal";
const labelCls = "text-sm font-semibold text-slate-700 flex flex-col gap-1.5";

/** /make-super-admin: turns an admin into a super admin. firestore.rules checks the password. */
export default function MakeSuperAdmin() {
  const { user } = useAuth();
  const me = user?.user;
  const { users, isLoading, isError } = useUsers();
  const { makeSuper, isSaving } = useMakeSuperAdmin();
  const [picked, setPicked] = useState("");
  const [password, setPassword] = useState("");

  const admins = users.filter((u) => u.role === "admin");
  const supers = users.filter((u) => u.role === "super-admin");
  const uid = admins.some((u) => u.uid === picked)
    ? picked
    : (admins.find((u) => u.uid === me?.uid) || admins[0])?.uid || "";

  if (isLoading) return <p className="p-10 text-center text-sm text-slate-500">Loading admins...</p>;
  if (isError) return <p className="p-10 text-center text-red-600">Could not load the users. Please refresh the page.</p>;

  return (
    <div className="max-w-lg space-y-5">
      <p className="text-sm text-slate-600">A super admin sees everyone&apos;s activity on Trace User. A normal admin sees only their own.</p>
      {admins.length === 0 ? (
        <p className="rounded-xl bg-white border border-slate-200 p-6 text-sm text-slate-600">Every admin is already a super admin.</p>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            makeSuper({ uid, password }, { onSettled: () => setPassword("") });
          }}
          className="rounded-xl bg-white border border-slate-200 p-5 space-y-4"
        >
          <label className={labelCls}>
            Admin
            <select value={uid} onChange={(e) => setPicked(e.target.value)} className={inputCls}>
              {admins.map((u) => (
                <option key={u.uid} value={u.uid}>
                  {personName(u)} ({u.email || u.uid}){u.uid === me?.uid ? " - you" : ""}
                </option>
              ))}
            </select>
          </label>
          <label className={labelCls}>
            Super admin password
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="off" required className={inputCls} />
          </label>
          <button
            type="submit"
            disabled={isSaving || !password}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60"
          >
            {isSaving ? <Loader2 size={16} className="animate-spin" /> : <ShieldCheck size={16} />}
            Make super admin
          </button>
        </form>
      )}
      {supers.length > 0 && (
        <p className="text-sm text-slate-600">
          Super admins now: <b className="text-slate-800">{supers.map(personName).join(", ")}</b>
        </p>
      )}
    </div>
  );
}
