import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { Eye, EyeOff, Loader2, UserPlus } from "lucide-react";
import { createAccount } from "../../../api/Users/createAccount";

const inputCls = "w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white text-slate-800";
const empty = { name: "", email: "", password: "" };

/** Super admin only: make an email and password for a new team member. */
export default function CreateAccount() {
  const queryClient = useQueryClient();
  const [form, setForm] = useState(empty);
  const [show, setShow] = useState(false);
  const { mutate, isPending } = useMutation({
    mutationFn: createAccount,
    onSuccess: ({ email }) => {
      toast.success(`Account created for ${email}`);
      setForm(empty);
    },
    onError: (err) => toast.error(err.message),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["users"] }),
  });
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        mutate(form);
      }}
      className="rounded-xl bg-white border border-slate-200 p-4 space-y-3"
    >
      <h2 className="text-sm font-bold text-slate-700">Create an account</h2>
      <div className="grid gap-3 sm:grid-cols-3">
        <input aria-label="Name" placeholder="Name" maxLength={100} value={form.name} onChange={set("name")} className={inputCls} autoComplete="off" />
        <input aria-label="Email" type="email" required placeholder="Email" value={form.email} onChange={set("email")} className={inputCls} autoComplete="off" />
        <div className="relative">
          <input aria-label="Password" type={show ? "text" : "password"} required minLength={8} placeholder="Password (8 or more)" value={form.password} onChange={set("password")} className={`${inputCls} pr-10`} autoComplete="new-password" />
          <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? "Hide password" : "Show password"} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400">
            {show ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-slate-500">They get full admin access. Send them the password yourself; it is not saved in the dashboard.</p>
        <button type="submit" disabled={isPending} className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60">
          {isPending ? <Loader2 size={16} className="animate-spin" /> : <UserPlus size={16} />} Create account
        </button>
      </div>
    </form>
  );
}
