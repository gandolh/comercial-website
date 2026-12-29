import type { FastifyPluginAsyncZod } from "@fastify/type-provider-zod";
import { z } from "zod";
import { AppError } from "../../lib/api-error.js";
import { imageUrl } from "../../lib/image-url.js";
import { verifyPassword, signToken } from "../../lib/tokens.js";
import type { AppContext } from "../../context.js";
import { UsersAuthRepository } from "./store.js";
import { requireUserId } from "../../plugins/auth.js";

interface UserSummary {
  id: string;
  email: string;
  display_name: string | null;
  avatar_url: string | null;
  email_verified: boolean;
  phone: string | null;
  phone_verified: boolean;
  created_at: string;
}

interface AuthResponse {
  token: string;
  user: UserSummary;
}

function toUserSummary(
  user: {
    id: string;
    email: string;
    display_name: string | null;
    avatar_url: string | null;
    email_verified: number | boolean;
    phone: string | null;
    phone_verified: number | boolean;
    created_at: string | Date;
  },
  publicBaseUrl: string,
): UserSummary {
  return {
    id: user.id,
    email: user.email,
    display_name: user.display_name,
    avatar_url: imageUrl(user.avatar_url, publicBaseUrl),
    email_verified: Boolean(user.email_verified),
    phone: user.phone,
    phone_verified: Boolean(user.phone_verified),
    created_at: user.created_at instanceof Date ? user.created_at.toISOString() : user.created_at,
  };
}

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const phoneRegex = /^(\+40|0)7\d{8}$/;

const loginSchema = z.object({
  email: z.string().min(1, "email is required"),
  password: z.string().min(1, "password is required"),
});

const emailVerifySchema = z.object({
  token: z.string().min(1, "token is required"),
});

const emailResendSchema = z.object({
  email: z
    .string()
    .min(1, "email is required")
    .refine((v) => emailRegex.test(v), "invalid email format"),
});

const phoneRequestCodeSchema = z.object({
  phone: z
    .string()
    .min(1, "phone is required")
    .refine((v) => phoneRegex.test(v), "invalid phone format"),
});

const phoneVerifySchema = z.object({
  code: z
    .string()
    .length(6, "code must be exactly 6 digits")
    .refine((v) => /^\d{6}$/.test(v), "code must contain only digits"),
});

const userSummarySchema = z.object({
  id: z.string(),
  email: z.string(),
  display_name: z.string().nullable(),
  avatar_url: z.string().nullable(),
  email_verified: z.boolean(),
  phone: z.string().nullable(),
  phone_verified: z.boolean(),
  created_at: z.string(),
});

const authReplySchema = z.object({ token: z.string(), user: userSummarySchema });

const emptyReplySchema = z.object({});

export const authRoutes: FastifyPluginAsyncZod<AppContext> = async (app, ctx) => {
  const repo = new UsersAuthRepository(ctx.db);

  app.post("/auth/register", { schema: {} }, async () => {
    throw AppError.forbidden();
  });

  app.post(
    "/auth/login",
    { schema: { body: loginSchema, response: { 200: authReplySchema } } },
    async (request, reply) => {
      const { email, password } = request.body;
      const limiter = ctx.passwordLimiter;

      const user = await repo.findByEmail(email);
      const attempt = limiter.begin(request.ip, user?.id);
      if (typeof attempt === "number") throw AppError.rateLimit(attempt);
      if (!user) {
        attempt.failed();
        throw AppError.unauthorized();
      }

      const passwordMatch = await verifyPassword(user.password_hash, password);
      if (!passwordMatch) {
        attempt.failed();
        throw AppError.unauthorized();
      }
      attempt.succeed();

      const jwtToken = signToken(user.id, ctx.config.jwtSecret, ctx.config.jwtExpirySeconds);

      const response: AuthResponse = {
        token: jwtToken,
        user: toUserSummary(user, ctx.config.publicBaseUrl),
      };

      return reply.code(200).send(response);
    },
  );

  app.post("/auth/logout", { schema: { response: { 200: emptyReplySchema } } }, async (_request, reply) => {
    return reply.code(200).send({});
  });

  app.post(
    "/auth/email/verify",
    { schema: { body: emailVerifySchema, response: { 200: emptyReplySchema } } },
    async (request, reply) => {
      const { token } = request.body;

      const userId = await repo.consumeEmailVerificationToken(token);
      if (!userId) {
        throw AppError.notFound();
      }

      await repo.markEmailVerified(userId);

      return reply.code(200).send({});
    },
  );

  app.post(
    "/auth/email/resend",
    { schema: { body: emailResendSchema, response: { 200: emptyReplySchema } } },
    async (request, reply) => {
      try {
        const { email } = request.body;

        const user = await repo.findByEmail(email);
        if (user && !user.email_verified) {
          const expiresAtMs = Date.now() + 24 * 60 * 60 * 1000;
          const token = await repo.createEmailVerificationToken(user.id, expiresAtMs);

          const verificationLink = `${ctx.config.frontendBaseUrl}/verifica-email?token=${token}`;
          await ctx.email.send({
            to: user.email,
            subject: "Confirmă adresa de email",
            html: `<a href="${verificationLink}">Confirmă adresa de email</a>.`,
            text: `Confirmă adresa de email: ${verificationLink}`,
          });
        }

        return reply.code(200).send({});
      } catch {
        return reply.code(200).send({});
      }
    },
  );

  app.post(
    "/auth/phone/request-code",
    { preHandler: app.authenticate, schema: { body: phoneRequestCodeSchema, response: { 200: emptyReplySchema } } },
    async (request, reply) => {
      const { phone } = request.body;
      const userId = requireUserId(request);

      const expiresAtMs = Date.now() + 10 * 60 * 1000;
      const code = await repo.storePhoneVerificationCode(userId, phone, expiresAtMs);

      const lastDigits = phone.replace(/\D/g, "").slice(-3);
      request.log.info(
        `[PHONE] No SMS provider, this line stands in for the SMS. Number ending ${lastDigits}: ${code}`,
      );

      return reply.code(200).send({});
    },
  );

  app.post(
    "/auth/phone/verify",
    { preHandler: app.authenticate, schema: { body: phoneVerifySchema, response: { 200: emptyReplySchema } } },
    async (request, reply) => {
      const { code } = request.body;
      const userId = requireUserId(request);

      const result = await repo.verifyPhoneCode(userId, code);
      if (!result) {
        throw AppError.notFound();
      }

      await repo.markPhoneVerified(userId, result.phone);

      return reply.code(200).send({});
    },
  );
};
