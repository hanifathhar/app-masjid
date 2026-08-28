"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Plus, Trash2, Edit } from "lucide-react";

export default function PengaturanDisplayPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Tab state
  const [activeTab, setActiveTab] = useState<"umum" | "jumat">("umum");

  // State untuk Pengaturan Umum
  const [pengaturan, setPengaturan] = useState({
    teksBerjalan: "",
    gambarQris: "",
    infoJamaah: "",
    kotaIdKemenag: ""
  });

  // State untuk Info Jumat
  const [infoJumatList, setInfoJumatList] = useState<any[]>([]);
  const [formJumat, setFormJumat] = useState({
    id: "",
    tanggal: "",
    muazzin: "",
    imam: "",
    khatib: ""
  });

  // Pagination & Filter
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(5);
  const [filterDate, setFilterDate] = useState("");

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const resPengaturan = await fetch("/api/pengaturan-display");
      if (resPengaturan.ok) {
        const json = await resPengaturan.json();
        if (json.data) {
          setPengaturan({
            teksBerjalan: json.data.teksBerjalan || "",
            gambarQris: json.data.gambarQris || "",
            infoJamaah: json.data.infoJamaah || "",
            kotaIdKemenag: json.data.kotaIdKemenag || ""
          });
        }
      }

      const resJumat = await fetch("/api/info-jumat");
      if (resJumat.ok) {
        const json = await resJumat.json();
        if (json.data) {
          setInfoJumatList(json.data);
        }
      }
    } catch (error) {
      console.error("Failed to fetch data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSavePengaturan = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/pengaturan-display", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(pengaturan)
      });
      if (res.ok) {
        alert("Pengaturan Umum berhasil disimpan!");
      }
    } catch (error) {
      console.error("Failed to save pengaturan:", error);
      alert("Terjadi kesalahan saat menyimpan data.");
    } finally {
      setSaving(false);
    }
  };

  const handleSaveInfoJumat = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/info-jumat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formJumat)
      });
      if (res.ok) {
        alert("Info Jumat berhasil disimpan!");
        setFormJumat({ id: "", tanggal: "", muazzin: "", imam: "", khatib: "" }); // Reset form
        fetchData(); // Refresh list
      }
    } catch (error) {
      console.error("Failed to save info jumat:", error);
      alert("Terjadi kesalahan saat menyimpan data.");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteJumat = async (id: string) => {
    if (!confirm("Apakah Anda yakin ingin menghapus data ini?")) return;
    try {
      const res = await fetch(`/api/info-jumat?id=${id}`, { method: "DELETE" });
      if (res.ok) {
        fetchData();
      }
    } catch (error) {
      console.error("Failed to delete info jumat:", error);
    }
  };

  const editJumat = (item: any) => {
    setFormJumat({
      id: item.id,
      tanggal: new Date(item.tanggal).toISOString().split('T')[0], // Format YYYY-MM-DD for input type="date"
      muazzin: item.muazzin,
      imam: item.imam,
      khatib: item.khatib
    });
  };

  // Filter & Pagination logic
  const filteredInfoJumat = infoJumatList.filter(item => {
    if (!filterDate) return true;
    return item.tanggal.startsWith(filterDate);
  });
  
  const totalPages = Math.ceil(filteredInfoJumat.length / itemsPerPage) || 1;
  const currentInfoJumat = filteredInfoJumat.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
      </div>
    );
  }

  return (
    <div className="p-6 md:p-10 w-full h-full">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-800">Pengaturan Layar Digital (Display)</h1>
        <p className="text-gray-500 mt-2 text-lg">Atur konten teks, gambar QRIS, jadwal sholat, dan info petugas Jumat untuk layar TV.</p>
      </div>

      <div className="flex border-b border-gray-200 mb-8 w-full">
        <button
          className={`px-8 py-4 font-semibold text-lg border-b-4 transition-colors ${activeTab === "umum" ? "border-emerald-600 text-emerald-600 bg-emerald-50/50" : "border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50"}`}
          onClick={() => setActiveTab("umum")}
        >
          Pengaturan Umum
        </button>
        <button
          className={`px-8 py-4 font-semibold text-lg border-b-4 transition-colors ${activeTab === "jumat" ? "border-emerald-600 text-emerald-600 bg-emerald-50/50" : "border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50"}`}
          onClick={() => setActiveTab("jumat")}
        >
          Petugas Jumat
        </button>
      </div>

      {activeTab === "umum" && (
        <form onSubmit={handleSavePengaturan} className="space-y-8 bg-white p-10 rounded-2xl border border-gray-100 shadow-sm w-full">
          
          <div className="space-y-3">
            <Label htmlFor="teksBerjalan" className="text-lg font-semibold">Running Text (Teks Berjalan)</Label>
            <Input 
              id="teksBerjalan" 
              className="text-lg py-6"
              placeholder="Contoh: Selamat datang di Masjid Agung. Luruskan dan rapatkan shaf..."
              value={pengaturan.teksBerjalan}
              onChange={(e) => setPengaturan({...pengaturan, teksBerjalan: e.target.value})}
            />
            <p className="text-sm text-gray-500">Teks ini akan muncul berjalan di bagian bawah layar televisi.</p>
          </div>

          <div className="space-y-3">
            <Label htmlFor="kotaIdKemenag" className="text-lg font-semibold">ID Kota Kemenag / MyQuran</Label>
            <Input 
              id="kotaIdKemenag" 
              className="text-lg py-6"
              placeholder="Contoh: 0119 (Sipirok)"
              value={pengaturan.kotaIdKemenag}
              onChange={(e) => setPengaturan({...pengaturan, kotaIdKemenag: e.target.value})}
            />
            <p className="text-sm text-gray-500">Gunakan ID dari API MyQuran untuk menyesuaikan wilayah jadwal sholat. Jika dikosongkan, aplikasi akan menggunakan jadwal statis (dummy).</p>
          </div>

          <div className="space-y-3">
            <Label htmlFor="gambarQris" className="text-lg font-semibold">URL Gambar QRIS</Label>
            <Input 
              id="gambarQris" 
              className="text-lg py-6"
              placeholder="Contoh: https://link-gambar.com/qris.jpg atau /images/qris.jpg"
              value={pengaturan.gambarQris}
              onChange={(e) => setPengaturan({...pengaturan, gambarQris: e.target.value})}
            />
            <p className="text-sm text-gray-500">Tautan atau link gambar QRIS untuk halaman infaq & shodaqoh.</p>
          </div>

          <div className="pt-6">
            <Button type="submit" disabled={saving} className="bg-emerald-600 hover:bg-emerald-700 text-lg py-6 px-12 w-full md:w-auto">
              {saving ? <Loader2 className="w-6 h-6 animate-spin mr-3" /> : null}
              Simpan Pengaturan
            </Button>
          </div>
        </form>
      )}

      {activeTab === "jumat" && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-10 w-full">
          
          {/* Form Input Info Jumat */}
          <div className="bg-white p-10 rounded-2xl border border-gray-100 shadow-sm flex flex-col h-full">
            <h2 className="text-2xl font-bold mb-8">{formJumat.id ? "Edit Petugas Jumat" : "Tambah Petugas Jumat"}</h2>
            <form onSubmit={handleSaveInfoJumat} className="space-y-6 flex-1">
              <div className="space-y-3">
                <Label htmlFor="tanggal" className="text-lg font-medium">Tanggal Jumat</Label>
                <Input 
                  id="tanggal" 
                  type="date"
                  className="text-lg py-6"
                  required
                  value={formJumat.tanggal}
                  onChange={(e) => setFormJumat({...formJumat, tanggal: e.target.value})}
                />
              </div>
              <div className="space-y-3">
                <Label htmlFor="muazzin" className="text-lg font-medium">Nama Muazzin</Label>
                <Input 
                  id="muazzin" 
                  className="text-lg py-6"
                  required
                  placeholder="Masukkan Nama Muazzin"
                  value={formJumat.muazzin}
                  onChange={(e) => setFormJumat({...formJumat, muazzin: e.target.value})}
                />
              </div>
              <div className="space-y-3">
                <Label htmlFor="imam" className="text-lg font-medium">Nama Imam</Label>
                <Input 
                  id="imam" 
                  className="text-lg py-6"
                  required
                  placeholder="Masukkan Nama Imam"
                  value={formJumat.imam}
                  onChange={(e) => setFormJumat({...formJumat, imam: e.target.value})}
                />
              </div>
              <div className="space-y-3">
                <Label htmlFor="khatib" className="text-lg font-medium">Nama Khatib</Label>
                <Input 
                  id="khatib" 
                  className="text-lg py-6"
                  required
                  placeholder="Masukkan Nama Khatib"
                  value={formJumat.khatib}
                  onChange={(e) => setFormJumat({...formJumat, khatib: e.target.value})}
                />
              </div>
              
              <div className="flex gap-4 pt-6">
                <Button type="submit" disabled={saving} className="bg-emerald-600 hover:bg-emerald-700 text-lg py-6 flex-1">
                  {saving ? <Loader2 className="w-5 h-5 animate-spin mr-3" /> : null}
                  {formJumat.id ? "Update Data" : "Simpan Data"}
                </Button>
                {formJumat.id && (
                  <Button type="button" variant="outline" className="text-lg py-6 px-8" onClick={() => setFormJumat({ id: "", tanggal: "", muazzin: "", imam: "", khatib: "" })}>
                    Batal
                  </Button>
                )}
              </div>
            </form>
          </div>

          {/* List Info Jumat */}
          <div className="bg-white p-10 rounded-2xl border border-gray-100 shadow-sm flex flex-col h-[750px]">
            <div className="flex justify-between items-center mb-8 border-b pb-4">
              <h2 className="text-2xl font-bold">Daftar Info Jumat</h2>
              <Input 
                type="date" 
                className="w-auto" 
                value={filterDate} 
                onChange={(e) => {
                  setFilterDate(e.target.value);
                  setCurrentPage(1);
                }} 
              />
            </div>
            
            <div className="flex-1 overflow-y-auto pr-4 flex flex-col space-y-4">
              {filteredInfoJumat.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-gray-400">
                  <p className="text-xl">Belum ada data info jumat.</p>
                  <p className="text-sm mt-2">Silakan tambah petugas Jumat atau ubah filter tanggal.</p>
                </div>
              ) : (
                currentInfoJumat.map((item) => (
                  <div key={item.id} className="border-2 border-gray-100 rounded-xl p-6 hover:border-emerald-300 transition-colors shadow-sm bg-gray-50/50">
                    <div className="flex justify-between items-start mb-4">
                      <div className="font-bold text-xl text-emerald-800">
                        {new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(item.tanggal))}
                      </div>
                      <div className="flex gap-3">
                        <button onClick={() => editJumat(item)} className="p-2 bg-white rounded-lg border text-gray-600 hover:text-emerald-600 hover:border-emerald-300 shadow-sm" title="Edit">
                          <Edit size={20} />
                        </button>
                        <button onClick={() => handleDeleteJumat(item.id)} className="p-2 bg-white rounded-lg border text-gray-600 hover:text-red-600 hover:border-red-300 shadow-sm" title="Hapus">
                          <Trash2 size={20} />
                        </button>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-base text-gray-700 bg-white p-4 rounded-lg border border-gray-100">
                      <div><span className="block text-sm font-semibold text-gray-400 mb-1 uppercase tracking-wider">Muazzin</span>{item.muazzin}</div>
                      <div><span className="block text-sm font-semibold text-gray-400 mb-1 uppercase tracking-wider">Imam</span>{item.imam}</div>
                      <div><span className="block text-sm font-semibold text-gray-400 mb-1 uppercase tracking-wider">Khatib</span>{item.khatib}</div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="flex justify-center items-center gap-4 mt-6 pt-6 border-t shrink-0">
                <Button 
                  variant="outline" 
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                >
                  Sebelumnya
                </Button>
                <span className="text-gray-600 font-medium">Halaman {currentPage} dari {totalPages}</span>
                <Button 
                  variant="outline" 
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                >
                  Selanjutnya
                </Button>
              </div>
            )}
          </div>
        </div>
      )}

    </div>
  );
}
