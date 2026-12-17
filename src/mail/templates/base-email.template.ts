import { RenderedEmail } from '../interface/rendered-email.interface';
import { escapeHtml } from './email-format.util';

export interface EmailDetail {
  label: string;
  value: string;
}

export interface EmailContent {
  subject: string;
  heading: string;
  customerName?: string;
  intro: string;
  details: EmailDetail[];
  outro?: string;
  qrCodeCid?: string;
  fallbackUrl?: string;
  actionText?: string;
  actionUrl?: string;
}

// Shared layout for all outgoing emails: greeting, intro, a list of details,
// an optional closing paragraph and a sign-off. Renders both text and HTML
// from the same content so the two versions can't drift apart.
export function renderEmail(content: EmailContent): RenderedEmail {
  const {
    subject,
    heading,
    customerName,
    intro,
    details,
    outro,
    qrCodeCid,
    fallbackUrl,
    actionText,
    actionUrl,
  } = content;

  const greeting = `Hello${customerName ? ` ${customerName}` : ''},`;
  const signOff = 'Thank you.';

  const text = [
    greeting,
    '',
    intro,
    '',
    ...details.map(({ label, value }) => `${label}: ${value}`),
    ...(actionUrl ? ['', `${actionText ?? 'Open link'}: ${actionUrl}`] : []),
    ...(outro ? ['', outro] : []),
    ...(fallbackUrl ? ['', `Check-in link: ${fallbackUrl}`] : []),
    '',
    signOff,
  ].join('\n');

  const detailItems = details
    .map(
      ({ label, value }) =>
        `<li><strong>${escapeHtml(label)}:</strong> ${escapeHtml(value)}</li>`,
    )
    .join('\n          ');

  const html = `
      <div style="font-family: Arial, sans-serif; line-height: 1.6;">
        <h2>${escapeHtml(heading)}</h2>

        <p>${escapeHtml(greeting)}</p>

        <p>${escapeHtml(intro)}</p>

        <ul>
          ${detailItems}
        </ul>

        ${outro ? `<p>${escapeHtml(outro)}</p>\n\n        ` : ''}<p>${signOff}</p>

        ${
          actionUrl
            ? `
            <div style="text-align:center;margin:24px 0;">
              <a
                href="${escapeHtml(actionUrl)}"
                style="
                  display:inline-block;
                  padding:12px 24px;
                  background-color:#2563eb;
                  color:#ffffff;
                  text-decoration:none;
                  border-radius:6px;
                  font-weight:bold;
                "
              >
                ${escapeHtml(actionText ?? 'Open link')}
              </a>
            </div>
          `
            : ''
        }

        ${
          qrCodeCid
            ? `
          <div style="text-align:center;margin-top:24px">
            <p>Show this QR code to the restaurant staff.</p>
            <img
              src="cid:${escapeHtml(qrCodeCid)}"
              alt="Reservation QR code"
              width="240"
              height="240"
            />
          </div>
        `
            : ''
        }
      </div>
    `.trim();

  return { subject, text, html };
}
