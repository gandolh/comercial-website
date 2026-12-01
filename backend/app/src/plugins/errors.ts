import { hasZodFastifySchemaValidationErrors, ResponseSerializationError } from "@fastify/type-provider-zod";
import type { FastifyPluginAsync } from "fastify";
import fp from "fastify-plugin";
import { ZodError } from "zod";
import { AppError } from "../lib/api-error.js";

function statusOf(error: unknown): number | undefined {
  if (typeof error !== "object" || error === null || !("statusCode" in error)) return undefined;
  return typeof error.statusCode === "number" ? error.statusCode : undefined;
}

const errorHandling: FastifyPluginAsync = async (app) => {
  app.setErrorHandler((error: unknown, request, reply) => {
    if (error instanceof AppError) {
      if (error.statusCode >= 500) request.log.error({ err: error.cause ?? error }, error.publicMessage);
      if (error.retryAfterSeconds !== undefined) reply.header("retry-after", String(error.retryAfterSeconds));
      return reply.code(error.statusCode).send({ error: error.publicMessage });
    }

    if (hasZodFastifySchemaValidationErrors(error)) {
      return reply.code(422).send({ error: error.validation[0]?.message ?? "validation failed" });
    }

    if (error instanceof ZodError) {
      return reply.code(422).send({ error: error.issues[0]?.message || "validation failed" });
    }

    if (error instanceof ResponseSerializationError) {
      request.log.error(
        { code: error.code, method: error.method, url: error.url },
        "the reply doesn't match its response schema",
      );
      return reply.code(500).send({ error: "internal error" });
    }

    const status = statusOf(error);
    if (status !== undefined && status >= 400 && status < 500) {
      return reply.code(status).send({ error: error instanceof Error ? error.message : "bad request" });
    }

    request.log.error({ err: error }, "unhandled error");
    return reply.code(500).send({ error: "internal error" });
  });

  app.setNotFoundHandler((_request, reply) => reply.code(404).send({ error: "not found" }));
};

export const errors = fp(errorHandling, { name: "errors" });
