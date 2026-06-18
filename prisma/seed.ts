import { prisma } from "@/lib/prisma";
import { ensureAccessControlBootstrap } from "@/modules/auth/service";

async function main() {
  await ensureAccessControlBootstrap();
  await prisma.$disconnect();
}

main().catch(async (error) => {
  console.error(error);
  await prisma.$disconnect();
  process.exit(1);
});
