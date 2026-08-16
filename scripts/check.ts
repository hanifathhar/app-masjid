import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const dtx = await prisma.detailTransaksi.findMany({
    include: {
      akun: true,
      transaksi: true,
    }
  });

  for (const d of dtx) {
    console.log(`Transaksi ${d.transaksi.nomor}: Akun ${d.akun.kode} (${d.akun.nama}), Debit: ${d.debit}, Kredit: ${d.kredit}`);
  }

  const akunBank = await prisma.akun.findFirst({
    where: { nama: { contains: "Bank" } }
  });
  console.log("Akun Bank:", akunBank);

  const rekBank = await prisma.rekening.findFirst({
    where: { nama: { contains: "Bank" } }
  });
  console.log("Rekening Bank:", rekBank);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
