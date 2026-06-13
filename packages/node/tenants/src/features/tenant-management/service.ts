import { trace, SpanStatusCode } from '@opentelemetry/api';
import { ConflictError, NotFoundError } from '../../shared/errors/index';
import { TenantRepository } from './repository';
import type {
  Tenant,
  Branch,
  TenantListItem,
  CreateTenantRequest,
  UpdateTenantRequest,
  CreateBranchRequest,
  UpdateBranchRequest,
  TenantFilters,
  BranchFilters,
  Pagination,
  PaginatedResponse,
  PlatformMetrics,
} from './types';

const tracer = trace.getTracer('node.tenants');

export class TenantService {
  constructor(private readonly repository: TenantRepository) {}

  async listTenants(
    filters: TenantFilters,
    pagination: Pagination,
  ): Promise<PaginatedResponse<TenantListItem>> {
    return tracer.startActiveSpan('TenantService.listTenants', async (span) => {
      try {
        const { rows, total } = await this.repository.findAll(filters, pagination);
        span.setAttribute('tenants.count', rows.length);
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

  async getTenant(id: string): Promise<Tenant> {
    return tracer.startActiveSpan('TenantService.getTenant', async (span) => {
      try {
        span.setAttribute('tenant.id', id);
        const tenant = await this.repository.findById(id);
        if (!tenant) throw new NotFoundError('Tenant', id);
        span.setStatus({ code: SpanStatusCode.OK });
        return tenant;
      } catch (err) {
        span.recordException(err as Error);
        span.setStatus({ code: SpanStatusCode.ERROR });
        throw err;
      } finally {
        span.end();
      }
    });
  }

  async createTenant(data: CreateTenantRequest): Promise<Tenant> {
    return tracer.startActiveSpan('TenantService.createTenant', async (span) => {
      try {
        span.setAttribute('tenant.code', data.code);

        const tenant = await this.repository.create(data);
        // Create default headquarters branch as part of tenant creation
        await this.repository.createBranch({
          tenantId: tenant.id,
          name: `${data.name} HQ`,
          email: data.contactEmail,
          phone: data.contactPhone,
          address: data.address,
          isHeadquarters: true,
        });

        span.setAttribute('tenant.id', tenant.id);
        span.setStatus({ code: SpanStatusCode.OK });
        return tenant;
      } catch (err) {
        span.recordException(err as Error);
        span.setStatus({ code: SpanStatusCode.ERROR });
        throw err;
      } finally {
        span.end();
      }
    });
  }

  async updateTenant(id: string, data: UpdateTenantRequest): Promise<Tenant> {
    return tracer.startActiveSpan('TenantService.updateTenant', async (span) => {
      try {
        span.setAttribute('tenant.id', id);
        const tenant = await this.repository.update(id, data);
        if (!tenant) throw new NotFoundError('Tenant', id);
        span.setStatus({ code: SpanStatusCode.OK });
        return tenant;
      } catch (err) {
        span.recordException(err as Error);
        span.setStatus({ code: SpanStatusCode.ERROR });
        throw err;
      } finally {
        span.end();
      }
    });
  }

  async deleteTenant(id: string): Promise<void> {
    return tracer.startActiveSpan('TenantService.deleteTenant', async (span) => {
      try {
        span.setAttribute('tenant.id', id);
        const existing = await this.repository.findById(id);
        if (!existing) throw new NotFoundError('Tenant', id);
        await this.repository.softDelete(id);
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

  async activateTenant(id: string): Promise<void> {
    return tracer.startActiveSpan('TenantService.activateTenant', async (span) => {
      try {
        span.setAttribute('tenant.id', id);
        const tenant = await this.repository.findById(id);
        if (!tenant) throw new NotFoundError('Tenant', id);
        if (tenant.status === 'active') {
          throw new ConflictError('Tenant is already active');
        }
        await this.repository.updateStatus(id, 'active');
        span.setAttribute('tenant.previousStatus', tenant.status);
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

  async suspendTenant(id: string, reason: string): Promise<void> {
    return tracer.startActiveSpan('TenantService.suspendTenant', async (span) => {
      try {
        span.setAttribute('tenant.id', id);
        const tenant = await this.repository.findById(id);
        if (!tenant) throw new NotFoundError('Tenant', id);
        if (tenant.status === 'suspended') {
          throw new ConflictError('Tenant is already suspended');
        }
        // reason is logged but not stored on the tenant table itself (use audit log in Stage 1+)
        span.setAttribute('tenant.suspendReason', reason);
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

  async reactivateTenant(id: string): Promise<void> {
    return tracer.startActiveSpan('TenantService.reactivateTenant', async (span) => {
      try {
        span.setAttribute('tenant.id', id);
        const tenant = await this.repository.findById(id);
        if (!tenant) throw new NotFoundError('Tenant', id);
        if (tenant.status !== 'suspended') {
          throw new ConflictError('Only suspended tenants can be reactivated');
        }
        await this.repository.updateStatus(id, 'active');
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

  async getPlatformMetrics(): Promise<PlatformMetrics> {
    return tracer.startActiveSpan('TenantService.getPlatformMetrics', async (span) => {
      try {
        const [statusCounts, newSignups, expiringIn30Days, totalBranches] = await Promise.all([
          this.repository.countByStatus(),
          this.repository.getRecentSignups(30),
          this.repository.findExpiring(30),
          this.repository.countBranches(),
        ]);

        const byStatus = Object.fromEntries(
          statusCounts.map(({ status, count }) => [status, count]),
        );

        const metrics: PlatformMetrics = {
          totalTenants: statusCounts.reduce((sum, s) => sum + s.count, 0),
          activeTenants: byStatus.active ?? 0,
          trialTenants: byStatus.trial ?? 0,
          suspendedTenants: byStatus.suspended ?? 0,
          expiredTenants: byStatus.expired ?? 0,
          newSignupsLast30Days: newSignups,
          expiringIn30Days,
          totalBranches,
          totalActiveLicenses: 0, // Populated by LicenseService in Stage 1+ via aggregate query
          subscriptionBreakdown: {},
        };

        span.setAttribute('metrics.totalTenants', metrics.totalTenants);
        span.setStatus({ code: SpanStatusCode.OK });
        return metrics;
      } catch (err) {
        span.recordException(err as Error);
        span.setStatus({ code: SpanStatusCode.ERROR });
        throw err;
      } finally {
        span.end();
      }
    });
  }

  // ── Branch methods ─────────────────────────────────────────────────────────

  async listBranches(
    filters: BranchFilters,
  ): Promise<{ data: Branch[]; total: number }> {
    const branches = await this.repository.findBranches(filters);
    return { data: branches, total: branches.length };
  }

  async createBranch(data: CreateBranchRequest): Promise<Branch> {
    const tenant = await this.repository.findById(data.tenantId);
    if (!tenant) throw new NotFoundError('Tenant', data.tenantId);
    return this.repository.createBranch(data);
  }

  async getBranch(id: string): Promise<Branch | null> {
    return this.repository.findBranchById(id);
  }

  async updateBranch(id: string, data: UpdateBranchRequest): Promise<Branch> {
    const branch = await this.repository.updateBranch(id, data);
    if (!branch) throw new NotFoundError('Branch', id);
    return branch;
  }

  async deleteBranch(id: string): Promise<void> {
    const branch = await this.repository.findBranchById(id);
    if (!branch) throw new NotFoundError('Branch', id);
    await this.repository.softDeleteBranch(id);
  }
}
