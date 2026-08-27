import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export async function GET() {
  try {
    const masjid = await prisma.masjid.findFirst();
    if (!masjid) return NextResponse.json({ error: "Masjid not found" }, { status: 404 });

    const infoJumatList = await (prisma as any).infoJumat.findMany({
      where: { masjidId: masjid.id },
      orderBy: { tanggal: 'desc' },
      take: 10, // Just return the latest 10 for the admin list
    });

    return NextResponse.json({ data: infoJumatList });
  } catch (error) {
    console.error("GET Info Jumat Error:", error);
    return NextResponse.json({ error: "Terjadi kesalahan server" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { id, tanggal, muazzin, imam, khatib } = body;

    const masjid = await prisma.masjid.findFirst();
    if (!masjid) return NextResponse.json({ error: "Masjid not found" }, { status: 404 });

    const parsedDate = new Date(tanggal);

    let infoJumat;
    if (id) {
      // Update existing
      infoJumat = await (prisma as any).infoJumat.update({
        where: { id },
        data: { tanggal: parsedDate, muazzin, imam, khatib },
      });
    } else {
      // Create new
      // Check if one already exists for this date
      const existing = await (prisma as any).infoJumat.findUnique({
        where: { masjidId_tanggal: { masjidId: masjid.id, tanggal: parsedDate } }
      });

      if (existing) {
        infoJumat = await (prisma as any).infoJumat.update({
          where: { id: existing.id },
          data: { muazzin, imam, khatib },
        });
      } else {
        infoJumat = await (prisma as any).infoJumat.create({
          data: {
            masjidId: masjid.id,
            tanggal: parsedDate,
            muazzin,
            imam,
            khatib,
          },
        });
      }
    }

    return NextResponse.json({ data: infoJumat, message: "Info Jumat berhasil disimpan" });
  } catch (error) {
    console.error("POST Info Jumat Error:", error);
    return NextResponse.json({ error: "Terjadi kesalahan server" }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const url = new URL(req.url);
    const id = url.searchParams.get("id");
    
    if (!id) return NextResponse.json({ error: "ID dibutuhkan" }, { status: 400 });

    await (prisma as any).infoJumat.delete({
      where: { id }
    });

    return NextResponse.json({ message: "Info Jumat berhasil dihapus" });
  } catch (error) {
    console.error("DELETE Info Jumat Error:", error);
    return NextResponse.json({ error: "Terjadi kesalahan server" }, { status: 500 });
  }
}
