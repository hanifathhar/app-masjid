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
    const kegiatan = await prisma.kegiatan.findMany({
      where: { masjidId: currentUser.masjidId },
      orderBy: { createdAt: 'desc' }
    });
    return NextResponse.json({ data: kegiatan });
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
      kode, nama, kategori, tanggalMulai, tanggalSelesai, 
      keterangan, lokasi, penanggungJawab, status 
    } = body;

    if (!nama || !kategori) {
      return NextResponse.json({ error: "Nama dan kategori wajib diisi" }, { status: 400 });
    }

    let finalKode = kode;
    if (!finalKode || finalKode === "AUTO") {
      const count = await prisma.kegiatan.count({ where: { masjidId: currentUser.masjidId } });
      let counter = count + 1;
      let isExists = true;
      while (isExists) {
        finalKode = `KGT-${String(counter).padStart(3, '0')}`;
        const existing = await prisma.kegiatan.findFirst({ where: { kode: finalKode, masjidId: currentUser.masjidId } });
        if (existing) {
          counter++;
        } else {
          isExists = false;
        }
      }
    } else {
      const existing = await prisma.kegiatan.findFirst({
        where: { kode: finalKode, masjidId: currentUser.masjidId }
      });
      if (existing) {
        return NextResponse.json({ error: "Kode kegiatan sudah digunakan" }, { status: 400 });
      }
    }

    const newKegiatan = await prisma.kegiatan.create({
      data: {
        kode: finalKode,
        nama,
        kategori,
        tanggalMulai: tanggalMulai ? new Date(tanggalMulai) : null,
        tanggalSelesai: tanggalSelesai ? new Date(tanggalSelesai) : null,
        keterangan: keterangan || null,
        lokasi: lokasi || null,
        penanggungJawab: penanggungJawab || null,
        status: status || "RENCANA",
        masjidId: currentUser.masjidId
      }
    });

    return NextResponse.json({ message: "Kegiatan berhasil dibuat", data: newKegiatan }, { status: 201 });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Terjadi kesalahan server" }, { status: 500 });
  }
}
