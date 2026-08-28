"use client";
import React, { useState, useEffect } from "react";
import Image from "next/image";
import { Loader2, Mic, User, BookOpen, Clock, CalendarDays, Volume2, Users, ChevronLeft, ChevronRight, Check } from "lucide-react";

type TransaksiTerakhir = {
  id: string;
  tanggal: string;
  jenis: "PENERIMAAN" | "PENGELUARAN";
  uraian: string;
  total: number;
};

type DisplayData = {
  namaMasjid: string;
  alamatMasjid: string;
  penerimaanBulanIni: number;
  pengeluaranBulanIni: number;
  totalKas: number;
  transaksiTerakhir: TransaksiTerakhir[];
  pengaturan?: any;
  infoJumat?: any;
};

export default function PublicDisplayPage() {
  const [data, setData] = useState<DisplayData | null>(null);
  const [loading, setLoading] = useState(true);
  const [time, setTime] = useState(new Date());

  // State Jadwal Sholat
  const [jadwalSholat, setJadwalSholat] = useState<any>(null);

  // State Carousel
  const [activeSlide, setActiveSlide] = useState(0);

  const fetchDisplayData = async () => {
    try {
      const res = await fetch("/api/public/display");
      if (res.ok) {
        const json = await res.json();
        setData(json.data);

        // Fetch Jadwal Sholat if kotaId exists
        if (json.data?.pengaturan?.kotaIdKemenag) {
          fetchJadwalSholat(json.data.pengaturan.kotaIdKemenag);
        } else {
          // Mock data if no API configured
          setJadwalSholat({
            imsak: "04:33",
            subuh: "04:43",
            dzuhur: "12:05",
            ashar: "15:27",
            maghrib: "18:13",
            isya: "19:24"
          });
        }
      }
    } catch (error) {
      console.error("Gagal mengambil data display", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchJadwalSholat = async (kotaId: string) => {
    try {
      const today = new Date();
      const year = today.getFullYear();
      const month = String(today.getMonth() + 1).padStart(2, '0');
      const day = String(today.getDate()).padStart(2, '0');
      // Using MyQuran API as it's reliable for Kemenag data without auth
      const res = await fetch(`https://api.myquran.com/v2/sholat/jadwal/${kotaId}/${year}/${month}/${day}`);
      if (res.ok) {
        const json = await res.json();
        if (json.status && json.data?.jadwal) {
          setJadwalSholat(json.data.jadwal);
        }
      }
    } catch (error) {
      console.error("Gagal mengambil jadwal sholat", error);
    }
  };

  useEffect(() => {
    fetchDisplayData();

    // Auto refresh data tiap 10 detik agar lebih responsif terhadap perubahan di admin
    const dataInterval = setInterval(() => {
      fetchDisplayData();
    }, 10000);

    // Update jam tiap 1 detik
    const timeInterval = setInterval(() => {
      setTime(new Date());
    }, 1000);

    // Auto rotate slide tiap 15 detik
    const slideInterval = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % 3);
    }, 15000);

    return () => {
      clearInterval(dataInterval);
      clearInterval(timeInterval);
      clearInterval(slideInterval);
    };
  }, []);

  const formatRupiah = (value: number) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(value);
  };

  if (loading && !data) {
    return (
      <div className="flex flex-col justify-center items-center h-screen bg-[#0D3B2E] text-[#F4C542]">
        <Loader2 className="w-16 h-16 animate-spin mb-4" />
        <h2 className="text-2xl font-bold animate-pulse">Memuat Papan Informasi...</h2>
      </div>
    );
  }

  if (!data) return null;

  // Format date
  const hari = new Intl.DateTimeFormat('id-ID', { weekday: 'long' }).format(time);
  const masehi = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }).format(time);
  const jam = new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }).format(time);

  // Dummy Hijri conversion (For real app, use a library like moment-hijri)
  const hijri = "24 Dzulqa'dah 1446 H";

  // Helper untuk mencari waktu sholat terdekat
  const getNextSholat = () => {
    if (!jadwalSholat) return { id: '', name: '...', time: '--:--' };
    const currentMinutes = time.getHours() * 60 + time.getMinutes();

    const times = [
      { id: 'subuh', name: 'SUBUH', time: jadwalSholat.subuh },
      { id: 'dzuhur', name: 'DZUHUR', time: jadwalSholat.dzuhur },
      { id: 'ashar', name: 'ASHAR', time: jadwalSholat.ashar },
      { id: 'maghrib', name: 'MAGHRIB', time: jadwalSholat.maghrib },
      { id: 'isya', name: 'ISYA', time: jadwalSholat.isya },
    ];

    for (const sholat of times) {
      if (!sholat.time || sholat.time === '--:--') continue;
      const [h, m] = sholat.time.split(':');
      const sholatMinutes = parseInt(h) * 60 + parseInt(m);
      if (sholatMinutes > currentMinutes) {
        return sholat;
      }
    }
    // Jika semua sudah lewat, berarti selanjutnya subuh esok hari
    return times[0];
  };

  const nextSholat = getNextSholat();
  const isJumat = time.getDay() === 5; // 5 adalah hari Jum'at

  // Pastikan info jumat yang ditampilkan adalah untuk tanggal hari ini
  let isInfoJumatToday = false;
  if (data?.infoJumat?.tanggal) {
    const infoDate = new Date(data.infoJumat.tanggal);
    if (
      infoDate.getDate() === time.getDate() &&
      infoDate.getMonth() === time.getMonth() &&
      infoDate.getFullYear() === time.getFullYear()
    ) {
      isInfoJumatToday = true;
    }
  }

  return (
    <div className="flex flex-col h-screen bg-[#0D3B2E] text-white font-sans overflow-hidden">

      {/* HEADER */}
      <header className="flex justify-between items-center px-10 py-5 border-b border-[#F4C542]/20">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 relative bg-white/10 rounded-full flex items-center justify-center overflow-hidden">
            <img
              src="/images/logo-masjid.png"
              alt="Logo Masjid"
              className="w-full h-full object-contain"
              onError={(e) => {
                e.currentTarget.onerror = null;
                e.currentTarget.style.display = 'none';
                if (e.currentTarget.parentElement) {
                  e.currentTarget.parentElement.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#F4C542" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-moon"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>';
                }
              }}
            />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white uppercase tracking-widest">{data.namaMasjid}</h1>
            <p className="text-[#F4C542] text-sm tracking-widest uppercase">{data.alamatMasjid}</p>
          </div>
        </div>

        <div className="flex flex-col items-center">
          <div className="text-lg font-medium">{hari}, {masehi}</div>
          <div className="text-[#EAEAEA] text-sm">{hijri}</div>
        </div>

        <div className="flex flex-col items-end">
          <div className="text-5xl font-bold font-mono tracking-wider">{jam}</div>
          <div className="text-xl text-[#F4C542]">WIB</div>
        </div>
      </header>

      {/* MAIN CONTENT 3 COLUMNS */}
      <main className="flex-1 p-6 grid grid-cols-12 gap-6">

        {/* COL 1: JADWAL SHOLAT */}
        <div className={`${isJumat ? 'col-span-3' : 'col-span-4'} flex flex-col h-full rounded-2xl overflow-hidden border border-emerald-800/50`}>
          <div className="bg-emerald-900/60 py-3 text-center border-b border-emerald-800/50">
            <h2 className="text-[#F4C542] font-bold text-xl uppercase tracking-wider">Jadwal Sholat Hari Ini</h2>
          </div>
          <div className="flex-1 bg-black/20 flex flex-col p-4 gap-3">
            {[
              { id: 'imsak', name: 'IMSAK', time: jadwalSholat?.imsak || '--:--' },
              { id: 'subuh', name: 'SUBUH', time: jadwalSholat?.subuh || '--:--' },
              { id: 'dzuhur', name: 'DZUHUR', time: jadwalSholat?.dzuhur || '--:--' },
              { id: 'ashar', name: 'ASHAR', time: jadwalSholat?.ashar || '--:--' },
              { id: 'maghrib', name: 'MAGHRIB', time: jadwalSholat?.maghrib || '--:--' },
              { id: 'isya', name: 'ISYA', time: jadwalSholat?.isya || '--:--' },
            ].map((sholat) => {
              const isActive = sholat.id === nextSholat.id;
              return (
                <div key={sholat.id} className={`flex justify-between items-center p-3 rounded-lg text-xl font-medium ${isActive ? 'bg-[#F4C542] text-[#0D3B2E]' : 'text-white'}`}>
                  <div className="flex items-center gap-3">
                    <div className={`w-6 h-6 rounded-full flex items-center justify-center ${isActive ? 'bg-[#0D3B2E]' : 'bg-[#F4C542]'}`}>
                      {isActive ? <Check size={14} className="text-[#F4C542]" /> : null}
                    </div>
                    <span>{sholat.name}</span>
                  </div>
                  <span className="font-mono">{sholat.time}</span>
                </div>
              );
            })}
          </div>
          <div className="bg-emerald-900/80 py-4 text-center border-t border-emerald-800/50">
            <div className="flex items-center justify-center gap-2 text-[#F4C542]">
              <Clock size={20} />
              <span className="font-semibold text-lg">Sholat Terdekat: {nextSholat.name} ({nextSholat.time})</span>
            </div>
          </div>
        </div>

        {/* COL 2: INFO JUM'AT */}
        {isJumat && (
          <div className="col-span-3 flex flex-col h-full rounded-2xl overflow-hidden border border-emerald-800/50 bg-black/20">
            <div className="bg-emerald-900/60 py-3 text-center border-b border-emerald-800/50">
              <h2 className="text-[#F4C542] font-bold text-xl uppercase tracking-wider">Petugas Jum'at</h2>
            </div>
            <div className="flex-1 flex flex-col p-4 gap-4">

              <div className="flex items-center gap-4 bg-[#0D3B2E]/40 p-3 rounded-lg border border-emerald-800/30">
                <div className="bg-emerald-800/80 p-3 rounded-full border border-emerald-700">
                  <Mic size={28} className="text-[#F4C542]" />
                </div>
                <div>
                  <div className="text-[#EAEAEA] text-xs font-semibold tracking-wider uppercase mb-1">MUAZZIN</div>
                  <div className="text-lg font-medium">{isInfoJumatToday && data.infoJumat?.muazzin ? data.infoJumat.muazzin : 'Belum Ditentukan'}</div>
                </div>
              </div>

              <div className="flex items-center gap-4 bg-[#0D3B2E]/40 p-3 rounded-lg border border-emerald-800/30">
                <div className="bg-emerald-800/80 p-3 rounded-full border border-emerald-700">
                  <User size={28} className="text-[#F4C542]" />
                </div>
                <div>
                  <div className="text-[#EAEAEA] text-xs font-semibold tracking-wider uppercase mb-1">IMAM</div>
                  <div className="text-lg font-medium">{isInfoJumatToday && data.infoJumat?.imam ? data.infoJumat.imam : 'Belum Ditentukan'}</div>
                </div>
              </div>

              <div className="flex items-center gap-4 bg-[#0D3B2E]/40 p-3 rounded-lg border border-emerald-800/30">
                <div className="bg-emerald-800/80 p-3 rounded-full border border-emerald-700">
                  <BookOpen size={28} className="text-[#F4C542]" />
                </div>
                <div>
                  <div className="text-[#EAEAEA] text-xs font-semibold tracking-wider uppercase mb-1">KHATIB</div>
                  <div className="text-lg font-medium">{isInfoJumatToday && data.infoJumat?.khatib ? data.infoJumat.khatib : 'Belum Ditentukan'}</div>
                </div>
              </div>

            </div>
            <div className="bg-emerald-900/80 py-4 text-center border-t border-emerald-800/50">
              <div className="flex items-center justify-center gap-2 text-[#EAEAEA]">
                <CalendarDays size={20} />
                <span className="font-medium">{hari}, {masehi}</span>
              </div>
            </div>
          </div>
        )}

        {/* COL 3: ROTATING CONTENT */}
        <div
          className={`${isJumat ? 'col-span-6' : 'col-span-8'} rounded-2xl overflow-hidden border-4 border-[#F4C542]/30 relative bg-black/40 bg-cover bg-center bg-no-repeat`}
          style={{
            backgroundImage: 'linear-gradient(rgba(13, 59, 46, 0.4), rgba(7, 36, 26, 0.6)), url(/images/bg_back.jpg)',
            backgroundBlendMode: 'overlay'
          }}
        >

          {/* SLIDE 1: KAS MASJID */}
          <div className={`absolute inset-0 transition-opacity duration-1000 ${activeSlide === 0 ? 'opacity-100 z-10' : 'opacity-0 z-0'}`}>
            <div className="h-full flex flex-col p-8">
              <h2 className="text-[#F4C542] text-2xl font-bold uppercase tracking-wider text-center mb-8">Ringkasan Kas Masjid</h2>

              <div className="flex-1 flex gap-8 items-center justify-center">
                <div className="bg-[#F4C542] p-8 rounded-2xl text-[#0D3B2E] flex flex-col items-center justify-center border-4 border-yellow-300 shadow-2xl transform -rotate-2">
                  <div className="text-4xl font-black mb-2">KAS</div>
                  <div className="text-2xl font-bold">MASJID</div>
                </div>

                <div className="flex-1 space-y-4">
                  <div className="flex justify-between items-center border-b border-white/20 pb-2">
                    <span className="text-lg">Saldo Awal Bulan</span>
                    <span className="font-mono text-xl">{formatRupiah(data.totalKas - data.penerimaanBulanIni + data.pengeluaranBulanIni)}</span>
                  </div>
                  <div className="flex justify-between items-center border-b border-white/20 pb-2">
                    <span className="text-lg">Pemasukan</span>
                    <span className="font-mono text-xl text-emerald-400">+{formatRupiah(data.penerimaanBulanIni)}</span>
                  </div>
                  <div className="flex justify-between items-center border-b border-white/20 pb-2">
                    <span className="text-lg">Pengeluaran</span>
                    <span className="font-mono text-xl text-rose-400">-{formatRupiah(data.pengeluaranBulanIni)}</span>
                  </div>
                  <div className="flex justify-between items-center bg-[#F4C542] text-[#0D3B2E] p-4 rounded-xl font-bold mt-4">
                    <span className="text-xl uppercase">Saldo Akhir</span>
                    <span className="font-mono text-2xl">{formatRupiah(data.totalKas)}</span>
                  </div>
                </div>
              </div>
              <div className="text-center mt-6 text-[#EAEAEA] italic">
                Terima kasih atas infaq dan shodaqoh yang diberikan. Semoga menjadi amal jariyah.
              </div>
            </div>
          </div>

          {/* SLIDE 2: QRIS */}
          <div className={`absolute inset-0 transition-opacity duration-1000 ${activeSlide === 1 ? 'opacity-100 z-10' : 'opacity-0 z-0'}`}>
            <div className="h-full flex flex-col items-center justify-center p-8 bg-black/20">
              <h2 className="text-[#F4C542] text-3xl font-bold uppercase tracking-wider text-center mb-2">INFAQ & SHODAQOH</h2>
              <p className="text-xl mb-6">Scan QRIS di bawah ini</p>

              <div className="bg-white p-4 rounded-3xl w-[450px] h-[450px] flex items-center justify-center mb-6 shadow-2xl">
                {/* Fallback QRIS Image */}
                {data.pengaturan?.gambarQris ? (
                  <img
                    src={data.pengaturan.gambarQris.startsWith('http') || data.pengaturan.gambarQris.startsWith('/')
                      ? data.pengaturan.gambarQris
                      : `/${data.pengaturan.gambarQris}`}
                    alt="QRIS"
                    className="w-full h-full object-contain"
                    onError={(e) => {
                      e.currentTarget.onerror = null; // Prevent infinite loop
                      const parent = e.currentTarget.parentElement;
                      if (parent) {
                        parent.innerHTML = '<div class="text-rose-500 text-center font-bold p-4">Gambar tidak ditemukan.<br/><span class="text-sm text-gray-500 font-normal">Cek link/path di Admin</span></div>';
                      }
                    }}
                  />
                ) : (
                  <div className="text-black text-center border-4 border-dashed border-gray-300 w-full h-full flex items-center justify-center rounded-2xl">
                    Gambar QRIS<br />(Silakan atur di Admin)
                  </div>
                )}
              </div>

              <p className="text-center text-lg italic text-[#EAEAEA]">
                Semoga Allah menerima amal ibadah kita.<br />Jazakumullahu khairan.
              </p>
            </div>
          </div>

          {/* SLIDE 3: PEMBERITAHUAN */}
          <div className={`absolute inset-0 transition-opacity duration-1000 ${activeSlide === 2 ? 'opacity-100 z-10' : 'opacity-0 z-0'}`}>
            <div className="h-full flex flex-col p-8 justify-center items-center bg-black/30">
              <h2 className="text-[#F4C542] text-3xl font-bold uppercase tracking-widest text-center mb-10 text-shadow">MOHON PERHATIAN</h2>

              <div className="space-y-8 w-full max-w-lg">
                <div className="flex items-center gap-6 bg-black/40 p-4 rounded-2xl border border-emerald-800/50 backdrop-blur-sm">
                  <div className="bg-emerald-900 border-2 border-emerald-500 rounded-full w-16 h-16 flex items-center justify-center shrink-0 shadow-lg">
                    <Volume2 size={32} className="text-white" />
                  </div>
                  <div className="text-xl font-medium uppercase tracking-wide leading-relaxed">
                    Mohon Nonaktifkan HP atau Aktifkan Mode Silent Selama Berada di Dalam Masjid
                  </div>
                </div>

                <div className="flex items-center gap-6 bg-black/40 p-4 rounded-2xl border border-emerald-800/50 backdrop-blur-sm">
                  <div className="bg-emerald-900 border-2 border-emerald-500 rounded-full w-16 h-16 flex items-center justify-center shrink-0 shadow-lg">
                    <Users size={32} className="text-white" />
                  </div>
                  <div className="text-xl font-medium uppercase tracking-wide leading-relaxed">
                    Mari Kita Isi Shaf Terdepan. Dahulukan yang Utama
                  </div>
                </div>
              </div>

              <div className="mt-12 text-[#EAEAEA] italic text-lg bg-black/40 px-6 py-2 rounded-full backdrop-blur-sm">
                Terima kasih atas perhatian dan kerjasamanya.
              </div>
            </div>
          </div>

          {/* Dots Indicator */}
          <div className="absolute bottom-4 left-0 right-0 flex justify-center gap-2 z-20">
            {[0, 1, 2].map((i) => (
              <div key={i} className={`w-3 h-3 rounded-full transition-all ${activeSlide === i ? 'bg-[#F4C542] w-8' : 'bg-white/50'}`} />
            ))}
          </div>

        </div>

      </main>

      {/* FOOTER INFO STATIS */}
      <footer className="bg-[#07241A] py-3 px-6 flex justify-between items-center text-sm border-t border-[#F4C542]/20">
        <div className="flex items-center gap-2 text-[#EAEAEA]">
          <Volume2 size={16} className="text-rose-400" />
          <span>Mohon menonaktifkan HP atau mengaktifkan mode silent selama berada di dalam masjid.</span>
        </div>
        <div className="flex items-center gap-2 text-[#EAEAEA]">
          <Users size={16} className="text-emerald-400" />
          <span>Mari kita isi shaf terdepan. Dahulukan yang utama.</span>
        </div>
      </footer>

      {/* RUNNING TEXT (Opsional, mengganti footer statis jika ada teks berjalan di DB) */}
      {data.pengaturan?.teksBerjalan && (
        <div className="bg-black py-2 overflow-hidden border-t border-emerald-900">
          <div className="whitespace-nowrap animate-marquee flex items-center">
            <span className="text-[#F4C542] text-xl font-medium mx-4">
              {data.pengaturan.teksBerjalan}
            </span>
            <span className="mx-8 text-white">•</span>
            <span className="text-[#F4C542] text-xl font-medium mx-4">
              {data.pengaturan.teksBerjalan}
            </span>
          </div>
        </div>
      )}

      {/* CSS untuk efek running text */}
      <style dangerouslySetInnerHTML={{
        __html: `
        @keyframes marquee {
          0% { transform: translateX(100vw); }
          100% { transform: translateX(-100%); }
        }
        .animate-marquee {
          animation: marquee 25s linear infinite;
        }
      `}} />
    </div>
  );
}
