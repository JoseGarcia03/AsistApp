import { prisma } from "@/lib/client/prisma";
import { auth } from "@/lib/instance/auth-better";

async function main() {
  console.log("Creando SUPER_ADMIN...");

  // Better Auth maneja el hash de la contraseña internamente
  const { user } = await auth.api.signUpEmail({
    body: {
      name: "Super",
      lastname: "Admin",
      email: "superadmin@asistapp.com",
      password: "change_me",
      document: "0000000000",
      role: "SUPER_ADMIN",
    },
  });

  console.log("✅ SUPER_ADMIN creado:", user.email);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
