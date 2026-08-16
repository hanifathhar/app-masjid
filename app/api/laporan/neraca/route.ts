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

export async function GET(req: Request) {
  const currentUser = authenticate(req);
  if (!currentUser) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const masjidId = currentUser.masjidId;
    const url = new URL(req.url);
    const dateLimit = url.searchParams.get("date"); // optional cut-off date

    const dateFilter = dateLimit ? { lte: new Date(dateLimit) } : undefined;

    const masjidInfo = await prisma.masjid.findUnique({
      where: { id: masjidId },
      select: { nama: true }
    });

    // 1. KAS DAN BANK (ASET LANCAR)
    const rekenings = await prisma.rekening.findMany({ where: { masjidId, status: "AKTIF" } });
    const kasBank = await Promise.all(rekenings.map(async (rek) => {
      const penerimaan = await prisma.transaksi.aggregate({
        where: { masjidId, rekeningId: rek.id, jenis: "PENERIMAAN", status: "POSTING", tanggal: dateFilter },
        _sum: { total: true }
      });
      const pengeluaran = await prisma.transaksi.aggregate({
        where: { masjidId, rekeningId: rek.id, jenis: "PENGELUARAN", status: "POSTING", tanggal: dateFilter },
        _sum: { total: true }
      });
      const transferMasuk = await prisma.transaksi.aggregate({
        where: { masjidId, rekeningTujuanId: rek.id, jenis: "TRANSFER", status: "POSTING", tanggal: dateFilter },
        _sum: { total: true }
      });
      const transferKeluar = await prisma.transaksi.aggregate({
        where: { masjidId, rekeningId: rek.id, jenis: "TRANSFER", status: "POSTING", tanggal: dateFilter },
        _sum: { total: true }
      });
      const penyesuaian = await prisma.transaksi.aggregate({
        where: { masjidId, rekeningId: rek.id, jenis: "PENYESUAIAN", status: "POSTING", tanggal: dateFilter },
        _sum: { total: true }
      });

      const saldo = Number(rek.saldoAwal) + 
                    Number(penerimaan?._sum?.total || 0) - 
                    Number(pengeluaran?._sum?.total || 0) + 
                    Number(transferMasuk?._sum?.total || 0) - 
                    Number(transferKeluar?._sum?.total || 0) +
                    Number(penyesuaian?._sum?.total || 0);

      return { id: rek.id, nama: rek.nama, saldo };
    }));

    // 2. ASET TETAP (INVENTARIS MASJID)
    const asets = await prisma.aset.findMany({
      where: {
        masjidId,
        status: "AKTIF",
        ...(dateLimit ? {
          OR: [
            { tanggalPerolehan: null },
            { tanggalPerolehan: { lte: new Date(dateLimit) } }
          ]
        } : {})
      }
    });
    
    // Group aset by jenis
    const asetTetapMap: Record<string, number> = {};
    asets.forEach(a => {
      if (!asetTetapMap[a.jenis]) asetTetapMap[a.jenis] = 0;
      asetTetapMap[a.jenis] += Number(a.nilaiPerolehan);
    });
    
    const asetTetap = Object.keys(asetTetapMap).map(jenis => ({
      nama: `Aset ${jenis.charAt(0) + jenis.slice(1).toLowerCase()}`,
      saldo: asetTetapMap[jenis]
    }));

    // 3. KEWAJIBAN (HUTANG)
    // Untuk penyederhanaan, asumsikan masjid tidak memiliki kewajiban tercatat 
    // kecuali dikelola melalui double-entry detailTransaksi (yang belum wajib di sistem).
    // Kita berikan default kosong.
    const kewajiban: any[] = [];

    // CALCULATIONS
    const totalAsetLancar = kasBank.reduce((sum, item) => sum + item.saldo, 0);
    const totalAsetTetap = asetTetap.reduce((sum, item) => sum + item.saldo, 0);
    const totalAktiva = totalAsetLancar + totalAsetTetap;

    const totalKewajiban = kewajiban.reduce((sum, item) => sum + item.saldo, 0);
    
    // 4. SALDO DANA (EKUITAS) = AKTIVA - KEWAJIBAN
    const saldoDana = totalAktiva - totalKewajiban;

    return NextResponse.json({
      data: {
        namaMasjid: masjidInfo?.nama || "Masjid",
        aktiva: {
          asetLancar: kasBank,
          totalAsetLancar,
          asetTetap,
          totalAsetTetap,
          totalAktiva
        },
        pasiva: {
          kewajiban,
          totalKewajiban,
          ekuitas: [
            { nama: "Saldo Dana Bersih", saldo: saldoDana }
          ],
          totalEkuitas: saldoDana,
          totalPasiva: totalKewajiban + saldoDana
        }
      }
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Terjadi kesalahan server" }, { status: 500 });
  }
}
