import { CatalogRepository } from './repository';
import { LabTest, CreateLabTestInput, UpdateLabTestInput, SearchTestsParams } from './types';
import { NotFoundError, ValidationError } from '../../shared/errors';

export class CatalogService {
  constructor(private readonly repo: CatalogRepository) {}

  async listTests(params?: SearchTestsParams): Promise<LabTest[]> {
    return this.repo.findAll(params);
  }

  async searchTests(params: SearchTestsParams): Promise<LabTest[]> {
    return this.repo.search(params);
  }

  async getTest(id: string): Promise<LabTest> {
    const test = await this.repo.findById(id);
    if (!test) throw new NotFoundError('LabTest', id);
    return test;
  }

  async createTest(input: CreateLabTestInput): Promise<LabTest> {
    if (!input.name) throw new ValidationError('name is required');
    if (!input.code) throw new ValidationError('code is required');
    if (!input.category) throw new ValidationError('category is required');
    if (!input.unit) throw new ValidationError('unit is required');
    if (!input.referenceRange) throw new ValidationError('referenceRange is required');
    return this.repo.create(input);
  }

  async updateTest(id: string, input: UpdateLabTestInput): Promise<LabTest> {
    const existing = await this.repo.findById(id);
    if (!existing) throw new NotFoundError('LabTest', id);

    const updated = await this.repo.update(id, input);
    if (!updated) throw new NotFoundError('LabTest', id);
    return updated;
  }
}
