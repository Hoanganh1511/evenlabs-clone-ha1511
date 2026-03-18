import { router } from "../trpc";
import { ttsRouter } from "./tts";
import { documentRouter } from "./document";
export const appRouter = router({
  tts: ttsRouter,
  document: documentRouter,
});

export type AppRouter = typeof appRouter;
