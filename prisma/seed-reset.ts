import { PrismaClient } from "@prisma/client";
import { auth } from "../lib/auth/server";

const prisma = new PrismaClient();

async function nukeDatabase() {
  console.log("💥 NUKING DATABASE — deleting all collections...");

  // Drop all collections via Prisma's MongoDB raw command
  const collections = [
    "audit_logs",
    "attendances",
    "enrollments",
    "assignments",
    "subjects",
    "groups",
    "school_years",
    "sessions",
    "accounts",
    "verifications",
    "users",
    "institutions",
  ];

  for (const coll of collections) {
    try {
      await prisma.$runCommandRaw({ drop: coll });
      console.log(`   ✅ Dropped ${coll}`);
    } catch (e: any) {
      // ns not found means collection didn't exist, which is fine
      if (e.message?.includes("ns not found")) {
        console.log(`   ⚠️  ${coll} did not exist`);
      } else {
        console.error(`   ❌ Error dropping ${coll}:`, e.message);
      }
    }
  }

  console.log("✅ Database wiped clean.\n");
}

async function createSuperAdmin() {
  console.log("👑 Creating SUPER_ADMIN...");

  const { user } = await auth.api.signUpEmail({
    body: {
      name: "Super",
      lastname: "Admin",
      email: "superadmin@asistapp.com",
      password: "change_me",
      document: "0000000000",
      role: "SUPER_ADMIN",
      emailVerified: true,
      deletedAt: null,
      lastLoginAt: null,
    } as any,
  });

  console.log("✅ SUPER_ADMIN created:");
  console.log(`   Email:    superadmin@asistapp.com`);
  console.log(`   Password: change_me`);
  console.log(`   ID:       ${user.id}`);
}

async function main() {
  console.log("════════════════════════════════════════════════════════════");
  console.log("🚨  ASISTAPP DATABASE RESET");
  console.log("════════════════════════════════════════════════════════════");
  console.log("\nThis will DELETE ALL DATA in your MongoDB Atlas database.");
  console.log("There is NO undo.\n");

  // We can't prompt interactively in this script, so we rely on the user
  // knowing what they're doing. The user explicitly asked for this.

  await nukeDatabase();
  await createSuperAdmin();

  console.log("\n════════════════════════════════════════════════════════════");
  console.log("🎉 RESET COMPLETE");
  console.log("════════════════════════════════════════════════════════════");
  console.log("\nYour database is now empty except for the fresh SUPER_ADMIN.");
  console.log("Next steps:");
  console.log("  1. Log in as SUPER_ADMIN: superadmin@asistapp.com / change_me");
  console.log("  2. Run 'pnpm seed:demo' to populate demo data again");
  console.log("     (this time the SUPER_ADMIN will be preserved)\n");
}

main()
  .catch((e) => {
    console.error("❌ Reset failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
