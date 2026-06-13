import { trace, SpanStatusCode } from '@opentelemetry/api';
import { NotFoundError, ConflictError } from '../../shared/errors/index';
import { SubscriptionRepository } from './repository';
import type {
  Subscription,
  CreateSubscriptionRequest,
  UpdateSubscriptionRequest,
  SubscriptionFilters,
  Pagination,
  PaginatedResponse,
  RENEWAL_DURATION_DAYS,
} from './types';
import { RENEWAL_DURATION_DAYS as RENEWAL_DAYS } from './types';

const tracer = trace.getTracer('node.tenants');

export class SubscriptionService {
  constructor(private readonly repository: SubscriptionRepository) {}

  async listSubscriptions(
    filters: SubscriptionFilters,
    pagination: Pagination,
  ): Promise<PaginatedResponse<Subscription>> {
    return tracer.startActiveSpan('SubscriptionService.list', async (span) => {
      try {
        const { rows, total } = await this.repository.findAll(filters, pagination);
        span.setAttribute('subscriptions.count', rows.length);
        span.setStatus({ code: SpanStatusCode.OK });
        return { data: rows, total };
      } catch (err) {
        span.recordException(err as Error);
        span.setStatus({ code: SpanStatusCode.ERROR });
        throw err;
      } finally {
        span.end();
      }
    });
  }

  async getById(id: string): Promise<Subscription> {
    return tracer.startActiveSpan('SubscriptionService.getById', async (span) => {
      try {
        span.setAttribute('subscription.id', id);
        const sub = await this.repository.findById(id);
        if (!sub) throw new NotFoundError('Subscription', id);
        span.setStatus({ code: SpanStatusCode.OK });
        return sub;
      } catch (err) {
        span.recordException(err as Error);
        span.setStatus({ code: SpanStatusCode.ERROR });
        throw err;
      } finally {
        span.end();
      }
    });
  }

  async createSubscription(data: CreateSubscriptionRequest): Promise<Subscription> {
    return tracer.startActiveSpan('SubscriptionService.create', async (span) => {
      try {
        span.setAttribute('tenant.id', data.tenantId);
        span.setAttribute('subscription.plan', data.plan);
        const subscription = await this.repository.create(data);
        span.setAttribute('subscription.id', subscription.id);
        span.setStatus({ code: SpanStatusCode.OK });
        return subscription;
      } catch (err) {
        span.recordException(err as Error);
        span.setStatus({ code: SpanStatusCode.ERROR });
        throw err;
      } finally {
        span.end();
      }
    });
  }

  async updateSubscription(id: string, data: UpdateSubscriptionRequest): Promise<Subscription> {
    return tracer.startActiveSpan('SubscriptionService.update', async (span) => {
      try {
        span.setAttribute('subscription.id', id);
        const existing = await this.repository.findById(id);
        if (!existing) throw new NotFoundError('Subscription', id);

        const updated = await this.repository.update(id, data);
        if (!updated) throw new NotFoundError('Subscription', id);
        span.setStatus({ code: SpanStatusCode.OK });
        return updated;
      } catch (err) {
        span.recordException(err as Error);
        span.setStatus({ code: SpanStatusCode.ERROR });
        throw err;
      } finally {
        span.end();
      }
    });
  }

  async renewSubscription(id: string): Promise<Subscription> {
    return tracer.startActiveSpan('SubscriptionService.renew', async (span) => {
      try {
        span.setAttribute('subscription.id', id);
        const sub = await this.repository.findById(id);
        if (!sub) throw new NotFoundError('Subscription', id);
        if (sub.status === 'cancelled') {
          throw new ConflictError('Cannot renew a cancelled subscription');
        }

        const durationDays = RENEWAL_DAYS[sub.billingCycle];
        const baseDate = sub.endDate ? new Date(sub.endDate) : new Date();
        const newEndDate = new Date(baseDate);
        newEndDate.setDate(newEndDate.getDate() + durationDays);
        const newEndDateStr = newEndDate.toISOString().split('T')[0];

        await this.repository.updateEndDate(id, newEndDateStr);
        span.setAttribute('subscription.newEndDate', newEndDateStr);
        span.setStatus({ code: SpanStatusCode.OK });

        const updated = await this.repository.findById(id);
        return updated!;
      } catch (err) {
        span.recordException(err as Error);
        span.setStatus({ code: SpanStatusCode.ERROR });
        throw err;
      } finally {
        span.end();
      }
    });
  }

  async suspendSubscription(id: string, reason: string): Promise<void> {
    return tracer.startActiveSpan('SubscriptionService.suspend', async (span) => {
      try {
        span.setAttribute('subscription.id', id);
        const sub = await this.repository.findById(id);
        if (!sub) throw new NotFoundError('Subscription', id);
        if (sub.status === 'suspended') {
          throw new ConflictError('Subscription is already suspended');
        }
        span.setAttribute('subscription.suspendReason', reason);
        await this.repository.updateStatus(id, 'suspended');
        span.setStatus({ code: SpanStatusCode.OK });
      } catch (err) {
        span.recordException(err as Error);
        span.setStatus({ code: SpanStatusCode.ERROR });
        throw err;
      } finally {
        span.end();
      }
    });
  }

  async getByTenantId(tenantId: string): Promise<Subscription[]> {
    return this.repository.findByTenantId(tenantId);
  }

  /**
   * Background job logic — marks subscriptions as expired when end_date has passed.
   * Called by a scheduler or cron job; returns the number of subscriptions expired.
   */
  async checkAndExpireSubscriptions(): Promise<number> {
    return tracer.startActiveSpan('SubscriptionService.checkAndExpire', async (span) => {
      try {
        const expired = await this.repository.findExpiredActive();
        await Promise.all(
          expired.map((sub) => this.repository.updateStatus(sub.id, 'expired')),
        );
        span.setAttribute('subscriptions.expired', expired.length);
        span.setStatus({ code: SpanStatusCode.OK });
        return expired.length;
      } catch (err) {
        span.recordException(err as Error);
        span.setStatus({ code: SpanStatusCode.ERROR });
        throw err;
      } finally {
        span.end();
      }
    });
  }
}
