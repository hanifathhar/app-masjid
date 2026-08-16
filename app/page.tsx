"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, CheckCircle, XCircle, RefreshCw } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import Image from "next/image";
import logoPic from "@/public/favicon.png";

export default function LoginPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [isChecked, setIsChecked] = useState(false);

  const [mounted, setMounted] = useState(false);

  const [notif, setNotif] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const router = useRouter();

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotif(null);

    // Simple validation for mockup reCAPTCHA
    if (!isChecked) {
      setNotif({
        type: "error",
        message: "Harap centang verifikasi 'I'm not a robot'",
      });
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": "programming-123",
        },
        body: JSON.stringify({
          username,
          password,
        }),
        credentials: "include",
      });

      const data = await res.json();

      if (!res.ok) {
        setNotif({
          type: "error",
          message:
            data.error ||
            "Login gagal, periksa kembali username atau password.",
        });
      } else {
        setNotif({
          type: "success",
          message: "Login berhasil! Mengarahkan ke dashboard...",
        });

        setTimeout(() => {
          router.push("/dashboard");
        }, 1500);
      }
    } catch {
      setNotif({
        type: "error",
        message: "Gagal terhubung ke server.",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen relative flex flex-col items-center justify-center overflow-hidden bg-gray-900 font-sans">
      {/* BACKGROUND BLURRED */}
      <div className="absolute inset-0 z-0">
        <Image
          src="/images/bg-masjid.png"
          alt="Latar Belakang Masjid"
          fill
          priority
          unoptimized
          className="object-cover object-center blur-[8px] brightness-75 scale-105"
        />
        {/* Overlay for slightly more blending */}
        <div className="absolute inset-0 bg-slate-900/40 mix-blend-multiply" />
      </div>

      {/* FORM CARD */}
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="relative z-10 w-full max-w-[900px] flex flex-col md:flex-row bg-white rounded-[2rem] overflow-hidden shadow-2xl mx-4"
      >
        {/* Left Side (Image & Text) */}
        <div className="relative w-full md:w-[70%] h-64 md:h-auto min-h-[45px]">
          <Image
            src="/images/bg-masjid.png"
            alt="Masjid Agung Syahrun Nur"
            fill
            className="object-cover"
            priority
            unoptimized
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-black/10 p-10 flex flex-col justify-end pb-12">
            {/* Logo */}
            <div className="w-[72px] h-[72px] bg-white/20 backdrop-blur-md rounded-2xl flex items-center justify-center mb-6 shadow-lg border border-white/30 overflow-hidden">
              <Image
                src={logoPic}
                alt="Logo Aplikasi"
                width={72}
                height={72}
                className="object-contain"
                priority
                unoptimized
              />
            </div>
            
            {/* Text Informasi Masjid */}
            <div>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight drop-shadow-md leading-tight">
                Masjid Agung<br />Syahrun Nur
              </h2>
              <p className="text-emerald-100 font-medium mt-2 text-sm sm:text-base drop-shadow">
                Pusat Perkantoran Pemerintahan<br />Kabupaten Tapanuli Selatan
              </p>
            </div>
          </div>
        </div>

        {/* Right Side (Form) */}
        <div className="w-full md:w-[55%] p-8 md:p-14 flex flex-col justify-center bg-white">
          <form onSubmit={handleSubmit} className="space-y-6">

            {/* Notifikasi */}
            <AnimatePresence>
              {notif && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className={`w-full px-4 py-3 rounded-xl text-white flex items-center gap-3 ${notif.type === "success" ? "bg-emerald-500" : "bg-red-500"
                    }`}
                >
                  {notif.type === "success" ? (
                    <CheckCircle size={20} className="shrink-0" />
                  ) : (
                    <XCircle size={20} className="shrink-0" />
                  )}
                  <span className="text-sm font-medium">{notif.message}</span>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Username Input */}
            <div className="relative">
              <input
                id="username"
                type="text"
                placeholder="Username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                className="w-full border-0 border-b border-gray-200 px-0 py-3 text-gray-700 bg-transparent focus:outline-none focus:ring-0 focus:border-gray-400 transition-colors placeholder:text-gray-400 text-[15px]"
              />
            </div>

            {/* Password Input */}
            <div className="relative pt-2">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full border-0 border-b border-gray-200 px-0 py-3 pr-10 text-gray-700 bg-transparent focus:outline-none focus:ring-0 focus:border-gray-400 transition-colors placeholder:text-gray-400 text-[15px]"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 flex items-center pt-2 pr-1 text-gray-700 hover:text-black transition-colors"
              >
                {showPassword ? (
                  <EyeOff size={20} strokeWidth={2.5} />
                ) : (
                  <Eye size={20} strokeWidth={2.5} />
                )}
              </button>
            </div>

            {/* Recaptcha Mockup */}
            <div className="flex items-center justify-between border border-gray-200 rounded-[4px] bg-[#f9f9f9] p-[10px] shadow-sm hover:bg-gray-50 transition-colors cursor-pointer mt-2" onClick={() => setIsChecked(!isChecked)}>
              <div className="flex items-center gap-3 ml-1">
                <div className={`w-7 h-7 bg-white border-2 rounded-[2px] flex items-center justify-center transition-colors ${isChecked ? 'border-emerald-500' : 'border-[#c1c1c1]'}`}>
                  {isChecked && <CheckCircle size={20} className="text-emerald-500" strokeWidth={3} />}
                </div>
                <span className="text-[14px] text-gray-800 font-bold">
                  I'm not a robot
                </span>
              </div>
              <div className="flex flex-col items-center">
                <RefreshCw size={24} className="text-blue-600 mb-1" />
                <span className="text-[10px] text-gray-600 font-medium leading-none">reCAPTCHA</span>
                <span className="text-[8px] text-gray-500 leading-none mt-1">Privacy - Terms</span>
              </div>
            </div>

            {/* Forgot Password Link */}

            {/* Action Buttons */}
            <div className="flex w-full relative pt-4 h-11">
              <button
                type="submit"
                disabled={loading}
                className="absolute right-0 w-[55%] bg-[#efa857] text-white h-full rounded-full font-medium text-[15px] hover:bg-[#e09948] transition-colors z-10 shadow-sm flex items-center justify-center"
              >
                {loading ? (
                  <div className="flex items-center justify-center gap-2">
                    <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    Memproses
                  </div>
                ) : (
                  "Login"
                )}
              </button>
            </div>
          </form>
        </div>
      </motion.div>

      {/* Footer Text */}
      <div className="relative z-10 mt-6 text-white/70 text-[13px] font-medium tracking-wide drop-shadow-md text-center px-4">
        © Copyright {new Date().getFullYear()}. Dikembangkan oleh Tim TI Kabupaten Tapanuli Selatan. All Rights Reserved.
      </div>


    </div>
  );
}
