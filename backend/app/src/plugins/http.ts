import type { FastifyPluginAsync } from "fastify";
import fp from "fastify-plugin";
import fastifyCors from "@fastify/cors";
import fastifyCompress from "@fastify/compress";
import fastifyMultipart from "@fastify/multipart";
import fastifyStatic from "@fastify/static";

export interface HttpOptions {
  corsOrigins: string[];
  uploadsDir: string;
  /** The largest file an upload may hold: 500 MB unless a test lowers it. */
  maxUploadBytes?: number | undefined;
}

const httpPlugin: FastifyPluginAsync<HttpOptions> = async (app, options) => {
  await app.register(fastifyCors, {
    origin: options.corsOrigins,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Authorization", "Content-Type", "Accept"],
    exposedHeaders: ["Retry-After"],
    credentials: true,
  });

  await app.register(fastifyCompress);

  await app.register(fastifyMultipart, {
    limits: { fileSize: options.maxUploadBytes ?? 500 * 1024 * 1024 },
  });

  await app.register(fastifyStatic, {
    root: options.uploadsDir,
    prefix: "/uploads/",
    decorateReply: false,
  });
};

export const http = fp(httpPlugin, { name: "http" });
