import { z } from 'zod'
import { router, protectedProcedure } from '../trpc'
import { getPresignedUrl } from '../services/r2'
import { S3Client, PutObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'

const r2 = new S3Client({
  region: 'auto',
  endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: process.env.R2_ACCESS_KEY_ID!,
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!,
  },
})

export const voicesRouter = router({
  // Lấy danh sách voices đã clone
  list: protectedProcedure.query(async ({ ctx }) => {
    const voices = await ctx.prisma.voiceClone.findMany({
      where: { userId: ctx.userId },
      orderBy: { createdAt: 'desc' },
    })
    return voices
  }),

  // Tạo presigned URL để upload audio sample trực tiếp lên R2
  getUploadUrl: protectedProcedure
    .input(z.object({ filename: z.string(), contentType: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const key = `voice-samples/${ctx.userId}/${Date.now()}-${input.filename}`
      const command = new PutObjectCommand({
        Bucket: process.env.R2_BUCKET_NAME!,
        Key: key,
        ContentType: input.contentType,
      })
      const uploadUrl = await getSignedUrl(r2, command, { expiresIn: 300 })
      return { uploadUrl, key }
    }),

  // Lưu voice sau khi upload xong
  create: protectedProcedure
    .input(z.object({ name: z.string().min(1).max(50), description: z.string().max(200).optional(), r2Key: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const voice = await ctx.prisma.voiceClone.create({
        data: {
          userId: ctx.userId,
          name: input.name,
          description: input.description,
          r2Key: input.r2Key,
          status: 'processing',
        },
      })
      // TODO: gọi TTS model API để train voice clone
      // Tạm thời set ready sau 2s (mock)
      setTimeout(async () => {
        await ctx.prisma.voiceClone.update({
          where: { id: voice.id },
          data: { status: 'ready' },
        })
      }, 2000)
      return voice
    }),

  // Xoá voice
  delete: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const voice = await ctx.prisma.voiceClone.findFirst({
        where: { id: input.id, userId: ctx.userId },
      })
      if (!voice) throw new Error('Voice not found')

      await ctx.prisma.voiceClone.delete({ where: { id: input.id } })

      // Xoá file khỏi R2
      await r2.send(new DeleteObjectCommand({
        Bucket: process.env.R2_BUCKET_NAME!,
        Key: voice.r2Key,
      }))

      return { ok: true }
    }),
})
