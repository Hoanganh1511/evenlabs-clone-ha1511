'use client'

import { trpc } from '@/lib/trpc'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { Separator } from '@/components/ui/separator'
import { Loader2, CheckCircle2 } from 'lucide-react'
import { cn } from '@/lib/utils'

const PLANS = [
  {
    name: 'Free',
    price: '$0',
    chars: '10,000 chars/mo',
    features: ['10k characters/month', '6 voices', 'MP3 download'],
    priceId: '',
  },
  {
    name: 'Starter',
    price: '$5',
    chars: '100,000 chars/mo',
    features: ['100k characters/month', '6 voices', 'MP3 + WAV', 'API access'],
    priceId: process.env.NEXT_PUBLIC_PADDLE_STARTER_PRICE_ID ?? '',
    highlight: true,
  },
  {
    name: 'Pro',
    price: '$22',
    chars: '500,000 chars/mo',
    features: ['500k characters/month', '20+ voices', 'All formats', 'Priority support'],
    priceId: process.env.NEXT_PUBLIC_PADDLE_PRO_PRICE_ID ?? '',
  },
]

export default function BillingPage() {
  const { data: usage, isLoading } = trpc.billing.getUsage.useQuery()
  const { data: subscription } = trpc.billing.getSubscription.useQuery()

  const createCheckout = trpc.billing.createCheckout.useMutation({
    onSuccess: ({ url }) => { if (url) window.location.href = url },
  })
  const createPortal = trpc.billing.createPortal.useMutation({
    onSuccess: ({ url }) => { if (url) window.open(url, '_blank') },
  })

  const currentPlan = subscription?.plan ?? 'FREE'
  const used = usage?.used ?? 0
  const limit = usage?.limit ?? 10000
  const usagePct = Math.min((used / limit) * 100, 100)

  return (
    <div className="max-w-2xl mx-auto px-6 py-10 space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Billing</h1>
        <p className="text-sm text-muted-foreground mt-1">Manage your subscription and usage</p>
      </div>

      {/* Usage */}
      <div className="space-y-3">
        <h2 className="text-sm font-medium">Usage this month</h2>
        {isLoading ? (
          <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
        ) : (
          <div className="space-y-2">
            <Progress value={usagePct} className="h-2" />
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>{used.toLocaleString()} used</span>
              <span>{limit.toLocaleString()} limit</span>
            </div>
          </div>
        )}
      </div>

      {subscription?.paddleSubscriptionId && (
        <Button variant="outline" size="sm" onClick={() => createPortal.mutate()} disabled={createPortal.isPending}>
          {createPortal.isPending && <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />}
          Manage subscription
        </Button>
      )}

      <Separator />

      {/* Plans */}
      <div className="space-y-3">
        <h2 className="text-sm font-medium">Plans</h2>
        <div className="space-y-2">
          {PLANS.map((plan) => {
            const isCurrent = currentPlan === plan.name.toUpperCase()
            return (
              <div
                key={plan.name}
                className={cn(
                  'flex items-center justify-between rounded-lg border px-4 py-4',
                  plan.highlight ? 'border-foreground/40' : 'border-border',
                  isCurrent && 'bg-secondary/40'
                )}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium">{plan.name}</span>
                    {isCurrent && <span className="text-xs text-muted-foreground border border-border rounded px-1.5 py-0.5">Current</span>}
                    {plan.highlight && !isCurrent && <span className="text-xs text-muted-foreground border border-border rounded px-1.5 py-0.5">Popular</span>}
                  </div>
                  <p className="text-xs text-muted-foreground">{plan.chars}</p>
                  <ul className="flex flex-wrap gap-x-3 gap-y-0.5 mt-1">
                    {plan.features.map((f) => (
                      <li key={f} className="flex items-center gap-1 text-xs text-muted-foreground">
                        <CheckCircle2 className="h-3 w-3 shrink-0" />
                        {f}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="flex items-center gap-4 shrink-0 ml-4">
                  <span className="text-base font-semibold">{plan.price}<span className="text-xs font-normal text-muted-foreground">/mo</span></span>
                  {!isCurrent && plan.priceId && (
                    <Button
                      size="sm"
                      variant={plan.highlight ? 'default' : 'outline'}
                      disabled={createCheckout.isPending}
                      onClick={() => createCheckout.mutate({ priceId: plan.priceId })}
                    >
                      {createCheckout.isPending && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
                      Upgrade
                    </Button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
