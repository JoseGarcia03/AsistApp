import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { prisma } from "../db/prisma";
import { createAuthMiddleware } from "better-auth/api";

export const auth = betterAuth({
  database: prismaAdapter(prisma, {
    provider: "mongodb",
  }),
  emailAndPassword: {
    enabled: true,
    autoSignIn: false,
  },
  user: {
    additionalFields: {
      lastname: {
        type: "string",
        required: true,
      },
      document: {
        type: "string",
        required: true,
      },
      role: {
        type: "string",
        required: true,
        defaultValue: "PROFESOR",
      },
      institutionId: {
        type: "string",
        required: false,
      },
      emailVerified: { type: "boolean", required: false },
      lastLoginAt: { type: "date", required: false },
      deletedAt: { type: "date", required: false },
    },
  },

  // ──────────────────────────────────────────────────────────────
  // Hook: actualizar lastLoginAt en cada login exitoso
  // ──────────────────────────────────────────────────────────────
  hooks: {
    after: createAuthMiddleware(async (ctx) => {
      // Solo nos interesa el endpoint de sign-in con email/password
      if (ctx.path !== "/sign-in/email") return;

      // Si el sign-in falló, ctx.context.newSession no existe
      const newSession = ctx.context.newSession;
      if (!newSession?.user?.id) return;

      // Update best-effort: si falla, no rompemos el login
      try {
        await prisma.user.update({
          where: { id: newSession.user.id },
          data: { lastLoginAt: new Date() },
        });
      } catch (error) {
        console.error("[auth] Falló actualizar lastLoginAt:", error);
      }
    }),
  },
  // ──────────────────────────────────────────────────────────────
  session: {
    cookieCache: {
      enabled: true,
      maxAge: 60 * 5, // 5 minutos de caché
    },
    expiresIn: 60 * 60 * 24 * 30, // 30 días
    updateAge: 60 * 60 * 24, // renueva la sesión cada día que use la app
  },
  advanced: {
    cookiePrefix: "asistapp",
    database: {
      generateId: false,
    },
    cookies: {
      session_token: {
        attributes: {
          httpOnly: true, // JS del navegador no puede leerla
          secure: process.env.NODE_ENV === "production", // Solo HTTPS en prod
          sameSite: "lax", // Protege contra CSRF
          maxAge: 60 * 60 * 8, // 8 horas
        },
      },
    },
  },
});

export type Session = typeof auth.$Infer.Session;
