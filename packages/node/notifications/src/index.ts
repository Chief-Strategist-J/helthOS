import fastify from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import nodemailer from 'nodemailer';
import { z } from 'zod';

const app = fastify({ logger: true });

// Register plugins
app.register(cors, { origin: '*' });
app.register(helmet);

// Memory database for demo notifications logs (completely open source log store)
interface NotificationLog {
  id: string;
  recipient: string;
  type: 'email' | 'sms' | 'push';
  subject: string;
  body: string;
  status: 'sent' | 'failed';
  timestamp: string;
}

const notificationLogs: NotificationLog[] = [
  {
    id: 'notif-001',
    recipient: 'sarah.j@gmail.com',
    type: 'email',
    subject: 'Appointment Confirmation - HealthOS',
    body: 'Hi Sarah, your appointment with Dr. Smith is confirmed for Jun 13, 2026 at 09:00 AM.',
    status: 'sent',
    timestamp: '2026-06-13T07:10:00Z',
  },
  {
    id: 'notif-002',
    recipient: 'mchen@yahoo.com',
    type: 'email',
    subject: 'Lab Results Ready',
    body: 'Hi Michael, your HbA1c lab results are ready. Please log in to view details.',
    status: 'sent',
    timestamp: '2026-06-13T06:45:00Z',
  },
];

// Send notification request schema
const SendNotificationSchema = z.object({
  recipient: z.string(),
  type: z.enum(['email', 'sms', 'push']),
  subject: z.string(),
  body: z.string(),
  smtpConfig: z.object({
    host: z.string().optional(),
    port: z.number().optional(),
    user: z.string().optional(),
    pass: z.string().optional(),
  }).optional(),
});

// Send Notification endpoint
app.post('/api/v1/notifications/send', async (request, reply) => {
  try {
    const data = SendNotificationSchema.parse(request.body);
    let sentStatus: 'sent' | 'failed' = 'sent';

    if (data.type === 'email' && data.smtpConfig?.host) {
      try {
        const transporter = nodemailer.createTransport({
          host: data.smtpConfig.host,
          port: data.smtpConfig.port || 587,
          secure: data.smtpConfig.port === 465,
          auth: {
            user: data.smtpConfig.user || '',
            pass: data.smtpConfig.pass || '',
          },
        });
        await transporter.sendMail({
          from: `"HealthOS Platform" <${data.smtpConfig.user}>`,
          to: data.recipient,
          subject: data.subject,
          text: data.body,
        });
      } catch (err) {
        app.log.error(err);
        sentStatus = 'failed';
      }
    }

    const newLog: NotificationLog = {
      id: `notif-00${notificationLogs.length + 1}`,
      recipient: data.recipient,
      type: data.type,
      subject: data.subject,
      body: data.body,
      status: sentStatus,
      timestamp: new Date().toISOString(),
    };

    notificationLogs.unshift(newLog);
    return reply.status(200).send({ success: sentStatus === 'sent', log: newLog });
  } catch (err) {
    return reply.status(400).send({ error: 'Invalid payload', details: err });
  }
});

// Get notification logs endpoint
app.get('/api/v1/notifications/logs', async (request, reply) => {
  return reply.status(200).send(notificationLogs);
});

const start = async () => {
  try {
    await app.listen({ port: 3012, host: '0.0.0.0' });
    console.log('Notification Service is running on port 3012');
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
};

start();
