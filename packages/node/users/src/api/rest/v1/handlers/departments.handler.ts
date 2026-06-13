import { FastifyRequest, FastifyReply } from 'fastify';
import { z } from 'zod';
import { getContainer } from '../../../../shared/di/index.js';
import { parsePagination } from '../../../../shared/utils/index.js';
import { AppError } from '../../../../shared/errors/index.js';

const DepartmentStatusSchema = z.enum(['active', 'inactive']);

const ListDepartmentsQuerySchema = z.object({
  tenantId: z.string().uuid('tenantId must be a valid UUID'),
  status: DepartmentStatusSchema.optional(),
  page: z.string().optional(),
  limit: z.string().optional(),
});

const CreateDepartmentBodySchema = z.object({
  tenantId: z.string().uuid(),
  name: z.string().min(1),
  code: z.string().max(20).optional(),
  description: z.string().optional(),
});

const UpdateDepartmentBodySchema = z.object({
  tenantId: z.string().uuid(),
  name: z.string().min(1).optional(),
  code: z.string().max(20).nullable().optional(),
  description: z.string().nullable().optional(),
  status: DepartmentStatusSchema.optional(),
});

const ListBranchesQuerySchema = z.object({
  tenantId: z.string().uuid('tenantId must be a valid UUID'),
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

export async function listDepartmentsHandler(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<FastifyReply> {
  try {
    const query = ListDepartmentsQuerySchema.parse(request.query);
    const pagination = parsePagination(query);
    const { departmentService } = getContainer();

    const result = await departmentService.listDepartments(
      query.tenantId,
      { status: query.status },
      pagination,
    );

    return reply.status(200).send(result);
  } catch (err) {
    return handleError(err, reply);
  }
}

export async function createDepartmentHandler(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<FastifyReply> {
  try {
    const body = CreateDepartmentBodySchema.parse(request.body);
    const { departmentService } = getContainer();

    const department = await departmentService.createDepartment({
      tenantId: body.tenantId,
      name: body.name,
      code: body.code,
      description: body.description,
    });

    return reply.status(201).send(department);
  } catch (err) {
    return handleError(err, reply);
  }
}

export async function updateDepartmentHandler(
  request: FastifyRequest<{ Params: { id: string } }>,
  reply: FastifyReply,
): Promise<FastifyReply> {
  try {
    const body = UpdateDepartmentBodySchema.parse(request.body);
    const { departmentService } = getContainer();

    const department = await departmentService.updateDepartment(
      request.params.id,
      body.tenantId,
      {
        name: body.name,
        code: body.code,
        description: body.description,
        status: body.status,
      },
    );

    return reply.status(200).send(department);
  } catch (err) {
    return handleError(err, reply);
  }
}

export async function listBranchesHandler(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<FastifyReply> {
  try {
    const query = ListBranchesQuerySchema.parse(request.query);
    // Branches are managed by the tenants service.
    // This endpoint returns an empty array as a placeholder;
    // a real implementation would call the tenants service or read from a local cache table.
    return reply.status(200).send({
      data: [],
      meta: {
        note: 'Branch data is managed by the tenants service. Integrate via internal API.',
        tenantId: query.tenantId,
      },
    });
  } catch (err) {
    return handleError(err, reply);
  }
}
