import { FastifyInstance } from 'fastify';
import {
  listUsersHandler,
  inviteUserHandler,
  getUserHandler,
  updateUserHandler,
  deactivateUserHandler,
  reactivateUserHandler,
  resetPasswordHandler,
  forceLogoutHandler,
} from './handlers/users.handler.js';
import {
  listDepartmentsHandler,
  createDepartmentHandler,
  updateDepartmentHandler,
  listBranchesHandler,
} from './handlers/departments.handler.js';

export async function registerRoutes(app: FastifyInstance): Promise<void> {
  app.register(async (api) => {
    // --- Users ---
    api.get('/users', listUsersHandler);
    api.post('/users', inviteUserHandler);

    api.get('/users/:id', getUserHandler);
    api.patch('/users/:id', updateUserHandler);

    api.post('/users/:id/deactivate', deactivateUserHandler);
    api.post('/users/:id/reactivate', reactivateUserHandler);
    api.post('/users/:id/reset-password', resetPasswordHandler);
    api.post('/users/:id/force-logout', forceLogoutHandler);

    // --- Departments ---
    api.get('/departments', listDepartmentsHandler);
    api.post('/departments', createDepartmentHandler);
    api.patch('/departments/:id', updateDepartmentHandler);

    // --- Branches (read-only; managed by tenants service) ---
    api.get('/branches', listBranchesHandler);
  }, { prefix: '/api/v1' });
}
