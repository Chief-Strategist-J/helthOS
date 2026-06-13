import { FastifyRequest, FastifyReply } from 'fastify';
import { z } from 'zod';
import { ICD10Service } from '../../../../features/icd10-lookup/service';
import { isAppError } from '../../../../shared/errors';

export function buildDiagnosesHandler(icd10Service: ICD10Service) {
  return {
    async searchICD10(request: FastifyRequest, reply: FastifyReply) {
      try {
        const query = request.query as Record<string, string | undefined>;
        const q = query['q'];
        const limit = Math.min(parseInt(query['limit'] ?? '20', 10), 100);

        if (!q || q.trim().length < 2) {
          return reply.status(400).send({
            error: 'VALIDATION_ERROR',
            message: 'Query parameter "q" must be at least 2 characters',
          });
        }

        const results = await icd10Service.search({ query: q.trim(), limit });
        return reply.status(200).send({ data: results });
      } catch (err) {
        return handleError(err, reply);
      }
    },
  };
}

function handleError(err: unknown, reply: FastifyReply) {
  if (isAppError(err)) {
    return reply.status(err.statusCode).send({
      error: err.code,
      message: err.message,
      details: err.details,
    });
  }
  if (err instanceof z.ZodError) {
    return reply.status(400).send({
      error: 'VALIDATION_ERROR',
      message: 'Request validation failed',
      details: err.errors,
    });
  }
  return reply.status(500).send({
    error: 'INTERNAL_ERROR',
    message: 'An unexpected error occurred',
  });
}
