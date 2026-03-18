import { z } from 'zod'
import { router, protectedProcedure } from '../trpc'
import { createCheckoutUrl, createPortalUrl, getUsage } from '../services/billing'

export const billingRouter = router({
  getSubscription: protectedProcedure.query(async ({ ctx }) => {
    return ctx.prisma.user.findUnique({
      where: { id: ctx.userId },
      select: { paddleCustomerId: true, paddleSubscriptionId: true, plan: true },
    })
  }),

  createCheckout: protectedProcedure
    .input(z.object({ priceId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const url = await createCheckoutUrl(ctx.prisma, ctx.userId, input.priceId)
      return { url }
    }),

  createPortal: protectedProcedure.mutation(async ({ ctx }) => {
    const url = await createPortalUrl(ctx.prisma, ctx.userId)
    return { url }
  }),

  getUsage: protectedProcedure.query(async ({ ctx }) => {
    return getUsage(ctx.prisma, ctx.userId)
  }),
})
