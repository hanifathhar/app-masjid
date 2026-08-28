"use client";

import React, { useState, useEffect } from "react";
import { Loader2, ArrowDownCircle, ArrowUpCircle, Wallet, History } from "lucide-react";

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
  daftarRekening?: { id: string; nama: string }[];
};

export default function MobileKeuanganDisplayPage() {
  const [data, setData] = useState<DisplayData | null>(null);
  const [loading, setLoading] = useState(true);

  // Filter State
  const [showMutasi, setShowMutasi] = useState(false);
  const [rekeningId, setRekeningId] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const fetchDisplayData = async (rek = rekeningId, start = startDate, end = endDate) => {
    try {
      const params = new URLSearchParams();
      if (rek) params.append("rekeningId", rek);
      if (start) params.append("startDate", start);
      if (end) params.append("endDate", end);

      const res = await fetch(`/api/public/display?${params.toString()}`);
      if (res.ok) {
        const json = await res.json();
        setData(json.data);
      }
    } catch (error) {
      console.error("Gagal mengambil data keuangan", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDisplayData(rekeningId, startDate, endDate);
    // Auto refresh data tiap 30 detik
    const dataInterval = setInterval(() => {
      fetchDisplayData(rekeningId, startDate, endDate);
    }, 30000);

    return () => clearInterval(dataInterval);
  }, [rekeningId, startDate, endDate]);

  const formatRupiah = (value: number) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(value);
  };

  if (loading && !data) {
    return (
      <div className="flex flex-col justify-center items-center h-screen bg-gray-50 text-emerald-700">
        <Loader2 className="w-12 h-12 animate-spin mb-4" />
        <h2 className="text-xl font-bold animate-pulse">Memuat Data Keuangan...</h2>
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="min-h-screen bg-gray-50 text-gray-800 font-sans pb-10">
      {/* Header */}
      <header className="bg-emerald-700 text-white p-6 pb-12 rounded-b-3xl shadow-lg relative overflow-hidden">
        {/* Background Pattern */}
        <div className="absolute inset-0 opacity-10">
          <svg className="h-full w-full" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <pattern id="pattern" width="40" height="40" patternUnits="userSpaceOnUse">
                <path d="M0 40L40 0H20L0 20M40 40V20L20 40" fill="currentColor" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#pattern)" />
          </svg>
        </div>
        
        <div className="relative z-10 flex flex-col items-center text-center mt-4">
          <div className="w-20 h-20 bg-white/10 rounded-full flex items-center justify-center backdrop-blur-md mb-4 p-2 shadow-inner border border-white/20 overflow-hidden">
            <img
              src="/images/logo-masjid.png"
              alt="Logo Masjid"
              className="w-full h-full object-contain p-2"
              onError={(e) => {
                e.currentTarget.onerror = null;
                e.currentTarget.style.display = 'none';
              }}
            />
          </div>
          <h1 className="text-2xl font-bold uppercase tracking-wide text-white drop-shadow-md">{data.namaMasjid}</h1>
          <p className="text-emerald-100 text-sm mt-2 max-w-xs leading-relaxed">{data.alamatMasjid}</p>
        </div>
      </header>

      {/* Main Content */}
      <main className="px-4 -mt-8 relative z-20 space-y-5 max-w-md mx-auto">
        
        {/* Tombol Mutasi */}
        <button 
          onClick={() => setShowMutasi(!showMutasi)}
          className="w-full bg-white rounded-2xl shadow-sm p-4 border border-emerald-100 flex items-center justify-center gap-2 text-emerald-700 font-bold hover:bg-emerald-50 transition-colors"
        >
          <History className="w-5 h-5" />
          {showMutasi ? "Tutup Filter Mutasi" : "Lihat Mutasi (Filter Transaksi)"}
        </button>

        {/* Filters */}
        {showMutasi && (
        <div className="bg-white rounded-3xl shadow-lg p-5 border border-gray-100 flex flex-col gap-4 animate-in fade-in slide-in-from-top-4">
          <div>
            <label className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5 block">Pilih Rekening Kas</label>
            <select 
              className="w-full bg-gray-50 border border-gray-200 text-gray-700 rounded-xl p-3 text-sm outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all font-medium"
              value={rekeningId}
              onChange={(e) => setRekeningId(e.target.value)}
            >
              <option value="">Keseluruhan</option>
              {data.daftarRekening?.map(rek => (
                <option key={rek.id} value={rek.id}>{rek.nama}</option>
              ))}
            </select>
          </div>
          
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5 block">Dari Tanggal</label>
              <input 
                type="date" 
                className="w-full bg-gray-50 border border-gray-200 text-gray-700 rounded-xl p-3 text-sm outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all font-medium"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div>
              <label className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5 block">Sampai Tanggal</label>
              <input 
                type="date" 
                className="w-full bg-gray-50 border border-gray-200 text-gray-700 rounded-xl p-3 text-sm outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all font-medium"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
          </div>
          {(rekeningId || startDate || endDate) && (
            <button 
              onClick={() => { setRekeningId(""); setStartDate(""); setEndDate(""); }}
              className="w-full bg-rose-50 text-rose-600 p-3 rounded-xl text-sm font-bold hover:bg-rose-100 transition-colors mt-2"
            >
              Reset Filter
            </button>
          )}
        </div>
        )}

        {/* Total Saldo Card */}
        <div className="bg-white rounded-3xl shadow-xl p-6 border border-gray-100 text-center transform transition hover:scale-[1.02]">
          <div className="flex items-center justify-center gap-2 text-gray-500 mb-3">
            <Wallet className="w-5 h-5 text-emerald-600" />
            <span className="font-semibold text-sm uppercase tracking-widest text-emerald-900">Total Kas Masjid</span>
          </div>
          <div className="text-4xl font-black text-emerald-700 font-mono drop-shadow-sm">
            {formatRupiah(data.totalKas)}
          </div>
          <div className="mt-3 inline-block bg-emerald-50 text-emerald-700 text-xs px-3 py-1 rounded-full font-medium">
            Saldo Saat Ini
          </div>
        </div>

        {/* Pemasukan & Pengeluaran Bulan Ini */}
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-white rounded-2xl shadow-md p-5 border border-gray-100 flex flex-col justify-between">
            <div className="flex items-center gap-2 text-emerald-600 mb-3">
              <ArrowDownCircle className="w-5 h-5" />
              <span className="font-bold text-xs uppercase tracking-wide">Pemasukan</span>
            </div>
            <div>
              <div className="text-lg font-bold text-gray-800 font-mono">
                {formatRupiah(data.penerimaanBulanIni)}
              </div>
              <div className="text-[10px] text-gray-400 mt-1 font-medium uppercase">Bulan Ini</div>
            </div>
          </div>
          
          <div className="bg-white rounded-2xl shadow-md p-5 border border-gray-100 flex flex-col justify-between">
            <div className="flex items-center gap-2 text-rose-500 mb-3">
              <ArrowUpCircle className="w-5 h-5" />
              <span className="font-bold text-xs uppercase tracking-wide">Pengeluaran</span>
            </div>
            <div>
              <div className="text-lg font-bold text-gray-800 font-mono">
                {formatRupiah(data.pengeluaranBulanIni)}
              </div>
              <div className="text-[10px] text-gray-400 mt-1 font-medium uppercase">Bulan Ini</div>
            </div>
          </div>
        </div>

        {/* Transaksi Terakhir */}
        <div className="bg-white rounded-2xl shadow-md border border-gray-100 overflow-hidden mt-6">
          <div className="bg-emerald-50 p-4 flex items-center gap-2 border-b border-emerald-100">
            <History className="w-5 h-5 text-emerald-700" />
            <h2 className="font-bold text-emerald-900 tracking-wide">Transaksi Terakhir</h2>
          </div>
          
          <div className="divide-y divide-gray-100">
            {data.transaksiTerakhir && data.transaksiTerakhir.length > 0 ? (
              data.transaksiTerakhir.map((trx) => (
                <div key={trx.id} className="p-4 flex justify-between items-center hover:bg-gray-50 transition-colors">
                  <div className="flex-1 pr-4">
                    <p className="font-medium text-gray-800 text-sm leading-snug">{trx.uraian}</p>
                    <p className="text-[11px] text-gray-500 mt-1.5 font-medium">
                      {new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(trx.tanggal))}
                    </p>
                  </div>
                  <div className={`font-bold font-mono text-[15px] whitespace-nowrap ${trx.jenis === 'PENERIMAAN' ? 'text-emerald-600' : 'text-rose-500'}`}>
                    {trx.jenis === 'PENERIMAAN' ? '+' : '-'}{formatRupiah(trx.total)}
                  </div>
                </div>
              ))
            ) : (
              <div className="p-10 text-center text-gray-400 text-sm flex flex-col items-center">
                <History className="w-10 h-10 text-gray-300 mb-3" />
                <p>Belum ada transaksi terakhir.</p>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="mt-12 text-center text-xs text-gray-400 pb-6 px-4">
        <p>Diperbarui secara otomatis setiap 30 detik</p>
        <p className="mt-2 font-medium">© {new Date().getFullYear()} {data.namaMasjid}</p>
      </footer>
    </div>
  );
}
