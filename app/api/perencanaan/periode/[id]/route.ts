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
      tahun, nama, tanggalMulai, tanggalSelesai, aktif 
    } = body;

    const existing = await prisma.periodeAnggaran.findUnique({ where: { id } });
    if (!existing || existing.masjidId !== currentUser.masjidId) {
      return NextResponse.json({ error: "Periode anggaran tidak ditemukan" }, { status: 404 });
    }

    if (tahun && parseInt(tahun) !== existing.tahun) {
      const yearTaken = await prisma.periodeAnggaran.findFirst({
        where: { tahun: parseInt(tahun), masjidId: currentUser.masjidId }
      });
      if (yearTaken) {
        return NextResponse.json({ error: "Tahun anggaran sudah ada" }, { status: 400 });
      }
    }

    // Jika set aktif = true, maka nonaktifkan yang lain
    if (aktif && !existing.aktif) {
      await prisma.periodeAnggaran.updateMany({
        where: { masjidId: currentUser.masjidId, id: { not: id } },
        data: { aktif: false }
      });
    }

    const updatedPeriode = await prisma.periodeAnggaran.update({
      where: { id },
      data: {
        tahun: tahun ? parseInt(tahun) : existing.tahun,
        nama: nama || existing.nama,
        tanggalMulai: tanggalMulai ? new Date(tanggalMulai) : existing.tanggalMulai,
        tanggalSelesai: tanggalSelesai ? new Date(tanggalSelesai) : existing.tanggalSelesai,
        aktif: aktif !== undefined ? aktif : existing.aktif
      }
    });

    return NextResponse.json({ message: "Periode anggaran berhasil diperbarui", data: updatedPeriode });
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

    const existing = await prisma.periodeAnggaran.findUnique({ where: { id } });
    
    if (!existing || existing.masjidId !== currentUser.masjidId) {
      return NextResponse.json({ error: "Periode anggaran tidak ditemukan" }, { status: 404 });
    }

    if (existing.aktif) {
      return NextResponse.json({ error: "Tidak dapat menghapus periode yang sedang aktif" }, { status: 400 });
    }

    // Cek apakah sudah ada transaksi atau anggaran di periode ini
    const usedInTransaksi = await prisma.transaksi.findFirst({ where: { periodeId: id }});
    const usedInAnggaran = await prisma.anggaran.findFirst({ where: { periodeId: id }});
    
    if (usedInTransaksi || usedInAnggaran) {
      return NextResponse.json({ error: "Tidak dapat menghapus periode karena sudah memiliki histori transaksi atau anggaran" }, { status: 400 });
    }

    await prisma.periodeAnggaran.delete({
      where: { id }
    });

    return NextResponse.json({ message: "Periode anggaran berhasil dihapus" });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Terjadi kesalahan server" }, { status: 500 });
  }
}
