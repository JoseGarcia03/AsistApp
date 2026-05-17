import { PrismaClient } from "@prisma/client";
import { auth } from "../lib/auth/server";

const prisma = new PrismaClient();

// ── Colombian Names Datasets ──────────────────────────────────────────────

const FEMALE_NAMES = [
  "Valentina", "Isabella", "Mariana", "Luciana", "Camila", "Daniela",
  "Sofía", "Natalia", "Laura", "Paula", "Juliana", "Gabriela", "María", "Ana", "Carolina",
];

const MALE_NAMES = [
  "Santiago", "Sebastián", "Mateo", "Nicolás", "Samuel", "Alejandro",
  "Daniel", "Juan", "Carlos", "Andrés", "Diego", "David", "Lucas", "Tomás", "Emiliano",
];

const LAST_NAMES = [
  "Gómez", "Rodríguez", "Martínez", "García", "López", "Hernández",
  "Sánchez", "Ramírez", "Torres", "Flores", "Díaz", "Morales",
  "Cruz", "Jiménez", "Moreno", "Vargas", "Mendoza", "Castillo", "Ortiz", "Guerrero",
];

const SUBJECT_DEFS = [
  { name: "Matemáticas", code: "MAT" },
  { name: "Español", code: "ESP" },
  { name: "Ciencias Naturales", code: "CNAT" },
  { name: "Ciencias Sociales", code: "CSOC" },
  { name: "Inglés", code: "ING" },
  { name: "Educación Física", code: "EDF" },
  { name: "Artes", code: "ART" },
  { name: "Tecnología", code: "TEC" },
];

const GROUP_NAMES = ["6°A", "6°B", "7°A", "7°B", "8°A", "9°A", "10°A", "11°A"];

interface InstitutionDef {
  name: string;
  slug: string;
  email: string;
  phone: string;
}

const INSTITUTIONS: InstitutionDef[] = [
  { name: "Colegio San José", slug: "colegio-san-jose", email: "info@colegiosanjose.edu.co", phone: "6012345678" },
  { name: "Instituto Técnico Nacional", slug: "instituto-tecnico-nacional", email: "contacto@itn.edu.co", phone: "6018765432" },
];

// ── Helpers ───────────────────────────────────────────────────────────────

function rand(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function randomDoc(): string {
  const digits = Array.from({ length: 9 }, () => rand(0, 9));
  return `1${digits.join("")}`;
}

function normalizeEmail(str: string): string {
  return str
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9._-]/g, "");
}

function pickAttendanceStatus(): "PRESENT" | "ABSENT" | "LATE" | "JUSTIFIED" {
  const r = Math.random();
  if (r < 0.70) return "PRESENT";
  if (r < 0.85) return "ABSENT";
  if (r < 0.95) return "LATE";
  return "JUSTIFIED";
}

