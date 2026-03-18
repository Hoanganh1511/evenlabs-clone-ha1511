import { Paddle, Environment, EventName } from '@paddle/paddle-node-sdk'
import type { PrismaClient } from '@prisma/client'
import { TRPCError } from '@trpc/server'

export const paddle = new Paddle(process.env.PADDLE_API_KEY!, {
  environment:
    process.env.NODE_ENV === 'production' ? Environment.production : Environment.sandbox,
})

// Character limits per plan — must match price IDs configured in Paddle dashboard
export const PLAN_LIMITS: Record<string, number> = {
  FREE: 10_000,
  STARTER: 30_000,
  PRO: 100_000,
  ENTERPRISE: 1_000_000,
}

export function getPlanFromPriceId(priceId: string): string {
  const map: Record<string, string> = {
    [process.env.PADDLE_PRICE_STARTER ?? '']: 'STARTER',
    [process.env.PADDLE_PRICE_PRO ?? '']: 'PRO',
    [process.env.PADDLE_PRICE_ENTERPRISE ?? '']: 'ENTERPRISE',
  }
  return map[priceId] ?? 'FREE'
}

export async function recordUsage(
  prisma: PrismaClient,
  userId: string,
  charCount: number,
): Promise<void> {
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: { monthlyCharLimit: true, monthlyCharUsed: true },
  })

  if (user.monthlyCharUsed + charCount > user.monthlyCharLimit) {
    throw new TRPCError({ code: 'FORBIDDEN', message: 'Monthly character limit exceeded' })
  }

  await prisma.user.update({
    where: { id: userId },
    data: { monthlyCharUsed: { increment: charCount } },
  })
}

async function getOrCreatePaddleCustomer(prisma: PrismaClient, userId: string): Promise<string> {
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: { paddleCustomerId: true, email: true, name: true },
  })

  if (user.paddleCustomerId) return user.paddleCustomerId

  const customer = await paddle.customers.create({
    email: user.email,
    name: user.name ?? undefined,
  })

  await prisma.user.update({
    where: { id: userId },
    data: { paddleCustomerId: customer.id },
  })

  return customer.id
}

export async function createCheckoutUrl(
  prisma: PrismaClient,
  userId: string,
  priceId: string,
): Promise<string> {
  const customerId = await getOrCreatePaddleCustomer(prisma, userId)

  const transaction = await paddle.transactions.create({
    items: [{ price: { id: priceId }, quantity: 1 }],
    customerId,
    collectionMode: 'automatic',
    customData: { userId },
  })

  if (!transaction.checkout?.url) {
    throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Failed to create checkout' })
  }

  return transaction.checkout.url
}

export async function createPortalUrl(prisma: PrismaClient, userId: string): Promise<string> {
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: { paddleCustomerId: true, paddleSubscriptionId: true },
  })

  if (!user.paddleCustomerId) {
    throw new TRPCError({ code: 'BAD_REQUEST', message: 'No billing account found' })
  }

  const session = await paddle.customerPortalSessions.create(user.paddleCustomerId, {
    subscriptionIds: user.paddleSubscriptionId ? [user.paddleSubscriptionId] : [],
  })

  return session.urls.general.overview
}

export async function getUsage(prisma: PrismaClient, userId: string) {
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: { monthlyCharUsed: true, monthlyCharLimit: true, plan: true },
  })

  return {
    used: user.monthlyCharUsed,
    limit: user.monthlyCharLimit,
    plan: user.plan,
    percent: Math.round((user.monthlyCharUsed / user.monthlyCharLimit) * 100),
  }
}

export { EventName }
