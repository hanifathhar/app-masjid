import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

// Agar route public ini tidak di-cache secara static oleh Next.js 
// sehingga data yang tampil selalu up-to-date setiap dipanggil (auto-refresh)
export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET() {
  try {
    // Ambil masjid pertama (asumsi single-tenant masjid)
    const masjidInfo = await prisma.masjid.findFirst();
    if (!masjidInfo) {
      return NextResponse.json({ error: "Data Masjid belum diatur" }, { status: 404 });
    }

    const masjidId = masjidInfo.id;
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth();

    // 1. Total Penerimaan & Pengeluaran Bulan Ini
    const startOfThisMonth = new Date(currentYear, currentMonth, 1);
    const endOfThisMonth = new Date(currentYear, currentMonth + 1, 0, 23, 59, 59, 999);

    const dateFilterThisMonth = {
      gte: startOfThisMonth,
      lte: endOfThisMonth
    };

    const totalPenerimaanAggr = await prisma.transaksi.aggregate({
      where: { masjidId, jenis: "PENERIMAAN", status: "POSTING", tanggal: dateFilterThisMonth },
      _sum: { total: true }
    });
    const penerimaanBulanIni = Number(totalPenerimaanAggr._sum.total || 0);

    const totalPengeluaranAggr = await prisma.transaksi.aggregate({
      where: { masjidId, jenis: "PENGELUARAN", status: "POSTING", tanggal: dateFilterThisMonth },
      _sum: { total: true }
    });
    const pengeluaranBulanIni = Number(totalPengeluaranAggr._sum.total || 0);

    // 2. Total Kas Masjid (Semua Rekening Aktif)
    const rekenings = await prisma.rekening.findMany({ where: { masjidId, status: "AKTIF" } });
    let totalKas = 0;

    await Promise.all(rekenings.map(async (rek) => {
      const penerimaan = await prisma.transaksi.aggregate({
        where: { masjidId, rekeningId: rek.id, jenis: "PENERIMAAN", status: "POSTING" },
        _sum: { total: true }
      });
      const pengeluaran = await prisma.transaksi.aggregate({
        where: { masjidId, rekeningId: rek.id, jenis: "PENGELUARAN", status: "POSTING" },
        _sum: { total: true }
      });
      const transferMasuk = await prisma.transaksi.aggregate({
        where: { masjidId, rekeningTujuanId: rek.id, jenis: "TRANSFER", status: "POSTING" },
        _sum: { total: true }
      });
      const transferKeluar = await prisma.transaksi.aggregate({
        where: { masjidId, rekeningId: rek.id, jenis: "TRANSFER", status: "POSTING" },
        _sum: { total: true }
      });
      const penyesuaian = await prisma.transaksi.aggregate({
        where: { masjidId, rekeningId: rek.id, jenis: "PENYESUAIAN", status: "POSTING" },
        _sum: { total: true }
      });

      const saldo = Number(rek.saldoAwal) + 
                    Number(penerimaan?._sum?.total || 0) - 
                    Number(pengeluaran?._sum?.total || 0) + 
                    Number(transferMasuk?._sum?.total || 0) - 
                    Number(transferKeluar?._sum?.total || 0) +
                    Number(penyesuaian?._sum?.total || 0);

      totalKas += saldo;
    }));

    // 3. 5 Transaksi Terakhir (Penerimaan / Pengeluaran)
    const transaksiTerakhir = await prisma.transaksi.findMany({
      where: { 
        masjidId, 
        status: "POSTING",
        jenis: { in: ["PENERIMAAN", "PENGELUARAN"] }
      },
      orderBy: { tanggal: 'desc' },
      take: 6,
      select: {
        id: true,
        tanggal: true,
        jenis: true,
        uraian: true,
        total: true,
      }
    });

    // 4. Pengaturan Display
    let pengaturan = null;
    try {
      pengaturan = await (prisma as any).pengaturanDisplay.findUnique({
        where: { masjidId }
      });
    } catch (e) {
      console.warn("Pengaturan Display table might not be ready");
    }

    // 5. Info Jumat Terdekat
    let infoJumat = null;
    try {
      infoJumat = await (prisma as any).infoJumat.findFirst({
        where: { 
          masjidId,
          tanggal: {
            gte: new Date(new Date().setHours(0,0,0,0))
          }
        },
        orderBy: { tanggal: 'asc' }
      });
    } catch (e) {
      console.warn("Info Jumat table might not be ready");
    }

    return NextResponse.json({
      data: {
        namaMasjid: masjidInfo.nama,
        alamatMasjid: masjidInfo.alamat,
        penerimaanBulanIni,
        pengeluaranBulanIni,
        totalKas,
        transaksiTerakhir,
        pengaturan,
        infoJumat
      }
    });

  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Terjadi kesalahan server" }, { status: 500 });
  }
}
