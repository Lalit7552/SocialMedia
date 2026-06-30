import { useState } from "react";
import axios from "axios";
import { Phone, Lock, ChevronRight, MessageCircle, Edit3 } from "lucide-react";

export default function OtpLogin({ onNewUser, onOldUser }) {
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);

  const sendOtp = async () => {
    if (!phone) return alert("Please enter phone number");
    setLoading(true);
    try {
      await axios.post("http://localhost:5000/api/auth/send-otp", { phone });
      setStep(2);
    } catch (err) {
      alert("Error sending OTP");
    } finally {
      setLoading(false);
    }
  };

  const verifyOtp = async () => {
    if (!otp) return alert("Please enter OTP");
    setLoading(true);
    try {
      const res = await axios.post("http://localhost:5000/api/auth/verify-otp", {
        phone,
        otp
      });

      localStorage.setItem("token", res.data.token);

      if (res.data.isNewUser) {
        onNewUser(phone);
      } else {
        onOldUser();
      }
    } catch (err) {
      alert("Invalid OTP");
    } finally {
      setLoading(false);
    }
  };

  const inputStyle = "w-full pl-12 pr-4 py-4 rounded-2xl border border-gray-100 focus:border-[#ff69b4] focus:ring-4 focus:ring-[#ff69b4]/10 outline-none transition-all duration-300 bg-gray-50 text-lg";

  return (
    <div className="w-full max-w-sm mx-auto animate-active">
      {step === 1 && (
        <div className="space-y-6">
          <div className="text-center mb-8">
            <h2 className="text-2xl font-bold text-gray-800">Welcome Back!</h2>
            <p className="text-gray-500 mt-2">Enter your phone number to continue</p>
          </div>

          <div className="relative">
            <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="tel"
              placeholder="Phone Number"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className={inputStyle}
            />
          </div>

          <button
            onClick={sendOtp}
            disabled={loading}
            className="w-full bg-[#D90166] hover:bg-[#ff69b4] text-white font-bold py-4 rounded-2xl flex items-center justify-center gap-2 transition-all duration-300 shadow-lg shadow-[#D90166]/20 active:scale-95 disabled:opacity-50"
          >
            {loading ? "Sending..." : "Send OTP"}
            <MessageCircle size={18} />
          </button>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-6">
          <div className="text-center mb-8">
            <h2 className="text-2xl font-bold text-gray-800">Verify OTP</h2>
            <div className="flex items-center justify-center gap-2 mt-2 text-gray-500">
              <span>Sent to {phone}</span>
              <button onClick={() => setStep(1)} className="text-[#ff69b4] hover:underline flex items-center gap-1">
                <Edit3 size={14} /> Edit
              </button>
            </div>
          </div>

          <div className="relative">
            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Enter 6-digit OTP"
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              className={`${inputStyle} tracking-[0.3em] font-semibold`}
            />
          </div>

          <button
            onClick={verifyOtp}
            disabled={loading}
            className="w-full bg-[#D90166] hover:bg-[#ff69b4] text-white font-bold py-4 rounded-2xl flex items-center justify-center gap-2 transition-all duration-300 shadow-lg shadow-[#D90166]/20 active:scale-95 disabled:opacity-50"
          >
            {loading ? "Verifying..." : "Verify OTP"}
            <ChevronRight size={18} />
          </button>

          <p className="text-center text-sm text-gray-400">
            Didn't receive the code? <button onClick={sendOtp} className="text-[#ff69b4] font-medium hover:underline">Resend</button>
          </p>
        </div>
      )}
    </div>
  );
}