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
      kode, nama, kategori, tanggalMulai, tanggalSelesai, 
      keterangan, lokasi, penanggungJawab, status 
    } = body;

    const existing = await prisma.kegiatan.findUnique({ where: { id } });
    if (!existing || existing.masjidId !== currentUser.masjidId) {
      return NextResponse.json({ error: "Kegiatan tidak ditemukan" }, { status: 404 });
    }

    if (kode && kode !== existing.kode) {
      const codeTaken = await prisma.kegiatan.findFirst({
        where: { kode, masjidId: currentUser.masjidId }
      });
      if (codeTaken) {
        return NextResponse.json({ error: "Kode kegiatan sudah digunakan" }, { status: 400 });
      }
    }

    const updatedKegiatan = await prisma.kegiatan.update({
      where: { id },
      data: {
        kode,
        nama,
        kategori,
        tanggalMulai: tanggalMulai ? new Date(tanggalMulai) : null,
        tanggalSelesai: tanggalSelesai ? new Date(tanggalSelesai) : null,
        keterangan: keterangan || null,
        lokasi: lokasi || null,
        penanggungJawab: penanggungJawab || null,
        status
      }
    });

    return NextResponse.json({ message: "Kegiatan berhasil diperbarui", data: updatedKegiatan });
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

    const existing = await prisma.kegiatan.findUnique({ where: { id } });
    
    if (!existing || existing.masjidId !== currentUser.masjidId) {
      return NextResponse.json({ error: "Kegiatan tidak ditemukan" }, { status: 404 });
    }

    // Check if it's used in Transaksi or Anggaran
    const usedInTransaksi = await prisma.transaksi.findFirst({ where: { kegiatanId: id }});
    const usedInAnggaran = await prisma.anggaran.findFirst({ where: { kegiatanId: id }});
    
    if (usedInTransaksi || usedInAnggaran) {
      return NextResponse.json({ error: "Tidak dapat menghapus kegiatan karena sudah memiliki riwayat anggaran atau transaksi" }, { status: 400 });
    }

    await prisma.kegiatan.delete({
      where: { id }
    });

    return NextResponse.json({ message: "Kegiatan berhasil dihapus" });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Terjadi kesalahan server" }, { status: 500 });
  }
}
