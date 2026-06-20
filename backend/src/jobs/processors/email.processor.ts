import {
  sendEmailVerificationMail,
  sendPasswordResetMail,
  sendWelcomeMail,
  sendWorkspaceInvitationMail,
} from "@common/utils/email.util";
import { logger } from "@common/logger";
import { EMAIL_JOBS } from "../types/job.types";
import type {
  PasswordResetEmailJob,
  VerificationEmailJob,
  WelcomeEmailJob,
  WorkspaceInviteEmailJob,
} from "../types/job.types";

export async function processEmailJob(
  jobName: string,
  data: VerificationEmailJob | PasswordResetEmailJob | WelcomeEmailJob | WorkspaceInviteEmailJob,
): Promise<void> {
  switch (jobName) {
    case EMAIL_JOBS.VERIFICATION: {
      const payload = data as VerificationEmailJob;
      await sendEmailVerificationMail(payload.to, payload.name, payload.token);
      break;
    }
    case EMAIL_JOBS.PASSWORD_RESET: {
      const payload = data as PasswordResetEmailJob;
      await sendPasswordResetMail(payload.to, payload.name, payload.token);
      break;
    }
    case EMAIL_JOBS.WELCOME: {
      const payload = data as WelcomeEmailJob;
      await sendWelcomeMail(payload.to, payload.name);
      break;
    }
    case EMAIL_JOBS.WORKSPACE_INVITE: {
      const payload = data as WorkspaceInviteEmailJob;
      await sendWorkspaceInvitationMail(
        payload.to,
        payload.inviterName,
        payload.workspaceName,
        payload.role,
        payload.token,
      );
      break;
    }
    default:
      logger.warn({ jobName }, "Unknown email job type");
  }
}
