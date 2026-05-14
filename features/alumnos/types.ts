import { Prisma } from "@prisma/client";

export type AlumnoConRelaciones = Prisma.UserGetPayload<{
  include: {
    institution: { select: { id: true; name: true } };
    _count: { select: { enrollments: true } };
  };
}>;
