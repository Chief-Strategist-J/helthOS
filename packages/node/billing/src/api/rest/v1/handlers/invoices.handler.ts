import { FastifyRequest, FastifyReply } from 'fastify';
import { z } from 'zod';
import { getContainer } from '../../../../shared/di';
import { isAppError } from '../../../../shared/errors';

const CreateInvoiceItemSchema = z.object({
  description: z.string().min(1),
  serviceCode: z.string().optional(),
  category: z.enum(['consultation', 'procedure', 'lab', 'pharmacy', 'room', 'other']).optional(),
  quantity: z.number().positive().default(1),
  unitPrice: z.number().nonnegative(),
  taxRate: z.number().nonnegative().default(0),
  discountAmount: z.number().nonnegative().default(0),
});

const CreateInvoiceSchema = z.object({
  tenantId: z.string().uuid(),
  patientId: z.string().uuid(),
  encounterId: z.string().uuid().optional(),
  currency: z.string().length(3).default('USD'),
  notes: z.string().optional(),
  createdBy: z.string().uuid().optional(),
  items: z.array(CreateInvoiceItemSchema).optional().default([]),
});

const UpdateInvoiceSchema = z.object({
  notes: z.string().optional(),
  items: z.array(CreateInvoiceItemSchema).optional(),
});

const VoidInvoiceSchema = z.object({
  reason: z.string().min(1),
});

const ListInvoicesQuerySchema = z.object({
  tenantId: z.string().uuid(),
  patientId: z.string().uuid().optional(),
  status: z.enum(['draft', 'posted', 'partially_paid', 'paid', 'void', 'refunded']).optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
});

function sendError(reply: FastifyReply, err: unknown): FastifyReply {
  if (isAppError(err)) {
    return reply.status(err.statusCode).send({
      error: { code: err.code, message: err.message, details: err.details },
    });
  }
  return reply.status(500).send({
    error: { code: 'INTERNAL_SERVER_ERROR', message: 'An unexpected error occurred' },
  });
}

export async function listInvoicesHandler(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<FastifyReply> {
  try {
    const query = ListInvoicesQuerySchema.parse(request.query);
    const { invoiceService } = getContainer();
    const result = await invoiceService.listInvoices(query);
    return reply.status(200).send(result);
  } catch (err) {
    return sendError(reply, err);
  }
}

export async function createInvoiceHandler(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<FastifyReply> {
  try {
    const body = CreateInvoiceSchema.parse(request.body);
    const { invoiceService } = getContainer();
    const invoice = await invoiceService.createInvoice(body);
    return reply.status(201).send({ data: invoice });
  } catch (err) {
    return sendError(reply, err);
  }
}

export async function getInvoiceHandler(
  request: FastifyRequest<{ Params: { invoiceId: string } }>,
  reply: FastifyReply,
): Promise<FastifyReply> {
  try {
    const { invoiceId } = request.params;
    const { invoiceService } = getContainer();
    const invoice = await invoiceService.getInvoice(invoiceId);
    return reply.status(200).send({ data: invoice });
  } catch (err) {
    return sendError(reply, err);
  }
}

export async function updateInvoiceHandler(
  request: FastifyRequest<{ Params: { invoiceId: string } }>,
  reply: FastifyReply,
): Promise<FastifyReply> {
  try {
    const { invoiceId } = request.params;
    const body = UpdateInvoiceSchema.parse(request.body);
    const { invoiceService } = getContainer();
    const invoice = await invoiceService.updateInvoice(invoiceId, body);
    return reply.status(200).send({ data: invoice });
  } catch (err) {
    return sendError(reply, err);
  }
}

export async function postInvoiceHandler(
  request: FastifyRequest<{ Params: { invoiceId: string } }>,
  reply: FastifyReply,
): Promise<FastifyReply> {
  try {
    const { invoiceId } = request.params;
    const { invoiceService } = getContainer();
    const invoice = await invoiceService.postInvoice(invoiceId);
    return reply.status(200).send({ data: invoice });
  } catch (err) {
    return sendError(reply, err);
  }
}

export async function voidInvoiceHandler(
  request: FastifyRequest<{ Params: { invoiceId: string } }>,
  reply: FastifyReply,
): Promise<FastifyReply> {
  try {
    const { invoiceId } = request.params;
    const body = VoidInvoiceSchema.parse(request.body);
    const { invoiceService } = getContainer();
    const invoice = await invoiceService.voidInvoice(invoiceId, body.reason);
    return reply.status(200).send({ data: invoice });
  } catch (err) {
    return sendError(reply, err);
  }
}

export async function getInvoicePdfHandler(
  request: FastifyRequest<{ Params: { invoiceId: string } }>,
  reply: FastifyReply,
): Promise<FastifyReply> {
  try {
    const { invoiceId } = request.params;
    const { invoiceService } = getContainer();
    const pdf = await invoiceService.getInvoicePdf(invoiceId);
    return reply.status(200).header('Content-Type', 'application/pdf').send(pdf);
  } catch (err) {
    return sendError(reply, err);
  }
}
