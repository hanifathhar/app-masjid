"use client";
import React, { useState, useEffect } from "react";
import { Plus, Trash2, ArrowLeft, Loader2, Save, FileText, Search, CreditCard, ArrowRightLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { Label } from "@/components/ui/label";
import { CustomPagination } from "@/components/CustomPagination";

type Transaksi = {
  id: string;
  nomor: string;
  tanggal: string;
  uraian: string;
  total: number;
  metode: string;
  rekening: { nama: string };
  rekeningTujuan?: { nama: string };
  pengguna?: { nama: string };
};

type OptionData = { id: string; nama: string; kode?: string };

export default function TransferPage() {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [data, setData] = useState<Transaksi[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Options for Dropdowns
  const [rekeningOpts, setRekeningOpts] = useState<OptionData[]>([]);

  const [formData, setFormData] = useState({
    tanggal: new Date().toISOString().split('T')[0],
    rekeningId: "",
    rekeningTujuanId: "",
    metode: "TRANSFER",
    uraian: "",
    total: "",
    catatan: ""
  });

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/transaksi/transfer");
      if (res.ok) {
        const json = await res.json();
        setData(json.data || []);
        setCurrentPage(1);
      } else {
        toast.error("Gagal mengambil data transaksi");
      }
    } catch (error) {
      toast.error("Terjadi kesalahan jaringan");
    } finally {
      setLoading(false);
    }
  };

  const fetchOptions = async () => {
    try {
      const resRek = await fetch("/api/master-data/rekening-kas").then(r => r.json());
      setRekeningOpts(resRek.data || []);
    } catch (error) {
      console.error("Failed to fetch options");
    }
  };

  useEffect(() => {
    fetchData();
    fetchOptions();
  }, []);

  const openForm = () => {
    setFormData({
      tanggal: new Date().toISOString().split('T')[0],
      rekeningId: rekeningOpts.length > 0 ? rekeningOpts[0].id : "",
      rekeningTujuanId: rekeningOpts.length > 1 ? rekeningOpts[1].id : "",
      metode: "TRANSFER",
      uraian: "",
      total: "",
      catatan: ""
    });
    setIsFormOpen(true);
  };

  const handleDelete = async (id: string, nomor: string) => {
    if (!confirm(`Hapus transaksi pindah buku ${nomor}? Aksi ini tidak dapat dibatalkan.`)) return;
    
    try {
      const res = await fetch(`/api/transaksi/transfer/${id}`, { method: "DELETE" });
      if (res.ok) {
        toast.success("Transaksi berhasil dihapus");
        fetchData();
      } else {
        const err = await res.json();
        toast.error(err.error || "Gagal menghapus transaksi");
      }
    } catch (error) {
      toast.error("Terjadi kesalahan jaringan");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.rekeningId === formData.rekeningTujuanId) {
      toast.error("Rekening asal dan tujuan tidak boleh sama");
      return;
    }

    setSubmitting(true);
    
    try {
      const payload = { 
        ...formData,
        total: parseFloat(formData.total.replace(/[^0-9]/g, '')) || 0
      };
      
      const res = await fetch("/api/transaksi/transfer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      
      if (res.ok) {
        toast.success("Transfer kas berhasil disimpan");
        setIsFormOpen(false);
        fetchData();
      } else {
        const err = await res.json();
        toast.error(err.error || "Gagal menyimpan data");
      }
    } catch (error) {
      toast.error("Terjadi kesalahan jaringan");
    } finally {
      setSubmitting(false);
    }
  };

  const formatCurrency = (val: string) => {
    const num = val.replace(/[^0-9]/g, '');
    return num ? parseInt(num).toLocaleString('id-ID') : '';
  };

  const filteredData = data.filter(item => 
    item.uraian.toLowerCase().includes(searchTerm.toLowerCase()) || 
    item.nomor.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalPages = Math.ceil(filteredData.length / itemsPerPage);
  const currentData = filteredData.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  // VIEW: FORM PENGELUARAN FULL PAGE
  if (isFormOpen) {
    return (
      <div className="p-6 pb-24">
        <div className="flex items-center gap-4 mb-6">
          <Button variant="ghost" size="icon" onClick={() => setIsFormOpen(false)} className="rounded-full bg-gray-100 hover:bg-gray-200">
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-gray-800">Catat Pindah Buku (Transfer)</h1>
            <p className="text-gray-500 text-sm mt-1">Pindahkan saldo antar kas, misalnya setor tunai dari kotak amal ke rekening bank masjid.</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-8">
          
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 space-y-6">
            <h2 className="text-lg font-semibold text-gray-800 flex items-center gap-2 border-b pb-3">
              <FileText className="w-5 h-5 text-blue-600" /> Informasi Utama
            </h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-3">
                <Label>Tanggal Transaksi <span className="text-red-500">*</span></Label>
                <Input type="date" required value={formData.tanggal} onChange={e => setFormData({...formData, tanggal: e.target.value})} className="h-11" />
              </div>
              <div className="space-y-3">
                <Label>Total Nominal (Rp) <span className="text-red-500">*</span></Label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 font-medium">Rp</span>
                  <Input 
                    required 
                    className="pl-10 h-11 text-lg font-bold text-blue-700 placeholder:text-gray-300" 
                    placeholder="0"
                    value={formatCurrency(formData.total)} 
                    onChange={e => setFormData({...formData, total: e.target.value})} 
                  />
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <Label>Uraian / Keterangan <span className="text-red-500">*</span></Label>
              <Input required value={formData.uraian} onChange={e => setFormData({...formData, uraian: e.target.value})} placeholder="Contoh: Setor tunai uang kotak amal ke bank" className="h-11" />
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 space-y-6">
            <h2 className="text-lg font-semibold text-gray-800 flex items-center gap-2 border-b pb-3">
              <ArrowRightLeft className="w-5 h-5 text-blue-600" /> Rute Pindah Buku
            </h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-end">
              <div className="space-y-3">
                <Label className="text-red-600">Dari Kas (Pengurang Saldo) <span className="text-red-500">*</span></Label>
                <select 
                  required
                  className="flex h-11 w-full rounded-md border border-input bg-background px-3 py-2 text-base ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
                  value={formData.rekeningId} 
                  onChange={e => setFormData({...formData, rekeningId: e.target.value})}
                >
                  <option value="" disabled>-- Pilih Kas Asal --</option>
                  {rekeningOpts.map(r => <option key={r.id} value={r.id}>{r.nama}</option>)}
                </select>
              </div>
              
              <div className="space-y-3">
                <Label className="text-emerald-600">Ke Kas (Penambah Saldo) <span className="text-red-500">*</span></Label>
                <select 
                  required
                  className="flex h-11 w-full rounded-md border border-input bg-background px-3 py-2 text-base ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
                  value={formData.rekeningTujuanId} 
                  onChange={e => setFormData({...formData, rekeningTujuanId: e.target.value})}
                >
                  <option value="" disabled>-- Pilih Kas Tujuan --</option>
                  {rekeningOpts.map(r => <option key={r.id} value={r.id}>{r.nama}</option>)}
                </select>
              </div>
            </div>

            <div className="space-y-3">
              <Label>Catatan Tambahan (Opsional)</Label>
              <textarea 
                className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-base ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                value={formData.catatan} 
                onChange={e => setFormData({...formData, catatan: e.target.value})} 
                placeholder="Catatan pelengkap..." 
              />
            </div>
          </div>

          <div className="fixed bottom-0 left-0 right-0 md:left-72 bg-white border-t border-gray-200 p-4 shadow-lg z-20">
            <div className="flex justify-between items-center">
              <div className="hidden sm:block">
                <p className="text-sm text-gray-500">Saldo akan berpindah dari kas asal ke kas tujuan.</p>
              </div>
              <div className="flex gap-3 w-full sm:w-auto">
                <Button type="button" variant="outline" onClick={() => setIsFormOpen(false)} className="flex-1 sm:flex-none">Batal</Button>
                <Button type="submit" disabled={submitting} className="flex-1 sm:flex-none bg-blue-600 hover:bg-blue-700">
                  {submitting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
                  Proses Pindah Buku
                </Button>
              </div>
            </div>
          </div>
        </form>
      </div>
    );
  }

  // VIEW: TABEL TRANSFER
  return (
    <div className="p-6">
      <div className="flex flex-col gap-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">Transfer / Pindah Buku</h1>
            <p className="text-gray-500 text-sm mt-1">Histori pemindahan saldo antar kas masjid.</p>
          </div>
          <Button onClick={openForm} className="bg-blue-600 hover:bg-blue-700 shadow-md">
            <Plus className="w-4 h-4 mr-2" />
            Catat Transfer
          </Button>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="p-4 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
            <div className="relative max-w-sm w-full">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input 
                placeholder="Cari no referensi atau uraian..." 
                className="pl-9 bg-white"
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(1);
                }}
              />
            </div>
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-white text-gray-500 font-medium border-b border-gray-100">
                <tr>
                  <th className="px-6 py-4">Tanggal & No. Ref</th>
                  <th className="px-6 py-4">Uraian</th>
                  <th className="px-6 py-4">Rute Pemindahan</th>
                  <th className="px-6 py-4 text-right">Total (Rp)</th>
                  <th className="px-6 py-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {loading ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center text-gray-500">
                      <div className="flex justify-center items-center gap-2">
                        <Loader2 className="w-5 h-5 animate-spin" /> Memuat data...
                      </div>
                    </td>
                  </tr>
                ) : filteredData.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center text-gray-500">
                      Belum ada histori transfer antar kas.
                    </td>
                  </tr>
                ) : (
                  currentData.map((item) => (
                    <tr key={item.id} className="hover:bg-blue-50/30 transition-colors">
                      <td className="px-6 py-4">
                        <div className="font-medium text-gray-800">
                          {new Date(item.tanggal).toLocaleDateString("id-ID", { day: '2-digit', month: 'short', year: 'numeric' })}
                        </div>
                        <div className="text-[11px] text-gray-400 font-mono mt-0.5">{item.nomor}</div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-gray-800 font-medium max-w-xs truncate" title={item.uraian}>{item.uraian}</div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-red-50 text-red-700 border border-red-100">
                            {item.rekening?.nama}
                          </span>
                          <ArrowRightLeft className="w-3 h-3 text-gray-400" />
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-100">
                            {item.rekeningTujuan?.nama}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-right font-bold text-blue-600">
                        {Number(item.total).toLocaleString('id-ID')}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <Button variant="outline" size="icon" onClick={() => handleDelete(item.id, item.nomor)} className="h-8 w-8 text-red-500 hover:text-red-700 hover:bg-red-50 border-red-100" title="Batalkan/Hapus Transaksi">
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="py-4 border-t border-gray-100 bg-gray-50/50">
            <CustomPagination 
              currentPage={currentPage} 
              totalPages={totalPages} 
              onPageChange={setCurrentPage} 
            />
          </div>
        </div>
      </div>
    </div>
  );
}
