import type { FastifyInstance } from 'fastify';
import type { Container } from '../../../shared/di/index';
import { tenantsHandler } from './handlers/tenants.handler';
import { subscriptionsHandler } from './handlers/subscriptions.handler';
import { licenseKeysHandler } from './handlers/license-keys.handler';
import { dashboardHandler } from './handlers/dashboard.handler';

const PREFIX = '/admin';

export async function registerRoutes(
  app: FastifyInstance,
  container: Container,
): Promise<void> {
  await app.register(
    async (adminRouter) => {
      // ── Tenants ───────────────────────────────────────────────────────────
      adminRouter.get('/tenants', tenantsHandler.list(container));
      adminRouter.post('/tenants', tenantsHandler.create(container));
      adminRouter.get('/tenants/:id', tenantsHandler.getOne(container));
      adminRouter.put('/tenants/:id', tenantsHandler.update(container));
      adminRouter.delete('/tenants/:id', tenantsHandler.remove(container));
      adminRouter.post('/tenants/:id/activate', tenantsHandler.activate(container));
      adminRouter.post('/tenants/:id/suspend', tenantsHandler.suspend(container));
      adminRouter.post('/tenants/:id/reactivate', tenantsHandler.reactivate(container));

      // ── Subscriptions ─────────────────────────────────────────────────────
      adminRouter.get('/subscriptions', subscriptionsHandler.list(container));
      adminRouter.post('/subscriptions', subscriptionsHandler.create(container));
      adminRouter.get('/subscriptions/:id', subscriptionsHandler.getOne(container));
      adminRouter.put('/subscriptions/:id', subscriptionsHandler.update(container));
      adminRouter.post('/subscriptions/:id/renew', subscriptionsHandler.renew(container));
      adminRouter.post('/subscriptions/:id/suspend', subscriptionsHandler.suspend(container));

      // ── License Keys ──────────────────────────────────────────────────────
      adminRouter.get('/license-keys', licenseKeysHandler.list(container));
      adminRouter.post('/license-keys', licenseKeysHandler.generate(container));
      adminRouter.post('/license-keys/:id/revoke', licenseKeysHandler.revoke(container));
      adminRouter.post('/license-keys/:id/regenerate', licenseKeysHandler.regenerate(container));

      // ── Branches ──────────────────────────────────────────────────────────
      adminRouter.get('/branches', tenantsHandler.listBranches(container));
      adminRouter.post('/branches', tenantsHandler.createBranch(container));
      adminRouter.get('/branches/:id', tenantsHandler.getBranch(container));
      adminRouter.put('/branches/:id', tenantsHandler.updateBranch(container));
      adminRouter.delete('/branches/:id', tenantsHandler.deleteBranch(container));

      // ── Dashboard ─────────────────────────────────────────────────────────
      adminRouter.get('/dashboard', dashboardHandler.getMetrics(container));
    },
    { prefix: PREFIX },
  );
}
