export type SubscriptionPlan = 'trial' | 'starter' | 'professional' | 'enterprise';
export type SubscriptionStatus = 'active' | 'trial' | 'suspended' | 'expired' | 'cancelled';
export type BillingCycle = 'monthly' | 'yearly';

export interface Subscription {
  id: string;
  tenantId: string;
  plan: SubscriptionPlan;
  billingCycle: BillingCycle;
  startDate: string;
  endDate: string | null;
  status: SubscriptionStatus;
  autoRenew: boolean;
  gracePeriodDays: number;
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateSubscriptionRequest {
  tenantId: string;
  plan: SubscriptionPlan;
  billingCycle?: BillingCycle;
  startDate: string;
  endDate?: string;
  autoRenew?: boolean;
  gracePeriodDays?: number;
  notes?: string;
}

export interface UpdateSubscriptionRequest {
  plan?: SubscriptionPlan;
  billingCycle?: BillingCycle;
  endDate?: string;
  autoRenew?: boolean;
  gracePeriodDays?: number;
  notes?: string;
}

export interface SubscriptionFilters {
  tenantId?: string;
  status?: SubscriptionStatus;
  plan?: SubscriptionPlan;
}

export interface Pagination {
  limit: number;
  offset: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
}

/** Duration added when renewing a subscription, by billing cycle */
export const RENEWAL_DURATION_DAYS: Record<BillingCycle, number> = {
  monthly: 30,
  yearly: 365,
};
