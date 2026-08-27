"use client";
import React, { useState, useEffect } from "react";
import { Plus, Trash2, Pencil, Search, Loader2, Save, ArrowLeft, Archive, AlertCircle, CheckCircle2, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { CustomPagination } from "@/components/CustomPagination";

type Aset = {
  id: string;
  kode: string;
  nama: string;
  jenis: string;
  tanggalPerolehan: string | null;
  nilaiPerolehan: number;
  kondisi: string;
  lokasi: string | null;
  keterangan: string | null;
};

export default function ManajemenAsetPage() {
  const [data, setData] = useState<Aset[]>([]);
  const [loading, setLoading] = useState(true);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const [formData, setFormData] = useState({
    kode: "",
    nama: "",
    jenis: "INVENTARIS",
    tanggalPerolehan: "",
    nilaiPerolehan: "",
    kondisi: "BAIK",
    lokasi: "",
    keterangan: ""
  });

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/aset");
      if (res.ok) {
        const json = await res.json();
        setData(json.data || []);
      } else {
        toast.error("Gagal mengambil data aset");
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

  const openForm = () => {
    setEditingId(null);
    setFormData({
      kode: "",
      nama: "",
      jenis: "INVENTARIS",
      tanggalPerolehan: "",
      nilaiPerolehan: "",
      kondisi: "BAIK",
      lokasi: "",
      keterangan: ""
    });
    setIsFormOpen(true);
  };

  const handleEdit = (item: Aset) => {
    setEditingId(item.id);
    setFormData({
      kode: item.kode,
      nama: item.nama,
      jenis: item.jenis,
      tanggalPerolehan: item.tanggalPerolehan ? item.tanggalPerolehan.split('T')[0] : "",
      nilaiPerolehan: item.nilaiPerolehan.toString(),
      kondisi: item.kondisi || "BAIK",
      lokasi: item.lokasi || "",
      keterangan: item.keterangan || ""
    });
    setIsFormOpen(true);
  };

  const handleDelete = async (id: string, nama: string) => {
    if (!confirm(`Hapus data aset "${nama}"? Data yang dihapus tidak dapat dikembalikan.`)) return;
    
    try {
      const res = await fetch(`/api/aset/${id}`, { method: "DELETE" });
      if (res.ok) {
        toast.success("Aset berhasil dihapus");
        fetchData();
      } else {
        const err = await res.json();
        toast.error(err.error || "Gagal menghapus data");
      }
    } catch (error) {
      toast.error("Terjadi kesalahan jaringan");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    
    try {
      const payload = { 
        ...formData,
        nilaiPerolehan: parseFloat(formData.nilaiPerolehan.toString().replace(/[^0-9]/g, '')) || 0
      };
      
      const url = editingId ? `/api/aset/${editingId}` : "/api/aset";
      const method = editingId ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      
      if (res.ok) {
        toast.success(`Aset berhasil ${editingId ? 'diperbarui' : 'disimpan'}`);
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

  const formatCurrency = (val: string | number) => {
    const num = val.toString().replace(/[^0-9]/g, '');
    return num ? parseInt(num).toLocaleString('id-ID') : '';
  };

  const filteredData = data.filter(item => 
    item.nama.toLowerCase().includes(searchTerm.toLowerCase()) || 
    item.kode.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalPages = Math.ceil(filteredData.length / itemsPerPage);
  const paginatedData = filteredData.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const totalNilaiAset = data.reduce((sum, item) => sum + Number(item.nilaiPerolehan), 0);

  const getKondisiBadge = (kondisi: string) => {
    switch(kondisi) {
      case 'BAIK': return <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200"><CheckCircle2 className="w-3 h-3"/> Baik</span>;
      case 'RUSAK_RINGAN': return <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200"><AlertCircle className="w-3 h-3"/> Rusak Ringan</span>;
      case 'RUSAK_BERAT': return <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium bg-red-50 text-red-700 border border-red-200"><ShieldAlert className="w-3 h-3"/> Rusak Berat</span>;
      default: return <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium bg-gray-100 text-gray-700 border border-gray-200">{kondisi}</span>;
    }
  };

  if (isFormOpen) {
    return (
      <div className="p-6 pb-24">
        <div className="flex items-center gap-4 mb-6">
          <Button variant="ghost" size="icon" onClick={() => setIsFormOpen(false)} className="rounded-full bg-gray-100 hover:bg-gray-200">
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-gray-800">{editingId ? "Edit Aset" : "Catat Aset Baru"}</h1>
            <p className="text-gray-500 text-sm mt-1">Lengkapi detail informasi barang inventaris atau aset masjid.</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-3">
                <Label>Kode Registrasi Aset {!editingId && <span className="text-xs text-gray-400 font-normal">(Opsional)</span>}</Label>
                <Input value={formData.kode} onChange={e => setFormData({...formData, kode: e.target.value})} placeholder={editingId ? "" : "Otomatis (Misal: AST-001)"} className="h-11 font-mono uppercase bg-gray-50 placeholder:normal-case" disabled={!!editingId} />
              </div>
              <div className="space-y-3">
                <Label>Nama Barang / Aset <span className="text-red-500">*</span></Label>
                <Input required value={formData.nama} onChange={e => setFormData({...formData, nama: e.target.value})} placeholder="Contoh: AC Daikin 2 PK" className="h-11" />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-3">
                <Label>Kategori / Jenis Aset <span className="text-red-500">*</span></Label>
                <select 
                  required
                  className="flex h-11 w-full rounded-md border border-input bg-background px-3 py-2 text-base ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                  value={formData.jenis} 
                  onChange={e => setFormData({...formData, jenis: e.target.value})}
                >
                  <option value="TANAH">Tanah</option>
                  <option value="BANGUNAN">Bangunan / Gedung</option>
                  <option value="KENDARAAN">Kendaraan</option>
                  <option value="ELEKTRONIK">Alat Elektronik</option>
                  <option value="PERALATAN">Peralatan</option>
                  <option value="INVENTARIS">Inventaris Umum</option>
                  <option value="LAINNYA">Lainnya</option>
                </select>
              </div>
              <div className="space-y-3">
                <Label>Kondisi Saat Ini <span className="text-red-500">*</span></Label>
                <select 
                  required
                  className="flex h-11 w-full rounded-md border border-input bg-background px-3 py-2 text-base ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                  value={formData.kondisi} 
                  onChange={e => setFormData({...formData, kondisi: e.target.value})}
                >
                  <option value="BAIK">Baik</option>
                  <option value="RUSAK_RINGAN">Rusak Ringan</option>
                  <option value="RUSAK_BERAT">Rusak Berat</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-3">
                <Label>Nilai Perolehan / Harga Beli (Rp) <span className="text-red-500">*</span></Label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 font-medium">Rp</span>
                  <Input 
                    required 
                    className="pl-10 h-11 text-lg font-bold text-gray-800 placeholder:text-gray-300" 
                    placeholder="0"
                    value={formatCurrency(formData.nilaiPerolehan)} 
                    onChange={e => setFormData({...formData, nilaiPerolehan: e.target.value})} 
                  />
                </div>
              </div>
              <div className="space-y-3">
                <Label>Tanggal Perolehan (Opsional)</Label>
                <Input type="date" value={formData.tanggalPerolehan} onChange={e => setFormData({...formData, tanggalPerolehan: e.target.value})} className="h-11" />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-3">
                <Label>Lokasi Aset (Opsional)</Label>
                <Input value={formData.lokasi} onChange={e => setFormData({...formData, lokasi: e.target.value})} placeholder="Contoh: Ruang Utama Masjid" className="h-11" />
              </div>
              <div className="space-y-3">
                <Label>Keterangan Tambahan (Opsional)</Label>
                <Input value={formData.keterangan} onChange={e => setFormData({...formData, keterangan: e.target.value})} placeholder="Catatan spesifik tentang aset ini..." className="h-11" />
              </div>
            </div>
          </div>

          <div className="fixed bottom-0 left-0 right-0 md:left-72 bg-white border-t border-gray-200 p-4 shadow-lg z-20">
            <div className="flex justify-end items-center">
              <div className="flex gap-3 w-full sm:w-auto">
                <Button type="button" variant="outline" onClick={() => setIsFormOpen(false)} className="flex-1 sm:flex-none">Batal</Button>
                <Button type="submit" disabled={submitting} className="flex-1 sm:flex-none bg-indigo-600 hover:bg-indigo-700">
                  {submitting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
                  {editingId ? "Perbarui Data Aset" : "Simpan Data Aset"}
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
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">Manajemen Aset & Inventaris</h1>
            <p className="text-gray-500 text-sm mt-1">Kelola daftar kekayaan fisik dan inventaris milik masjid.</p>
          </div>
          <Button onClick={openForm} className="bg-indigo-600 hover:bg-indigo-700 shadow-md">
            <Plus className="w-4 h-4 mr-2" />
            Tambah Aset Baru
          </Button>
        </div>

        {/* SUMMARY CARDS */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-gradient-to-br from-indigo-500 to-indigo-600 p-6 rounded-2xl shadow-sm text-white">
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 bg-white/20 rounded-lg">
                <Archive className="w-5 h-5 text-white" />
              </div>
              <h3 className="font-medium text-indigo-100">Total Nilai Aset</h3>
            </div>
            <div className="text-3xl font-bold mt-4">
              <span className="text-lg font-medium mr-1">Rp</span>
              {totalNilaiAset.toLocaleString('id-ID')}
            </div>
          </div>
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex flex-col justify-center">
            <h3 className="text-gray-500 font-medium text-sm">Jumlah Barang Aset</h3>
            <div className="text-3xl font-bold text-gray-800 mt-2">{data.length} <span className="text-base font-normal text-gray-400">Unit</span></div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="p-4 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
            <div className="relative max-w-sm w-full">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input 
                placeholder="Cari kode atau nama aset..." 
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
                  <th className="px-6 py-4">Kode Aset</th>
                  <th className="px-6 py-4">Nama & Kategori</th>
                  <th className="px-6 py-4">Kondisi & Lokasi</th>
                  <th className="px-6 py-4 text-right">Nilai Perolehan (Rp)</th>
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
                ) : paginatedData.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center text-gray-500">
                      Belum ada data aset masjid.
                    </td>
                  </tr>
                ) : (
                  paginatedData.map((item) => (
                    <tr key={item.id} className="hover:bg-indigo-50/30 transition-colors">
                      <td className="px-6 py-4">
                        <span className="font-mono font-semibold text-gray-700 bg-gray-100 px-2 py-1 rounded text-xs">{item.kode}</span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="font-bold text-gray-800">{item.nama}</div>
                        <div className="text-[11px] text-indigo-600 mt-1 uppercase font-medium tracking-wide">{item.jenis}</div>
                      </td>
                      <td className="px-6 py-4 space-y-2">
                        <div>{getKondisiBadge(item.kondisi)}</div>
                        {item.lokasi && <div className="text-xs text-gray-500 flex items-center gap-1">📍 {item.lokasi}</div>}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="font-bold text-gray-700">{Number(item.nilaiPerolehan).toLocaleString('id-ID')}</div>
                        {item.tanggalPerolehan && <div className="text-[10px] text-gray-400 mt-1">Per: {new Date(item.tanggalPerolehan).toLocaleDateString('id-ID')}</div>}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex justify-end gap-2">
                          <Button variant="outline" size="icon" onClick={() => handleEdit(item)} className="h-8 w-8 text-blue-500 hover:text-blue-700 hover:bg-blue-50 border-blue-100" title="Edit Data">
                            <Pencil className="w-4 h-4" />
                          </Button>
                          <Button variant="outline" size="icon" onClick={() => handleDelete(item.id, item.nama)} className="h-8 w-8 text-red-500 hover:text-red-700 hover:bg-red-50 border-red-100" title="Hapus Data">
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <CustomPagination 
            currentPage={currentPage} 
            totalPages={totalPages} 
            onPageChange={setCurrentPage} 
          />
        </div>
      </div>
    </div>
  );
}
