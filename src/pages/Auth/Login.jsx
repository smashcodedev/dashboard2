import { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useLogin } from "../../hooks/Auth/useLogin";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const { Login, isLoading } = useLogin();
  const { user } = useAuth();

  const handleLogin = () => {
    if (!email || !password) return;
    Login({ email, password });
  };

  if (user?.success) return <Navigate to="/" replace />;

  return (
    <div className="w-screen h-screen bg-[#1F1F1F] flex items-center justify-center p-4">
      <div className="bg-[#2A2A2A] w-full max-w-md p-8 rounded-2xl shadow-xl border border-[#3A3A3A]">
        {/* Heading */}
        <h2 className="text-3xl font-semibold text-[#F7F7F7] text-center mb-6">
          Welcome Back 👋
        </h2>
        <p className="text-center text-gray-400 mb-6">
          Sign in to your account
        </p>

        {/* Email */}
        <div className="mb-5">
          <label className="block text-sm font-medium text-gray-400 mb-1">
            Email Address
          </label>
          <input
            type="email"
            placeholder="Enter your email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-4 py-2 bg-[#1F1F1F] text-[#F7F7F7] border border-[#3A3A3A] rounded-lg outline-none focus:ring-2 focus:ring-[#D7263D] focus:border-[#D7263D]"
          />
        </div>

        {/* Password */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-400 mb-1">
            Password
          </label>
          <input
            type="password"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-4 py-2 bg-[#1F1F1F] text-[#F7F7F7] border border-[#3A3A3A] rounded-lg outline-none focus:ring-2 focus:ring-[#D7263D] focus:border-[#D7263D]"
          />
        </div>

        {/* Button */}
        <button
          onClick={handleLogin}
          disabled={isLoading}
          className="w-full py-2 bg-[#D7263D] text-white rounded-lg hover:bg-[#B31F35] transition font-medium"
        >
          {isLoading ? "Logging in..." : "Login"}
        </button>

        {/* Optional Footer / Links */}
        <div className="mt-4 text-center text-gray-500 text-sm">
          Don't have an account?{" "}
          <Link to="/signup" className="text-[#D7263D] hover:underline">
            Sign up
          </Link>
        </div>
      </div>
    </div>
  );
}
