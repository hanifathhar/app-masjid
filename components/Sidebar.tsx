"use client";

import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import {
  Home,
  Database,
  Calendar,
  CreditCard,
  Wallet,
  FileText,
  Activity,
  ArrowRightLeft,
  PenTool,
  LayoutDashboard,
  Users,
  Settings,
  LogOut,
  X,
  MonitorPlay,
} from "lucide-react";
import {
  ChevronDown,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import Image from "next/image";
import logoPic from "@/public/favicon.png";

interface SidebarProps {
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  active?: string;
}



export default function Sidebar({
  sidebarOpen,
  setSidebarOpen,
  active = "dashboard",
}: SidebarProps) {
  const router = useRouter();

  const [role, setRole] = useState<string | null>(null);

  useEffect(() => {
    const fetchRole = async () => {
      try {
        const res = await fetch("/api/me");
        const data = await res.json();

        setRole(data.user?.role || "ADMIN");
      } catch (error) {
        console.error("Gagal ambil role:", error);
      }
    };

    fetchRole();
  }, []);



  const handleLogout = async () => {
    await fetch("/api/auth/logout", {
      method: "POST",
    });

    router.push("/login");
  };

  const [openMenu, setOpenMenu] = useState<string | null>(
    "Dashboard"
  );

  const allMenus = [
    {
      title: "Dashboard",
      icon: <LayoutDashboard size={18} />,
      href: "/dashboard",
      roles: ["ADMIN", "BENDAHARA", "KETUA", "SEKRETARIS", "PENGURUS"],
    },
    {
      title: "Master Data",
      icon: <Database size={18} />,
      roles: ["ADMIN", "SEKRETARIS"],
      children: [
        { label: "Profil Masjid", href: "/master-data/profil-masjid" },
        { label: "Pengguna", href: "/master-data/pengguna" },
        { label: "Akun Keuangan", href: "/master-data/akun-keuangan" },
        { label: "Sumber Dana", href: "/master-data/sumber-dana" },
        { label: "Rekening/Kas", href: "/master-data/rekening-kas" },
        { label: "Kegiatan", href: "/master-data/kegiatan" },
        { label: "Donatur", href: "/master-data/donatur" },
      ],
    },
    {
      title: "Perencanaan",
      icon: <Calendar size={18} />,
      roles: ["ADMIN", "BENDAHARA", "KETUA"],
      children: [
        { label: "Periode Anggaran", href: "/perencanaan/periode-anggaran" },
        { label: "Anggaran Kegiatan", href: "/perencanaan/anggaran-kegiatan" },
      ],
    },
    {
      title: "Transaksi",
      icon: <CreditCard size={18} />,
      roles: ["ADMIN", "BENDAHARA"],
      children: [
        { label: "Penerimaan", href: "/transaksi/penerimaan" },
        { label: "Pengeluaran", href: "/transaksi/pengeluaran" },
        { label: "Transfer Kas/Bank", href: "/transaksi/transfer" },
        { label: "Penyesuaian", href: "/transaksi/penyesuaian" },
      ],
    },
    {
      title: "Manajemen Aset",
      icon: <Wallet size={18} />,
      href: "/aset",
      roles: ["ADMIN", "SEKRETARIS", "PENGURUS"],
    },
    {
      title: "Laporan",
      icon: <FileText size={18} />,
      roles: ["ADMIN", "BENDAHARA", "KETUA", "SEKRETARIS", "PENGURUS"],
      children: [
        { label: "Buku Kas Umum (BKU)", href: "/laporan/bku" },
        { label: "Penerimaan", href: "/laporan/penerimaan" },
        { label: "Pengeluaran", href: "/laporan/pengeluaran" },
        { label: "Buku Besar", href: "/laporan/buku-besar" },
        { label: "Neraca", href: "/laporan/neraca" },
        { label: "Surplus/Defisit", href: "/laporan/surplus-defisit" },
        { label: "Sumber Dana", href: "/laporan/sumber-dana" },
        { label: "Kegiatan", href: "/laporan/kegiatan" },
        { label: "Aset", href: "/laporan/aset" },
      ],
    },
    {
      title: "Pengaturan Display",
      icon: <MonitorPlay size={18} />,
      href: "/pengaturan-display",
      roles: ["ADMIN", "SEKRETARIS", "PENGURUS"],
    },
  ];

  const menuItems = role
    ? allMenus.filter((item) =>
      item.roles.includes(role)
    )
    : [];

  return (
    <>
      {/* Overlay Mobile */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/40 backdrop-blur-sm z-30 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        className={`
          fixed md:static inset-y-0 left-0 z-40
          w-72
          bg-white
          border-r border-emerald-100
          shadow-xl
          flex flex-col
          justify-between
          transform transition-all duration-300
          print:hidden
          ${sidebarOpen
            ? "translate-x-0"
            : "-translate-x-full md:translate-x-0"
          }
        `}
      >
        <div>
          {/* Header Sidebar */}
          <div className="relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-2 bg-white"></div>

            <div className="bg-gradient-to-r from-emerald-700 via-emerald-600 to-emerald-500 p-6 text-white">
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-white flex items-center justify-center shadow-lg overflow-hidden">
                      <Image
                        src={logoPic}
                        alt="Logo UP2K"
                        width={48}
                        height={48}
                        className="object-contain"
                      />
                    </div>

                    <div>
                      <h2 className="font-bold text-lg leading-tight">
                        Keuangan Masjid
                      </h2>

                      <p className="text-xs text-emerald-100">
                        Pengelolaan Keuangan & Aset Masjid
                      </p>
                    </div>
                  </div>
                </div>

                <button
                  className="md:hidden"
                  onClick={() =>
                    setSidebarOpen(false)
                  }
                >
                  <X size={22} />
                </button>
              </div>
            </div>
          </div>

          {/* Menu */}
          <nav className="p-4 space-y-2">
            {menuItems.map((item) => (
              <div key={item.title}>
                {item.children ? (
                  <>
                    <button
                      onClick={() =>
                        setOpenMenu(
                          openMenu === item.title
                            ? null
                            : item.title
                        )
                      }
                      className="
                        flex items-center justify-between
                        w-full
                        px-4 py-3
                        rounded-xl
                        hover:bg-emerald-50
                      "
                    >
                      <div className="flex items-center gap-3">
                        {item.icon}
                        {item.title}
                      </div>

                      {openMenu === item.title ? (
                        <ChevronDown size={18} />
                      ) : (
                        <ChevronRight size={18} />
                      )}
                    </button>

                    {openMenu === item.title && (
                      <div className="ml-8 mt-1 space-y-1">
                        {item.children.map((child) => (
                          <button
                            key={child.href}
                            onClick={() =>
                              router.push(child.href)
                            }
                            className="
                              block
                              w-full
                              text-left
                              px-3 py-2
                              rounded-lg
                              text-sm
                              hover:bg-emerald-100
                            "
                          >
                            {child.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </>
                ) : (
                  <button
                    onClick={() => router.push(item.href)}
                    className="
                      flex items-center gap-3
                      w-full px-4 py-3
                      rounded-xl
                      hover:bg-emerald-50
                    "
                  >
                    {item.icon}
                    {item.title}
                  </button>
                )}
              </div>
            ))}
          </nav>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-emerald-100">
          <div className="mb-4 bg-emerald-50 rounded-2xl p-4">
            <p className="text-xs text-gray-500">
              Status Sistem
            </p>

            <p className="font-semibold text-emerald-700">
              Online & Aktif
            </p>
          </div>


          <p className="text-center text-xs text-gray-400 mt-4">
            © 2026 Aplikasi Keuangan Masjid
          </p>
        </div>
      </aside>
    </>
  );
}