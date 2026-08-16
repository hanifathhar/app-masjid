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
    const startDate = url.searchParams.get("startDate");
    const endDate = url.searchParams.get("endDate");

    let whereClause: any = { 
      masjidId: currentUser.masjidId,
      jenis: "PENYESUAIAN"
    };

    if (startDate && endDate) {
      whereClause.tanggal = {
        gte: new Date(startDate),
        lte: new Date(endDate)
      };
    }

    const transaksi = await prisma.transaksi.findMany({
      where: whereClause,
      include: {
        rekening: { select: { nama: true, kode: true } },
        pengguna: { select: { nama: true } },
        akun: { select: { nama: true } },
      },
      orderBy: { tanggal: 'desc' }
    });
    return NextResponse.json({ data: transaksi });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Terjadi kesalahan server" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const currentUser = authenticate(req);
  if (!currentUser) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const { 
      tanggal, rekeningId, jenisPenyesuaian, akunId,
      uraian, total, catatan 
    } = body;

    // jenisPenyesuaian = "PLUS" atau "MINUS"

    if (!tanggal || !rekeningId || !akunId || !uraian || total === undefined) {
      return NextResponse.json({ error: "Tanggal, Rekening, Akun Keuangan, Uraian, dan Total wajib diisi" }, { status: 400 });
    }

    const rekening = await prisma.rekening.findUnique({ where: { id: rekeningId } });
    if (!rekening || !rekening.akunId) {
      return NextResponse.json({ error: "Rekening kas belum terhubung dengan Akun Keuangan (COA). Silakan atur di Master Data > Rekening." }, { status: 400 });
    }

    // Dapatkan Periode Anggaran yang Aktif
    const periodeAktif = await prisma.periodeAnggaran.findFirst({
      where: { masjidId: currentUser.masjidId, aktif: true }
    });

    if (!periodeAktif) {
      return NextResponse.json({ error: "Tidak ada Tahun Buku yang aktif. Silakan buka menu Perencanaan > Periode Anggaran." }, { status: 400 });
    }

    // Generate Nomor Transaksi: JP-YYMM-XXX (Jurnal Penyesuaian)
    const dateObj = new Date(tanggal);
    const yy = String(dateObj.getFullYear()).slice(2);
    const mm = String(dateObj.getMonth() + 1).padStart(2, '0');
    const prefix = `JP-${yy}${mm}-`;
    
    const lastTransaksi = await prisma.transaksi.findFirst({
      where: { 
        masjidId: currentUser.masjidId, 
        nomor: { startsWith: prefix } 
      },
      orderBy: { nomor: 'desc' }
    });

    let urut = 1;
    if (lastTransaksi) {
      const lastUrut = parseInt(lastTransaksi.nomor.split('-')[2]);
      if (!isNaN(lastUrut)) urut = lastUrut + 1;
    }
    const nomor = `${prefix}${String(urut).padStart(3, '0')}`;

    let parsedTotal = parseFloat(total);
    if (jenisPenyesuaian === "MINUS") {
      parsedTotal = -Math.abs(parsedTotal); // Pastikan negatif
    } else {
      parsedTotal = Math.abs(parsedTotal); // Pastikan positif
    }

    const newTransaksi = await prisma.transaksi.create({
      data: {
        nomor,
        tanggal: new Date(tanggal),
        jenis: "PENYESUAIAN",
        metode: jenisPenyesuaian || "PENYESUAIAN", // Simpan metode sebagai penanda plus/minus
        uraian,
        total: parsedTotal,
        catatan: catatan || null,
        status: "POSTING",
        
        masjidId: currentUser.masjidId,
        periodeId: periodeAktif.id,
        penggunaId: currentUser.id,
        rekeningId,
        akunId,
        detail: {
          create: [
            {
              akunId: jenisPenyesuaian === "PLUS" ? rekening.akunId : akunId, // Debit
              uraian,
              debit: Math.abs(parsedTotal),
              kredit: 0
            },
            {
              akunId: jenisPenyesuaian === "PLUS" ? akunId : rekening.akunId, // Kredit
              uraian,
              debit: 0,
              kredit: Math.abs(parsedTotal)
            }
          ]
        }
      }
    });

    return NextResponse.json({ message: "Penyesuaian kas berhasil disimpan", data: newTransaksi }, { status: 201 });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Terjadi kesalahan server" }, { status: 500 });
  }
}
