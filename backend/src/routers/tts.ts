import { z } from "zod";
import { router, publicProcedure } from "../trpc";

export const ttsRouter = router({
  hello: publicProcedure
    .input(z.object({ name: z.string() }))
    .query(({ input }) => {
      return { message: `Xin chào ${input.name}!` };
    }),

  // TODO: generate — gọi TTS model, lưu file, trả về URL
  // TODO: getHistory — lấy danh sách file đã tạo
});
