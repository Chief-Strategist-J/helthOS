import { LabOrderRepository } from './repository';
import { LabOrder, CreateLabOrderInput, UpdateOrderStatusInput, ListOrdersParams, LabOrderStatus } from './types';
import { NotFoundError, ValidationError } from '../../shared/errors';
import { PaginatedResult } from '../../shared/types';

export class LabOrderService {
  constructor(private readonly repo: LabOrderRepository) {}

  async createOrder(input: CreateLabOrderInput): Promise<LabOrder> {
    if (!input.tenantId) throw new ValidationError('tenantId is required');
    if (!input.patientId) throw new ValidationError('patientId is required');
    if (!input.requestedBy) throw new ValidationError('requestedBy is required');
    if (!input.tests || input.tests.length === 0) {
      throw new ValidationError('At least one test must be specified');
    }
    return this.repo.create(input);
  }

  async getOrder(id: string, tenantId: string): Promise<LabOrder> {
    const order = await this.repo.findById(id, tenantId);
    if (!order) throw new NotFoundError('LabOrder', id);
    return order;
  }

  async updateOrderStatus(id: string, tenantId: string, input: UpdateOrderStatusInput): Promise<LabOrder> {
    const existing = await this.repo.findById(id, tenantId);
    if (!existing) throw new NotFoundError('LabOrder', id);

    if (existing.status === 'cancelled') {
      throw new ValidationError('Cannot update a cancelled order');
    }

    const updated = await this.repo.updateStatus(id, tenantId, input.status);
    if (!updated) throw new NotFoundError('LabOrder', id);
    return updated;
  }

  async listOrders(params: ListOrdersParams): Promise<PaginatedResult<LabOrder>> {
    const { rows, total } = await this.repo.findAll(params);
    return {
      data: rows,
      total,
      limit: params.limit ?? 20,
      offset: params.offset ?? 0,
    };
  }

  async getOrdersByPatient(patientId: string, tenantId: string): Promise<LabOrder[]> {
    return this.repo.getByPatient(patientId, tenantId);
  }

  async cancelOrder(id: string, tenantId: string): Promise<LabOrder> {
    const existing = await this.repo.findById(id, tenantId);
    if (!existing) throw new NotFoundError('LabOrder', id);

    if (existing.status === 'completed') {
      throw new ValidationError('Cannot cancel a completed order');
    }

    if (existing.status === 'cancelled') {
      return existing;
    }

    const updated = await this.repo.updateStatus(id, tenantId, 'cancelled' as LabOrderStatus);
    if (!updated) throw new NotFoundError('LabOrder', id);
    return updated;
  }
}
