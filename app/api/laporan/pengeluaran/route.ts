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
    const url = new URL(req.url);
    const startDateStr = url.searchParams.get("startDate");
    const endDateStr = url.searchParams.get("endDate");
    const rekeningId = url.searchParams.get("rekeningId") || null;
    const kegiatanId = url.searchParams.get("kegiatanId") || null;

    if (!startDateStr || !endDateStr) {
      return NextResponse.json({ error: "Tanggal mulai dan akhir wajib diisi" }, { status: 400 });
    }

    const startDate = new Date(startDateStr);
    const endDate = new Date(endDateStr);
    endDate.setHours(23, 59, 59, 999);

    let whereClause: any = {
      masjidId: currentUser.masjidId,
      jenis: "PENGELUARAN",
      tanggal: { gte: startDate, lte: endDate },
    };

    if (rekeningId) {
      whereClause.rekeningId = rekeningId;
    }
    
    if (kegiatanId) {
      whereClause.kegiatanId = kegiatanId;
    }

    const pengeluaran = await prisma.transaksi.findMany({
      where: whereClause,
      orderBy: [
        { tanggal: 'asc' },
        { id: 'asc' }
      ],
      include: {
        rekening: { select: { nama: true } },
        kegiatan: { select: { nama: true } },
        donatur: { select: { nama: true } },
      }
    });

    let total = 0;
    const formattedData = pengeluaran.map(trx => {
      const val = Number(trx.total);
      total += val;
      return {
        id: trx.id,
        tanggal: trx.tanggal,
        nomor: trx.nomor,
        uraian: trx.uraian,
        total: val,
        rekening: trx.rekening?.nama || "-",
        kegiatan: trx.kegiatan?.nama || "-",
        penerima: trx.donatur?.nama || "-", // Untuk pengeluaran, 'donatur' bisa disamarkan jadi penerima/vendor
      };
    });

    return NextResponse.json({
      data: {
        rincian: formattedData,
        totalSeluruhnya: total
      }
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Terjadi kesalahan server saat memproses laporan Pengeluaran" }, { status: 500 });
  }
}
