import { FastifyRequest, FastifyReply } from 'fastify';
import { z } from 'zod';
import { getContainer } from '../../../../shared/di/index.js';
import { parsePagination } from '../../../../shared/utils/index.js';
import { AppError } from '../../../../shared/errors/index.js';

const UserRoleSchema = z.enum([
  'platform_admin',
  'hospital_admin',
  'receptionist',
  'clinician',
  'cashier',
  'pharmacist',
  'lab_technician',
  'inventory_officer',
  'auditor',
]);

const UserStatusSchema = z.enum(['active', 'inactive', 'invited', 'locked']);

const ListUsersQuerySchema = z.object({
  tenantId: z.string().uuid('tenantId must be a valid UUID'),
  role: UserRoleSchema.optional(),
  status: UserStatusSchema.optional(),
  departmentId: z.string().uuid().optional(),
  branchId: z.string().uuid().optional(),
  search: z.string().optional(),
  page: z.string().optional(),
  limit: z.string().optional(),
});

const InviteUserBodySchema = z.object({
  tenantId: z.string().uuid(),
  email: z.string().email(),
  role: UserRoleSchema,
  firstName: z.string().optional(),
  lastName: z.string().optional(),
  departmentId: z.string().uuid().optional(),
  branchId: z.string().uuid().optional(),
});

const GetUserQuerySchema = z.object({
  tenantId: z.string().uuid('tenantId must be a valid UUID'),
});

const UpdateUserBodySchema = z.object({
  tenantId: z.string().uuid(),
  firstName: z.string().optional(),
  lastName: z.string().optional(),
  role: UserRoleSchema.optional(),
  departmentId: z.string().uuid().nullable().optional(),
  branchId: z.string().uuid().nullable().optional(),
  phone: z.string().nullable().optional(),
});

const TenantBodySchema = z.object({
  tenantId: z.string().uuid(),
});

function handleError(err: unknown, reply: FastifyReply): FastifyReply {
  if (err instanceof AppError) {
    return reply.status(err.statusCode).send({
      code: err.code,
      message: err.message,
      details: err.details,
    });
  }
  return reply.status(500).send({ code: 'INTERNAL_ERROR', message: 'An unexpected error occurred' });
}

export async function listUsersHandler(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<FastifyReply> {
  try {
    const query = ListUsersQuerySchema.parse(request.query);
    const pagination = parsePagination(query);
    const { userService } = getContainer();

    const result = await userService.listUsers(
      query.tenantId,
      {
        role: query.role,
        status: query.status,
        departmentId: query.departmentId,
        branchId: query.branchId,
        search: query.search,
      },
      pagination,
    );

    return reply.status(200).send(result);
  } catch (err) {
    return handleError(err, reply);
  }
}

export async function inviteUserHandler(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<FastifyReply> {
  try {
    const body = InviteUserBodySchema.parse(request.body);
    const { userService } = getContainer();

    const result = await userService.inviteUser(body.tenantId, {
      tenantId: body.tenantId,
      email: body.email,
      role: body.role,
      firstName: body.firstName,
      lastName: body.lastName,
      departmentId: body.departmentId,
      branchId: body.branchId,
    });

    return reply.status(201).send(result);
  } catch (err) {
    return handleError(err, reply);
  }
}

export async function getUserHandler(
  request: FastifyRequest<{ Params: { id: string } }>,
  reply: FastifyReply,
): Promise<FastifyReply> {
  try {
    const query = GetUserQuerySchema.parse(request.query);
    const { userService } = getContainer();
    const user = await userService.getUser(request.params.id, query.tenantId);
    return reply.status(200).send(user);
  } catch (err) {
    return handleError(err, reply);
  }
}

export async function updateUserHandler(
  request: FastifyRequest<{ Params: { id: string } }>,
  reply: FastifyReply,
): Promise<FastifyReply> {
  try {
    const body = UpdateUserBodySchema.parse(request.body);
    const { userService } = getContainer();
    const user = await userService.updateUser(request.params.id, body.tenantId, {
      firstName: body.firstName,
      lastName: body.lastName,
      role: body.role,
      departmentId: body.departmentId,
      branchId: body.branchId,
      phone: body.phone,
    });
    return reply.status(200).send(user);
  } catch (err) {
    return handleError(err, reply);
  }
}

export async function deactivateUserHandler(
  request: FastifyRequest<{ Params: { id: string } }>,
  reply: FastifyReply,
): Promise<FastifyReply> {
  try {
    const body = TenantBodySchema.parse(request.body);
    const { userService } = getContainer();
    const user = await userService.deactivateUser(request.params.id, body.tenantId);
    return reply.status(200).send(user);
  } catch (err) {
    return handleError(err, reply);
  }
}

export async function reactivateUserHandler(
  request: FastifyRequest<{ Params: { id: string } }>,
  reply: FastifyReply,
): Promise<FastifyReply> {
  try {
    const body = TenantBodySchema.parse(request.body);
    const { userService } = getContainer();
    const user = await userService.reactivateUser(request.params.id, body.tenantId);
    return reply.status(200).send(user);
  } catch (err) {
    return handleError(err, reply);
  }
}

export async function resetPasswordHandler(
  request: FastifyRequest<{ Params: { id: string } }>,
  reply: FastifyReply,
): Promise<FastifyReply> {
  try {
    const body = TenantBodySchema.parse(request.body);
    const { userService } = getContainer();
    await userService.triggerPasswordReset(request.params.id, body.tenantId);
    return reply.status(200).send({ message: 'Password reset triggered successfully' });
  } catch (err) {
    return handleError(err, reply);
  }
}

export async function forceLogoutHandler(
  request: FastifyRequest<{ Params: { id: string } }>,
  reply: FastifyReply,
): Promise<FastifyReply> {
  try {
    const body = TenantBodySchema.parse(request.body);
    const { userService } = getContainer();
    await userService.forceLogout(request.params.id, body.tenantId);
    return reply.status(200).send({ message: 'User sessions revoked successfully' });
  } catch (err) {
    return handleError(err, reply);
  }
}
