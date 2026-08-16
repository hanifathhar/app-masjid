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

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const currentUser = authenticate(req);
  if (!currentUser) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const resolvedParams = await params;
    const { id } = resolvedParams;

    const existing = await prisma.transaksi.findUnique({ 
      where: { id },
      include: { periode: true }
    });
    
    if (!existing || existing.masjidId !== currentUser.masjidId) {
      return NextResponse.json({ error: "Transaksi tidak ditemukan" }, { status: 404 });
    }

    // Hanya bisa hapus jika periode anggarannya masih aktif
    if (!existing.periode.aktif) {
      return NextResponse.json({ error: "Tidak dapat menghapus transaksi di tahun buku yang sudah ditutup" }, { status: 400 });
    }

    await prisma.transaksi.delete({
      where: { id }
    });

    return NextResponse.json({ message: "Transaksi berhasil dihapus" });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Terjadi kesalahan server" }, { status: 500 });
  }
}

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const currentUser = authenticate(req);
  if (!currentUser) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const resolvedParams = await params;
    const { id } = resolvedParams;
    const body = await req.json();
    const { 
      tanggal, rekeningId, sumberDanaId, kegiatanId, donaturId, akunId,
      metode, uraian, total, catatan 
    } = body;

    if (!tanggal || !rekeningId || !akunId || !uraian || !total) {
      return NextResponse.json({ error: "Tanggal, Rekening, Akun Keuangan, Uraian, dan Total wajib diisi" }, { status: 400 });
    }

    const existing = await prisma.transaksi.findUnique({ 
      where: { id },
      include: { periode: true }
    });
    
    if (!existing || existing.masjidId !== currentUser.masjidId) {
      return NextResponse.json({ error: "Transaksi tidak ditemukan" }, { status: 404 });
    }

    if (!existing.periode.aktif) {
      return NextResponse.json({ error: "Tidak dapat mengedit transaksi di tahun buku yang sudah ditutup" }, { status: 400 });
    }

    const updatedTransaksi = await prisma.transaksi.update({
      where: { id },
      data: {
        tanggal: new Date(tanggal),
        metode: metode || "TUNAI",
        uraian,
        total: parseFloat(total),
        catatan: catatan || null,
        rekeningId,
        sumberDanaId: sumberDanaId || null,
        kegiatanId: kegiatanId || null,
        donaturId: donaturId || null,
        akunId,
      }
    });

    return NextResponse.json({ message: "Transaksi berhasil diperbarui", data: updatedTransaksi });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Terjadi kesalahan server saat memperbarui data" }, { status: 500 });
  }
}
