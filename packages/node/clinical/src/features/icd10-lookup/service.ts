import { ICD10Repository } from './repository';
import { ICD10Code, ICD10SearchParams } from './types';
import { ValidationError } from '../../shared/errors';

export class ICD10Service {
  constructor(private readonly icd10Repository: ICD10Repository) {}

  async search(params: ICD10SearchParams): Promise<ICD10Code[]> {
    if (!params.query || params.query.trim().length < 2) {
      throw new ValidationError('Search query must be at least 2 characters');
    }
    const limit = Math.min(params.limit || 20, 100);
    return this.icd10Repository.search({
      query: params.query.trim(),
      limit,
    });
  }

  async findByCode(code: string): Promise<ICD10Code | null> {
    return this.icd10Repository.findByCode(code);
  }
}
