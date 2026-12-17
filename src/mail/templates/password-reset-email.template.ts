import { PasswordResetEmail } from '../interface/password-reset-email.interface';
import { RenderedEmail } from '../interface/rendered-email.interface';
import { renderEmail } from './base-email.template';

export type PasswordResetEmailTemplateParams = Omit<
  PasswordResetEmail,
  'email'
>;

export function passwordResetEmailTemplate(
  params: PasswordResetEmailTemplateParams,
): RenderedEmail {
  const { resetUrl, expiresInMinutes } = params;

  return renderEmail({
    subject: 'Password reset',
    heading: 'Reset your password',
    intro: 'We received a request to reset the password for your account.',
    details: [
      {
        label: 'Link expiration',
        value: `${expiresInMinutes} minutes`,
      },
    ],
    outro:
      'If you did not request a password reset, you can safely ignore this email.',
    actionText: 'Reset password',
    actionUrl: resetUrl,
  });
}
