import Fastify from "fastify";
import cors from "@fastify/cors";
import { fastifyTRPCPlugin } from "@trpc/server/adapters/fastify";
import { appRouter } from "./routers/_app";
import { createContext } from "./context";
import { registerWebhookRoutes } from "./webhook";
import { auth } from "./lib/auth";
import * as Sentry from "@sentry/node";

// Chỉ init Sentry khi có DSN thật
if (process.env.SENTRY_DSN && !process.env.SENTRY_DSN.includes("...")) {
  Sentry.init({
    dsn: process.env.SENTRY_DSN,
    environment: process.env.NODE_ENV ?? "development",
  });
}

async function main() {
  const server = Fastify({ logger: true });

  await server.register(cors, {
    origin: process.env.FRONTEND_URL ?? "http://localhost:3000",
    credentials: true,
  });

  // Better Auth — dùng Web API fetch handler, tương thích Fastify v5
  server.all("/api/auth/*", async (req, reply) => {
    const url = `http://${req.headers.host}${req.url}`;
    const webRequest = new Request(url, {
      method: req.method,
      headers: new Headers(req.headers as Record<string, string>),
      body:
        req.method !== "GET" && req.method !== "HEAD"
          ? JSON.stringify(req.body)
          : undefined,
    });

    const response = await auth.handler(webRequest);

    reply.status(response.status);
    response.headers.forEach((value, key) => reply.header(key, value));
    return reply.send(await response.text());
  });

  // Paddle webhook
  await server.register(registerWebhookRoutes);

  await server.register(fastifyTRPCPlugin, {
    prefix: "/trpc",
    trpcOptions: { router: appRouter, createContext },
  });

  const port = Number(process.env.PORT ?? 4000);
  await server.listen({ port, host: "0.0.0.0" });
  console.log(`Backend running on http://localhost:${port}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
