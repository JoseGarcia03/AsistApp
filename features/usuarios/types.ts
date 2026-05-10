import { Prisma } from "@prisma/client";

export type UsuarioConInstitucion = Prisma.UserGetPayload<{
  include: {
    institution: { select: { id: true; name: true } };
  };
}>;
