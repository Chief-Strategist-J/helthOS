import { PurchaseRepository } from './repository';
import { StockRepository } from '../stock-control/repository';
import {
  PurchaseRequest,
  CreatePurchaseRequestInput,
  UpdatePurchaseRequestStatusInput,
  ListPurchaseRequestsFilter,
  VALID_STATUS_TRANSITIONS,
} from './types';
import { NotFoundError, BusinessRuleError } from '../../shared/errors';
import { PaginatedResult } from '../../shared/types';

export class PurchaseService {
  constructor(
    private readonly repo: PurchaseRepository,
    private readonly stockRepo: StockRepository,
  ) {}

  async createRequest(input: CreatePurchaseRequestInput): Promise<PurchaseRequest> {
    return this.repo.create(input);
  }

  async getRequest(id: string, tenantId: string): Promise<PurchaseRequest> {
    const request = await this.repo.findById(id, tenantId);
    if (!request) {
      throw new NotFoundError('PurchaseRequest', id);
    }
    return request;
  }

  async listRequests(
    filter: ListPurchaseRequestsFilter,
  ): Promise<PaginatedResult<PurchaseRequest>> {
    return this.repo.findAll(filter);
  }

  async updateRequestStatus(
    id: string,
    tenantId: string,
    input: UpdatePurchaseRequestStatusInput,
  ): Promise<PurchaseRequest> {
    const existing = await this.getRequest(id, tenantId);

    const allowed = VALID_STATUS_TRANSITIONS[existing.status];
    if (!allowed.includes(input.status)) {
      throw new BusinessRuleError(
        `Cannot transition purchase request from '${existing.status}' to '${input.status}'`,
        { currentStatus: existing.status, requestedStatus: input.status, allowedTransitions: allowed },
      );
    }

    const updated = await this.repo.updateStatus(id, tenantId, input.status, input.notes);
    if (!updated) {
      throw new NotFoundError('PurchaseRequest', id);
    }

    // Re-fetch with items attached.
    return this.getRequest(id, tenantId);
  }
}
