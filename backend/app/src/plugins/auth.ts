import type { FastifyPluginAsync, FastifyRequest, FastifyReply } from "fastify";
import fp from "fastify-plugin";
import { AppError } from "../lib/api-error.js";
import { verifyToken } from "../lib/tokens.js";

declare module "fastify" {
  interface FastifyRequest {
    userId?: string;
  }

  interface FastifyInstance {
    authenticate: (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
  }
}

export async function authenticationPreHandler(
  request: FastifyRequest,
  reply: FastifyReply,
  secret: string,
): Promise<void> {
  const authHeader = request.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    throw AppError.unauthorized();
  }

  const token = authHeader.slice(7);

  try {
    const userId = verifyToken(token, secret);
    request.userId = userId;
  } catch {
    throw AppError.unauthorized();
  }
}

export interface AuthOptions {
  secret: string;
}

const authPlugin: FastifyPluginAsync<AuthOptions> = async (app, { secret }) => {
  app.decorate("authenticate", async function (request: FastifyRequest, reply: FastifyReply) {
    await authenticationPreHandler(request, reply, secret);
  });
};

export const auth = fp(authPlugin, { name: "auth" });

export function requireUserId(request: FastifyRequest): string {
  if (request.userId === undefined) throw AppError.unauthorized();
  return request.userId;
}

export function optionalUserId(request: FastifyRequest, secret: string): string | undefined {
  const authHeader = request.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) return undefined;
  try {
    return verifyToken(authHeader.slice(7), secret);
  } catch {
    return undefined;
  }
}
