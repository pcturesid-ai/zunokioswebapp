export type SubscriptionStatus = 'trialing' | 'active' | 'past_due' | 'canceled';

export interface Plan {
  id: string;
  code: 'free' | 'pro' | 'juragan';
  name: string;
  monthlyPriceIdr: number;
  maxKasir: number;
  maxProduk: number;
}

export interface Subscription {
  id: string;
  kios_id: string;
  plan_id: string;
  status: SubscriptionStatus;
  current_period_end: string;
}
