import { PrismaClient } from "@prisma/client";
import { auth } from "../lib/auth/server";

const prisma = new PrismaClient();

async function main() {
  // Buscar si ya existe un SUPER_ADMIN con este email
  const existing = await prisma.user.findFirst({
    where: { email: "superadmin@asistapp.com" },
  });

  if (!existing) {
    await auth.api.signUpEmail({
      body: {
        email: "superadmin@asistapp.com",
        password: "change_me",
        name: "Super",
        lastname: "Admin",
        document: "0000000001",
        role: "SUPER_ADMIN",
        emailVerified: true,
        deletedAt: null,
        lastLoginAt: null,
      },
    });
    console.log("✅ SUPER_ADMIN creado para testing");
  } else {
    console.log("✅ SUPER_ADMIN ya existe");
  }
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
