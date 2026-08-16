"use client";

import { Menu, LogOut, User, UserCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";



export default function Header({
  user,
  onMenuClick,
  onLogout,
  setSidebarOpen,
}: {
  user?: {
    nama: string;
    no_tlp?: string;
    username?: string;
    level?: string;
    kelompok?: {
      nama_kelompok: string;
    } | null;
  } | null;
  onMenuClick?: () => void;
  onLogout?: () => void;
  setSidebarOpen?: (open: boolean) => void;
}) {
  const [open, setOpen] = useState(false);
  const router = useRouter();

  const [localUser, setLocalUser] = useState<any>(user || null);

  useEffect(() => {
    if (!user) {
      const fetchUser = async () => {
        try {
          const res = await fetch("/api/me");
          const data = await res.json();
          if (data.user) {
            setLocalUser(data.user);
          }
        } catch (error) {
          console.error("Gagal ambil data user:", error);
        }
      };
      fetchUser();
    } else {
      setLocalUser(user);
    }
  }, [user]);

  const displayUser = localUser || user;
  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-emerald-100 shadow-sm print:hidden">
      <div className="px-6 py-3 flex items-center justify-between">
        {/* Kiri */}
        <div className="flex items-center gap-3">
          <button
            className="md:hidden text-emerald-700"
            onClick={() => {
              if (onMenuClick) onMenuClick();
              if (setSidebarOpen) setSidebarOpen(true);
            }}
          >
            <Menu size={24} />
          </button>

          <div>

          </div>
        </div>

        {/* Tengah */}
        <div className="hidden lg:block text-center">

        </div>

        {/* Kanan */}
        <div className="relative">
          <button
            className="flex items-center gap-3"
            onClick={() => setOpen(!open)}
          >
            <div className="text-right hidden sm:block">
              <p className="text-sm font-semibold text-gray-800 leading-tight">
                {displayUser?.nama || "User"}
              </p>
              <p className="text-[11px] text-emerald-600 font-medium capitalize">
                {displayUser?.level || "Admin"}
              </p>
            </div>

            <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold border border-emerald-200 shrink-0">
              {displayUser?.nama?.charAt(0).toUpperCase() || "U"}
            </div>
          </button>

          {/* Dropdown */}
          {open && (
            <div className="absolute right-0 mt-3 w-72 bg-white rounded-2xl shadow-xl border border-emerald-100 overflow-hidden z-50">

              {/* Header */}
              <div className="bg-gradient-to-r from-emerald-700 to-emerald-500 p-5 text-white">
                <div className="flex items-center gap-3">
                  <div className="w-14 h-14 rounded-full bg-white text-emerald-600 flex items-center justify-center font-bold text-xl shrink-0">
                    {displayUser?.nama?.charAt(0).toUpperCase() || "U"}
                  </div>

                  <div>
                    <h3 className="font-semibold text-lg leading-tight">
                      {displayUser?.nama || "User"}
                    </h3>
                    <p className="text-sm text-emerald-100 capitalize">
                      {displayUser?.level || "Admin"}
                    </p>
                  </div>
                </div>
              </div>

              {/* Menu */}
              <div className="p-3 space-y-2">

                {/* Profil */}
                <button
                  onClick={() => router.push("/profile")}
                  className="
                    w-full
                    flex
                    items-center
                    gap-3
                    px-4
                    py-3
                    rounded-xl
                    hover:bg-emerald-50
                    text-gray-700
                    transition
                  "
                >
                  <UserCircle size={20} />
                  <span>Profil Saya</span>
                </button>


                <hr />

                {/* Logout */}
                <button
                  onClick={async () => {
                    if (onLogout) {
                      onLogout();
                    } else {
                      await fetch("/api/auth/logout", { method: "POST" });
                      router.push("/login");
                    }
                  }}
                  className="
                    w-full
                    flex
                    items-center
                    gap-3
                    px-4
                    py-3
                    rounded-xl
                    hover:bg-emerald-50
                    text-gray-700
                    transition
                  "
                >
                  <LogOut size={18} />
                  Logout
                </button>

              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}