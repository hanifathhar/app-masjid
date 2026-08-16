"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Building, MapPin, Phone, Mail, Globe, Save, Loader2, CheckCircle, XCircle } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export default function ProfilMasjidPage() {
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [notif, setNotif] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const [formData, setFormData] = useState({
    nama: "",
    alamat: "",
    desa: "",
    kecamatan: "",
    kabupaten: "",
    provinsi: "",
    kodePos: "",
    telepon: "",
    email: "",
    website: "",
  });

  useEffect(() => {
    fetchProfil();
  }, []);

  const fetchProfil = async () => {
    try {
      const res = await fetch("/api/master-data/profil-masjid");
      if (res.ok) {
        const data = await res.json();
        setFormData({
          nama: data.nama || "",
          alamat: data.alamat || "",
          desa: data.desa || "",
          kecamatan: data.kecamatan || "",
          kabupaten: data.kabupaten || "",
          provinsi: data.provinsi || "",
          kodePos: data.kodePos || "",
          telepon: data.telepon || "",
          email: data.email || "",
          website: data.website || "",
        });
      }
    } catch (error) {
      console.error("Gagal mengambil data profil:", error);
    } finally {
      setInitialLoading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setNotif(null);

    try {
      const res = await fetch("/api/master-data/profil-masjid", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
      });

      if (!res.ok) throw new Error("Gagal menyimpan data");

      setNotif({ type: "success", message: "Profil Masjid berhasil disimpan!" });
      
      // Auto-hide notif after 3 seconds
      setTimeout(() => setNotif(null), 3000);
    } catch (error: any) {
      setNotif({ type: "error", message: error.message || "Terjadi kesalahan" });
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  if (initialLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="animate-spin text-emerald-600" size={32} />
      </div>
    );
  }

  return (
    <div className="p-6 w-full">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <Building className="text-emerald-600" />
            Profil Masjid
          </h1>
          <p className="text-gray-500 text-sm mt-1">
            Kelola identitas utama, alamat, dan kontak informasi masjid.
          </p>
        </div>
      </div>

      <AnimatePresence>
        {notif && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className={`mb-6 p-4 rounded-xl flex items-center gap-3 text-white shadow-md ${
              notif.type === "success" ? "bg-emerald-500" : "bg-red-500"
            }`}
          >
            {notif.type === "success" ? <CheckCircle size={20} /> : <XCircle size={20} />}
            <span className="font-medium">{notif.message}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <form onSubmit={handleSave} className="bg-white rounded-2xl shadow-sm border border-emerald-100/50 p-6 sm:p-8 space-y-8">
        
        {/* Identitas Utama */}
        <div>
          <h3 className="text-lg font-semibold text-gray-800 mb-4 pb-2 border-b border-gray-100">
            Identitas Utama
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="col-span-1 md:col-span-2 space-y-2">
              <Label htmlFor="nama">Nama Masjid <span className="text-red-500">*</span></Label>
              <Input
                id="nama"
                name="nama"
                value={formData.nama}
                onChange={handleChange}
                required
                className="h-11 bg-gray-50/50"
                placeholder="Contoh: Masjid Agung An-Nur"
              />
            </div>
          </div>
        </div>

        {/* Informasi Alamat */}
        <div>
          <h3 className="text-lg font-semibold text-gray-800 mb-4 pb-2 border-b border-gray-100">
            Informasi Alamat
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="col-span-1 sm:col-span-2 space-y-2">
              <Label htmlFor="alamat">Alamat Lengkap</Label>
              <Input
                id="alamat"
                name="alamat"
                value={formData.alamat}
                onChange={handleChange}
                className="h-11 bg-gray-50/50"
                placeholder="Jl. Hang Tuah No.1, Sumahilang"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="desa">Desa / Kelurahan</Label>
              <Input id="desa" name="desa" value={formData.desa} onChange={handleChange} className="h-11 bg-gray-50/50" />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="kecamatan">Kecamatan</Label>
              <Input id="kecamatan" name="kecamatan" value={formData.kecamatan} onChange={handleChange} className="h-11 bg-gray-50/50" />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="kabupaten">Kabupaten / Kota</Label>
              <Input id="kabupaten" name="kabupaten" value={formData.kabupaten} onChange={handleChange} className="h-11 bg-gray-50/50" />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="provinsi">Provinsi</Label>
              <Input id="provinsi" name="provinsi" value={formData.provinsi} onChange={handleChange} className="h-11 bg-gray-50/50" />
            </div>

            <div className="space-y-2">
              <Label htmlFor="kodePos">Kode Pos</Label>
              <Input id="kodePos" name="kodePos" value={formData.kodePos} onChange={handleChange} className="h-11 bg-gray-50/50" />
            </div>
          </div>
        </div>

        {/* Informasi Kontak */}
        <div>
          <h3 className="text-lg font-semibold text-gray-800 mb-4 pb-2 border-b border-gray-100">
            Informasi Kontak
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label htmlFor="telepon">Nomor Telepon / WA</Label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                  <Phone size={16} />
                </div>
                <Input id="telepon" name="telepon" value={formData.telepon} onChange={handleChange} className="pl-10 h-11 bg-gray-50/50" placeholder="081234567890" />
              </div>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="email">Alamat Email</Label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                  <Mail size={16} />
                </div>
                <Input id="email" name="email" type="email" value={formData.email} onChange={handleChange} className="pl-10 h-11 bg-gray-50/50" placeholder="masjid@example.com" />
              </div>
            </div>

            <div className="col-span-1 sm:col-span-2 space-y-2">
              <Label htmlFor="website">Website URL</Label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                  <Globe size={16} />
                </div>
                <Input id="website" name="website" type="url" value={formData.website} onChange={handleChange} className="pl-10 h-11 bg-gray-50/50" placeholder="https://masjid.com" />
              </div>
            </div>
          </div>
        </div>

        <div className="pt-6 border-t border-gray-100 flex justify-end">
          <Button 
            type="submit" 
            disabled={loading}
            className="h-12 px-8 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold flex items-center gap-2 shadow-lg shadow-emerald-600/20"
          >
            {loading ? <Loader2 className="animate-spin" size={20} /> : <Save size={20} />}
            Simpan Perubahan
          </Button>
        </div>
      </form>
    </div>
  );
}
