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
    const rekening = await prisma.rekening.findMany({
      where: { masjidId: currentUser.masjidId },
      orderBy: { kode: 'asc' }
    });
    return NextResponse.json({ data: rekening });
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
    const { kode, nama, jenis, nomorRekening, namaBank, saldoAwal, akunId, status } = body;

    if (!nama || !jenis) {
      return NextResponse.json({ error: "Nama dan jenis wajib diisi" }, { status: 400 });
    }

    let finalKode = kode;
    if (!finalKode || finalKode === "AUTO") {
      const count = await prisma.rekening.count({ where: { masjidId: currentUser.masjidId } });
      let counter = count + 1;
      let isExists = true;
      while (isExists) {
        finalKode = `REK-${String(counter).padStart(3, '0')}`;
        const existing = await prisma.rekening.findFirst({ where: { kode: finalKode, masjidId: currentUser.masjidId } });
        if (existing) {
          counter++;
        } else {
          isExists = false;
        }
      }
    } else {
      const existing = await prisma.rekening.findFirst({
        where: { kode: finalKode, masjidId: currentUser.masjidId }
      });
      if (existing) {
        return NextResponse.json({ error: "Kode rekening sudah digunakan" }, { status: 400 });
      }
    }

    const newRekening = await prisma.rekening.create({
      data: {
        kode: finalKode,
        nama,
        jenis,
        nomorRekening: nomorRekening || null,
        namaBank: namaBank || null,
        saldoAwal: saldoAwal || 0,
        akunId: akunId || null,
        status: status || "AKTIF",
        masjidId: currentUser.masjidId
      }
    });

    return NextResponse.json({ message: "Rekening berhasil dibuat", data: newRekening }, { status: 201 });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Terjadi kesalahan server" }, { status: 500 });
  }
}
