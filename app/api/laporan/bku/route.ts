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
    const rekeningId = url.searchParams.get("rekeningId") || null; // Jika null, berarti semua kas

    if (!startDateStr || !endDateStr) {
      return NextResponse.json({ error: "Tanggal mulai dan akhir wajib diisi" }, { status: 400 });
    }

    const startDate = new Date(startDateStr);
    const endDate = new Date(endDateStr);
    endDate.setHours(23, 59, 59, 999); // Include the whole end day

    // Tentukan filter rekening
    let rekeningFilter = {};
    if (rekeningId) {
      rekeningFilter = {
        OR: [
          { rekeningId: rekeningId },
          { rekeningTujuanId: rekeningId } // Untuk mencakup transfer masuk
        ]
      };
    }

    // Ambil saldo awal dari master data rekening
    let rekeningBaseSaldoAwal = 0;
    if (rekeningId) {
      const rek = await prisma.rekening.findUnique({ where: { id: rekeningId } });
      if (rek) rekeningBaseSaldoAwal = Number(rek.saldoAwal || 0);
    } else {
      const reks = await prisma.rekening.aggregate({
        where: { masjidId: currentUser.masjidId, status: "AKTIF" },
        _sum: { saldoAwal: true }
      });
      rekeningBaseSaldoAwal = Number(reks._sum.saldoAwal || 0);
    }

    // 1. HITUNG SALDO AWAL (Semua transaksi SEBELUM startDate)
    const prevTransactions = await prisma.transaksi.findMany({
      where: {
        masjidId: currentUser.masjidId,
        tanggal: { lt: startDate },
        ...rekeningFilter
      }
    });

    let saldoAwal = rekeningBaseSaldoAwal;
    for (const trx of prevTransactions) {
      const total = Number(trx.total);
      if (trx.jenis === "PENERIMAAN") {
        saldoAwal += total;
      } else if (trx.jenis === "PENGELUARAN") {
        saldoAwal -= total;
      } else if (trx.jenis === "PENYESUAIAN") {
        saldoAwal += total; // Total sudah bernilai minus/plus sesuai input form
      } else if (trx.jenis === "TRANSFER") {
        if (!rekeningId) {
          // Jika laporan konsolidasi (Semua Kas), transfer internal tidak mengubah total saldo global
          saldoAwal += 0; 
        } else {
          // Jika laporan spesifik per rekening
          if (trx.rekeningId === rekeningId) {
            saldoAwal -= total; // Uang keluar dari kas ini
          }
          if (trx.rekeningTujuanId === rekeningId) {
            saldoAwal += total; // Uang masuk ke kas ini
          }
        }
      }
    }

    // 2. AMBIL TRANSAKSI DALAM PERIODE TERPILIH (Mutasi)
    const mutasi = await prisma.transaksi.findMany({
      where: {
        masjidId: currentUser.masjidId,
        tanggal: { gte: startDate, lte: endDate },
        ...rekeningFilter
      },
      orderBy: [
        { tanggal: 'asc' },
        { id: 'asc' } // tie-breaker
      ],
      include: {
        rekening: { select: { nama: true } },
        rekeningTujuan: { select: { nama: true } },
      }
    });

    // Petakan ke format Debit, Kredit, Saldo
    let currentSaldo = saldoAwal;
    let totalDebit = 0;
    let totalKredit = 0;

    const formattedMutasi = mutasi.map((trx) => {
      let debit = 0;
      let kredit = 0;
      const total = Number(trx.total);
      
      let uraian = trx.uraian;

      if (trx.jenis === "PENERIMAAN") {
        debit = total;
      } else if (trx.jenis === "PENGELUARAN") {
        kredit = total;
      } else if (trx.jenis === "PENYESUAIAN") {
        if (total >= 0) debit = total;
        else kredit = Math.abs(total);
        uraian = `[Penyesuaian] ${uraian}`;
      } else if (trx.jenis === "TRANSFER") {
        if (!rekeningId) {
          // Laporan konsolidasi, catat sebagai mutasi silang (bisa dimunculkan atau disembunyikan, biasanya cukup uraian)
          // Dalam global, tidak ada debit kredit bersih, tapi agar terlihat historinya, kita tampilkan saja
          uraian = `[Transfer] ${trx.rekening?.nama || '-'} -> ${trx.rekeningTujuan?.nama || '-'}: ${uraian}`;
          // Secara global tidak menambah/mengurang saldo akhir
        } else {
          if (trx.rekeningId === rekeningId) {
            kredit = total; // Uang Keluar
            uraian = `[Transfer Keluar ke ${trx.rekeningTujuan?.nama || '?'}] ${uraian}`;
          }
          if (trx.rekeningTujuanId === rekeningId) {
            debit = total; // Uang Masuk
            uraian = `[Transfer Masuk dari ${trx.rekening?.nama || '?'}] ${uraian}`;
          }
        }
      }

      currentSaldo = currentSaldo + debit - kredit;
      totalDebit += debit;
      totalKredit += kredit;

      return {
        id: trx.id,
        tanggal: trx.tanggal,
        nomor: trx.nomor,
        uraian,
        debit,
        kredit,
        saldo: currentSaldo,
        jenis: trx.jenis
      };
    });

    return NextResponse.json({
      data: {
        saldoAwal,
        mutasi: formattedMutasi,
        totalDebit,
        totalKredit,
        saldoAkhir: currentSaldo
      }
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Terjadi kesalahan server saat memproses laporan BKU" }, { status: 500 });
  }
}
