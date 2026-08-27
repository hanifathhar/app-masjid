"use client";
import React, { useState, useEffect } from "react";
import { Loader2, Search, Printer, FileText, Calendar as CalendarIcon, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { CustomPagination } from "@/components/CustomPagination";

type MutasiItem = {
  id: string;
  tanggal: string;
  nomor: string;
  uraian: string;
  debit: number;
  kredit: number;
  saldo: number;
  jenis: string;
};

type BkuData = {
  saldoAwal: number;
  mutasi: MutasiItem[];
  totalDebit: number;
  totalKredit: number;
  saldoAkhir: number;
};

type OptionData = { id: string; nama: string; kode?: string };

export default function LaporanBkuPage() {
  const currentDate = new Date();
  const firstDay = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1).toISOString().split('T')[0];
  const lastDay = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0).toISOString().split('T')[0];

  const [startDate, setStartDate] = useState(firstDay);
  const [endDate, setEndDate] = useState(lastDay);
  const [rekeningId, setRekeningId] = useState("");
  
  const [rekeningOpts, setRekeningOpts] = useState<OptionData[]>([]);
  const [data, setData] = useState<BkuData | null>(null);
  const [loading, setLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  useEffect(() => {
    const fetchOptions = async () => {
      try {
        const resRek = await fetch("/api/master-data/rekening-kas").then(r => r.json());
        setRekeningOpts(resRek.data || []);
      } catch (error) {
        console.error("Failed to fetch rekening options");
      }
    };
    fetchOptions();
  }, []);

  const generateReport = async () => {
    if (!startDate || !endDate) {
      toast.error("Tanggal awal dan akhir wajib diisi");
      return;
    }
    
    if (new Date(startDate) > new Date(endDate)) {
      toast.error("Tanggal awal tidak boleh lebih dari tanggal akhir");
      return;
    }

    setLoading(true);
    try {
      const query = new URLSearchParams({ startDate, endDate });
      if (rekeningId) query.append("rekeningId", rekeningId);

      const res = await fetch(`/api/laporan/bku?${query.toString()}`);
      if (res.ok) {
        const json = await res.json();
        setData(json.data);
        setCurrentPage(1);
      } else {
        toast.error("Gagal menarik data laporan");
      }
    } catch (error) {
      toast.error("Terjadi kesalahan jaringan");
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const formatCurrency = (val: number) => {
    return val.toLocaleString('id-ID', { minimumFractionDigits: 0 });
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric"
    });
  };

  const selectedRekeningName = rekeningId 
    ? rekeningOpts.find(r => r.id === rekeningId)?.nama 
    : "Konsolidasi (Semua Kas)";

  return (
    <div id="bku-page-container" className="p-6 print:p-0 print:max-w-none">
      
      {/* AREA KONTROL (Disembunyikan saat print) */}
      <div className="print:hidden space-y-6 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Laporan Buku Kas Umum (BKU)</h1>
          <p className="text-gray-500 text-sm mt-1">Laporan mutasi kas masuk, keluar, dan penyesuaian harian.</p>
        </div>

        <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 flex flex-col md:flex-row gap-4 items-end">
          <div className="space-y-2 flex-1 w-full">
            <Label>Kas / Rekening</Label>
            <select 
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
              value={rekeningId} 
              onChange={e => setRekeningId(e.target.value)}
            >
              <option value="">-- Semua Kas (Konsolidasi) --</option>
              {rekeningOpts.map(r => <option key={r.id} value={r.id}>{r.nama}</option>)}
            </select>
          </div>
          <div className="space-y-2 flex-1 w-full">
            <Label>Tanggal Mulai</Label>
            <Input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="h-10" />
          </div>
          <div className="space-y-2 flex-1 w-full">
            <Label>Tanggal Akhir</Label>
            <Input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className="h-10" />
          </div>
          <div className="flex gap-2 w-full md:w-auto mt-4 md:mt-0">
            <Button onClick={generateReport} disabled={loading} className="flex-1 md:flex-none bg-emerald-600 hover:bg-emerald-700 shadow-sm h-10">
              {loading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Search className="w-4 h-4 mr-2" />}
              Tampilkan
            </Button>
            {data && (
              <Button onClick={handlePrint} variant="outline" className="flex-1 md:flex-none h-10 border-gray-200 hover:bg-gray-50">
                <Printer className="w-4 h-4 mr-2" /> Cetak
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* AREA LAPORAN (Ditampilkan saat print) */}
      {data ? (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 print:shadow-none print:border-none print:m-0 print:p-0">
          
          {/* Header Cetak */}
          <div className="p-6 border-b border-gray-100 print:border-b-2 print:border-black text-center space-y-2">
            <h2 className="text-xl font-bold uppercase tracking-wide">Buku Kas Umum (BKU)</h2>
            <p className="font-semibold text-gray-700">Kas: {selectedRekeningName}</p>
            <p className="text-sm text-gray-500">
              Periode: {formatDate(startDate)} s.d. {formatDate(endDate)}
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left border-collapse">
              <thead className="bg-emerald-50 text-emerald-900 font-bold print:bg-gray-100 print:text-black">
                <tr>
                  <th className="px-4 py-3 border-b print:border-black w-[100px]">Tanggal</th>
                  <th className="px-4 py-3 border-b print:border-black w-[120px]">No. Bukti</th>
                  <th className="px-4 py-3 border-b print:border-black">Uraian</th>
                  <th className="px-4 py-3 border-b print:border-black text-right w-[140px]">Penerimaan (Rp)</th>
                  <th className="px-4 py-3 border-b print:border-black text-right w-[140px]">Pengeluaran (Rp)</th>
                  <th className="px-4 py-3 border-b print:border-black text-right w-[140px]">Saldo (Rp)</th>
                </tr>
              </thead>
              <tbody>
                {/* Saldo Awal Row */}
                <tr className="bg-gray-50/50 print:bg-transparent font-medium">
                  <td className="px-4 py-3 border-b print:border-gray-400 text-center" colSpan={2}>-</td>
                  <td className="px-4 py-3 border-b print:border-gray-400 font-bold">SALDO AWAL</td>
                  <td className="px-4 py-3 border-b print:border-gray-400 text-right text-gray-400">-</td>
                  <td className="px-4 py-3 border-b print:border-gray-400 text-right text-gray-400">-</td>
                  <td className="px-4 py-3 border-b print:border-gray-400 text-right font-bold text-gray-800 print:text-black">
                    {formatCurrency(data.saldoAwal)}
                  </td>
                </tr>

                {/* Mutasi Rows */}
                {data.mutasi.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-gray-500 italic border-b print:border-gray-400">
                      Tidak ada mutasi pada periode ini.
                    </td>
                  </tr>
                ) : (
                  data.mutasi.map((row, index) => {
                    const isVisible = index >= (currentPage - 1) * itemsPerPage && index < currentPage * itemsPerPage;
                    return (
                    <tr key={row.id} className={`hover:bg-gray-50 print:hover:bg-transparent ${isVisible ? '' : 'hidden print:table-row'}`}>
                      <td className="px-4 py-3 border-b print:border-gray-400 text-gray-600 print:text-black">
                        {formatDate(row.tanggal)}
                      </td>
                      <td className="px-4 py-3 border-b print:border-gray-400 font-mono text-[11px] text-gray-500 print:text-black">
                        {row.nomor}
                      </td>
                      <td className="px-4 py-3 border-b print:border-gray-400 text-gray-800 print:text-black">
                        {row.uraian}
                      </td>
                      <td className="px-4 py-3 border-b print:border-gray-400 text-right text-emerald-600 print:text-black">
                        {row.debit > 0 ? formatCurrency(row.debit) : '-'}
                      </td>
                      <td className="px-4 py-3 border-b print:border-gray-400 text-right text-red-600 print:text-black">
                        {row.kredit > 0 ? formatCurrency(row.kredit) : '-'}
                      </td>
                      <td className="px-4 py-3 border-b print:border-gray-400 text-right font-medium text-gray-800 print:text-black">
                        {formatCurrency(row.saldo)}
                      </td>
                    </tr>
                    );
                  })
                )}

                {/* Saldo Akhir Row */}
                <tr className="bg-emerald-50/50 print:bg-gray-100 font-bold">
                  <td className="px-4 py-4 border-t-2 border-emerald-200 print:border-black text-center" colSpan={3}>
                    TOTAL MUTASI & SALDO AKHIR
                  </td>
                  <td className="px-4 py-4 border-t-2 border-emerald-200 print:border-black text-right text-emerald-700 print:text-black">
                    {formatCurrency(data.totalDebit)}
                  </td>
                  <td className="px-4 py-4 border-t-2 border-emerald-200 print:border-black text-right text-red-700 print:text-black">
                    {formatCurrency(data.totalKredit)}
                  </td>
                  <td className="px-4 py-4 border-t-2 border-emerald-200 print:border-black text-right text-lg text-emerald-800 print:text-black">
                    {formatCurrency(data.saldoAkhir)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          
          <div className="print:hidden">
            {data && data.mutasi.length > 0 && (
              <CustomPagination 
                currentPage={currentPage} 
                totalPages={Math.ceil(data.mutasi.length / itemsPerPage)} 
                onPageChange={setCurrentPage} 
              />
            )}
          </div>
          
          {/* Tempat TTD untuk Print */}
          <div className="hidden print:flex justify-between mt-16 px-12">
            <div className="text-center">
              <p>Mengetahui,</p>
              <p className="font-bold mt-1">Ketua DKM</p>
              <br /><br /><br /><br />
              <p className="underline font-semibold">( ....................................... )</p>
            </div>
            <div className="text-center">
              <p>Dibuat pada: {new Date().toLocaleDateString('id-ID')}</p>
              <p className="font-bold mt-1">Bendahara</p>
              <br /><br /><br /><br />
              <p className="underline font-semibold">( ....................................... )</p>
            </div>
          </div>

        </div>
      ) : !loading && (
        <div className="py-20 text-center border-2 border-dashed border-gray-200 rounded-xl bg-gray-50 print:hidden text-gray-500">
          <FileText className="w-10 h-10 mx-auto text-gray-300 mb-3" />
          <p>Pilih filter tanggal dan kas, lalu klik <b>Tampilkan</b> untuk membuat laporan BKU.</p>
        </div>
      )}

      {/* Global Style untuk Print */}
      <style dangerouslySetInnerHTML={{__html: `
        @media print {
          @page {
            size: A4 portrait;
            margin: 1.5cm;
          }
        }
      `}} />

    </div>
  );
}
