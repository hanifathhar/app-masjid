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
    const { kode, nama, jenis, tanggalPerolehan, nilaiPerolehan, lokasi, kondisi, keterangan } = body;

    if (!kode || !nama || !jenis) {
      return NextResponse.json({ error: "Kode, Nama, dan Kategori/Jenis Aset wajib diisi" }, { status: 400 });
    }

    const existing = await prisma.aset.findUnique({ where: { id } });
    if (!existing || existing.masjidId !== currentUser.masjidId) {
      return NextResponse.json({ error: "Data aset tidak ditemukan" }, { status: 404 });
    }

    // Cek duplikasi kode jika kode diubah
    if (kode !== existing.kode) {
      const duplicate = await prisma.aset.findUnique({
        where: {
          masjidId_kode: {
            masjidId: currentUser.masjidId,
            kode
          }
        }
      });
      if (duplicate) {
        return NextResponse.json({ error: "Kode Aset sudah digunakan oleh aset lain" }, { status: 400 });
      }
    }

    const updatedAset = await prisma.aset.update({
      where: { id },
      data: {
        kode,
        nama,
        jenis,
        tanggalPerolehan: tanggalPerolehan ? new Date(tanggalPerolehan) : null,
        nilaiPerolehan: parseFloat(nilaiPerolehan || "0"),
        lokasi: lokasi || null,
        kondisi: kondisi || "BAIK",
        keterangan: keterangan || null,
      }
    });

    return NextResponse.json({ message: "Aset berhasil diperbarui", data: updatedAset });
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

    const existing = await prisma.aset.findUnique({ where: { id } });
    
    if (!existing || existing.masjidId !== currentUser.masjidId) {
      return NextResponse.json({ error: "Aset tidak ditemukan" }, { status: 404 });
    }

    await prisma.aset.delete({
      where: { id }
    });

    return NextResponse.json({ message: "Aset berhasil dihapus" });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Terjadi kesalahan server" }, { status: 500 });
  }
}
