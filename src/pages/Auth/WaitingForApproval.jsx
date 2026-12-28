import { SignOut } from "../../api/Auth/Auth";

export default function WaitingForApproval({ email }) {
  return (
    <div className="w-screen min-h-screen bg-[#1F1F1F] flex items-center justify-center p-4">
      <div className="bg-[#2A2A2A] w-full max-w-md p-8 rounded-2xl shadow-xl border border-[#3A3A3A] text-center space-y-4">
        <h1 className="text-2xl font-semibold text-[#F7F7F7]">Waiting for your approval</h1>
        <p className="text-gray-400">
          An admin has to approve <b className="break-all text-[#F7F7F7]">{email}</b> before you can use the dashboard.
          This page changes by itself once you are approved.
        </p>
        <button type="button" onClick={() => SignOut()} className="w-full py-2 bg-[#D7263D] text-white rounded-lg hover:bg-[#B31F35] transition font-medium disabled:opacity-60">Sign out</button>
      </div>
    </div>
  );
}
