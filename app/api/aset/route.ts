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
    const aset = await prisma.aset.findMany({
      where: {
        masjidId: currentUser.masjidId,
        status: "AKTIF"
      },
      orderBy: { createdAt: "desc" }
    });
    return NextResponse.json({ data: aset });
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
    const { kode, nama, jenis, tanggalPerolehan, nilaiPerolehan, lokasi, kondisi, keterangan } = body;

    if (!nama || !jenis) {
      return NextResponse.json({ error: "Nama dan Kategori/Jenis Aset wajib diisi" }, { status: 400 });
    }

    let finalKode = kode;
    if (!finalKode) {
      // Auto-generate AST-001
      const lastAset = await prisma.aset.findFirst({
        where: { masjidId: currentUser.masjidId, kode: { startsWith: 'AST-' } },
        orderBy: { createdAt: 'desc' }
      });
      let nextNum = 1;
      if (lastAset) {
        const match = lastAset.kode.match(/AST-(\d+)/);
        if (match) {
          nextNum = parseInt(match[1], 10) + 1;
        }
      }
      finalKode = `AST-${String(nextNum).padStart(3, '0')}`;
    }

    // Cek duplikasi kode
    const existing = await prisma.aset.findUnique({
      where: {
        masjidId_kode: {
          masjidId: currentUser.masjidId,
          kode: finalKode
        }
      }
    });

    if (existing) {
      return NextResponse.json({ error: "Kode Aset sudah digunakan" }, { status: 400 });
    }

    const newAset = await prisma.aset.create({
      data: {
        masjidId: currentUser.masjidId,
        kode: finalKode,
        nama,
        jenis,
        tanggalPerolehan: tanggalPerolehan ? new Date(tanggalPerolehan) : null,
        nilaiPerolehan: parseFloat(nilaiPerolehan || "0"),
        lokasi: lokasi || null,
        kondisi: kondisi || "BAIK",
        keterangan: keterangan || null,
        status: "AKTIF"
      }
    });

    return NextResponse.json({ message: "Aset berhasil ditambahkan", data: newAset });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Terjadi kesalahan server" }, { status: 500 });
  }
}
