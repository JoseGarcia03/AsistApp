import { Prisma } from "@prisma/client";

export type MatriculaConRelaciones = Prisma.EnrollmentGetPayload<{
  include: {
    institution: { select: { id: true; name: true } };
    schoolYear: { select: { id: true; name: true; active: true } };
    group: { select: { id: true; name: true; active: true } };
    student: {
      select: {
        id: true;
        name: true;
        lastname: true;
        email: true;
        document: true;
        active: true;
      };
    };
  };
}>;

export interface MatriculaCreateDialogOptions {
  actorInstitutionId: string | null;
  instituciones: { id: string; name: string }[];
  anios: { id: string; name: string; institutionId: string }[];
  grupos: { id: string; name: string; institutionId: string }[];
  alumnos: {
    id: string;
    name: string;
    lastname: string;
    document: string;
    institutionId: string | null;
  }[];
  existingEnrollments: { schoolYearId: string; studentId: string }[];
  assignments: { schoolYearId: string; groupId: string; institutionId: string }[];
}
