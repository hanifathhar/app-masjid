"use client";
import React, { useState, useEffect } from "react";
import { Loader2, Printer, Calendar as CalendarIcon, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { Label } from "@/components/ui/label";

type NeracaItem = {
  nama: string;
  saldo: number;
};

type NeracaData = {
  namaMasjid: string;
  aktiva: {
    asetLancar: NeracaItem[];
    totalAsetLancar: number;
    asetTetap: NeracaItem[];
    totalAsetTetap: number;
    totalAktiva: number;
  };
  pasiva: {
    kewajiban: NeracaItem[];
    totalKewajiban: number;
    ekuitas: NeracaItem[];
    totalEkuitas: number;
    totalPasiva: number;
  };
};

export default function LaporanNeracaPage() {
  const [data, setData] = useState<NeracaData | null>(null);
  const [loading, setLoading] = useState(true);
  const [tanggal, setTanggal] = useState("");

  const fetchData = async () => {
    setLoading(true);
    try {
      const url = tanggal ? `/api/laporan/neraca?date=${tanggal}` : "/api/laporan/neraca";
      const res = await fetch(url);
      if (res.ok) {
        const json = await res.json();
        setData(json.data);
      } else {
        toast.error("Gagal mengambil data Neraca");
      }
    } catch (error) {
      toast.error("Terjadi kesalahan jaringan");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [tanggal]);

  const handlePrint = () => {
    window.print();
  };

  const formatRupiah = (value: number) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(value);
  };

  return (
    <div className="p-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6 print:hidden">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Laporan Posisi Keuangan (Neraca)</h1>
          <p className="text-gray-500 text-sm mt-1">Melihat kondisi harta kekayaan dan saldo dana masjid.</p>
        </div>
        <div className="flex gap-2">
          <Button onClick={handlePrint} variant="outline" className="border-indigo-200 text-indigo-700 hover:bg-indigo-50">
            <Printer className="w-4 h-4 mr-2" /> Cetak PDF / Print
          </Button>
        </div>
      </div>

      <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 mb-6 print:hidden">
        <div className="flex items-center gap-4 max-w-sm">
          <Label className="whitespace-nowrap">Posisi per Tanggal:</Label>
          <Input 
            type="date" 
            value={tanggal} 
            onChange={(e) => setTanggal(e.target.value)} 
            className="h-10"
          />
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center items-center py-24 bg-white rounded-xl shadow-sm border border-gray-100">
          <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
        </div>
      ) : data ? (
        <div className="bg-white p-8 sm:p-12 rounded-xl shadow-sm border border-gray-100 print:shadow-none print:border-none print:p-0">
          
          <div className="text-center border-b-2 border-gray-800 pb-6 mb-8">
            <h2 className="text-2xl font-bold uppercase tracking-wide">Laporan Posisi Keuangan</h2>
            <h3 className="text-lg font-semibold mt-1">{data.namaMasjid}</h3>
            <p className="text-gray-600 italic">
              Posisi per {tanggal ? new Date(tanggal).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) : "Hari Ini"}
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-12 gap-y-12 lg:gap-y-0">
            
            {/* AKTIVA (KIRI) */}
            <div>
              <h3 className="text-xl font-bold text-indigo-800 border-b border-indigo-200 pb-2 mb-4">AKTIVA (ASET)</h3>
              
              {/* Aset Lancar */}
              <div className="mb-6">
                <h4 className="font-bold text-gray-700 mb-2">Aset Lancar</h4>
                <div className="space-y-2">
                  {data.aktiva.asetLancar.map((item, idx) => (
                    <div key={idx} className="flex justify-between items-end">
                      <span className="text-gray-600">{item.nama}</span>
                      <span className="font-mono">{formatRupiah(item.saldo)}</span>
                    </div>
                  ))}
                  {data.aktiva.asetLancar.length === 0 && <div className="text-sm text-gray-400 italic">Tidak ada kas/bank tercatat</div>}
                </div>
                <div className="flex justify-between items-end mt-3 pt-2 border-t border-gray-200 font-semibold">
                  <span>Total Aset Lancar</span>
                  <span className="font-mono text-indigo-700">{formatRupiah(data.aktiva.totalAsetLancar)}</span>
                </div>
              </div>

              {/* Aset Tetap */}
              <div className="mb-6">
                <h4 className="font-bold text-gray-700 mb-2">Aset Tetap & Inventaris</h4>
                <div className="space-y-2">
                  {data.aktiva.asetTetap.map((item, idx) => (
                    <div key={idx} className="flex justify-between items-end">
                      <span className="text-gray-600">{item.nama}</span>
                      <span className="font-mono">{formatRupiah(item.saldo)}</span>
                    </div>
                  ))}
                  {data.aktiva.asetTetap.length === 0 && <div className="text-sm text-gray-400 italic">Tidak ada aset tetap tercatat</div>}
                </div>
                <div className="flex justify-between items-end mt-3 pt-2 border-t border-gray-200 font-semibold">
                  <span>Total Aset Tetap</span>
                  <span className="font-mono text-indigo-700">{formatRupiah(data.aktiva.totalAsetTetap)}</span>
                </div>
              </div>

            </div>

            {/* PASIVA (KANAN) */}
            <div>
              <h3 className="text-xl font-bold text-rose-800 border-b border-rose-200 pb-2 mb-4">PASIVA (KEWAJIBAN & EKUITAS)</h3>
              
              {/* Kewajiban */}
              <div className="mb-6">
                <h4 className="font-bold text-gray-700 mb-2">Kewajiban (Hutang)</h4>
                <div className="space-y-2">
                  {data.pasiva.kewajiban.map((item, idx) => (
                    <div key={idx} className="flex justify-between items-end">
                      <span className="text-gray-600">{item.nama}</span>
                      <span className="font-mono">{formatRupiah(item.saldo)}</span>
                    </div>
                  ))}
                  {data.pasiva.kewajiban.length === 0 && <div className="text-sm text-gray-400 italic">Tidak ada kewajiban / hutang</div>}
                </div>
                <div className="flex justify-between items-end mt-3 pt-2 border-t border-gray-200 font-semibold">
                  <span>Total Kewajiban</span>
                  <span className="font-mono text-rose-700">{formatRupiah(data.pasiva.totalKewajiban)}</span>
                </div>
              </div>

              {/* Ekuitas / Saldo Dana */}
              <div className="mb-6">
                <h4 className="font-bold text-gray-700 mb-2">Ekuitas / Saldo Dana</h4>
                <div className="space-y-2">
                  {data.pasiva.ekuitas.map((item, idx) => (
                    <div key={idx} className="flex justify-between items-end">
                      <span className="text-gray-600">{item.nama}</span>
                      <span className="font-mono">{formatRupiah(item.saldo)}</span>
                    </div>
                  ))}
                </div>
                <div className="flex justify-between items-end mt-3 pt-2 border-t border-gray-200 font-semibold">
                  <span>Total Ekuitas</span>
                  <span className="font-mono text-rose-700">{formatRupiah(data.pasiva.totalEkuitas)}</span>
                </div>
              </div>

            </div>
          </div>

          {/* GRAND TOTALS */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-12 mt-8">
            <div className="flex justify-between items-center bg-indigo-50 px-4 py-4 rounded-lg border-2 border-indigo-800">
              <span className="font-bold text-lg text-indigo-900">TOTAL AKTIVA</span>
              <span className="font-bold text-xl font-mono text-indigo-900 underline decoration-double">{formatRupiah(data.aktiva.totalAktiva)}</span>
            </div>
            <div className="flex justify-between items-center bg-rose-50 px-4 py-4 rounded-lg border-2 border-rose-800 mt-4 lg:mt-0">
              <span className="font-bold text-lg text-rose-900">TOTAL PASIVA</span>
              <span className="font-bold text-xl font-mono text-rose-900 underline decoration-double">{formatRupiah(data.pasiva.totalPasiva)}</span>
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
