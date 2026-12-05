import nodemailer from 'nodemailer';
import { env, isEmailConfigured } from './env.js';

let cachedTransporter = null;

export function getMailTransporter() {
  if (!isEmailConfigured()) {
    return null;
  }
  if (!cachedTransporter) {
    cachedTransporter = nodemailer.createTransport({
      host: env.email.host,
      port: env.email.port,
      secure: env.email.secure,
      auth: {
        user: env.email.user,
        pass: env.email.pass,
      },
    });
  }
  return cachedTransporter;
}
