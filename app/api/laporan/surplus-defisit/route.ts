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
    const url = new URL(req.url);
    const month = url.searchParams.get("month") || (new Date().getMonth() + 1).toString();
    const year = url.searchParams.get("year") || new Date().getFullYear().toString();

    const startDate = new Date(parseInt(year), parseInt(month) - 1, 1);
    const endDate = new Date(parseInt(year), parseInt(month), 0, 23, 59, 59, 999);

    const dateFilter = {
      gte: startDate,
      lte: endDate,
    };

    const masjidInfo = await prisma.masjid.findUnique({
      where: { id: masjidId },
      select: { nama: true }
    });

    // 1. PENDAPATAN (PENERIMAAN)
    const penerimaan = await prisma.transaksi.findMany({
      where: {
        masjidId,
        jenis: "PENERIMAAN",
        status: "POSTING",
        tanggal: dateFilter
      },
      include: {
        akun: true,
        sumberDana: true
      }
    });

    const pendapatanMap: Record<string, number> = {};
    penerimaan.forEach(t => {
      const namaAkun = t.akun?.nama || t.sumberDana?.nama || "Pendapatan Lain-lain";
      if (!pendapatanMap[namaAkun]) pendapatanMap[namaAkun] = 0;
      pendapatanMap[namaAkun] += Number(t.total);
    });

    const listPendapatan = Object.keys(pendapatanMap).map(nama => ({
      nama,
      saldo: pendapatanMap[nama]
    })).sort((a, b) => b.saldo - a.saldo);

    const totalPendapatan = listPendapatan.reduce((sum, item) => sum + item.saldo, 0);

    // 2. BEBAN (PENGELUARAN)
    const pengeluaran = await prisma.transaksi.findMany({
      where: {
        masjidId,
        jenis: "PENGELUARAN",
        status: "POSTING",
        tanggal: dateFilter
      },
      include: {
        akun: true,
        kegiatan: true
      }
    });

    const bebanMap: Record<string, number> = {};
    pengeluaran.forEach(t => {
      const namaAkun = t.akun?.nama || t.kegiatan?.nama || "Biaya Lain-lain";
      if (!bebanMap[namaAkun]) bebanMap[namaAkun] = 0;
      bebanMap[namaAkun] += Number(t.total);
    });

    const listBeban = Object.keys(bebanMap).map(nama => ({
      nama,
      saldo: bebanMap[nama]
    })).sort((a, b) => b.saldo - a.saldo);

    const totalBeban = listBeban.reduce((sum, item) => sum + item.saldo, 0);

    // 3. SURPLUS / DEFISIT
    const surplusDefisit = totalPendapatan - totalBeban;

    return NextResponse.json({
      data: {
        namaMasjid: masjidInfo?.nama || "Masjid",
        periode: {
          bulan: parseInt(month),
          tahun: parseInt(year)
        },
        pendapatan: listPendapatan,
        totalPendapatan,
        beban: listBeban,
        totalBeban,
        surplusDefisit,
        isSurplus: surplusDefisit >= 0
      }
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Terjadi kesalahan server" }, { status: 500 });
  }
}
