import { router } from '../trpc'
import { ttsRouter } from './tts'
import { billingRouter } from './billing'
import { voicesRouter } from './voices'

export const appRouter = router({
  tts: ttsRouter,
  billing: billingRouter,
  voices: voicesRouter,
})

export type AppRouter = typeof appRouter
