"use client";
import React, { useState, useEffect } from "react";
import { Plus, Edit, Trash2, Calendar, Loader2, CheckCircle2, AlertCircle, ArrowLeft, Save, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { Label } from "@/components/ui/label";

type Periode = {
  id: string;
  tahun: number;
  nama: string;
  tanggalMulai: string;
  tanggalSelesai: string;
  aktif: boolean;
};

export default function PeriodeAnggaranPage() {
  const [data, setData] = useState<Periode[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [modalMode, setModalMode] = useState<"create" | "edit">("create");
  const [submitting, setSubmitting] = useState(false);
  
  const [formData, setFormData] = useState({
    id: "",
    tahun: new Date().getFullYear(),
    nama: `Tahun Buku ${new Date().getFullYear()}`,
    tanggalMulai: `${new Date().getFullYear()}-01-01`,
    tanggalSelesai: `${new Date().getFullYear()}-12-31`,
    aktif: false
  });

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/perencanaan/periode");
      if (res.ok) {
        const json = await res.json();
        setData(json.data || []);
      } else {
        toast.error("Gagal mengambil data periode anggaran");
      }
    } catch (error) {
      toast.error("Terjadi kesalahan jaringan");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const openCreateForm = () => {
    setModalMode("create");
    const currentYear = new Date().getFullYear();
    setFormData({
      id: "",
      tahun: currentYear,
      nama: `Tahun Buku ${currentYear}`,
      tanggalMulai: `${currentYear}-01-01`,
      tanggalSelesai: `${currentYear}-12-31`,
      aktif: data.length === 0 ? true : false
    });
    setIsFormOpen(true);
  };

  const openEditForm = (item: Periode) => {
    setModalMode("edit");
    setFormData({
      id: item.id,
      tahun: item.tahun,
      nama: item.nama || "",
      tanggalMulai: new Date(item.tanggalMulai).toISOString().split('T')[0],
      tanggalSelesai: new Date(item.tanggalSelesai).toISOString().split('T')[0],
      aktif: item.aktif
    });
    setIsFormOpen(true);
  };

  const handleDelete = async (id: string, tahun: number) => {
    if (!confirm(`Apakah Anda yakin ingin menghapus Tahun Buku ${tahun}?`)) return;
    
    try {
      const res = await fetch(`/api/perencanaan/periode/${id}`, { method: "DELETE" });
      if (res.ok) {
        toast.success("Periode berhasil dihapus");
        fetchData();
      } else {
        const err = await res.json();
        toast.error(err.error || "Gagal menghapus periode");
      }
    } catch (error) {
      toast.error("Terjadi kesalahan jaringan");
    }
  };

  const handleSetActive = async (id: string, tahun: number) => {
    if (!confirm(`Aktifkan Tahun Buku ${tahun}? Transaksi baru akan masuk ke periode ini.`)) return;
    
    try {
      const res = await fetch(`/api/perencanaan/periode/${id}`, { 
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ aktif: true })
      });
      if (res.ok) {
        toast.success(`Tahun Buku ${tahun} diaktifkan`);
        fetchData();
      } else {
        const err = await res.json();
        toast.error(err.error || "Gagal mengaktifkan periode");
      }
    } catch (error) {
      toast.error("Terjadi kesalahan jaringan");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    
    try {
      const url = modalMode === "create" ? "/api/perencanaan/periode" : `/api/perencanaan/periode/${formData.id}`;
      const method = modalMode === "create" ? "POST" : "PUT";
      
      const payload = { ...formData };
      
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      
      if (res.ok) {
        toast.success(`Periode berhasil ${modalMode === "create" ? "ditambahkan" : "diperbarui"}`);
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

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric"
    });
  };

  if (isFormOpen) {
    return (
      <div className="p-6 pb-24">
        <div className="flex items-center gap-4 mb-6">
          <Button variant="ghost" size="icon" onClick={() => setIsFormOpen(false)} className="rounded-full bg-gray-100 hover:bg-gray-200">
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-gray-800">
              {modalMode === "create" ? "Buka Tahun Buku Baru" : "Edit Tahun Buku"}
            </h1>
            <p className="text-gray-500 text-sm mt-1">Pengaturan masa periode transaksi dan laporan keuangan</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 space-y-6">
            <h2 className="text-lg font-semibold text-gray-800 flex items-center gap-2 border-b pb-3">
              <Settings className="w-5 h-5 text-emerald-600" /> Konfigurasi Periode
            </h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-3">
                <Label>Tahun Anggaran <span className="text-red-500">*</span></Label>
                <Input 
                  type="number" 
                  required 
                  className="h-11 font-bold text-lg text-emerald-700"
                  value={formData.tahun} 
                  onChange={e => {
                    const y = parseInt(e.target.value);
                    if (!isNaN(y)) {
                      setFormData({
                        ...formData, 
                        tahun: y,
                        nama: `Tahun Buku ${y}`,
                        tanggalMulai: `${y}-01-01`,
                        tanggalSelesai: `${y}-12-31`
                      })
                    }
                  }} 
                />
              </div>
              <div className="space-y-3">
                <Label>Nama Periode <span className="text-red-500">*</span></Label>
                <Input required className="h-11" value={formData.nama} onChange={e => setFormData({...formData, nama: e.target.value})} />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-3">
                <Label>Tanggal Mulai <span className="text-red-500">*</span></Label>
                <Input type="date" required className="h-11" value={formData.tanggalMulai} onChange={e => setFormData({...formData, tanggalMulai: e.target.value})} />
              </div>
              <div className="space-y-3">
                <Label>Tanggal Selesai <span className="text-red-500">*</span></Label>
                <Input type="date" required className="h-11" value={formData.tanggalSelesai} onChange={e => setFormData({...formData, tanggalSelesai: e.target.value})} />
              </div>
            </div>

            <div className="pt-4 bg-gray-50/50 p-4 rounded-xl border border-gray-100">
              <label className="flex items-start gap-3 cursor-pointer group">
                <input 
                  type="checkbox" 
                  checked={formData.aktif} 
                  onChange={e => setFormData({...formData, aktif: e.target.checked})}
                  className="w-5 h-5 mt-0.5 text-emerald-600 border-gray-300 rounded focus:ring-emerald-500"
                />
                <div>
                  <span className="font-medium text-gray-800 group-hover:text-emerald-700 transition-colors">Jadikan sebagai Tahun Buku yang aktif saat ini</span>
                  <p className="text-xs text-gray-500 mt-1">Jika dicentang, transaksi kas yang dibuat setelah ini akan otomatis masuk ke dalam laporan pembukuan tahun ini.</p>
                </div>
              </label>
            </div>
          </div>

          <div className="fixed bottom-0 left-0 right-0 md:left-72 bg-white border-t border-gray-200 p-4 shadow-lg z-20">
            <div className="flex justify-between items-center">
              <div className="hidden sm:block">
                <p className="text-sm text-gray-500">Hanya 1 tahun buku yang bisa aktif di satu waktu.</p>
              </div>
              <div className="flex gap-3 w-full sm:w-auto">
                <Button type="button" variant="outline" onClick={() => setIsFormOpen(false)} className="flex-1 sm:flex-none">Batal</Button>
                <Button type="submit" disabled={submitting} className="flex-1 sm:flex-none bg-emerald-600 hover:bg-emerald-700">
                  {submitting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
                  Simpan Konfigurasi
                </Button>
              </div>
            </div>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="flex flex-col gap-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">Periode Anggaran (Tahun Buku)</h1>
            <p className="text-gray-500 text-sm mt-1">Kelola tahun buku pembukuan masjid. Hanya 1 tahun buku yang bisa aktif bersamaan.</p>
          </div>
          <Button onClick={openCreateForm} className="bg-emerald-600 hover:bg-emerald-700 shadow-md">
            <Plus className="w-4 h-4 mr-2" />
            Buka Tahun Baru
          </Button>
        </div>

        {data.filter(d => d.aktif).length === 0 && !loading && (
          <div className="bg-orange-50 border border-orange-200 text-orange-700 p-4 rounded-xl flex items-start gap-3 shadow-sm">
            <AlertCircle className="w-5 h-5 mt-0.5 flex-shrink-0" />
            <div>
              <p className="font-medium">Perhatian! Tidak ada Tahun Buku yang aktif.</p>
              <p className="text-sm mt-1">Anda tidak akan bisa mencatat transaksi baru (Kas Masuk/Keluar) sebelum mengaktifkan sebuah tahun buku. Silakan buat atau aktifkan tahun buku di bawah ini.</p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {loading ? (
            <div className="col-span-full py-12 flex justify-center items-center text-gray-500 gap-2">
              <Loader2 className="w-5 h-5 animate-spin" /> Memuat data...
            </div>
          ) : data.length === 0 ? (
            <div className="col-span-full py-12 text-center text-gray-500 bg-white rounded-xl border border-dashed border-gray-200">
              Belum ada periode anggaran. Silakan buat tahun buku pertama Anda.
            </div>
          ) : (
            data.map((item) => (
              <div 
                key={item.id} 
                className={`relative bg-white rounded-xl shadow-sm border p-6 transition-all hover:shadow-md ${
                  item.aktif ? 'border-emerald-500 shadow-emerald-100 ring-1 ring-emerald-500' : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                {item.aktif && (
                  <div className="absolute top-4 right-4 bg-emerald-100 text-emerald-700 text-xs font-bold px-2.5 py-1 rounded-full flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Aktif
                  </div>
                )}
                
                <div className="flex items-center gap-4 mb-5 mt-2">
                  <div className={`p-3.5 rounded-xl ${item.aktif ? 'bg-emerald-50 text-emerald-600' : 'bg-gray-50 text-gray-500'}`}>
                    <Calendar className="w-7 h-7" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-gray-800 text-2xl">{item.tahun}</h3>
                    <p className="text-sm text-gray-500 font-medium">{item.nama}</p>
                  </div>
                </div>

                <div className="space-y-3 mb-6 bg-gray-50/50 p-3 rounded-lg border border-gray-100">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Tanggal Mulai</span>
                    <span className="font-semibold text-gray-800">{formatDate(item.tanggalMulai)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Tanggal Selesai</span>
                    <span className="font-semibold text-gray-800">{formatDate(item.tanggalSelesai)}</span>
                  </div>
                </div>

                <div className="flex gap-2">
                  {!item.aktif && (
                    <Button 
                      variant="outline" 
                      className="flex-1 text-emerald-600 border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700 font-medium"
                      onClick={() => handleSetActive(item.id, item.tahun)}
                    >
                      Aktifkan Tahun Ini
                    </Button>
                  )}
                  <Button 
                    variant="outline" 
                    size="icon" 
                    onClick={() => openEditForm(item)}
                    className={item.aktif ? "flex-1 text-blue-600 border-blue-200 hover:bg-blue-50" : "text-blue-600 border-blue-200 hover:bg-blue-50"}
                  >
                    {item.aktif ? <><Edit className="w-4 h-4 mr-2" /> Edit Tahun Buku</> : <Edit className="w-4 h-4" />}
                  </Button>
                  {!item.aktif && (
                    <Button variant="outline" size="icon" onClick={() => handleDelete(item.id, item.tahun)} className="text-red-600 border-red-200 hover:bg-red-50 hover:text-red-700">
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
