import nodemailer from 'nodemailer';
import { env } from './env.js';

const SMTP_TIMEOUT_MS = 10_000;

export const mailer = nodemailer.createTransport(
  {
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_SECURE,
    auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
    connectionTimeout: SMTP_TIMEOUT_MS,
    greetingTimeout: SMTP_TIMEOUT_MS,
    socketTimeout: SMTP_TIMEOUT_MS,
  },
  { from: env.MAIL_FROM },
);
