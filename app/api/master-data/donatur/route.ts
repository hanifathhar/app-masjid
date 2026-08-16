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
    const donatur = await prisma.donatur.findMany({
      where: { masjidId: currentUser.masjidId },
      orderBy: { nama: 'asc' }
    });
    return NextResponse.json({ data: donatur });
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
      kode, nama, kategori, noHp, email, alamat, status 
    } = body;

    if (!nama) {
      return NextResponse.json({ error: "Nama wajib diisi" }, { status: 400 });
    }

    let finalKode = kode;
    if (!finalKode || finalKode === "AUTO") {
      const count = await prisma.donatur.count({ where: { masjidId: currentUser.masjidId } });
      let counter = count + 1;
      let isExists = true;
      while (isExists) {
        finalKode = `DNR-${String(counter).padStart(3, '0')}`;
        const existing = await prisma.donatur.findFirst({ where: { kode: finalKode, masjidId: currentUser.masjidId } });
        if (existing) {
          counter++;
        } else {
          isExists = false;
        }
      }
    } else {
      const existing = await prisma.donatur.findFirst({
        where: { kode: finalKode, masjidId: currentUser.masjidId }
      });
      if (existing) {
        return NextResponse.json({ error: "Kode donatur sudah digunakan" }, { status: 400 });
      }
    }

    const newDonatur = await prisma.donatur.create({
      data: {
        kode: finalKode,
        nama,
        kategori: kategori || "UMUM",
        noHp: noHp || null,
        email: email || null,
        alamat: alamat || null,
        status: status || "AKTIF",
        masjidId: currentUser.masjidId
      }
    });

    return NextResponse.json({ message: "Donatur berhasil dibuat", data: newDonatur }, { status: 201 });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Terjadi kesalahan server" }, { status: 500 });
  }
}
