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

    const targetAkun = await prisma.akun.findUnique({ where: { id: akunId }});
    if (!targetAkun) {
      return NextResponse.json({ error: "Akun tidak ditemukan" }, { status: 404 });
    }

    let isDebitNormal = targetAkun.saldoNormal === "DEBIT" || targetAkun.saldoNormal === "DEBET";
    if (!targetAkun.saldoNormal) {
      isDebitNormal = targetAkun.jenis === "ASET" || targetAkun.jenis === "BELANJA";
    }

    // Hitung Saldo Awal (total transaksi untuk akun ini sebelum startDate)
    const saldoAwalAggr = await prisma.detailTransaksi.aggregate({
      _sum: { debit: true, kredit: true },
      where: {
        akunId: akunId,
        transaksi: {
          masjidId: currentUser.masjidId,
          tanggal: { lt: startDate },
          status: "POSTING"
        }
      }
    });
    
    // Ambil saldo awal dari tabel Rekening yang nyangkut ke Akun ini (bila ada, misal Kas)
    const rekeningAggr = await prisma.rekening.aggregate({
      _sum: { saldoAwal: true },
      where: {
        masjidId: currentUser.masjidId,
        akunId: akunId
      }
    });
    let rekeningSaldoAwal = Number(rekeningAggr._sum.saldoAwal || 0);

    let totalDebitAwal = Number(saldoAwalAggr._sum.debit || 0);
    let totalKreditAwal = Number(saldoAwalAggr._sum.kredit || 0);
    
    let saldoAwalTrans = isDebitNormal ? (totalDebitAwal - totalKreditAwal) : (totalKreditAwal - totalDebitAwal);
    let saldoAwal = rekeningSaldoAwal + saldoAwalTrans;

    // Ambil mutasi berjalan
    const mutasi = await prisma.detailTransaksi.findMany({
      where: {
        akunId: akunId,
        transaksi: {
          masjidId: currentUser.masjidId,
          tanggal: { gte: startDate, lte: endDate },
          status: "POSTING"
        }
      },
      include: {
        transaksi: {
          include: {
            rekening: { select: { nama: true } },
            rekeningTujuan: { select: { nama: true } }
          }
        }
      },
      orderBy: [
        { transaksi: { tanggal: 'asc' } },
        { id: 'asc' }
      ]
    });

    let runningSaldo = saldoAwal;
    const formattedMutasi = mutasi.map(detail => {
      const trx = detail.transaksi;
      const debit = Number(detail.debit);
      const kredit = Number(detail.kredit);
      
      let mutasiVal = isDebitNormal ? (debit - kredit) : (kredit - debit);
      runningSaldo += mutasiVal;

      let rekeningLawan = "-";
      if (trx.jenis === "PENERIMAAN" || trx.jenis === "PENGELUARAN" || trx.jenis === "PENYESUAIAN") {
        rekeningLawan = trx.rekening?.nama || "-";
      } else if (trx.jenis === "TRANSFER") {
        // Untuk transfer, lawan kas tergantung dari mana detail ini berasal
        rekeningLawan = `${trx.rekening?.nama || '-'} -> ${trx.rekeningTujuan?.nama || '-'}`;
      }

      return {
        id: detail.id,
        tanggal: trx.tanggal,
        nomor: trx.nomor,
        uraian: detail.uraian,
        rekeningLawan: rekeningLawan,
        jenis: trx.jenis,
        debit: debit,
        kredit: kredit,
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
