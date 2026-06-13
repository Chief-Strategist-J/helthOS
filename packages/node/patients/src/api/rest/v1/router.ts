import { FastifyInstance } from 'fastify';
import {
  listPatientsHandler,
  createPatientHandler,
  getPatientHandler,
  updatePatientHandler,
  getPatientTimelineHandler,
  checkDuplicateHandler,
} from './handlers/patients.handler';

export async function registerPatientRoutes(fastify: FastifyInstance): Promise<void> {
  // Patient collection
  fastify.get('/patients', listPatientsHandler);
  fastify.post('/patients', createPatientHandler);

  // Duplicate check — must be declared before /:id to avoid route conflict
  fastify.post('/patients/check-duplicate', checkDuplicateHandler);

  // Individual patient
  fastify.get<{ Params: { id: string } }>('/patients/:id', getPatientHandler);
  fastify.put<{ Params: { id: string } }>('/patients/:id', updatePatientHandler);

  // Patient timeline
  fastify.get<{ Params: { id: string } }>('/patients/:id/timeline', getPatientTimelineHandler);
}
