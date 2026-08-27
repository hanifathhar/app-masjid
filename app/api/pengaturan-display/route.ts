import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export async function GET() {
  try {
    const masjid = await prisma.masjid.findFirst();
    if (!masjid) return NextResponse.json({ error: "Masjid not found" }, { status: 404 });

    let pengaturan = await (prisma as any).pengaturanDisplay.findUnique({
      where: { masjidId: masjid.id },
    });

    if (!pengaturan) {
      // Create default if it doesn't exist
      pengaturan = await (prisma as any).pengaturanDisplay.create({
        data: {
          masjidId: masjid.id,
          teksBerjalan: "Selamat datang di Masjid.",
          infoJamaah: "Mohon nonaktifkan HP saat beribadah.",
        }
      });
    }

    return NextResponse.json({ data: pengaturan });
  } catch (error) {
    console.error("GET Pengaturan Error:", error);
    return NextResponse.json({ error: "Terjadi kesalahan server" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { teksBerjalan, gambarQris, infoJamaah, kotaIdKemenag } = body;

    const masjid = await prisma.masjid.findFirst();
    if (!masjid) return NextResponse.json({ error: "Masjid not found" }, { status: 404 });

    const pengaturan = await (prisma as any).pengaturanDisplay.upsert({
      where: { masjidId: masjid.id },
      update: { teksBerjalan, gambarQris, infoJamaah, kotaIdKemenag },
      create: {
        masjidId: masjid.id,
        teksBerjalan,
        gambarQris,
        infoJamaah,
        kotaIdKemenag,
      },
    });

    return NextResponse.json({ data: pengaturan, message: "Pengaturan berhasil disimpan" });
  } catch (error) {
    console.error("POST Pengaturan Error:", error);
    return NextResponse.json({ error: "Terjadi kesalahan server" }, { status: 500 });
  }
}
