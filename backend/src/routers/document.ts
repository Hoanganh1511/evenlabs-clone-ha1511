import { z } from "zod";
import { router, protectedProcedure } from "../trpc";
import { reviewDocument } from "../services/gemini";

export const documentRouter = router({
  analyze: protectedProcedure
    .input(
      z.object({
        filename: z.string().min(1),
        text: z.string().min(10).max(50000),
        type: z.enum(["contract", "report", "letter", "other"]).optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const result = await reviewDocument(input.text);

      const doc = await ctx.prisma.document.create({
        data: {
          userId: ctx.userId,
          filename: input.filename,
          r2Key: "",
          type: input.type,
          review: {
            create: {
              summary: result.summary,
              risks: result.risks as object[],
              keyTerms: result.keyTerms as object[],
            },
          },
        },
        include: { review: true },
      });

      return doc;
    }),

  list: protectedProcedure.query(async ({ ctx }) => {
    return ctx.prisma.document.findMany({
      where: { userId: ctx.userId },
      include: { review: true },
      orderBy: { createdAt: "desc" },
    });
  }),

  getById: protectedProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ ctx, input }) => {
      return ctx.prisma.document.findFirst({
        where: { id: input.id, userId: ctx.userId },
        include: { review: true },
      });
    }),
});
