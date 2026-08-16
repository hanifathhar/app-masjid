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
    const akunId = url.searchParams.get("akunId");

    if (!startDateStr || !endDateStr || !akunId) {
      return NextResponse.json({ error: "Tanggal dan Akun Keuangan wajib dipilih" }, { status: 400 });
    }

    const startDate = new Date(startDateStr);
    const endDate = new Date(endDateStr);
    endDate.setHours(23, 59, 59, 999);

    // Hitung Saldo Awal (total transaksi untuk akun ini sebelum startDate)
    const saldoAwalAggr = await prisma.transaksi.aggregate({
      _sum: { total: true },
      where: {
        masjidId: currentUser.masjidId,
        akunId: akunId,
        tanggal: { lt: startDate },
        status: "POSTING"
      }
    });
    
    // Asumsi penyederhanaan: Semua transaksi pada akun tsb akan menambah saldo akumulasinya
    // (Misal: Akun Beban Listrik akan terus bertambah seiring banyaknya pengeluaran listrik)
    let saldoAwal = Number(saldoAwalAggr._sum.total || 0);

    // Ambil mutasi berjalan
    const mutasi = await prisma.transaksi.findMany({
      where: {
        masjidId: currentUser.masjidId,
        akunId: akunId,
        tanggal: { gte: startDate, lte: endDate },
        status: "POSTING"
      },
      orderBy: [
        { tanggal: 'asc' },
        { id: 'asc' }
      ],
      include: {
        rekening: { select: { nama: true } },
      }
    });

    let runningSaldo = saldoAwal;
    const formattedMutasi = mutasi.map(trx => {
      const val = Number(trx.total);
      
      // Untuk Penyesuaian KOREKSI_KURANG, jika ini akun pendapatan, harusnya ngurangi
      // Tapi karena ini sistem disederhanakan, kita asumsikan semua bernilai mutasi positif
      // kecuali jika di kemudian hari kita tambahkan field debit/kredit spesifik.
      // Jika jenis transaksi adalah penyesuaian (dan koreksi kurang), mungkin bisa kita anggap negatif.
      let mutasiVal = val;
      if (trx.jenis === 'PENYESUAIAN' && trx.uraian.toLowerCase().includes('kurang')) {
        mutasiVal = -val;
      }
      
      runningSaldo += mutasiVal;

      return {
        id: trx.id,
        tanggal: trx.tanggal,
        nomor: trx.nomor,
        uraian: trx.uraian,
        rekeningLawan: trx.rekening?.nama || "-",
        jenis: trx.jenis,
        mutasi: mutasiVal,
        saldo: runningSaldo
      };
    });

    return NextResponse.json({
      data: {
        saldoAwal,
        mutasi: formattedMutasi,
        saldoAkhir: runningSaldo
      }
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Terjadi kesalahan server saat memproses Buku Besar" }, { status: 500 });
  }
}
