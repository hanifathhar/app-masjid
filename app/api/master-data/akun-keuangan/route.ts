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
    const akun = await prisma.akun.findMany({
      where: { masjidId: currentUser.masjidId },
      include: {
        parent: {
          select: { nama: true, kode: true }
        }
      },
      orderBy: { kode: 'asc' }
    });
    return NextResponse.json({ data: akun });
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
    const { kode, nama, jenis, parentId, saldoNormal, status } = body;

    if (!kode || !nama || !jenis) {
      return NextResponse.json({ error: "Kode, nama, dan jenis akun wajib diisi" }, { status: 400 });
    }

    const existing = await prisma.akun.findFirst({
      where: { kode, masjidId: currentUser.masjidId }
    });

    if (existing) {
      return NextResponse.json({ error: "Kode akun sudah digunakan" }, { status: 400 });
    }

    const newAkun = await prisma.akun.create({
      data: {
        kode,
        nama,
        jenis,
        parentId: parentId || null,
        saldoNormal: saldoNormal || null,
        status: status || "AKTIF",
        masjidId: currentUser.masjidId
      }
    });

    return NextResponse.json({ message: "Akun berhasil dibuat", data: newAkun }, { status: 201 });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Terjadi kesalahan server" }, { status: 500 });
  }
}
