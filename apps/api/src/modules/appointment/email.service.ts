import nodemailer from 'nodemailer';
import { logger } from '../../infrastructure/logging/logger.js';

export class EmailService {
  private getTransporter() {
    const adminEmail = process.env.GOOGLE_ADMIN_EMAIL || 'testkmit65@gmail.com';
    const appPassword = process.env.GMAIL_APP_PASSWORD;

    if (!appPassword) {
      logger.warn('GMAIL_APP_PASSWORD is not set in .env. Skipping direct confirmation email.');
      return null;
    }

    return nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: adminEmail,
        pass: appPassword
      }
    });
  }

  public async sendBookingConfirmation(data: {
    name: string;
    email: string;
    date: string;
    time: string;
    timezone?: string;
    meetLink?: string;
  }): Promise<boolean> {
    try {
      const transporter = this.getTransporter();
      if (!transporter) return false;

      const adminEmail = process.env.GOOGLE_ADMIN_EMAIL || 'testkmit65@gmail.com';
      const timezoneLabel = data.timezone
        ? data.timezone.replace(/_/g, ' ').split('/').pop()
        : null;

      const meetButtonHtml = data.meetLink
        ? `<div style="margin: 28px 0; text-align: center;">
             <a href="${data.meetLink}" target="_blank"
                style="background: linear-gradient(135deg, #6366f1 0%, #06b6d4 100%);
                       color: #ffffff; padding: 14px 32px; text-decoration: none;
                       border-radius: 30px; font-weight: 700; font-size: 1rem;
                       display: inline-block; box-shadow: 0 4px 15px rgba(99,102,241,0.35);
                       letter-spacing: 0.3px;">
               🎥 Join Google Meet
             </a>
           </div>`
        : '';

      const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>Meeting Confirmed – KeyMouse IT</title>
</head>
<body style="margin:0; padding:0; background:#0b1120; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#0b1120; padding: 40px 16px;">
    <tr>
      <td align="center">
        <table width="100%" cellpadding="0" cellspacing="0" style="max-width:600px; background:#0f172a; border-radius:20px; border:1px solid rgba(255,255,255,0.08); overflow:hidden;">

          <!-- Header -->
          <tr>
            <td style="background: linear-gradient(135deg, #1e1b4b 0%, #0f172a 100%); padding: 36px 40px; text-align:center; border-bottom: 1px solid rgba(255,255,255,0.06);">
              <div style="font-size: 1.8rem; font-weight: 900; color: #ffffff; letter-spacing: -0.5px;">
                KeyMouse IT
              </div>
              <div style="font-size: 0.85rem; color: #94a3b8; margin-top: 4px; font-weight: 500; letter-spacing: 0.5px; text-transform: uppercase;">
                Intelligent Technology Solutions
              </div>
              <div style="display: inline-block; margin-top: 16px; padding: 8px 18px; background: rgba(52,211,153,0.12); border: 1px solid rgba(52,211,153,0.3); border-radius: 20px;">
                <span style="font-size: 0.9rem; color: #34d399; font-weight: 700;">✅ Meeting Confirmed</span>
              </div>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding: 36px 40px;">
              <p style="font-size: 1.05rem; color: #e2e8f0; line-height: 1.7; margin: 0 0 16px;">
                Hi <strong style="color:#ffffff;">${data.name}</strong>,
              </p>
              <p style="font-size: 0.95rem; color: #94a3b8; line-height: 1.7; margin: 0 0 28px;">
                Great news! Your call with the <strong style="color:#a5b4fc;">KeyMouse IT team</strong> has been successfully scheduled. We're looking forward to speaking with you.
              </p>

              <!-- Details card -->
              <table width="100%" cellpadding="0" cellspacing="0" style="background: rgba(30,41,59,0.6); border: 1px solid rgba(255,255,255,0.08); border-radius: 16px; overflow: hidden; margin-bottom: 28px;">
                <tr>
                  <td style="padding: 24px 28px;">
                    <table width="100%" cellpadding="0" cellspacing="0">
                      <tr>
                        <td style="padding: 8px 0; border-bottom: 1px solid rgba(255,255,255,0.05);">
                          <span style="font-size: 0.8rem; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px; font-weight: 600;">Date</span><br/>
                          <span style="font-size: 1rem; color: #ffffff; font-weight: 700; margin-top: 4px; display: block;">📅 ${data.date}</span>
                        </td>
                      </tr>
                      <tr>
                        <td style="padding: 12px 0; border-bottom: 1px solid rgba(255,255,255,0.05);">
                          <span style="font-size: 0.8rem; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px; font-weight: 600;">Time</span><br/>
                          <span style="font-size: 1rem; color: #ffffff; font-weight: 700; margin-top: 4px; display: block;">
                            🕒 ${data.time}${timezoneLabel ? ` <span style="font-size:0.8rem; color:#fbbf24;">(${timezoneLabel} Time)</span>` : ''}
                          </span>
                        </td>
                      </tr>
                      ${data.meetLink ? `
                      <tr>
                        <td style="padding: 12px 0 0;">
                          <span style="font-size: 0.8rem; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px; font-weight: 600;">Google Meet</span><br/>
                          <a href="${data.meetLink}" style="font-size: 0.9rem; color: #a5b4fc; font-weight: 600; margin-top: 4px; display: block; word-break: break-all; text-decoration: none;">${data.meetLink}</a>
                        </td>
                      </tr>` : ''}
                    </table>
                  </td>
                </tr>
              </table>

              ${meetButtonHtml}

              <p style="font-size: 0.88rem; color: #64748b; line-height: 1.7; text-align: center; margin: 0;">
                Need to reschedule? Reply to this email or contact us at
                <a href="mailto:info@keymouseit.com" style="color: #a5b4fc; text-decoration: none; font-weight: 600;">info@keymouseit.com</a>
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding: 20px 40px; border-top: 1px solid rgba(255,255,255,0.06); text-align: center;">
              <p style="font-size: 0.78rem; color: #334155; margin: 0 0 6px;">
                © ${new Date().getFullYear()} KeyMouse IT · All rights reserved
              </p>
              <a href="https://keymouseit.com" style="font-size: 0.78rem; color: #475569; text-decoration: none;">keymouseit.com</a>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
      `;

      await transporter.sendMail({
        from: `"KeyMouse IT" <${adminEmail}>`,
        replyTo: `"KeyMouse IT Team" <info@keymouseit.com>`,
        to: `"${data.name}" <${data.email}>`,
        subject: `✅ Your call with KeyMouse IT is confirmed — ${data.date} at ${data.time}`,
        html,
        // Plain text fallback for email clients that don't render HTML
        text: `Hi ${data.name},\n\nYour call with the KeyMouse IT team has been confirmed.\n\nDate: ${data.date}\nTime: ${data.time}${timezoneLabel ? ` (${timezoneLabel} Time)` : ''}\n${data.meetLink ? `Google Meet: ${data.meetLink}\n` : ''}\nIf you need to reschedule, reply to this email or contact us at info@keymouseit.com.\n\n— KeyMouse IT Team\nhttps://keymouseit.com`
      });

      logger.info('Confirmation email sent successfully', { to: data.email });
      return true;
    } catch (err: any) {
      logger.error('Failed to send confirmation email', { error: err.message, to: data.email });
      return false;
    }
  }
}
