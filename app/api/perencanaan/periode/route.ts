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
    const periode = await prisma.periodeAnggaran.findMany({
      where: { masjidId: currentUser.masjidId },
      orderBy: { tahun: 'desc' }
    });
    return NextResponse.json({ data: periode });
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
      tahun, nama, tanggalMulai, tanggalSelesai, aktif 
    } = body;

    if (!tahun || !tanggalMulai || !tanggalSelesai) {
      return NextResponse.json({ error: "Tahun, tanggal mulai, dan tanggal selesai wajib diisi" }, { status: 400 });
    }

    const existing = await prisma.periodeAnggaran.findFirst({
      where: { tahun: parseInt(tahun), masjidId: currentUser.masjidId }
    });

    if (existing) {
      return NextResponse.json({ error: "Tahun anggaran sudah ada" }, { status: 400 });
    }

    // Jika set aktif = true, maka nonaktifkan yang lain
    if (aktif) {
      await prisma.periodeAnggaran.updateMany({
        where: { masjidId: currentUser.masjidId },
        data: { aktif: false }
      });
    }

    const newPeriode = await prisma.periodeAnggaran.create({
      data: {
        tahun: parseInt(tahun),
        nama: nama || `Tahun Buku ${tahun}`,
        tanggalMulai: new Date(tanggalMulai),
        tanggalSelesai: new Date(tanggalSelesai),
        aktif: aktif || false,
        masjidId: currentUser.masjidId
      }
    });

    return NextResponse.json({ message: "Periode anggaran berhasil dibuat", data: newPeriode }, { status: 201 });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Terjadi kesalahan server" }, { status: 500 });
  }
}
