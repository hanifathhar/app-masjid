"use client";
import React, { useState, useEffect } from "react";
import { Plus, Edit, Trash2, Search, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";

type Akun = {
  id: string;
  kode: string;
  nama: string;
  jenis: string;
  parentId: string | null;
  parent: { nama: string, kode: string } | null;
  saldoNormal: string | null;
  status: string;
};

export default function AkunKeuanganPage() {
  const [data, setData] = useState<Akun[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<"create" | "edit">("create");
  const [submitting, setSubmitting] = useState(false);
  
  const [formData, setFormData] = useState({
    id: "",
    kode: "",
    nama: "",
    jenis: "ASET",
    parentId: "",
    saldoNormal: "DEBIT",
    status: "AKTIF"
  });

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/master-data/akun-keuangan");
      if (res.ok) {
        const json = await res.json();
        setData(json.data || []);
      } else {
        toast.error("Gagal mengambil data akun keuangan");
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

  const openCreateModal = () => {
    setModalMode("create");
    setFormData({
      id: "",
      kode: "",
      nama: "",
      jenis: "ASET",
      parentId: "",
      saldoNormal: "DEBIT",
      status: "AKTIF"
    });
    setIsModalOpen(true);
  };

  const openEditModal = (akun: Akun) => {
    setModalMode("edit");
    setFormData({
      id: akun.id,
      kode: akun.kode,
      nama: akun.nama,
      jenis: akun.jenis,
      parentId: akun.parentId || "",
      saldoNormal: akun.saldoNormal || "DEBIT",
      status: akun.status
    });
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string, nama: string) => {
    if (!confirm(`Apakah Anda yakin ingin menghapus akun ${nama}?`)) return;
    
    try {
      const res = await fetch(`/api/master-data/akun-keuangan/${id}`, { method: "DELETE" });
      if (res.ok) {
        toast.success("Akun berhasil dihapus");
        fetchData();
      } else {
        const err = await res.json();
        toast.error(err.error || "Gagal menghapus akun");
      }
    } catch (error) {
      toast.error("Terjadi kesalahan jaringan");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    
    try {
      const url = modalMode === "create" ? "/api/master-data/akun-keuangan" : `/api/master-data/akun-keuangan/${formData.id}`;
      const method = modalMode === "create" ? "POST" : "PUT";
      
      const payload = { ...formData };
      if (!payload.parentId) {
        delete (payload as any).parentId; // Send undefined/null instead of empty string
      }
      
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      
      if (res.ok) {
        toast.success(`Akun berhasil ${modalMode === "create" ? "ditambahkan" : "diperbarui"}`);
        setIsModalOpen(false);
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

  const filteredData = data.filter(akun => 
    akun.nama.toLowerCase().includes(searchTerm.toLowerCase()) || 
    akun.kode.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalPages = Math.ceil(filteredData.length / itemsPerPage);
  const currentData = filteredData.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  // Get potential parents (excluding self and children if editing, but for simplicity we just exclude self)
  const potentialParents = data.filter(a => a.id !== formData.id);

  return (
    <div className="p-6">
      <div className="flex flex-col gap-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">Akun Keuangan (CoA)</h1>
            <p className="text-gray-500 text-sm mt-1">Kelola klasifikasi akun dan bagan akun standar masjid</p>
          </div>
          <Button onClick={openCreateModal} className="bg-emerald-600 hover:bg-emerald-700">
            <Plus className="w-4 h-4 mr-2" />
            Tambah Akun
          </Button>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="p-4 border-b border-gray-100">
            <div className="relative max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input 
                placeholder="Cari kode atau nama akun..." 
                className="pl-9 bg-gray-50/50"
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
              <thead className="bg-gray-50 text-gray-500 font-medium border-b border-gray-100">
                <tr>
                  <th className="px-6 py-4">Kode Akun</th>
                  <th className="px-6 py-4">Nama Akun</th>
                  <th className="px-6 py-4">Jenis</th>
                  <th className="px-6 py-4">Induk Akun</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center text-gray-500">
                      <div className="flex justify-center items-center gap-2">
                        <Loader2 className="w-5 h-5 animate-spin" /> Memuat data...
                      </div>
                    </td>
                  </tr>
                ) : currentData.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center text-gray-500">
                      Belum ada data akun.
                    </td>
                  </tr>
                ) : (
                  currentData.map((akun) => (
                    <tr key={akun.id} className="hover:bg-gray-50/50 transition-colors">
                      <td className="px-6 py-4 font-mono text-emerald-700 font-medium">
                        {akun.kode}
                      </td>
                      <td className="px-6 py-4">
                        <div className="font-medium text-gray-800">{akun.nama}</div>
                        {akun.saldoNormal && (
                          <div className="text-[10px] uppercase text-gray-400 mt-1">Saldo Normal: {akun.saldoNormal}</div>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-700">
                          {akun.jenis}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-gray-600 text-xs">
                        {akun.parent ? (
                          <span>[{akun.parent.kode}] {akun.parent.nama}</span>
                        ) : (
                          <span className="text-gray-400 italic">Tidak ada (Utama)</span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          akun.status === 'AKTIF' 
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' 
                            : 'bg-red-50 text-red-700 border border-red-100'
                        }`}>
                          {akun.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex justify-end gap-2">
                          <Button variant="outline" size="icon" onClick={() => openEditModal(akun)} className="h-8 w-8 text-blue-600 hover:text-blue-700 hover:bg-blue-50 border-blue-100">
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button variant="outline" size="icon" onClick={() => handleDelete(akun.id, akun.nama)} className="h-8 w-8 text-red-600 hover:text-red-700 hover:bg-red-50 border-red-100">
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

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between p-4 border-t border-gray-100 bg-gray-50/50">
              <div className="text-sm text-gray-500">
                Menampilkan <span className="font-medium">{(currentPage - 1) * itemsPerPage + 1}</span> - <span className="font-medium">{Math.min(currentPage * itemsPerPage, filteredData.length)}</span> dari <span className="font-medium">{filteredData.length}</span> data
              </div>
              <div className="flex gap-2">
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                >
                  Sebelumnya
                </Button>
                <div className="flex items-center px-2 text-sm">
                  Hal {currentPage} dari {totalPages}
                </div>
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                >
                  Selanjutnya
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>

      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>{modalMode === "create" ? "Tambah Akun Keuangan Baru" : "Edit Akun Keuangan"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4 mt-4">
            
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Kode Akun <span className="text-red-500">*</span></Label>
                <Input required value={formData.kode} onChange={e => setFormData({...formData, kode: e.target.value})} placeholder="Contoh: 101" />
              </div>
              <div className="space-y-2">
                <Label>Jenis Akun <span className="text-red-500">*</span></Label>
                <select 
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-base ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm"
                  value={formData.jenis} 
                  onChange={e => setFormData({...formData, jenis: e.target.value})}
                >
                  <option value="ASET">ASET (Harta)</option>
                  <option value="KEWAJIBAN">KEWAJIBAN (Utang)</option>
                  <option value="DANA">DANA (Ekuitas/Modal)</option>
                  <option value="PENDAPATAN">PENDAPATAN (Penerimaan)</option>
                  <option value="BELANJA">BELANJA (Pengeluaran)</option>
                </select>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Nama Akun <span className="text-red-500">*</span></Label>
              <Input required value={formData.nama} onChange={e => setFormData({...formData, nama: e.target.value})} placeholder="Contoh: Kas Masjid" />
            </div>

            <div className="space-y-2">
              <Label>Akun Induk (Parent)</Label>
              <select 
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-base ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm"
                value={formData.parentId} 
                onChange={e => setFormData({...formData, parentId: e.target.value})}
              >
                <option value="">-- Tidak Ada (Sebagai Akun Utama) --</option>
                {potentialParents.map(p => (
                  <option key={p.id} value={p.id}>[{p.kode}] {p.nama}</option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Saldo Normal</Label>
                <select 
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-base ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm"
                  value={formData.saldoNormal} 
                  onChange={e => setFormData({...formData, saldoNormal: e.target.value})}
                >
                  <option value="DEBIT">DEBIT</option>
                  <option value="KREDIT">KREDIT</option>
                </select>
              </div>
              <div className="space-y-2">
                <Label>Status</Label>
                <select 
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-base ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm"
                  value={formData.status} 
                  onChange={e => setFormData({...formData, status: e.target.value})}
                >
                  <option value="AKTIF">Aktif</option>
                  <option value="NONAKTIF">Nonaktif</option>
                </select>
              </div>
            </div>

            <div className="pt-4 flex justify-end gap-2 border-t mt-6">
              <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>Batal</Button>
              <Button type="submit" disabled={submitting} className="bg-emerald-600 hover:bg-emerald-700">
                {submitting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Simpan Akun
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
