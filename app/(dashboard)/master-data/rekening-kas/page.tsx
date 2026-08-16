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

type Rekening = {
  id: string;
  kode: string;
  nama: string;
  jenis: string;
  nomorRekening: string | null;
  namaBank: string | null;
  saldoAwal: number;
  akunId: string | null;
  status: string;
};

type Akun = {
  id: string;
  kode: string;
  nama: string;
  jenis: string;
};

export default function RekeningKasPage() {
  const [data, setData] = useState<Rekening[]>([]);
  const [akunList, setAkunList] = useState<Akun[]>([]);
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
    jenis: "KAS",
    nomorRekening: "",
    namaBank: "",
    saldoAwal: 0,
    akunId: "",
    status: "AKTIF"
  });

  const fetchData = async () => {
    setLoading(true);
    try {
      const [resRek, resAkun] = await Promise.all([
        fetch("/api/master-data/rekening-kas"),
        fetch("/api/master-data/akun-keuangan")
      ]);
      if (resRek.ok && resAkun.ok) {
        const jsonRek = await resRek.json();
        const jsonAkun = await resAkun.json();
        setData(jsonRek.data || []);
        // Hanya ambil akun ASET untuk KAS
        setAkunList((jsonAkun.data || []).filter((a: Akun) => a.jenis === "ASET"));
      } else {
        toast.error("Gagal mengambil data");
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
      jenis: "KAS",
      nomorRekening: "",
      namaBank: "",
      saldoAwal: 0,
      akunId: "",
      status: "AKTIF"
    });
    setIsModalOpen(true);
  };

  const openEditModal = (item: Rekening) => {
    setModalMode("edit");
    setFormData({
      id: item.id,
      kode: item.kode,
      nama: item.nama,
      jenis: item.jenis,
      nomorRekening: item.nomorRekening || "",
      namaBank: item.namaBank || "",
      saldoAwal: Number(item.saldoAwal) || 0,
      akunId: item.akunId || "",
      status: item.status
    });
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string, nama: string) => {
    if (!confirm(`Apakah Anda yakin ingin menghapus rekening ${nama}?`)) return;
    
    try {
      const res = await fetch(`/api/master-data/rekening-kas/${id}`, { method: "DELETE" });
      if (res.ok) {
        toast.success("Rekening berhasil dihapus");
        fetchData();
      } else {
        const err = await res.json();
        toast.error(err.error || "Gagal menghapus rekening");
      }
    } catch (error) {
      toast.error("Terjadi kesalahan jaringan");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    
    try {
      const url = modalMode === "create" ? "/api/master-data/rekening-kas" : `/api/master-data/rekening-kas/${formData.id}`;
      const method = modalMode === "create" ? "POST" : "PUT";
      
      const payload = { ...formData, saldoAwal: Number(formData.saldoAwal) };
      
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      
      if (res.ok) {
        toast.success(`Rekening berhasil ${modalMode === "create" ? "ditambahkan" : "diperbarui"}`);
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
    item.kode.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (item.namaBank && item.namaBank.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const totalPages = Math.ceil(filteredData.length / itemsPerPage);
  const currentData = filteredData.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const formatRupiah = (angka: number) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      minimumFractionDigits: 0
    }).format(angka);
  };

  return (
    <div className="p-6">
      <div className="flex flex-col gap-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">Rekening / Kas</h1>
            <p className="text-gray-500 text-sm mt-1">Kelola data buku kas kecil, bank, dan dompet digital (e-Wallet)</p>
          </div>
          <Button onClick={openCreateModal} className="bg-emerald-600 hover:bg-emerald-700">
            <Plus className="w-4 h-4 mr-2" />
            Tambah Rekening
          </Button>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="p-4 border-b border-gray-100">
            <div className="relative max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input 
                placeholder="Cari kode, nama kas, atau bank..." 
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
                  <th className="px-6 py-4">Nama Rekening/Kas</th>
                  <th className="px-6 py-4">Jenis</th>
                  <th className="px-6 py-4">Detail Bank</th>
                  <th className="px-6 py-4">Saldo Awal</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-12 text-center text-gray-500">
                      <div className="flex justify-center items-center gap-2">
                        <Loader2 className="w-5 h-5 animate-spin" /> Memuat data...
                      </div>
                    </td>
                  </tr>
                ) : currentData.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-12 text-center text-gray-500">
                      Belum ada data rekening/kas.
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
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                          item.jenis === 'KAS' ? 'bg-orange-50 text-orange-700' :
                          item.jenis === 'BANK' ? 'bg-blue-50 text-blue-700' :
                          'bg-purple-50 text-purple-700'
                        }`}>
                          {item.jenis}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        {item.jenis !== 'KAS' && item.namaBank ? (
                          <div>
                            <div className="font-medium text-gray-700">{item.namaBank}</div>
                            <div className="text-xs text-gray-500 font-mono">{item.nomorRekening || "-"}</div>
                          </div>
                        ) : (
                          <span className="text-gray-400">-</span>
                        )}
                      </td>
                      <td className="px-6 py-4 font-medium text-gray-700">
                        {formatRupiah(Number(item.saldoAwal))}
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
            <DialogTitle>{modalMode === "create" ? "Tambah Rekening / Kas" : "Edit Rekening / Kas"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4 mt-4">
            
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Kode <span className="text-red-500">*</span></Label>
                <Input required value={formData.kode} onChange={e => setFormData({...formData, kode: e.target.value})} disabled placeholder="Otomatis" className="bg-gray-50" />
              </div>
              <div className="space-y-2">
                <Label>Jenis <span className="text-red-500">*</span></Label>
                <select 
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-base ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm"
                  value={formData.jenis} 
                  onChange={e => setFormData({...formData, jenis: e.target.value})}
                >
                  <option value="KAS">KAS (Tunai)</option>
                  <option value="BANK">BANK (Transfer)</option>
                  <option value="E_WALLET">E-WALLET (QRIS/Dompet Digital)</option>
                </select>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Nama Rekening / Kas <span className="text-red-500">*</span></Label>
              <Input required value={formData.nama} onChange={e => setFormData({...formData, nama: e.target.value})} placeholder="Contoh: Kas Kecil Bendahara" />
            </div>

            {formData.jenis !== "KAS" && (
              <div className="grid grid-cols-2 gap-4 bg-gray-50 p-4 rounded-xl border border-gray-100">
                <div className="space-y-2">
                  <Label>Nama Bank / Provider</Label>
                  <Input value={formData.namaBank} onChange={e => setFormData({...formData, namaBank: e.target.value})} placeholder="BSI, Mandiri, Dana, GoPay..." />
                </div>
                <div className="space-y-2">
                  <Label>Nomor Rekening</Label>
                  <Input value={formData.nomorRekening} onChange={e => setFormData({...formData, nomorRekening: e.target.value})} placeholder="71234..." />
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Saldo Awal (Rp)</Label>
                <Input type="number" min="0" value={formData.saldoAwal} onChange={e => setFormData({...formData, saldoAwal: Number(e.target.value)})} placeholder="0" />
              </div>
              <div className="space-y-2">
                <Label>Akun Keuangan (COA)</Label>
                <select 
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-base ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm"
                  value={formData.akunId || ""} 
                  onChange={e => setFormData({...formData, akunId: e.target.value})}
                >
                  <option value="">Pilih Akun Kas...</option>
                  {akunList.map((akun) => (
                    <option key={akun.id} value={akun.id}>{akun.kode} - {akun.nama}</option>
                  ))}
                </select>
              </div>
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
                Simpan
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
