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
    const { kode, nama, jenis, parentId, saldoNormal, status } = body;

    const existing = await prisma.akun.findUnique({ where: { id } });
    if (!existing || existing.masjidId !== currentUser.masjidId) {
      return NextResponse.json({ error: "Akun tidak ditemukan" }, { status: 404 });
    }

    if (kode && kode !== existing.kode) {
      const codeTaken = await prisma.akun.findFirst({
        where: { kode, masjidId: currentUser.masjidId }
      });
      if (codeTaken) {
        return NextResponse.json({ error: "Kode akun sudah digunakan" }, { status: 400 });
      }
    }

    // Prevent self referencing as parent
    if (parentId === id) {
      return NextResponse.json({ error: "Akun tidak bisa menjadi induk bagi dirinya sendiri" }, { status: 400 });
    }

    const updatedAkun = await prisma.akun.update({
      where: { id },
      data: {
        kode,
        nama,
        jenis,
        parentId: parentId || null,
        saldoNormal: saldoNormal || null,
        status
      }
    });

    return NextResponse.json({ message: "Akun berhasil diperbarui", data: updatedAkun });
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

    const existing = await prisma.akun.findUnique({ 
      where: { id },
      include: { children: true }
    });
    
    if (!existing || existing.masjidId !== currentUser.masjidId) {
      return NextResponse.json({ error: "Akun tidak ditemukan" }, { status: 404 });
    }

    if (existing.children.length > 0) {
      return NextResponse.json({ error: "Tidak dapat menghapus akun karena memiliki sub-akun" }, { status: 400 });
    }

    // Check if it's used in Anggaran or DetailTransaksi
    const usedInAnggaran = await prisma.anggaran.findFirst({ where: { akunId: id }});
    const usedInTransaksi = await prisma.detailTransaksi.findFirst({ where: { akunId: id }});
    
    if (usedInAnggaran || usedInTransaksi) {
      return NextResponse.json({ error: "Tidak dapat menghapus akun karena sudah digunakan dalam transaksi atau anggaran" }, { status: 400 });
    }

    await prisma.akun.delete({
      where: { id }
    });

    return NextResponse.json({ message: "Akun berhasil dihapus" });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Terjadi kesalahan server" }, { status: 500 });
  }
}
