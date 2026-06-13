import { Pool } from 'pg';
import { UserRepository } from '../../features/user-management/repository.js';
import { UserService } from '../../features/user-management/service.js';
import { DepartmentRepository } from '../../features/department-management/repository.js';
import { DepartmentService } from '../../features/department-management/service.js';

export interface Container {
  db: Pool;
  userRepository: UserRepository;
  userService: UserService;
  departmentRepository: DepartmentRepository;
  departmentService: DepartmentService;
}

let container: Container | null = null;

export function buildContainer(db: Pool): Container {
  const userRepository = new UserRepository(db);
  const departmentRepository = new DepartmentRepository(db);

  const userService = new UserService(userRepository);
  const departmentService = new DepartmentService(departmentRepository);

  container = {
    db,
    userRepository,
    userService,
    departmentRepository,
    departmentService,
  };

  return container;
}

export function getContainer(): Container {
  if (!container) {
    throw new Error('DI container has not been initialized. Call buildContainer() first.');
  }
  return container;
}
