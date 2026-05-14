import { Prisma } from "@prisma/client";

export type AnioConRelaciones = Prisma.SchoolYearGetPayload<{
  include: {
    institution: { select: { id: true; name: true } };
    _count: { select: { assignments: true; enrollments: true } };
  };
}>;
