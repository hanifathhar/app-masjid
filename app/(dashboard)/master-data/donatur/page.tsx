"use client";
import React, { useState, useEffect } from "react";
import { Plus, Edit, Trash2, Search, Loader2, Phone, Mail } from "lucide-react";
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

type Donatur = {
  id: string;
  kode: string;
  nama: string;
  kategori: string;
  noHp: string | null;
  email: string | null;
  alamat: string | null;
  status: string;
};

export default function DonaturPage() {
  const [data, setData] = useState<Donatur[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<"create" | "edit">("create");
  const [submitting, setSubmitting] = useState(false);
  
  const [formData, setFormData] = useState({
    id: "",
    kode: "AUTO",
    nama: "",
    kategori: "UMUM",
    noHp: "",
    email: "",
    alamat: "",
    status: "AKTIF"
  });

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/master-data/donatur");
      if (res.ok) {
        const json = await res.json();
        setData(json.data || []);
      } else {
        toast.error("Gagal mengambil data donatur");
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
      kode: "AUTO",
      nama: "",
      kategori: "UMUM",
      noHp: "",
      email: "",
      alamat: "",
      status: "AKTIF"
    });
    setIsModalOpen(true);
  };

  const openEditModal = (item: Donatur) => {
    setModalMode("edit");
    setFormData({
      id: item.id,
      kode: item.kode,
      nama: item.nama,
      kategori: item.kategori,
      noHp: item.noHp || "",
      email: item.email || "",
      alamat: item.alamat || "",
      status: item.status
    });
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string, nama: string) => {
    if (!confirm(`Apakah Anda yakin ingin menghapus donatur ${nama}?`)) return;
    
    try {
      const res = await fetch(`/api/master-data/donatur/${id}`, { method: "DELETE" });
      if (res.ok) {
        toast.success("Donatur berhasil dihapus");
        fetchData();
      } else {
        const err = await res.json();
        toast.error(err.error || "Gagal menghapus donatur");
      }
    } catch (error) {
      toast.error("Terjadi kesalahan jaringan");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    
    try {
      const url = modalMode === "create" ? "/api/master-data/donatur" : `/api/master-data/donatur/${formData.id}`;
      const method = modalMode === "create" ? "POST" : "PUT";
      
      const payload = { ...formData };
      
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      
      if (res.ok) {
        toast.success(`Donatur berhasil ${modalMode === "create" ? "ditambahkan" : "diperbarui"}`);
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

  const filteredData = data.filter(item => 
    item.nama.toLowerCase().includes(searchTerm.toLowerCase()) || 
    item.kode.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalPages = Math.ceil(filteredData.length / itemsPerPage);
  const currentData = filteredData.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  return (
    <div className="p-6">
      <div className="flex flex-col gap-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">Data Donatur</h1>
            <p className="text-gray-500 text-sm mt-1">Kelola data jemaah, donatur rutin, dan instansi yang berkontribusi ke masjid</p>
          </div>
          <Button onClick={openCreateModal} className="bg-emerald-600 hover:bg-emerald-700">
            <Plus className="w-4 h-4 mr-2" />
            Tambah Donatur
          </Button>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="p-4 border-b border-gray-100">
            <div className="relative max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input 
                placeholder="Cari kode atau nama donatur..." 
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
                  <th className="px-6 py-4">Kode</th>
                  <th className="px-6 py-4">Nama Donatur</th>
                  <th className="px-6 py-4">Kategori</th>
                  <th className="px-6 py-4">Kontak</th>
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
                      Belum ada data donatur.
                    </td>
                  </tr>
                ) : (
                  currentData.map((item) => (
                    <tr key={item.id} className="hover:bg-gray-50/50 transition-colors">
                      <td className="px-6 py-4 font-mono text-emerald-700 font-medium">
                        {item.kode}
                      </td>
                      <td className="px-6 py-4">
                        <div className="font-medium text-gray-800">{item.nama}</div>
                        {item.alamat && (
                          <div className="text-[10px] text-gray-500 mt-0.5 truncate max-w-[200px]">{item.alamat}</div>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                          item.kategori === 'JEMAAH' ? 'bg-blue-50 text-blue-700' :
                          item.kategori === 'LEMBAGA' ? 'bg-purple-50 text-purple-700' :
                          item.kategori === 'PERUSAHAAN' ? 'bg-orange-50 text-orange-700' :
                          'bg-gray-100 text-gray-700'
                        }`}>
                          {item.kategori}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-col gap-1">
                          {item.noHp ? (
                            <div className="flex items-center gap-1.5 text-gray-600 text-xs">
                              <Phone className="w-3 h-3 text-gray-400" /> {item.noHp}
                            </div>
                          ) : null}
                          {item.email ? (
                            <div className="flex items-center gap-1.5 text-gray-600 text-xs">
                              <Mail className="w-3 h-3 text-gray-400" /> {item.email}
                            </div>
                          ) : null}
                          {!item.noHp && !item.email && <span className="text-gray-400">-</span>}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          item.status === 'AKTIF' 
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' 
                            : 'bg-red-50 text-red-700 border border-red-100'
                        }`}>
                          {item.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex justify-end gap-2">
                          <Button variant="outline" size="icon" onClick={() => openEditModal(item)} className="h-8 w-8 text-blue-600 hover:text-blue-700 hover:bg-blue-50 border-blue-100">
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button variant="outline" size="icon" onClick={() => handleDelete(item.id, item.nama)} className="h-8 w-8 text-red-600 hover:text-red-700 hover:bg-red-50 border-red-100">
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
        <DialogContent className="sm:max-w-[550px]">
          <DialogHeader>
            <DialogTitle>{modalMode === "create" ? "Tambah Donatur Baru" : "Edit Data Donatur"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4 mt-4">
            
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Kode Donatur <span className="text-red-500">*</span></Label>
                <Input required value={formData.kode} onChange={e => setFormData({...formData, kode: e.target.value})} disabled placeholder="Otomatis" className="bg-gray-50" />
              </div>
              <div className="space-y-2">
                <Label>Kategori <span className="text-red-500">*</span></Label>
                <select 
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-base ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm"
                  value={formData.kategori} 
                  onChange={e => setFormData({...formData, kategori: e.target.value})}
                >
                  <option value="UMUM">Umum</option>
                  <option value="JEMAAH">Jemaah</option>
                  <option value="LEMBAGA">Lembaga / Yayasan</option>
                  <option value="PERUSAHAAN">Perusahaan / CSR</option>
                </select>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Nama Donatur <span className="text-red-500">*</span></Label>
              <Input required value={formData.nama} onChange={e => setFormData({...formData, nama: e.target.value})} placeholder="Nama lengkap atau nama instansi..." />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>No. HP / WhatsApp</Label>
                <Input value={formData.noHp} onChange={e => setFormData({...formData, noHp: e.target.value})} placeholder="08..." />
              </div>
              <div className="space-y-2">
                <Label>Email</Label>
                <Input type="email" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} placeholder="email@..." />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Alamat Lengkap</Label>
              <textarea 
                className="flex min-h-[60px] w-full rounded-md border border-input bg-background px-3 py-2 text-base ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm"
                value={formData.alamat} 
                onChange={e => setFormData({...formData, alamat: e.target.value})} 
                placeholder="Alamat rumah atau domisili perusahaan..." 
              />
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

            <div className="pt-4 flex justify-end gap-2 border-t mt-6">
              <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>Batal</Button>
              <Button type="submit" disabled={submitting} className="bg-emerald-600 hover:bg-emerald-700">
                {submitting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Simpan Data
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