function normalizeDate(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function generateSchoolDays(count: number): Date[] {
  const days: Date[] = [];
  const endDate = new Date("2025-11-28T12:00:00.000Z");
  const cursor = new Date(endDate);
  let collected = 0;

  while (collected < count) {
    const day = cursor.getUTCDay();
    if (day >= 1 && day <= 5) {
      const d = normalizeDate(new Date(cursor));
      days.push(d);
      collected++;
    }
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }

  return days.reverse();
}

interface CreatedUser {
  id: string;
  name: string;
  email: string;
  role: string;
}

async function createUser(opts: {
  name: string;
  lastname: string;
  email: string;
  document: string;
  role: "ADMIN" | "COORDINADOR" | "PROFESOR" | "ESTUDIANTE";
  institutionId?: string;
}): Promise<CreatedUser> {
  const body: Record<string, unknown> = {
    name: opts.name,
    lastname: opts.lastname,
    email: opts.email,
    password: "change_me",
    document: opts.document,
    role: opts.role,
    emailVerified: true,
    deletedAt: null,
    lastLoginAt: null,
  };
  if (opts.institutionId) {
    body.institutionId = opts.institutionId;
  }

  const { user } = await auth.api.signUpEmail({
    body: body as any,
  });

  return { id: user.id, name: `${opts.name} ${opts.lastname}`, email: opts.email, role: opts.role };
}

// ── Clean ─────────────────────────────────────────────────────────────────

async function cleanAll() {
  // Preserve SUPER_ADMIN's auth data (account + session) so they can still log in
  const superAdmin = await prisma.user.findFirst({
    where: { role: "SUPER_ADMIN" },
    select: { id: true },
  });

  await prisma.auditLog.deleteMany({});
  await prisma.attendance.deleteMany({});
  await prisma.enrollment.deleteMany({});
  // Delete substitute assignments first (they reference base assignments)
  await prisma.assignment.deleteMany({ where: { isSubstitute: true } });
  await prisma.assignment.deleteMany({});
  await prisma.subject.deleteMany({});
  await prisma.group.deleteMany({});
  await prisma.schoolYear.deleteMany({});

  if (superAdmin) {
    await prisma.session.deleteMany({ where: { userId: { not: superAdmin.id } } });
    await prisma.account.deleteMany({ where: { userId: { not: superAdmin.id } } });
  } else {
    await prisma.session.deleteMany({});
    await prisma.account.deleteMany({});
  }

  await prisma.verification.deleteMany({});
  await prisma.user.deleteMany({ where: { role: { not: "SUPER_ADMIN" } } });
  await prisma.institution.deleteMany({});
}

// ── Email deduplication ───────────────────────────────────────────────────

const emailCounters = new Map<string, number>();

function makeEmail(localPart: string, slug: string): string {
  const base = `${localPart}@${normalizeEmail(slug)}.edu.co`;
  const count = emailCounters.get(base) || 0;
  emailCounters.set(base, count + 1);
  if (count === 0) return base;
  return `${localPart}${count}@${normalizeEmail(slug)}.edu.co`;
}

// ── Seed single institution ──────────────────────────────────────────────

async function seedInstitution(
  def: InstitutionDef,
  stats: {
    usersByRole: Record<string, number>;
    groups: number;
    subjects: number;
    assignments: number;
    enrollments: number;
    attendances: number;
    auditLogs: number;
    keyUsers: { role: string; name: string; email: string }[];
  },
) {
  console.log(`\n📚 ${def.name}`);

  // 1) Institution
  const inst = await prisma.institution.create({
    data: { name: def.name, slug: def.slug, email: def.email, phone: def.phone, deletedAt: null },
  });
  const instId = inst.id;

  // 2) SchoolYear
  await prisma.schoolYear.create({
    data: {
      institutionId: instId,
      name: "2025",
      startDate: new Date("2025-01-20T12:00:00.000Z"),
      endDate: new Date("2025-11-30T12:00:00.000Z"),
      active: true,
      deletedAt: null,
    },
  });

  // 3) Admin
  const adminEmail = makeEmail("admin", def.slug);
  const admin = await createUser({
    name: "Admin",
    lastname: def.slug.split("-").map((s) => s.charAt(0).toUpperCase() + s.slice(1)).join(" "),
    email: adminEmail,
    document: randomDoc(),
    role: "ADMIN",
    institutionId: instId,
  });
  stats.usersByRole["ADMIN"] = (stats.usersByRole["ADMIN"] || 0) + 1;
  stats.keyUsers.push({ role: "ADMIN", name: admin.name, email: admin.email });

  // 4) Coordinators (2)
  const coordDefs = [
    { name: "Martha", lastname: "Jiménez" },
    { name: "Fernando", lastname: "Torres" },
  ];
  for (const c of coordDefs) {
    await createUser({
      name: c.name,
      lastname: c.lastname,
      email: makeEmail(`${normalizeEmail(c.name.toLowerCase())}.${normalizeEmail(c.lastname.toLowerCase())}`, def.slug),
      document: randomDoc(),
      role: "COORDINADOR",
      institutionId: instId,
    });
    stats.usersByRole["COORDINADOR"] = (stats.usersByRole["COORDINADOR"] || 0) + 1;
  }

  // 5) Teachers (6-8)
  const teacherCount = rand(6, 8);
  const teachers: CreatedUser[] = [];
  const usedTeacherNames = new Set<string>();

  for (let i = 0; i < teacherCount; i++) {
    let firstName: string, lastName: string;
    do {
      firstName = pick(Math.random() > 0.5 ? MALE_NAMES : FEMALE_NAMES);
      lastName = pick(LAST_NAMES);
    } while (usedTeacherNames.has(`${firstName} ${lastName}`));
    usedTeacherNames.add(`${firstName} ${lastName}`);

    const u = await createUser({
      name: firstName,
      lastname: lastName,
      email: makeEmail(`${normalizeEmail(firstName.toLowerCase())}.${normalizeEmail(lastName.toLowerCase())}`, def.slug),
      document: randomDoc(),
      role: "PROFESOR",
      institutionId: instId,
    });
    teachers.push(u);
    stats.usersByRole["PROFESOR"] = (stats.usersByRole["PROFESOR"] || 0) + 1;
  }
  // Save a couple teachers as key users
  stats.keyUsers.push({ role: "PROFESOR", name: teachers[0].name, email: teachers[0].email });
  stats.keyUsers.push({ role: "PROFESOR", name: teachers[1].name, email: teachers[1].email });

  // 6) Groups
  const groups: { id: string; name: string }[] = [];
  for (const gName of GROUP_NAMES) {
    const hasDirector = Math.random() > 0.3;
    const g = await prisma.group.create({
      data: {
        institutionId: instId,
        name: gName,
        description: `Grupo ${gName} - ${def.name}`,
        directorId: hasDirector ? pick(teachers).id : null,
        deletedAt: null,
      },
    });
    groups.push({ id: g.id, name: g.name });
    stats.groups++;
  }

  // 7) Subjects
  const subjects: { id: string; name: string }[] = [];
  for (const s of SUBJECT_DEFS) {
    const sub = await prisma.subject.create({
      data: { institutionId: instId, name: s.name, code: s.code, description: `${s.name} - ${def.name}`, deletedAt: null },
    });
    subjects.push({ id: sub.id, name: sub.name });
    stats.subjects++;
  }

  // 8) Students & Enrollments
  const students: CreatedUser[] = [];
  const usedStudentNames = new Set<string>();

  for (const group of groups) {
    const studentCount = rand(23, 27);
    for (let i = 0; i < studentCount; i++) {
      let firstName: string, lastName: string, fullName: string;
      do {
        firstName = pick(Math.random() > 0.5 ? MALE_NAMES : FEMALE_NAMES);
        lastName = pick(LAST_NAMES);
        fullName = `${firstName} ${lastName}`;
      } while (usedStudentNames.has(fullName));
      usedStudentNames.add(fullName);

      const u = await createUser({
        name: firstName,
        lastname: lastName,
        email: makeEmail(`${normalizeEmail(firstName.toLowerCase())}.${normalizeEmail(lastName.toLowerCase())}`, def.slug),
        document: randomDoc(),
        role: "ESTUDIANTE",
        institutionId: instId,
      });
      students.push(u);
      stats.usersByRole["ESTUDIANTE"] = (stats.usersByRole["ESTUDIANTE"] || 0) + 1;

      await prisma.enrollment.create({
        data: {
          institutionId: instId,
          schoolYearId: (await prisma.schoolYear.findFirst({ where: { institutionId: instId, name: "2025" } }))!.id,
          studentId: u.id,
          groupId: group.id,
          status: "ACTIVE",
        },
      });
      stats.enrollments++;
    }
  }

  // Save a couple students as key users
  stats.keyUsers.push({ role: "ESTUDIANTE", name: students[0].name, email: students[0].email });
  stats.keyUsers.push({ role: "ESTUDIANTE", name: students[1].name, email: students[1].email });

  // 9) Assignments — 2-3 per teacher
  const schoolYearId = (await prisma.schoolYear.findFirst({ where: { institutionId: instId, name: "2025" } }))!.id;
  const baseAssignments: { id: string; groupId: string; subjectId: string; teacherId: string }[] = [];
  const teacherAssignments = new Map<string, Set<string>>(); // teacherId -> Set of "groupId|subjectId"

  // Map students by group for attendance generation
  const studentsByGroup = new Map<string, string[]>();
  for (const g of groups) {
    const enrollments = await prisma.enrollment.findMany({
      where: { groupId: g.id, schoolYearId },
      select: { studentId: true },
    });
    studentsByGroup.set(g.id, enrollments.map((e) => e.studentId));
  }

  for (const teacher of teachers) {
    const assignmentCount = rand(2, 3);
    const shuffledGroups = shuffle([...groups]);
    const shuffledSubjects = shuffle([...subjects]);

    let assigned = 0;
    for (const group of shuffledGroups) {
      if (assigned >= assignmentCount) break;
      for (const subject of shuffledSubjects) {
        if (assigned >= assignmentCount) break;

        const key = `${group.id}|${subject.id}`;
        const teacherKeys = teacherAssignments.get(teacher.id);
        if (teacherKeys?.has(key)) continue;

        // Check no other teacher already has this group+subject+schoolYear combo
        const exists = baseAssignments.some(
          (a) => a.groupId === group.id && a.subjectId === subject.id,
        );
        if (exists) continue;

        const assign = await prisma.assignment.create({
          data: {
            institutionId: instId,
            schoolYearId,
            groupId: group.id,
            subjectId: subject.id,
            teacherId: teacher.id,
            deletedAt: null,
          },
        });
        baseAssignments.push({ id: assign.id, groupId: group.id, subjectId: subject.id, teacherId: teacher.id });
        stats.assignments++;

        if (!teacherAssignments.has(teacher.id)) teacherAssignments.set(teacher.id, new Set());
        teacherAssignments.get(teacher.id)!.add(key);
        assigned++;
      }
    }
  }

  // Substitute assignments — pick 2 random base assignments and create substitutes
  const substituteCount = Math.min(2, baseAssignments.length);
  if (substituteCount > 0) {
    const shuffledBase = shuffle([...baseAssignments]);
    for (let i = 0; i < substituteCount; i++) {
      const base = shuffledBase[i];
      const subTeacher = pick(teachers.filter((t) => {
        return !baseAssignments.some(
          (a) => a.groupId === base.groupId && a.subjectId === base.subjectId && a.teacherId === t.id,
        );
      }));

      if (!subTeacher) continue;

      const subFrom = new Date("2025-09-01T12:00:00.000Z");
      const subTo = new Date("2025-10-31T12:00:00.000Z");

      await prisma.assignment.create({
        data: {
          institutionId: instId,
          schoolYearId,
          groupId: base.groupId,
          subjectId: base.subjectId,
          teacherId: subTeacher.id,
          isSubstitute: true,
          substitutingFor: base.id,
          substituteFrom: subFrom,
          substituteTo: subTo,
          deletedAt: null,
        },
      });
      stats.assignments++;
    }
  }

  // 10) Attendances
  const schoolDays = generateSchoolDays(15);
  const observationsPool = [
    "Llegó tarde por problemas de transporte",
    "Ausencia justificada por cita médica",
    "No trajo el uniforme completo",
    "Salió temprano por calamidad doméstica",
    "Justificación presentada por acudiente",
    "Llegó sin materiales de clase",
  ];

  const attendanceBatch: {
    assignmentId: string;
    studentId: string;
    date: Date;
    present: ReturnType<typeof pickAttendanceStatus>;
    observation?: string;
  }[] = [];

  for (const assign of baseAssignments) {
    const groupStudents = studentsByGroup.get(assign.groupId) || [];
    for (const studentId of groupStudents) {
      for (const day of schoolDays) {
        const status = pickAttendanceStatus();
        const record: (typeof attendanceBatch)[0] = {
          assignmentId: assign.id,
          studentId,
          date: day,
          present: status,
        };
        if (status !== "PRESENT" && Math.random() < 0.2) {
          record.observation = pick(observationsPool);
        }
        attendanceBatch.push(record);
      }
    }
  }

  // Batch insert in chunks of 500 to avoid timeouts
  const CHUNK = 500;
  for (let i = 0; i < attendanceBatch.length; i += CHUNK) {
    const chunk = attendanceBatch.slice(i, i + CHUNK);
    await prisma.attendance.createMany({ data: chunk });
  }
  stats.attendances += attendanceBatch.length;
  console.log(`   ✅ ${attendanceBatch.length} registros de asistencia`);

  // 11) Audit logs
  const adminUser = await prisma.user.findFirst({ where: { email: adminEmail }, select: { id: true } });
  const auditUserId = adminUser?.id || teachers[0].id;

  const auditEntries = [
    {
      institutionId: instId,
      userId: auditUserId,
      action: "CREATE" as const,
      model: "Group",
      recordId: groups[0].id,
      changes: { after: { name: groups[0].name } },
    },
    {
      institutionId: instId,
      userId: auditUserId,
      action: "CREATE" as const,
      model: "Subject",
      recordId: subjects[0].id,
      changes: { after: { name: subjects[0].name } },
    },
    {
      institutionId: instId,
      userId: auditUserId,
      action: "UPDATE" as const,
      model: "Group",
      recordId: groups[1].id,
      changes: { before: { description: null }, after: { description: groups[1].name } },
    },
    {
      institutionId: instId,
      userId: auditUserId,
      action: "CREATE" as const,
      model: "Assignment",
      recordId: baseAssignments[0].id,
      changes: { after: { type: "regular" } },
    },
  ];

  for (const entry of auditEntries) {
    await prisma.auditLog.create({ data: entry });
    stats.auditLogs++;
  }
}

// ── Summary ───────────────────────────────────────────────────────────────

async function printSummary(
  stats: {
    usersByRole: Record<string, number>;
    groups: number;
    subjects: number;
    assignments: number;
    enrollments: number;
    attendances: number;
    auditLogs: number;
    keyUsers: { role: string; name: string; email: string }[];
  },
) {
  const instCount = await prisma.institution.count();

  console.log("\n" + "═".repeat(60));
  console.log("📊 RESUMEN DEL SEED");
  console.log("═".repeat(60));
  console.log(`\n📋 Instituciones:      ${instCount}`);
  console.log(`\n👥 Usuarios por rol:`);
  for (const [role, count] of Object.entries(stats.usersByRole).sort()) {
    console.log(`   ${role.padEnd(16)} ${count}`);
  }
  console.log(`\n📚 Grupos:              ${stats.groups}`);
  console.log(`📖 Asignaturas:          ${stats.subjects}`);
  console.log(`📝 Asignaciones:         ${stats.assignments}`);
  console.log(`🎒 Matrículas:           ${stats.enrollments}`);
  console.log(`✅ Registros asistencia: ${stats.attendances}`);
  console.log(`📜 Auditoría:            ${stats.auditLogs}`);

  console.log("\n🔑 CREDENCIALES (contraseña: change_me)");
  console.log("═".repeat(60));
  const superAdmin = await prisma.user.findFirst({ where: { role: "SUPER_ADMIN" } });
  if (superAdmin) {
    console.log(`\n   SUPER_ADMIN: ${superAdmin.email}`);
  } else {
    console.log("\n   SUPER_ADMIN: superadmin@asistapp.com (ejecutá también pnpm tsx prisma/seed.ts)");
  }
  for (const u of stats.keyUsers) {
    console.log(`   ${u.role.padEnd(14)} ${u.name.padEnd(28)} ${u.email}`);
  }
  console.log("\n═".repeat(60));
  console.log("✅ Seed demo completado.");
}

// ── Main ──────────────────────────────────────────────────────────────────

async function main() {
  console.log("🚀 AsistApp v4 — Seed Demo");
  console.log("═".repeat(60));

  const existing = await prisma.institution.findFirst({
    where: { slug: INSTITUTIONS[0].slug },
  });

  if (existing) {
    console.log("⚠️  Datos demo existentes detectados. Limpiando...");
    await cleanAll();
    console.log("✅ Limpieza completada.\n");
  }

  const stats = {
    usersByRole: {} as Record<string, number>,
    groups: 0,
    subjects: 0,
    assignments: 0,
    enrollments: 0,
    attendances: 0,
    auditLogs: 0,
    keyUsers: [] as { role: string; name: string; email: string }[],
  };

  for (const def of INSTITUTIONS) {
    await seedInstitution(def, stats);
  }

  await printSummary(stats);
}

main()
  .catch((e) => {
    console.error("❌ Error en seed demo:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
