import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

const prisma = new PrismaClient();
const JWT_SECRET = process.env.JWT_SECRET || "rahasia-super-aman";

// Helper function to authenticate and get current user
const authenticate = (req: Request) => {
  const token = req.headers.get("cookie")?.split("token=")[1]?.split(";")[0];
  if (!token) return null;
  try {
    return jwt.verify(token, JWT_SECRET) as any;
  } catch {
    return null;
  }
};

export async function GET(req: Request) {
  const currentUser = authenticate(req);
  if (!currentUser) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const pengguna = await prisma.pengguna.findMany({
      where: {
        masjidId: currentUser.masjidId
      },
      select: {
        id: true,
        username: true,
        nama: true,
        email: true,
        noHp: true,
        role: true,
        status: true,
        createdAt: true,
      }
    });

    return NextResponse.json({ data: pengguna });
  } catch (error) {
    return NextResponse.json({ error: "Terjadi kesalahan server" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const currentUser = authenticate(req);
  if (!currentUser || currentUser.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized / Forbidden" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const { username, password, nama, email, noHp, role, status } = body;

    if (!username || !password || !nama || !role) {
      return NextResponse.json({ error: "Field username, password, nama, dan role wajib diisi" }, { status: 400 });
    }

    const existing = await prisma.pengguna.findFirst({
      where: { username, masjidId: currentUser.masjidId }
    });

    if (existing) {
      return NextResponse.json({ error: "Username sudah digunakan" }, { status: 400 });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = await prisma.pengguna.create({
      data: {
        username,
        password: hashedPassword,
        nama,
        email,
        noHp,
        role,
        status: status || "AKTIF",
        masjidId: currentUser.masjidId
      }
    });

    return NextResponse.json({ message: "Pengguna berhasil dibuat", data: { id: newUser.id } }, { status: 201 });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Terjadi kesalahan server" }, { status: 500 });
  }
}
