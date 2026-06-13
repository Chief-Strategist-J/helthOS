import { FastifyInstance } from 'fastify';
import { Container } from '../../../shared/di';
import { buildEncountersHandler } from './handlers/encounters.handler';
import { buildPrescriptionsHandler } from './handlers/prescriptions.handler';
import { buildDiagnosesHandler } from './handlers/diagnoses.handler';

export async function registerV1Routes(
  app: FastifyInstance,
  container: Container
): Promise<void> {
  const encountersHandler = buildEncountersHandler(container.encounterService);
  const prescriptionsHandler = buildPrescriptionsHandler(
    container.prescriptionService
  );
  const diagnosesHandler = buildDiagnosesHandler(container.icd10Service);

  // ── Encounters ───────────────────────────────────────────────────────────
  app.get('/api/v1/encounters', encountersHandler.listEncounters);
  app.post('/api/v1/encounters', encountersHandler.createEncounter);
  app.get('/api/v1/encounters/:encounterId', encountersHandler.getEncounter);
  app.patch('/api/v1/encounters/:encounterId', encountersHandler.updateEncounter);
  app.post(
    '/api/v1/encounters/:encounterId/finalize',
    encountersHandler.finalizeEncounter
  );
  app.post(
    '/api/v1/encounters/:encounterId/discharge',
    encountersHandler.dischargeEncounter
  );

  // ── Diagnoses (encounter-scoped) ─────────────────────────────────────────
  app.get(
    '/api/v1/encounters/:encounterId/diagnoses',
    encountersHandler.listDiagnoses
  );
  app.post(
    '/api/v1/encounters/:encounterId/diagnoses',
    encountersHandler.addDiagnosis
  );
  app.delete(
    '/api/v1/encounters/:encounterId/diagnoses/:diagnosisId',
    encountersHandler.removeDiagnosis
  );

  // ── Prescriptions ────────────────────────────────────────────────────────
  app.get('/api/v1/prescriptions', prescriptionsHandler.listPrescriptions);
  app.post('/api/v1/prescriptions', prescriptionsHandler.createPrescription);
  app.post(
    '/api/v1/prescriptions/:prescriptionId/send-to-pharmacy',
    prescriptionsHandler.sendToPharmacy
  );
  app.post(
    '/api/v1/prescriptions/:prescriptionId/cancel',
    prescriptionsHandler.cancelPrescription
  );

  // ── ICD-10 search ─────────────────────────────────────────────────────────
  app.get('/api/v1/diagnoses/search', diagnosesHandler.searchICD10);
}
