import { FastifyRequest, FastifyReply } from 'fastify';
import { z } from 'zod';
import { getContainer } from '../../../../shared/di';
import { requireTenantId } from '../../../../shared/utils';
import { isLabError } from '../../../../shared/errors';

const CreateOrderSchema = z.object({
  patientId: z.string().uuid(),
  encounterId: z.string().uuid().optional(),
  requestedBy: z.string().uuid(),
  priority: z.enum(['routine', 'urgent', 'stat']).optional(),
  notes: z.string().optional(),
  tests: z.array(
    z.object({
      testId: z.string().uuid(),
      priority: z.enum(['routine', 'urgent', 'stat']).optional(),
    })
  ).min(1),
});

const UpdateStatusSchema = z.object({
  status: z.enum(['pending', 'sample_collected', 'processing', 'completed', 'cancelled']),
});

const ListQuerySchema = z.object({
  status: z.enum(['pending', 'sample_collected', 'processing', 'completed', 'cancelled']).optional(),
  patientId: z.string().uuid().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  offset: z.coerce.number().int().min(0).default(0),
});

function sendError(reply: FastifyReply, error: unknown) {
  if (isLabError(error)) {
    return reply.status(error.statusCode).send({
      error: error.code,
      message: error.message,
      statusCode: error.statusCode,
    });
  }
  return reply.status(500).send({ error: 'INTERNAL_ERROR', message: 'An unexpected error occurred', statusCode: 500 });
}

export async function listOrdersHandler(request: FastifyRequest, reply: FastifyReply) {
  try {
    const tenantId = requireTenantId(request.headers as Record<string, string>);
    const query = ListQuerySchema.parse(request.query);
    const { labOrderService } = getContainer();
    const result = await labOrderService.listOrders({ tenantId, ...query });
    return reply.status(200).send(result);
  } catch (err) {
    return sendError(reply, err);
  }
}

export async function createOrderHandler(request: FastifyRequest, reply: FastifyReply) {
  try {
    const tenantId = requireTenantId(request.headers as Record<string, string>);
    const body = CreateOrderSchema.parse(request.body);
    const { labOrderService } = getContainer();
    const order = await labOrderService.createOrder({ tenantId, ...body });
    return reply.status(201).send(order);
  } catch (err) {
    return sendError(reply, err);
  }
}

export async function getOrderHandler(request: FastifyRequest<{ Params: { orderId: string } }>, reply: FastifyReply) {
  try {
    const tenantId = requireTenantId(request.headers as Record<string, string>);
    const { orderId } = request.params;
    const { labOrderService } = getContainer();
    const order = await labOrderService.getOrder(orderId, tenantId);
    return reply.status(200).send(order);
  } catch (err) {
    return sendError(reply, err);
  }
}

export async function updateOrderStatusHandler(
  request: FastifyRequest<{ Params: { orderId: string } }>,
  reply: FastifyReply
) {
  try {
    const tenantId = requireTenantId(request.headers as Record<string, string>);
    const { orderId } = request.params;
    const body = UpdateStatusSchema.parse(request.body);
    const { labOrderService } = getContainer();
    const order = await labOrderService.updateOrderStatus(orderId, tenantId, body);
    return reply.status(200).send(order);
  } catch (err) {
    return sendError(reply, err);
  }
}

export async function cancelOrderHandler(
  request: FastifyRequest<{ Params: { orderId: string } }>,
  reply: FastifyReply
) {
  try {
    const tenantId = requireTenantId(request.headers as Record<string, string>);
    const { orderId } = request.params;
    const { labOrderService } = getContainer();
    const order = await labOrderService.cancelOrder(orderId, tenantId);
    return reply.status(200).send(order);
  } catch (err) {
    return sendError(reply, err);
  }
}

export async function getOrdersByPatientHandler(
  request: FastifyRequest<{ Params: { patientId: string } }>,
  reply: FastifyReply
) {
  try {
    const tenantId = requireTenantId(request.headers as Record<string, string>);
    const { patientId } = request.params;
    const { labOrderService } = getContainer();
    const orders = await labOrderService.getOrdersByPatient(patientId, tenantId);
    return reply.status(200).send({ data: orders, total: orders.length });
  } catch (err) {
    return sendError(reply, err);
  }
}
