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

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const currentUser = authenticate(req);
  if (!currentUser) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const resolvedParams = await params;
    const { id } = resolvedParams;
    const body = await req.json();
    const { 
      kode, nama, kategori, noHp, email, alamat, status 
    } = body;

    const existing = await prisma.donatur.findUnique({ where: { id } });
    if (!existing || existing.masjidId !== currentUser.masjidId) {
      return NextResponse.json({ error: "Donatur tidak ditemukan" }, { status: 404 });
    }

    if (kode && kode !== existing.kode) {
      const codeTaken = await prisma.donatur.findFirst({
        where: { kode, masjidId: currentUser.masjidId }
      });
      if (codeTaken) {
        return NextResponse.json({ error: "Kode donatur sudah digunakan" }, { status: 400 });
      }
    }

    const updatedDonatur = await prisma.donatur.update({
      where: { id },
      data: {
        kode,
        nama,
        kategori,
        noHp: noHp || null,
        email: email || null,
        alamat: alamat || null,
        status
      }
    });

    return NextResponse.json({ message: "Donatur berhasil diperbarui", data: updatedDonatur });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Terjadi kesalahan server" }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const currentUser = authenticate(req);
  if (!currentUser) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const resolvedParams = await params;
    const { id } = resolvedParams;

    const existing = await prisma.donatur.findUnique({ where: { id } });
    
    if (!existing || existing.masjidId !== currentUser.masjidId) {
      return NextResponse.json({ error: "Donatur tidak ditemukan" }, { status: 404 });
    }

    // Check if it's used in Transaksi
    const usedInTransaksi = await prisma.transaksi.findFirst({ where: { donaturId: id }});
    
    if (usedInTransaksi) {
      return NextResponse.json({ error: "Tidak dapat menghapus donatur karena sudah tercatat dalam histori transaksi" }, { status: 400 });
    }

    await prisma.donatur.delete({
      where: { id }
    });

    return NextResponse.json({ message: "Donatur berhasil dihapus" });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Terjadi kesalahan server" }, { status: 500 });
  }
}
