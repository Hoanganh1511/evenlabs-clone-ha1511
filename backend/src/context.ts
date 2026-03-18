import type { CreateFastifyContextOptions } from '@trpc/server/adapters/fastify'
import { PrismaClient } from '@prisma/client'
import { auth } from './lib/auth'

const prisma = new PrismaClient()

export async function createContext({ req }: CreateFastifyContextOptions) {
  // Better Auth đọc session từ cookie tự động
  const session = await auth.api.getSession({
    headers: new Headers(req.headers as Record<string, string>),
  })

  return {
    prisma,
    userId: session?.user?.id ?? null,
  }
}

export type Context = Awaited<ReturnType<typeof createContext>>
