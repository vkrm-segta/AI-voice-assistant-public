import { query } from '../../infrastructure/database/client.js';
import { Appointment, CreateAppointmentDto, AppointmentStatus } from '@keymouse/types';
import { DatabaseError } from '../../shared/errors/app-error.js';
import { logger } from '../../infrastructure/logging/logger.js';

export class AppointmentRepository {
  public async createAppointment(data: {
    name: string;
    email: string;
    bookingDate: string;
    bookingTime: string;
    startTime?: Date | null;
    notes?: string;
    meetLink?: string;
    calendarEventId?: string;
    userTimezone?: string;
  }): Promise<Appointment> {
    try {
      const res = await query<any>(
        `INSERT INTO appointments (name, email, booking_date, booking_time, start_time, notes, status, meet_link, calendar_event_id, user_timezone)
         VALUES ($1, $2, $3::DATE, $4, $5, $6, 'confirmed', $7, $8, $9)
         RETURNING id, name, email, booking_date::TEXT as "bookingDate", booking_time as "bookingTime",
                   start_time as "startTime", status, notes, meet_link as "meetLink",
                   calendar_event_id as "calendarEventId", user_timezone as "userTimezone", created_at as "createdAt"`,
        [
          data.name,
          data.email,
          data.bookingDate,
          data.bookingTime,
          data.startTime || null,
          data.notes || null,
          data.meetLink || null,
          data.calendarEventId || null,
          data.userTimezone || 'Asia/Kolkata'
        ]
      );
      return res.rows[0];
    } catch (err: any) {
      logger.error('Failed to insert appointment', { error: err.message, email: data.email });
      throw new DatabaseError(`Appointment creation database error: ${err.message}`);
    }
  }

  public async updateMeetDetails(id: string, meetLink: string, calendarEventId?: string): Promise<void> {
    try {
      await query(
        `UPDATE appointments SET meet_link = $1, calendar_event_id = $2 WHERE id = $3`,
        [meetLink, calendarEventId || null, id]
      );
    } catch (err: any) {
      logger.error('Failed to update meet details', { error: err.message, id });
    }
  }

  public async getAppointments(filters?: {
    startDate?: string;
    endDate?: string;
    status?: AppointmentStatus;
    search?: string;
  }): Promise<Appointment[]> {
    try {
      let sql = `
        SELECT id, name, email, booking_date::TEXT as "bookingDate", booking_time as "bookingTime",
               start_time as "startTime", status, notes, meet_link as "meetLink",
               calendar_event_id as "calendarEventId", user_timezone as "userTimezone", created_at as "createdAt"
        FROM appointments
        WHERE 1=1
      `;
      const params: any[] = [];

      if (filters?.startDate) {
        params.push(filters.startDate);
        sql += ` AND booking_date >= $${params.length}`;
      }

      if (filters?.endDate) {
        params.push(filters.endDate);
        sql += ` AND booking_date <= $${params.length}`;
      }

      if (filters?.status) {
        params.push(filters.status);
        sql += ` AND status = $${params.length}`;
      }

      if (filters?.search) {
        params.push(`%${filters.search.toLowerCase()}%`);
        sql += ` AND (LOWER(name) LIKE $${params.length} OR LOWER(email) LIKE $${params.length} OR LOWER(notes) LIKE $${params.length})`;
      }

      sql += ` ORDER BY booking_date ASC, booking_time ASC, created_at DESC`;

      const res = await query<Appointment>(sql, params);
      return res.rows;
    } catch (err: any) {
      logger.error('Failed to fetch appointments', { error: err.message });
      throw new DatabaseError(`Get appointments query error: ${err.message}`);
    }
  }

  public async getAppointmentById(id: string): Promise<Appointment | null> {
    try {
      const res = await query<Appointment>(
        `SELECT id, name, email, booking_date::TEXT as "bookingDate", booking_time as "bookingTime",
                start_time as "startTime", status, notes, meet_link as "meetLink",
                calendar_event_id as "calendarEventId", user_timezone as "userTimezone", created_at as "createdAt"
         FROM appointments WHERE id = $1`,
        [id]
      );
      return res.rows.length > 0 ? res.rows[0] : null;
    } catch (err: any) {
      logger.error('Failed to get appointment by id', { error: err.message, id });
      throw new DatabaseError(`Get appointment error: ${err.message}`);
    }
  }

  public async updateAppointmentStatus(id: string, status: AppointmentStatus): Promise<Appointment | null> {
    try {
      const res = await query<Appointment>(
        `UPDATE appointments SET status = $1 WHERE id = $2
         RETURNING id, name, email, booking_date::TEXT as "bookingDate", booking_time as "bookingTime",
                   start_time as "startTime", status, notes, meet_link as "meetLink",
                   calendar_event_id as "calendarEventId", user_timezone as "userTimezone", created_at as "createdAt"`,
        [status, id]
      );
      return res.rows.length > 0 ? res.rows[0] : null;
    } catch (err: any) {
      logger.error('Failed to update appointment status', { error: err.message, id, status });
      throw new DatabaseError(`Update appointment status error: ${err.message}`);
    }
  }


  public async deleteAppointment(id: string): Promise<boolean> {
    try {
      const res = await query('DELETE FROM appointments WHERE id = $1', [id]);
      return (res.rowCount ?? 0) > 0;
    } catch (err: any) {
      logger.error('Failed to delete appointment', { error: err.message, id });
      throw new DatabaseError(`Delete appointment error: ${err.message}`);
    }
  }

  public async getAppointmentBySlot(bookingDate: string, bookingTime: string): Promise<Appointment | null> {
    try {
      const res = await query<Appointment>(
        `SELECT id, name, email, booking_date::TEXT as "bookingDate", booking_time as "bookingTime",
                start_time as "startTime", status, notes, meet_link as "meetLink",
                calendar_event_id as "calendarEventId", user_timezone as "userTimezone", created_at as "createdAt"
         FROM appointments
         WHERE booking_date = $1 AND booking_time = $2 AND status = 'confirmed'
         ORDER BY created_at ASC LIMIT 1`,
        [bookingDate, bookingTime]
      );
      return res.rows.length > 0 ? res.rows[0] : null;
    } catch (err: any) {
      logger.error('Failed to get appointment by slot', { error: err.message });
      return null;
    }
  }

  public async checkSlotConflict(bookingDate: string, bookingTime: string): Promise<boolean> {
    try {
      const res = await query(
        `SELECT id FROM appointments
         WHERE booking_date = $1 AND booking_time = $2 AND status = 'confirmed'`,
        [bookingDate, bookingTime]
      );
      return res.rows.length > 0;
    } catch (err: any) {
      logger.error('Failed to check slot conflict', { error: err.message });
      return false;
    }
  }
}

