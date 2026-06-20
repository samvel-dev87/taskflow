import nodemailer from "nodemailer";
import { env } from "@config/env";
import { logger } from "@common/logger";

const transporter = nodemailer.createTransport({
  host: env.SMTP_HOST,
  port: env.SMTP_PORT,
  auth:
    env.SMTP_USER && env.SMTP_PASS
      ? { user: env.SMTP_USER, pass: env.SMTP_PASS }
      : undefined,
});

interface SendMailOptions {
  to: string;
  subject: string;
  html: string;
}

async function sendMail(options: SendMailOptions): Promise<void> {
  await transporter.sendMail({
    from: env.EMAIL_FROM,
    to: options.to,
    subject: options.subject,
    html: options.html,
  });
}

function baseTemplate(content: string): string {
  return `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      <style>
        body { margin: 0; padding: 0; background: #f5f5f5; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }
        .container { max-width: 600px; margin: 40px auto; background: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.06); }
        .header { background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%); padding: 32px; text-align: center; }
        .header h1 { color: #ffffff; margin: 0; font-size: 24px; font-weight: 700; letter-spacing: -0.5px; }
        .body { padding: 32px; color: #374151; line-height: 1.6; }
        .body h2 { font-size: 20px; color: #111827; margin-top: 0; }
        .button { display: inline-block; padding: 12px 28px; background: #6366f1; color: #ffffff !important; text-decoration: none; border-radius: 6px; font-weight: 600; font-size: 14px; margin: 16px 0; }
        .footer { padding: 20px 32px; background: #f9fafb; text-align: center; font-size: 12px; color: #9ca3af; border-top: 1px solid #e5e7eb; }
        .divider { border: none; border-top: 1px solid #e5e7eb; margin: 24px 0; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header"><h1>TaskFlow</h1></div>
        <div class="body">${content}</div>
        <div class="footer">
          <p>© ${new Date().getFullYear()} TaskFlow. All rights reserved.</p>
          <p>If you did not request this email, please ignore it.</p>
        </div>
      </div>
    </body>
    </html>
  `;
}

export async function sendEmailVerificationMail(
  to: string,
  name: string,
  token: string,
): Promise<void> {
  const verifyUrl = `${env.CLIENT_URL}/verify-email?token=${token}`;
  const html = baseTemplate(`
    <h2>Verify your email address</h2>
    <p>Hi ${name},</p>
    <p>Welcome to TaskFlow! Please verify your email address to get started.</p>
    <p style="text-align:center;">
      <a class="button" href="${verifyUrl}">Verify Email Address</a>
    </p>
    <hr class="divider" />
    <p style="font-size:13px;color:#6b7280;">
      This link expires in 24 hours. If the button doesn't work, copy and paste the URL below into your browser:<br/>
      <a href="${verifyUrl}" style="color:#6366f1;word-break:break-all;">${verifyUrl}</a>
    </p>
  `);

  try {
    await sendMail({ to, subject: "Verify your TaskFlow email address", html });
  } catch (err) {
    logger.error({ err, to }, "Failed to send verification email");
    throw err;
  }
}

export async function sendPasswordResetMail(
  to: string,
  name: string,
  token: string,
): Promise<void> {
  const resetUrl = `${env.CLIENT_URL}/reset-password?token=${token}`;
  const html = baseTemplate(`
    <h2>Reset your password</h2>
    <p>Hi ${name},</p>
    <p>We received a request to reset the password for your TaskFlow account. Click the button below to proceed.</p>
    <p style="text-align:center;">
      <a class="button" href="${resetUrl}">Reset Password</a>
    </p>
    <hr class="divider" />
    <p style="font-size:13px;color:#6b7280;">
      This link expires in <strong>1 hour</strong>. If you did not request a password reset, please ignore this email — your password will remain unchanged.<br/>
      <a href="${resetUrl}" style="color:#6366f1;word-break:break-all;">${resetUrl}</a>
    </p>
  `);

  try {
    await sendMail({ to, subject: "Reset your TaskFlow password", html });
  } catch (err) {
    logger.error({ err, to }, "Failed to send password reset email");
    throw err;
  }
}

export async function sendWorkspaceInvitationMail(
  to: string,
  inviterName: string,
  workspaceName: string,
  role: string,
  token: string,
): Promise<void> {
  const acceptUrl = `${env.CLIENT_URL}/invitations/accept?token=${token}`;
  const html = baseTemplate(`
    <h2>You've been invited to join ${workspaceName}</h2>
    <p><strong>${inviterName}</strong> invited you to join the <strong>${workspaceName}</strong> workspace on TaskFlow as a <strong>${role.toLowerCase()}</strong>.</p>
    <p style="text-align:center;">
      <a class="button" href="${acceptUrl}">Accept Invitation</a>
    </p>
    <hr class="divider" />
    <p style="font-size:13px;color:#6b7280;">
      This invitation expires in <strong>7 days</strong>. If the button doesn't work, copy and paste the URL below into your browser:<br/>
      <a href="${acceptUrl}" style="color:#6366f1;word-break:break-all;">${acceptUrl}</a>
    </p>
  `);

  try {
    await sendMail({
      to,
      subject: `You've been invited to join ${workspaceName} on TaskFlow`,
      html,
    });
  } catch (err) {
    logger.error({ err, to }, "Failed to send workspace invitation email");
    throw err;
  }
}

export async function sendWelcomeMail(to: string, name: string): Promise<void> {
  const html = baseTemplate(`
    <h2>Welcome to TaskFlow! 🎉</h2>
    <p>Hi ${name},</p>
    <p>Your email has been verified and your account is now active. You're ready to start managing tasks with your team.</p>
    <p style="text-align:center;">
      <a class="button" href="${env.CLIENT_URL}/dashboard">Go to Dashboard</a>
    </p>
  `);

  try {
    await sendMail({ to, subject: "Welcome to TaskFlow!", html });
  } catch (err) {
    logger.error({ err, to }, "Failed to send welcome email");
    throw err;
  }
}
