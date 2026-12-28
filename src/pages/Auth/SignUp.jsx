import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Link, Navigate } from "react-router-dom";
import toast from "react-hot-toast";
import { SignUpWithEmail } from "../../api/Auth/Auth";
import { useAuth } from "../../context/AuthContext";

const inputCls = "w-full px-4 py-2 bg-[#1F1F1F] text-[#F7F7F7] border border-[#3A3A3A] rounded-lg outline-none focus:ring-2 focus:ring-[#D7263D] focus:border-[#D7263D]";

export default function SignUp() {
  const { user } = useAuth();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const { mutate, isPending } = useMutation({ mutationFn: SignUpWithEmail, onError: (err) => toast.error(err.message) });

  if (user?.success && !isPending) return <Navigate to="/" replace />;

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const submit = (e) => {
    e.preventDefault();
    mutate(form);
  };

  return (
    <div className="w-screen min-h-screen bg-[#1F1F1F] flex items-center justify-center p-4">
      <form onSubmit={submit} className="bg-[#2A2A2A] w-full max-w-md p-8 rounded-2xl shadow-xl border border-[#3A3A3A] space-y-5">
        <h2 className="text-3xl font-semibold text-[#F7F7F7] text-center">Create account</h2>
        <p className="text-center text-gray-400">An admin has to approve you before you can see anything.</p>
        {[
          ["name", "Your name", "text", "name"],
          ["email", "Email Address", "email", "email"],
          ["password", "Password (at least 6 characters)", "password", "new-password"],
        ].map(([key, label, type, auto]) => (
          <label key={key} className="block text-sm font-medium text-gray-400">
            {label}
            <input type={type} required autoComplete={auto} maxLength={key === "name" ? 100 : undefined} value={form[key]} onChange={set(key)} className={`mt-1 ${inputCls}`} />
          </label>
        ))}
        <button type="submit" disabled={isPending} className="w-full py-2 bg-[#D7263D] text-white rounded-lg hover:bg-[#B31F35] transition font-medium disabled:opacity-60">
          {isPending ? "Creating..." : "Sign up"}
        </button>
        <p className="text-center text-gray-500 text-sm">
          Already have an account?{" "}
          <Link to="/login" className="text-[#D7263D] hover:underline">Sign in</Link>
        </p>
      </form>
    </div>
  );
}
