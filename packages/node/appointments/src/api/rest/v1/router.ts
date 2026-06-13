import { FastifyInstance } from 'fastify';
import {
  listAppointmentsHandler,
  createAppointmentHandler,
  getAppointmentHandler,
  updateAppointmentHandler,
  checkInHandler,
  cancelHandler,
  noShowHandler,
  rescheduleHandler,
} from './handlers/appointments.handler';
import {
  getTodayQueueHandler,
  checkProviderAvailabilityHandler,
} from './handlers/queue.handler';

export async function registerV1Routes(app: FastifyInstance): Promise<void> {
  // Appointment routes
  app.get('/appointments', listAppointmentsHandler);
  app.post('/appointments', createAppointmentHandler);
  app.get('/appointments/:id', getAppointmentHandler);
  app.patch('/appointments/:id', updateAppointmentHandler);
  app.patch('/appointments/:id/check-in', checkInHandler);
  app.patch('/appointments/:id/cancel', cancelHandler);
  app.patch('/appointments/:id/no-show', noShowHandler);
  app.post('/appointments/:id/reschedule', rescheduleHandler);

  // Queue routes
  app.get('/queue/today', getTodayQueueHandler);

  // Provider availability
  app.get('/providers/:providerId/availability', checkProviderAvailabilityHandler);

  // Health check
  app.get('/health', async (_request, reply) => {
    return reply.status(200).send({ status: 'ok', service: 'appointments', version: '1' });
  });
}
