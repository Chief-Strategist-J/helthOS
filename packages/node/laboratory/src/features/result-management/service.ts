import { ResultRepository } from './repository';
import { LabResult, EnterResultInput, VerifyResultInput, ReleaseResultInput } from './types';
import { LabOrderRepository } from '../lab-ordering/repository';
import { NotFoundError, ForbiddenError, ValidationError } from '../../shared/errors';

export class ResultService {
  constructor(
    private readonly repo: ResultRepository,
    private readonly orderRepo: LabOrderRepository
  ) {}

  async enterResult(input: EnterResultInput): Promise<LabResult> {
    if (!input.tenantId) throw new ValidationError('tenantId is required');
    if (!input.labOrderId) throw new ValidationError('labOrderId is required');
    if (!input.testId) throw new ValidationError('testId is required');
    if (!input.enteredBy) throw new ValidationError('enteredBy is required');

    return this.repo.create(input);
  }

  async verifyResult(input: VerifyResultInput): Promise<LabResult> {
    if (!input.isSupervisor) {
      throw new ForbiddenError('Only a supervisor may verify lab results');
    }

    const result = await this.repo.findById(input.resultId);
    if (!result) throw new NotFoundError('LabResult', input.resultId);

    if (result.releasedAt) {
      throw new ValidationError('Cannot verify an already-released result');
    }

    const updated = await this.repo.update(input.resultId, {
      verifiedBy: input.verifiedBy,
      verifiedAt: new Date(),
    });

    if (!updated) throw new NotFoundError('LabResult', input.resultId);
    return updated;
  }

  async releaseResult(input: ReleaseResultInput): Promise<LabResult> {
    const result = await this.repo.findById(input.resultId);
    if (!result) throw new NotFoundError('LabResult', input.resultId);

    if (!result.verifiedBy) {
      throw new ValidationError('Result must be verified before it can be released');
    }

    if (result.releasedAt) {
      return result;
    }

    const updated = await this.repo.update(input.resultId, {
      releasedBy: input.releasedBy,
      releasedAt: new Date(),
    });

    if (!updated) throw new NotFoundError('LabResult', input.resultId);

    // Emit lab.result-released event (logged here; real event bus wired externally)
    console.log(JSON.stringify({
      event: 'lab.result-released',
      resultId: updated.id,
      tenantId: updated.tenantId,
      labOrderId: updated.labOrderId,
      testId: updated.testId,
      releasedBy: updated.releasedBy,
      releasedAt: updated.releasedAt,
      timestamp: new Date().toISOString(),
    }));

    return updated;
  }

  async getResultsByOrder(labOrderId: string): Promise<LabResult[]> {
    return this.repo.findByOrder(labOrderId);
  }
}
