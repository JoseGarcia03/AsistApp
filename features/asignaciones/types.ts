import { Prisma } from "@prisma/client";

export type AsignacionConRelaciones = Prisma.AssignmentGetPayload<{
  include: {
    institution: { select: { id: true; name: true } };
    schoolYear: { select: { id: true; name: true } };
    group: { select: { id: true; name: true } };
    subject: { select: { id: true; name: true; code: true } };
    teacher: {
      select: { id: true; name: true; lastname: true; role: true; active: true };
    };
    substitutingBase: {
      select: {
        id: true;
        teacher: { select: { id: true; name: true; lastname: true } };
      };
    };
    _count: { select: { attendances: true } };
  };
}>;
