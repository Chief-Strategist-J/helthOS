import { DepartmentRepository } from './repository.js';
import {
  Department,
  CreateDepartmentInput,
  UpdateDepartmentInput,
  ListDepartmentsFilters,
} from './types.js';
import { PaginationParams, PaginatedResult } from '../../shared/types/index.js';
import { buildPaginatedResult } from '../../shared/utils/index.js';
import { NotFoundError } from '../../shared/errors/index.js';

export class DepartmentService {
  constructor(private readonly departmentRepo: DepartmentRepository) {}

  async listDepartments(
    tenantId: string,
    filters: ListDepartmentsFilters,
    pagination: PaginationParams,
  ): Promise<PaginatedResult<Department>> {
    const { rows, total } = await this.departmentRepo.findAll(tenantId, filters, pagination);
    return buildPaginatedResult(rows, total, pagination);
  }

  async createDepartment(input: CreateDepartmentInput): Promise<Department> {
    return this.departmentRepo.create(input);
  }

  async updateDepartment(
    id: string,
    tenantId: string,
    input: UpdateDepartmentInput,
  ): Promise<Department> {
    const updated = await this.departmentRepo.update(id, tenantId, input);
    if (!updated) throw new NotFoundError('Department', id);
    return updated;
  }

  async getDepartment(id: string, tenantId: string): Promise<Department> {
    const dept = await this.departmentRepo.findById(id, tenantId);
    if (!dept) throw new NotFoundError('Department', id);
    return dept;
  }
}
