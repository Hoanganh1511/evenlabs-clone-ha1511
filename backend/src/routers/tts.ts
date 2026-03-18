import { z } from 'zod'
import { router, protectedProcedure } from '../trpc'
import { generateSpeech } from '../services/tts'
import { uploadToR2, getPresignedUrl } from '../services/r2'
import { recordUsage } from '../services/billing'

export const ttsRouter = router({
  generate: protectedProcedure
    .input(
      z.object({
        text: z.string().min(1).max(5000),
        voiceId: z.string(),
        outputFormat: z.enum(['mp3', 'wav', 'ogg']).default('mp3'),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const charCount = input.text.length

      await recordUsage(ctx.prisma, ctx.userId, charCount)

      const audioBuffer = await generateSpeech({
        text: input.text,
        voiceId: input.voiceId,
        format: input.outputFormat,
      })

      const key = `audio/${ctx.userId}/${Date.now()}.${input.outputFormat}`
      await uploadToR2(key, audioBuffer, `audio/${input.outputFormat}`)
      const url = await getPresignedUrl(key, 3600)

      const audio = await ctx.prisma.audioFile.create({
        data: {
          userId: ctx.userId,
          r2Key: key,
          text: input.text,
          voiceId: input.voiceId,
          charCount,
          format: input.outputFormat,
        },
      })

      return { audioId: audio.id, url }
    }),

  list: protectedProcedure
    .input(
      z.object({
        limit: z.number().min(1).max(100).default(20),
        cursor: z.string().optional(),
      }),
    )
    .query(async ({ ctx, input }) => {
      const items = await ctx.prisma.audioFile.findMany({
        where: { userId: ctx.userId },
        take: input.limit + 1,
        cursor: input.cursor ? { id: input.cursor } : undefined,
        orderBy: { createdAt: 'desc' },
      })

      let nextCursor: string | undefined
      if (items.length > input.limit) {
        nextCursor = items.pop()!.id
      }

      return { items, nextCursor }
    }),

  getHistory: protectedProcedure.query(async ({ ctx }) => {
    const files = await ctx.prisma.audioFile.findMany({
      where: { userId: ctx.userId },
      orderBy: { createdAt: 'desc' },
      take: 50,
    })

    const withUrls = await Promise.all(
      files.map(async (f: typeof files[number]) => ({
        ...f,
        fileUrl: await getPresignedUrl(f.r2Key, 3600),
      }))
    )

    return withUrls
  }),
})
