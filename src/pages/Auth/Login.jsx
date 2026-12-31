import { useState } from "react";
import { Navigate } from "react-router-dom";
import { Eye, EyeOff, Loader2, Lock, Mail } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useLogin } from "../../hooks/Auth/useLogin";
import logo from "../../../public/logo.png";

const inputCls = "w-full rounded-xl border border-slate-300 bg-white pl-11 pr-11 py-3 text-sm text-slate-900 outline-none focus:ring-2 focus:ring-indigo-500";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const { Login, isLoading } = useLogin();
  const { user } = useAuth();

  if (user?.success) return <Navigate to="/" replace />;

  const submit = (e) => {
    e.preventDefault();
    Login({ email, password });
  };

  return (
    <div className="min-h-screen w-full flex bg-page font-sans">
      {/* Brand side (large screens) */}
      <div className="hidden lg:flex w-1/2 relative overflow-hidden bg-gradient-to-br from-indigo-600 via-indigo-700 to-violet-800 text-white p-14 flex-col justify-between">
        <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-white/10 blur-2xl" />
        <div className="absolute -bottom-32 -left-20 w-[28rem] h-[28rem] rounded-full bg-fuchsia-400/20 blur-3xl" />
        <div className="relative flex items-center gap-3">
          <span className="w-12 h-12 rounded-full bg-[#fff] flex items-center justify-center">
            <img src={logo} alt="" className="w-9 h-9 object-contain" />
          </span>
          <span className="text-lg font-extrabold tracking-tight">Creative Ghar</span>
        </div>
        <div className="relative">
          <h2 className="text-4xl font-extrabold leading-tight">Your orders, money and stock in one place.</h2>
          <p className="mt-4 max-w-md text-indigo-100">Sales, payments, inventory and marketing for the Creative Ghar team.</p>
        </div>
        <p className="relative text-xs text-indigo-200">Team access only</p>
      </div>

      {/* Form side */}
      <div className="flex-1 flex items-center justify-center p-6">
        <form onSubmit={submit} className="w-full max-w-sm">
          <img src={logo} alt="Creative Ghar" className="lg:hidden w-14 h-14 mb-6 object-contain" />
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Sign in</h1>
          <p className="mt-2 mb-8 text-sm text-slate-500">Use the email and password your super admin gave you.</p>

          <label className="block mb-4 text-sm font-semibold text-slate-700">
            Email
            <span className="relative block mt-1.5">
              <Mail size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
              <input type="email" required autoFocus autoComplete="username" placeholder="you@creativeghar.com" value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} />
            </span>
          </label>

          <label className="block mb-6 text-sm font-semibold text-slate-700">
            Password
            <span className="relative block mt-1.5">
              <Lock size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
              <input type={show ? "text" : "password"} required autoComplete="current-password" placeholder="Your password" value={password} onChange={(e) => setPassword(e.target.value)} className={inputCls} />
              <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? "Hide password" : "Show password"} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700">
                {show ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </span>
          </label>

          <button type="submit" disabled={isLoading} className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-indigo-600 text-white text-sm font-bold shadow-lg shadow-indigo-600/25 hover:bg-indigo-700 transition disabled:opacity-60">
            {isLoading && <Loader2 size={16} className="animate-spin" />}
            {isLoading ? "Signing in..." : "Sign in"}
          </button>
        </form>
      </div>
    </div>
  );
}
