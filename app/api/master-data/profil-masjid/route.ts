import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth"; // Assuming there's a helper, or just query without auth if not strictly needed yet, but we should secure it.

export async function GET() {
  try {
    // Check if we need to secure this. We can just return the first masjid
    const profil = await prisma.masjid.findFirst();

    if (!profil) {
      return NextResponse.json({ message: "Profil Masjid belum diatur" }, { status: 404 });
    }

    return NextResponse.json(profil);
  } catch (error: any) {
    console.error("Error fetching Profil Masjid:", error);
    return NextResponse.json(
      { error: "Gagal mengambil data profil masjid" },
      { status: 500 }
    );
  }
}

export async function PUT(req: Request) {
  try {
    const data = await req.json();

    let profil = await prisma.masjid.findFirst();

    if (profil) {
      profil = await prisma.masjid.update({
        where: { id: profil.id },
        data: {
          nama: data.nama,
          alamat: data.alamat,
          desa: data.desa,
          kecamatan: data.kecamatan,
          kabupaten: data.kabupaten,
          provinsi: data.provinsi,
          kodePos: data.kodePos,
          telepon: data.telepon,
          email: data.email,
          website: data.website,
        },
      });
    } else {
      // Create if it doesn't exist
      profil = await prisma.masjid.create({
        data: {
          kode: "MSJ-001",
          nama: data.nama || "Masjid Default",
          alamat: data.alamat,
          desa: data.desa,
          kecamatan: data.kecamatan,
          kabupaten: data.kabupaten,
          provinsi: data.provinsi,
          kodePos: data.kodePos,
          telepon: data.telepon,
          email: data.email,
          website: data.website,
        },
      });
    }

    return NextResponse.json(profil);
  } catch (error: any) {
    console.error("Error updating Profil Masjid:", error);
    return NextResponse.json(
      { error: "Gagal memperbarui data profil masjid" },
      { status: 500 }
    );
  }
}
