"use client";
import React, { useState, useEffect } from "react";
import { Loader2, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Label } from "@/components/ui/label";

type ItemLaporan = {
  nama: string;
  saldo: number;
};

type SurplusDefisitData = {
  namaMasjid: string;
  periode: {
    bulan: number;
    tahun: number;
  };
  pendapatan: ItemLaporan[];
  totalPendapatan: number;
  beban: ItemLaporan[];
  totalBeban: number;
  surplusDefisit: number;
  isSurplus: boolean;
};

const BULAN_NAMES = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember"
];

export default function LaporanSurplusDefisitPage() {
  const [data, setData] = useState<SurplusDefisitData | null>(null);
  const [loading, setLoading] = useState(true);
  
  const currentDate = new Date();
  const [bulan, setBulan] = useState(currentDate.getMonth() + 1);
  const [tahun, setTahun] = useState(currentDate.getFullYear());

  const fetchData = async () => {
    setLoading(true);
    try {
      const url = `/api/laporan/surplus-defisit?month=${bulan}&year=${tahun}`;
      const res = await fetch(url);
      if (res.ok) {
        const json = await res.json();
        setData(json.data);
      } else {
        toast.error("Gagal mengambil data laporan");
      }
    } catch (error) {
      toast.error("Terjadi kesalahan jaringan");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [bulan, tahun]);

  const handlePrint = () => {
    window.print();
  };

  const formatRupiah = (value: number) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(value);
  };

  // Generate Array of years (last 5 years)
  const currentYear = new Date().getFullYear();
  const years = Array.from({length: 5}, (_, i) => currentYear - i);

  return (
    <div className="p-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6 print:hidden">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Laporan Aktivitas (Surplus / Defisit)</h1>
          <p className="text-gray-500 text-sm mt-1">Melihat rincian total penerimaan dibandingkan pengeluaran pada suatu periode.</p>
        </div>
        <div className="flex gap-2">
          <Button onClick={handlePrint} variant="outline" className="border-indigo-200 text-indigo-700 hover:bg-indigo-50">
            <Printer className="w-4 h-4 mr-2" /> Cetak PDF / Print
          </Button>
        </div>
      </div>

      <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 mb-6 print:hidden">
        <div className="flex items-center gap-4 max-w-lg">
          <Label className="whitespace-nowrap font-medium text-gray-700">Periode Laporan:</Label>
          <div className="flex gap-2 w-full">
            <select 
              className="flex-1 h-10 rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
              value={bulan}
              onChange={(e) => setBulan(Number(e.target.value))}
            >
              {BULAN_NAMES.map((name, index) => (
                <option key={index + 1} value={index + 1}>{name}</option>
              ))}
            </select>
            <select 
              className="w-32 h-10 rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
              value={tahun}
              onChange={(e) => setTahun(Number(e.target.value))}
            >
              {years.map(y => <option key={y} value={y}>{y}</option>)}
            </select>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center items-center py-24 bg-white rounded-xl shadow-sm border border-gray-100">
          <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
        </div>
      ) : data ? (
        <div className="bg-white p-8 sm:p-12 rounded-xl shadow-sm border border-gray-100 print:shadow-none print:border-none print:p-0 w-full">
          
          <div className="text-center border-b-4 border-gray-800 pb-6 mb-8">
            <h2 className="text-2xl font-bold uppercase tracking-wide text-gray-900">Laporan Aktivitas</h2>
            <h3 className="text-lg font-semibold mt-1 text-gray-800">{data.namaMasjid}</h3>
            <p className="text-gray-600 italic mt-2">
              Periode: {BULAN_NAMES[data.periode.bulan - 1]} {data.periode.tahun}
            </p>
          </div>

          <div className="space-y-8">
            
            {/* PENDAPATAN */}
            <div>
              <h3 className="text-lg font-bold text-gray-800 mb-4 bg-emerald-50 px-4 py-2 rounded-t-lg border-b-2 border-emerald-200">
                PENDAPATAN / PENERIMAAN
              </h3>
              <div className="space-y-3 px-4">
                {data.pendapatan.map((item, idx) => (
                  <div key={idx} className="flex justify-between items-end border-b border-gray-100 pb-2 border-dotted">
                    <span className="text-gray-700">{item.nama}</span>
                    <span className="font-mono text-gray-900">{formatRupiah(item.saldo)}</span>
                  </div>
                ))}
                {data.pendapatan.length === 0 && <div className="text-sm text-gray-400 italic py-2">Tidak ada transaksi penerimaan tercatat di bulan ini.</div>}
              </div>
              <div className="flex justify-between items-end mt-4 px-4 pt-3 border-t border-gray-300 font-bold text-lg">
                <span className="text-gray-800">Total Pendapatan</span>
                <span className="font-mono text-emerald-700">{formatRupiah(data.totalPendapatan)}</span>
              </div>
            </div>

            {/* BEBAN */}
            <div>
              <h3 className="text-lg font-bold text-gray-800 mb-4 bg-rose-50 px-4 py-2 rounded-t-lg border-b-2 border-rose-200">
                BEBAN / PENGELUARAN
              </h3>
              <div className="space-y-3 px-4">
                {data.beban.map((item, idx) => (
                  <div key={idx} className="flex justify-between items-end border-b border-gray-100 pb-2 border-dotted">
                    <span className="text-gray-700">{item.nama}</span>
                    <span className="font-mono text-gray-900">{formatRupiah(item.saldo)}</span>
                  </div>
                ))}
                {data.beban.length === 0 && <div className="text-sm text-gray-400 italic py-2">Tidak ada transaksi pengeluaran tercatat di bulan ini.</div>}
              </div>
              <div className="flex justify-between items-end mt-4 px-4 pt-3 border-t border-gray-300 font-bold text-lg">
                <span className="text-gray-800">Total Beban</span>
                <span className="font-mono text-rose-700">{formatRupiah(data.totalBeban)}</span>
              </div>
            </div>

            {/* SURPLUS DEFISIT */}
            <div className={`mt-10 p-6 rounded-xl border-2 ${data.isSurplus ? 'bg-emerald-50 border-emerald-500' : 'bg-rose-50 border-rose-500'} flex justify-between items-center`}>
              <div>
                <h3 className={`text-xl font-bold uppercase ${data.isSurplus ? 'text-emerald-800' : 'text-rose-800'}`}>
                  {data.isSurplus ? "SURPLUS" : "DEFISIT"} BERSIH
                </h3>
                <p className={`text-sm ${data.isSurplus ? 'text-emerald-600' : 'text-rose-600'}`}>
                  (Total Pendapatan - Total Beban)
                </p>
              </div>
              <span className={`text-3xl font-mono font-bold underline decoration-double ${data.isSurplus ? 'text-emerald-700' : 'text-rose-700'}`}>
                {formatRupiah(Math.abs(data.surplusDefisit))}
              </span>
            </div>

          </div>

          
          <div className="hidden print:block mt-24">
            <div className="flex justify-between px-12">
              <div className="text-center">
                <p className="mb-24">Mengetahui,<br/>Ketua DKM</p>
                <p className="font-bold underline">(.......................................)</p>
              </div>
              <div className="text-center">
                <p className="mb-24">Dibuat oleh,<br/>Bendahara</p>
                <p className="font-bold underline">(.......................................)</p>
              </div>
            </div>
          </div>

        </div>
      ) : null}
    </div>
  );
}
