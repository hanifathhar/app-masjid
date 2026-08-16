import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import jwt from "jsonwebtoken";

const prisma = new PrismaClient();
const JWT_SECRET = process.env.JWT_SECRET || "rahasia-super-aman";

const authenticate = (req: Request) => {
  const token = req.headers.get("cookie")?.split("token=")[1]?.split(";")[0];
  if (!token) return null;
  try {
    return jwt.verify(token, JWT_SECRET) as any;
  } catch {
    return null;
  }
};

export async function GET(req: Request) {
  const currentUser = authenticate(req);
  if (!currentUser) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const masjidId = currentUser.masjidId;

    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth(); // 0-indexed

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

    // 2. Total Kas Masjid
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

    // 3. Tren 6 Bulan Terakhir
    const trendList = [];
    const BULAN_NAMES = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Ags", "Sep", "Okt", "Nov", "Des"];

    for (let i = 5; i >= 0; i--) {
      const d = new Date(currentYear, currentMonth - i, 1);
      const m = d.getMonth();
      const y = d.getFullYear();

      const start = new Date(y, m, 1);
      const end = new Date(y, m + 1, 0, 23, 59, 59, 999);

      const dFilter = { gte: start, lte: end };

      const penerimaanAggr = await prisma.transaksi.aggregate({
        where: { masjidId, jenis: "PENERIMAAN", status: "POSTING", tanggal: dFilter },
        _sum: { total: true }
      });
      const pengeluaranAggr = await prisma.transaksi.aggregate({
        where: { masjidId, jenis: "PENGELUARAN", status: "POSTING", tanggal: dFilter },
        _sum: { total: true }
      });

      trendList.push({
        nama: `${BULAN_NAMES[m]} ${y.toString().slice(2)}`,
        penerimaan: Number(penerimaanAggr._sum.total || 0),
        pengeluaran: Number(pengeluaranAggr._sum.total || 0)
      });
    }

    return NextResponse.json({
      data: {
        penerimaanBulanIni,
        pengeluaranBulanIni,
        totalKas,
        surplusDefisitBulanIni: penerimaanBulanIni - pengeluaranBulanIni,
        trend: trendList
      }
    });

  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Terjadi kesalahan server" }, { status: 500 });
  }
}
