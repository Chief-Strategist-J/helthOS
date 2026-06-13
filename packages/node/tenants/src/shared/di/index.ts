import { Pool } from 'pg';
import { TenantRepository, TenantService } from '../../features/tenant-management/index';
import { SubscriptionRepository, SubscriptionService } from '../../features/subscription-management/index';
import { LicenseRepository, LicenseService } from '../../features/license-management/index';

export interface Container {
  pool: Pool;
  tenantService: TenantService;
  subscriptionService: SubscriptionService;
  licenseService: LicenseService;
}

function buildPool(): Pool {
  return new Pool({
    connectionString: process.env.DATABASE_URL,
    max: parseInt(process.env.DB_POOL_MAX ?? '10', 10),
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000,
  });
}

export function buildContainer(): Container {
  const pool = buildPool();

  const tenantRepository = new TenantRepository(pool);
  const subscriptionRepository = new SubscriptionRepository(pool);
  const licenseRepository = new LicenseRepository(pool);

  const tenantService = new TenantService(tenantRepository);
  const subscriptionService = new SubscriptionService(subscriptionRepository);
  const licenseService = new LicenseService(licenseRepository);

  return {
    pool,
    tenantService,
    subscriptionService,
    licenseService,
  };
}

/** Singleton container — built once at startup */
export const container: Container = buildContainer();
