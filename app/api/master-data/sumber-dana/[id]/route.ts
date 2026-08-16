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
    const { kode, nama, jenis, keterangan, status } = body;

    const existing = await prisma.sumberDana.findUnique({ where: { id } });
    if (!existing || existing.masjidId !== currentUser.masjidId) {
      return NextResponse.json({ error: "Sumber dana tidak ditemukan" }, { status: 404 });
    }

    if (kode && kode !== existing.kode) {
      const codeTaken = await prisma.sumberDana.findFirst({
        where: { kode, masjidId: currentUser.masjidId }
      });
      if (codeTaken) {
        return NextResponse.json({ error: "Kode sumber dana sudah digunakan" }, { status: 400 });
      }
    }

    const updatedSumberDana = await prisma.sumberDana.update({
      where: { id },
      data: {
        kode,
        nama,
        jenis,
        keterangan: keterangan || null,
        status
      }
    });

    return NextResponse.json({ message: "Sumber dana berhasil diperbarui", data: updatedSumberDana });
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

    const existing = await prisma.sumberDana.findUnique({ where: { id } });
    
    if (!existing || existing.masjidId !== currentUser.masjidId) {
      return NextResponse.json({ error: "Sumber dana tidak ditemukan" }, { status: 404 });
    }

    // Check if it's used in Transaksi
    const usedInTransaksi = await prisma.transaksi.findFirst({ where: { sumberDanaId: id }});
    
    if (usedInTransaksi) {
      return NextResponse.json({ error: "Tidak dapat menghapus sumber dana karena sudah digunakan dalam transaksi" }, { status: 400 });
    }

    await prisma.sumberDana.delete({
      where: { id }
    });

    return NextResponse.json({ message: "Sumber dana berhasil dihapus" });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Terjadi kesalahan server" }, { status: 500 });
  }
}
