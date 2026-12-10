import { google } from 'googleapis';
import { logger } from '../../infrastructure/logging/logger.js';

export class GoogleCalendarService {
  private getOAuth2Client() {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
    const refreshToken = process.env.GOOGLE_REFRESH_TOKEN;

    if (!clientId || !clientSecret || !refreshToken || refreshToken === 'your_refresh_token_here') {
      logger.warn('Google Calendar credentials missing or incomplete in .env. Skipping Google Meet generation.');
      return null;
    }

    const oauth2Client = new google.auth.OAuth2(
      clientId,
      clientSecret,
      'http://localhost:5050/auth/google/callback'
    );

    oauth2Client.setCredentials({
      refresh_token: refreshToken
    });

    return oauth2Client;
  }

  public async createMeetEvent(data: {
    name: string;
    email: string;
    date: string; // YYYY-MM-DD
    time: string; // e.g. 10:00 AM or 15:00
    timezone?: string; // e.g. 'America/New_York' — user's local timezone
    notes?: string;
  }): Promise<{ meetLink?: string; eventId?: string }> {
    try {
      const auth = this.getOAuth2Client();
      if (!auth) return {};

      const calendar = google.calendar({ version: 'v3', auth });
      const adminEmail = process.env.GOOGLE_ADMIN_EMAIL || 'testkmit65@gmail.com';

      // Parse start and end times
      // Construct approximate start Date in local time
      const [year, month, day] = data.date.split('-').map(Number);
      let hour = 10;
      let minute = 0;

      // Extract time from string like "3:00 PM" or "15:00"
      const timeMatch = data.time.match(/(\d{1,2}):?(\d{2})?\s*(am|pm)?/i);
      if (timeMatch) {
        hour = parseInt(timeMatch[1], 10);
        minute = timeMatch[2] ? parseInt(timeMatch[2], 10) : 0;
        const period = timeMatch[3]?.toLowerCase();
        if (period === 'pm' && hour < 12) hour += 12;
        if (period === 'am' && hour === 12) hour = 0;
      }

      // Use user's timezone if provided, otherwise default to IST
      const eventTimezone = data.timezone || 'Asia/Kolkata';

      // Build ISO datetime with the user's timezone offset
      // We use a simple offset map for common timezones, falling back to IST.
      // The dateTime string with timeZone field lets Google handle the conversion correctly.
      const pad = (n: number) => String(n).padStart(2, '0');
      // Build a local ISO string and pass with timeZone — Google Calendar interprets it in that zone
      const startLocal = `${data.date}T${pad(hour)}:${pad(minute)}:00`;
      const endHour = Math.floor((hour * 60 + minute + 30) / 60) % 24;
      const endMinute = (minute + 30) % 60;
      const endLocal = `${data.date}T${pad(endHour)}:${pad(endMinute)}:00`;

      const requestId = `meet_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

      const event = {
        summary: `KeyMouse IT – Call with ${data.name}`,
        description: `Hi ${data.name},

Your call with the KeyMouse IT team has been confirmed.

Date: ${data.date}
Time: ${data.time} (${eventTimezone})

You will receive a separate confirmation email with your Google Meet link.

If you need to reschedule, please contact us at info@keymouseit.com.

— KeyMouse IT Team
https://keymouseit.com`,
        start: {
          dateTime: startLocal,
          timeZone: eventTimezone
        },
        end: {
          dateTime: endLocal,
          timeZone: eventTimezone
        },
        organizer: {
          displayName: 'KeyMouse IT',
          email: adminEmail
        },
        attendees: [
          { email: adminEmail, responseStatus: 'accepted', displayName: 'KeyMouse IT Team' },
          { email: data.email, displayName: data.name }
        ],
        guestCanSeeOtherGuests: false,
        conferenceData: {
          createRequest: {
            requestId: requestId,
            conferenceSolutionKey: {
              type: 'hangoutsMeet'
            }
          }
        }
      };


      const res = await calendar.events.insert({
        calendarId: 'primary',
        requestBody: event,
        conferenceDataVersion: 1,
        sendUpdates: 'none' // We send our own branded confirmation email via Nodemailer instead
      });

      const meetLink = res.data.hangoutLink || res.data.conferenceData?.entryPoints?.[0]?.uri;
      const eventId = res.data.id || undefined;

      logger.info('Google Meet event created successfully', {
        eventId,
        meetLink,
        email: data.email
      });

      return { meetLink: meetLink || undefined, eventId };
    } catch (err: any) {
      logger.error('Failed to create Google Meet event', { error: err.message, stack: err.stack, details: err?.response?.data });
      return {};
    }
  }
}
