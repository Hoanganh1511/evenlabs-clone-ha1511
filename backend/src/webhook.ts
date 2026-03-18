import type { FastifyInstance } from 'fastify'
import { PrismaClient } from '@prisma/client'
import { paddle, getPlanFromPriceId, PLAN_LIMITS, EventName } from './services/billing'

const prisma = new PrismaClient()

export async function registerWebhookRoutes(app: FastifyInstance) {
  // Scoped content type parser — chỉ áp dụng cho routes trong plugin này
  // Lưu raw string trước khi parse JSON để Paddle verify signature
  app.addContentTypeParser('application/json', { parseAs: 'string' }, function (req, body, done) {
    ;(req as any).rawBody = body as string
    try {
      done(null, JSON.parse(body as string))
    } catch (e) {
      done(e as Error, undefined)
    }
  })

  app.post('/webhooks/paddle', async (req, reply) => {
    const signature = req.headers['paddle-signature'] as string
    const rawBody = (req as any).rawBody as string | undefined

    if (!signature || !rawBody) {
      return reply.status(400).send({ error: 'Missing signature or body' })
    }

    try {
      const event = paddle.webhooks.unmarshal(rawBody, process.env.PADDLE_WEBHOOK_SECRET!, signature)

      if (
        event.eventType === EventName.SubscriptionCreated ||
        event.eventType === EventName.SubscriptionUpdated
      ) {
        const sub = event.data as any
        const priceId: string = sub.items?.[0]?.price?.id ?? ''
        const plan = getPlanFromPriceId(priceId)

        await prisma.user.update({
          where: { paddleCustomerId: sub.customerId },
          data: {
            paddleSubscriptionId: sub.id,
            plan: plan as any,
            monthlyCharLimit: PLAN_LIMITS[plan] ?? PLAN_LIMITS.FREE,
          },
        })
      }

      if (event.eventType === EventName.SubscriptionCanceled) {
        const sub = event.data as any
        await prisma.user.update({
          where: { paddleSubscriptionId: sub.id },
          data: { plan: 'FREE', monthlyCharLimit: PLAN_LIMITS.FREE },
        })
      }

      return reply.status(200).send({ ok: true })
    } catch (err) {
      req.log.error(err, 'Paddle webhook error')
      return reply.status(400).send({ error: 'Invalid webhook' })
    }
  })
}
