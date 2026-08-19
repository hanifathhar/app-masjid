"use client";
import React, { useState, useEffect } from "react";
import Image from "next/image";
import { Loader2, TrendingUp, TrendingDown, Wallet, Clock, CalendarDays } from "lucide-react";

type TransaksiTerakhir = {
  id: string;
  tanggal: string;
  jenis: "PENERIMAAN" | "PENGELUARAN";
  uraian: string;
  total: number;
};

type DisplayData = {
  namaMasjid: string;
  alamatMasjid: string;
  penerimaanBulanIni: number;
  pengeluaranBulanIni: number;
  totalKas: number;
  transaksiTerakhir: TransaksiTerakhir[];
};

export default function PublicDisplayPage() {
  const [data, setData] = useState<DisplayData | null>(null);
  const [loading, setLoading] = useState(true);
  const [time, setTime] = useState(new Date());

  const fetchDisplayData = async () => {
    try {
      const res = await fetch("/api/public/display");
      if (res.ok) {
        const json = await res.json();
        setData(json.data);
      }
    } catch (error) {
      console.error("Gagal mengambil data display", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Fetch data pertama kali
    fetchDisplayData();

    // Auto refresh data tiap 60 detik (1 menit)
    const dataInterval = setInterval(() => {
      fetchDisplayData();
    }, 60000);

    // Update jam tiap 1 detik
    const timeInterval = setInterval(() => {
      setTime(new Date());
    }, 1000);

    return () => {
      clearInterval(dataInterval);
      clearInterval(timeInterval);
    };
  }, []);

  const formatRupiah = (value: number) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(value);
  };

  const formatTanggal = (isoString: string) => {
    return new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'long', year: 'numeric' }).format(new Date(isoString));
  };

  if (loading && !data) {
    return (
      <div className="flex flex-col justify-center items-center h-screen bg-gray-950 text-emerald-500">
        <Loader2 className="w-16 h-16 animate-spin mb-4" />
        <h2 className="text-2xl font-bold animate-pulse">Memuat Informasi Masjid...</h2>
      </div>
    );
  }

  if (!data) return null;

  const hari = new Intl.DateTimeFormat('id-ID', { weekday: 'long' }).format(time);
  const tanggalBulanTahun = new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'long', year: 'numeric' }).format(time);
  const jam = new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }).format(time);

  return (
    <div className="flex flex-col h-screen bg-gray-500 text-white overflow-hidden font-sans relative">

      {/* BACKGROUND IMAGE */}
      <div className="absolute inset-0 z-0 bg-black flex items-center justify-start">
        <Image
          src="/images/bg-masjid.png"
          alt="Latar Belakang Masjid"
          fill
          quality={75}
          priority
          className="object-contain object-left brightness-[0.5]"
        />
        {/* Overlay gradient untuk memperjelas teks tanpa menutupi gambar terlalu pekat */}
        <div className="absolute inset-0 bg-gradient-to-b from-gray-950/70 via-transparent to-gray-950/90" />
      </div>

      {/* HEADER SECTION */}
      <header className="relative z-10 flex justify-between items-center px-10 py-6 border-b border-gray-800/50 bg-gray-900/60 backdrop-blur-md shadow-lg">
        <div>
          <h1 className="text-4xl font-extrabold text-emerald-400 uppercase tracking-widest">{data.namaMasjid}</h1>
          <p className="text-gray-400 text-lg mt-1">{data.alamatMasjid || "Informasi Transparansi Keuangan Masjid"}</p>
        </div>
        <div className="flex items-center gap-8">
          <div className="flex flex-col items-end">
            <div className="flex items-center gap-2 text-emerald-300">
              <CalendarDays size={20} />
              <span className="text-xl font-medium">{hari}, {tanggalBulanTahun}</span>
            </div>
            <div className="flex items-center gap-2 text-white mt-1">
              <Clock size={28} className="text-emerald-400" />
              <span className="text-5xl font-bold font-mono tracking-wider">{jam}</span>
            </div>
          </div>
        </div>
      </header>

      {/* MAIN CONTENT */}
      <main className="relative z-10 flex-1 p-8 grid grid-cols-12 gap-8">

        {/* LEFT COLUMN: SUMMARY CARDS (7 cols) */}
        <div className="col-span-7 flex flex-col gap-8 justify-center">

          {/* TOTAL KAS */}
          <div className="bg-gradient-to-br from-emerald-800 to-emerald-950 border border-emerald-700/50 rounded-3xl p-10 shadow-2xl relative overflow-hidden flex items-center justify-between">
            <div className="absolute -right-10 -bottom-10 opacity-20">
              <Wallet size={250} />
            </div>
            <div className="relative z-10 w-full">
              <p className="text-emerald-200 text-2xl font-semibold mb-2 uppercase tracking-wide">Total Saldo Kas</p>
              <h2 className="text-7xl font-extrabold font-mono text-white drop-shadow-lg">
                {formatRupiah(data.totalKas)}
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8">
            {/* PENERIMAAN BULAN INI */}
            <div className="bg-gray-900 border border-gray-800 rounded-3xl p-8 shadow-xl flex flex-col justify-center relative overflow-hidden">
              <div className="absolute right-4 top-4 p-3 bg-emerald-900/40 rounded-2xl">
                <TrendingUp size={48} className="text-emerald-400" />
              </div>
              <p className="text-gray-400 text-xl font-medium mb-3 uppercase tracking-wider">Penerimaan Bln Ini</p>
              <h3 className="text-4xl font-bold font-mono text-emerald-400">
                {formatRupiah(data.penerimaanBulanIni)}
              </h3>
            </div>

            {/* PENGELUARAN BULAN INI */}
            <div className="bg-gray-900 border border-gray-800 rounded-3xl p-8 shadow-xl flex flex-col justify-center relative overflow-hidden">
              <div className="absolute right-4 top-4 p-3 bg-rose-900/40 rounded-2xl">
                <TrendingDown size={48} className="text-rose-400" />
              </div>
              <p className="text-gray-400 text-xl font-medium mb-3 uppercase tracking-wider">Pengeluaran Bln Ini</p>
              <h3 className="text-4xl font-bold font-mono text-rose-400">
                {formatRupiah(data.pengeluaranBulanIni)}
              </h3>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: TRANSAKSI TERAKHIR (5 cols) */}
        <div className="col-span-5 bg-gray-900 border border-gray-800 rounded-3xl shadow-xl flex flex-col overflow-hidden">
          <div className="p-6 bg-gray-800/50 border-b border-gray-800 flex justify-between items-center">
            <h2 className="text-2xl font-bold text-gray-200 uppercase tracking-wide">Mutasi Terakhir</h2>
            <div className="flex gap-2">
              <span className="relative flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
              </span>
              <span className="text-xs text-gray-400">Live Update</span>
            </div>
          </div>
          <div className="flex-1 p-6 overflow-hidden relative">
            {data.transaksiTerakhir.length === 0 ? (
              <div className="flex h-full items-center justify-center text-gray-500 text-xl">
                Belum ada transaksi bulan ini.
              </div>
            ) : (
              <div className="animate-marquee-up flex flex-col gap-4 pb-4">
                {data.transaksiTerakhir.map((trx, index) => (
                  <div key={trx.id} className={`flex justify-between items-center p-5 rounded-2xl border ${trx.jenis === 'PENERIMAAN' ? 'bg-emerald-950/20 border-emerald-900/30' : 'bg-rose-950/20 border-rose-900/30'}`}>
                    <div>
                      <p className="text-gray-400 text-sm font-medium mb-1">{formatTanggal(trx.tanggal)}</p>
                      <p className="text-lg font-bold text-gray-200 line-clamp-1">{trx.uraian}</p>
                    </div>
                    <div className={`text-2xl font-bold font-mono whitespace-nowrap pl-4 ${trx.jenis === 'PENERIMAAN' ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {trx.jenis === 'PENERIMAAN' ? '+' : '-'} {formatRupiah(trx.total)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

      </main>

      {/* FOOTER TICKER (Opsional running text atau info statis) */}
      <footer className="relative z-10 bg-emerald-900 py-3 overflow-hidden">
        <div className="whitespace-nowrap animate-marquee flex items-center">
          <span className="text-emerald-100 text-xl font-medium mx-4">
            Marhaban ya Ramadhan! Mari makmurkan masjid kita.
          </span>
          <span className="mx-8 text-emerald-400">•</span>
          <span className="text-emerald-100 text-xl font-medium mx-4">
            Laporan Keuangan ini bersifat Real-Time dan Transparan (Terbuka untuk Jamaah).
          </span>
          <span className="mx-8 text-emerald-400">•</span>
          <span className="text-emerald-100 text-xl font-medium mx-4">
            Semoga infaq dan sedekah Bapak/Ibu diterima oleh Allah SWT.
          </span>
        </div>
      </footer>

      {/* CSS untuk efek running text */}
      <style dangerouslySetInnerHTML={{
        __html: `
        @keyframes marquee {
          0% { transform: translateX(100vw); }
          100% { transform: translateX(-100%); }
        }
        .animate-marquee {
          animation: marquee 30s linear infinite;
        }
        @keyframes marquee-up {
          0% { top: 100%; transform: translateY(0); }
          100% { top: 0; transform: translateY(-100%); }
        }
        .animate-marquee-up {
          position: absolute;
          left: 1.5rem;
          right: 1.5rem;
          animation: marquee-up 15s linear infinite;
        }
        .animate-marquee-up:hover {
          animation-play-state: paused;
        }
      `}} />
    </div>
  );
}
