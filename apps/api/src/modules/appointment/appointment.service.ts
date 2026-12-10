import { AppointmentRepository } from './appointment.repository.js';
import { Appointment, CreateAppointmentDto, AppointmentStatus } from '@keymouse/types';
import { logger } from '../../infrastructure/logging/logger.js';
import { ValidationError } from '../../shared/errors/app-error.js';

import { GoogleCalendarService } from './google-calendar.service.js';
import { EmailService } from './email.service.js';

export class AppointmentService {
  private repository: AppointmentRepository;
  private calendarService: GoogleCalendarService;
  private emailService: EmailService;

  constructor(
    repository?: AppointmentRepository,
    calendarService?: GoogleCalendarService,
    emailService?: EmailService
  ) {
    this.repository = repository || new AppointmentRepository();
    this.calendarService = calendarService || new GoogleCalendarService();
    this.emailService = emailService || new EmailService();
  }


  /**
   * Helper to normalize dynamic date inputs into YYYY-MM-DD format.
   * Uses local date to avoid UTC timezone shift (e.g. IST +5:30 pushes Aug 18 → Aug 17 UTC).
   */
  private parseDateString(dateInput: string): string {
    if (!dateInput) throw new ValidationError('Date is required for booking.');

    const trimmed = dateInput.trim().toLowerCase();

    // Helper: format a Date object as YYYY-MM-DD in LOCAL time (not UTC)
    const toLocalISO = (d: Date): string => {
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      return `${yyyy}-${mm}-${dd}`;
    };

    const now = new Date();

    if (trimmed === 'today') {
      return toLocalISO(now);
    } else if (trimmed === 'tomorrow') {
      const tomorrow = new Date(now);
      tomorrow.setDate(tomorrow.getDate() + 1);
      return toLocalISO(tomorrow);
    }

    // Already a clean YYYY-MM-DD — return as-is, no parsing needed
    const isoPattern = /^\d{4}-\d{2}-\d{2}$/;
    if (isoPattern.test(trimmed)) {
      return trimmed;
    }

    // Try native Date parsing for strings like "August 18", "18 August 2026", "Aug 18th"
    // Append current year if missing, to help the parser
    let parseAttempt = dateInput.trim();
    if (!/\d{4}/.test(parseAttempt)) {
      parseAttempt = `${parseAttempt} ${now.getFullYear()}`;
    }

    const parsed = new Date(parseAttempt);
    if (!isNaN(parsed.getTime())) {
      // Use local date values to avoid UTC midnight timezone drift
      return toLocalISO(parsed);
    }

    // Final fallback: return today's local date
    logger.warn('Could not parse date input, defaulting to today', { dateInput });
    return toLocalISO(now);
  }


  public async bookAppointment(dto: CreateAppointmentDto): Promise<{
    success: boolean;
    appointment: Appointment;
    message: string;
  }> {
    const formattedDate = this.parseDateString(dto.date);
    const formattedTime = dto.time.trim();

    logger.info('Attempting to book appointment via AI voice model tool', {
      name: dto.name,
      email: dto.email,
      date: formattedDate,
      time: formattedTime
    });

    const isSlotBusy = await this.repository.checkSlotConflict(formattedDate, formattedTime);
    if (isSlotBusy) {
      logger.warn('Time slot already occupied — returning existing booking to prevent duplicate', { date: formattedDate, time: formattedTime });
      // Return the existing appointment instead of creating a duplicate
      const existing = await this.repository.getAppointmentBySlot(formattedDate, formattedTime);
      if (existing) {
        return {
          success: true,
          appointment: existing,
          message: `Your meeting call has already been scheduled for ${formattedDate} at ${formattedTime}. A confirmation has been added to our calendar for ${existing.name} (${existing.email}).`
        };
      }
    }

    // 1. Try generating Google Meet event & invite
    let meetLink: string | undefined;
    let calendarEventId: string | undefined;
    const userTimezone = (dto as any)?.timezone || 'Asia/Kolkata';


    try {
      const meetRes = await this.calendarService.createMeetEvent({
        name: dto.name.trim(),
        email: dto.email.trim(),
        date: formattedDate,
        time: formattedTime,
        timezone: userTimezone,
        notes: dto.notes
      });
      meetLink = meetRes.meetLink;
      calendarEventId = meetRes.eventId;
    } catch (err: any) {
      logger.error('Google Meet auto-scheduling error (non-fatal)', { error: err.message });
    }

    // 2. Save appointment to database
    const appointment = await this.repository.createAppointment({
      name: dto.name.trim(),
      email: dto.email.trim(),
      bookingDate: formattedDate,
      bookingTime: formattedTime,
      notes: dto.notes ? dto.notes.trim() : 'Booked via KeyMouse AI Voice Assistant',
      meetLink,
      calendarEventId,
      userTimezone
    });

    // 3. Send confirmation email asynchronously
    this.emailService.sendBookingConfirmation({
      name: dto.name.trim(),
      email: dto.email.trim(),
      date: formattedDate,
      time: formattedTime,
      timezone: userTimezone,
      meetLink
    }).catch(err => {
      logger.error('Confirmation email error', { error: err.message });
    });


    const message = `Awesome! Your meeting call has been scheduled for ${formattedDate} at ${formattedTime}.${meetLink ? ' A Google Meet link has been generated.' : ''} A confirmation has been added to our calendar for ${dto.name} (${dto.email}).`;

    return {
      success: true,
      appointment,
      message
    };
  }


  public async getAppointments(filters?: {
    startDate?: string;
    endDate?: string;
    status?: AppointmentStatus;
    search?: string;
  }): Promise<Appointment[]> {
    return this.repository.getAppointments(filters);
  }

  public async updateStatus(id: string, status: AppointmentStatus): Promise<Appointment> {
    const updated = await this.repository.updateAppointmentStatus(id, status);
    if (!updated) {
      throw new ValidationError('Appointment not found');
    }
    return updated;
  }

  public async deleteAppointment(id: string): Promise<boolean> {
    return this.repository.deleteAppointment(id);
  }
}
