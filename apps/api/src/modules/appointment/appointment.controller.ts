import { Request, Response, NextFunction } from 'express';
import { AppointmentService } from './appointment.service.js';
import { BookAppointmentSchema, AppointmentQuerySchema } from '@keymouse/validation';
import { ValidationError } from '../../shared/errors/app-error.js';
import { logger } from '../../infrastructure/logging/logger.js';

export class AppointmentController {
  private appointmentService: AppointmentService;

  constructor(appointmentService?: AppointmentService) {
    this.appointmentService = appointmentService || new AppointmentService();
  }

  /**
   * Tool Endpoint called by ElevenLabs AI Agent or Chat Assistant
   * Accepts { name, email, date, time, notes }
   */
  public bookAppointment = async (req: Request, res: Response, next: NextFunction) => {
    try {
      logger.info('Book appointment endpoint called', { body: req.body });

      // Handle payload variations (ElevenLabs tool calls wrap arguments in req.body or req.body.parameters)
      const rawData = req.body.parameters || req.body.args || req.body;

      const parseResult = BookAppointmentSchema.safeParse(rawData);
      if (!parseResult.success) {
        const errorMsg = parseResult.error.issues.map(i => `${i.path.join('.')}: ${i.message}`).join(', ');
        throw new ValidationError(`Invalid booking details: ${errorMsg}`);
      }

      const result = await this.appointmentService.bookAppointment(parseResult.data);

      return res.status(201).json({
        success: true,
        message: result.message,
        appointment: result.appointment,
        // ElevenLabs friendly response format
        response: result.message
      });
    } catch (err) {
      next(err);
    }
  };

  /**
   * GET /api/v1/appointments - List appointments for Admin Calendar
   */
  public getAppointments = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parseResult = AppointmentQuerySchema.safeParse(req.query);
      const filters = parseResult.success ? parseResult.data : {};

      const appointments = await this.appointmentService.getAppointments(filters);
      return res.status(200).json({
        success: true,
        count: appointments.length,
        appointments
      });
    } catch (err) {
      next(err);
    }
  };

  /**
   * PATCH /api/v1/appointments/:id/status - Update appointment status
   */
  public updateStatus = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const { status } = req.body;

      if (!['confirmed', 'cancelled', 'completed'].includes(status)) {
        throw new ValidationError('Invalid status value. Must be confirmed, cancelled, or completed.');
      }

      const appointment = await this.appointmentService.updateStatus(id, status);
      return res.status(200).json({
        success: true,
        appointment
      });
    } catch (err) {
      next(err);
    }
  };

  /**
   * DELETE /api/v1/appointments/:id - Delete appointment
   */
  public deleteAppointment = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const deleted = await this.appointmentService.deleteAppointment(id);

      if (!deleted) {
        return res.status(404).json({ success: false, message: 'Appointment not found.' });
      }

      return res.status(200).json({
        success: true,
        message: 'Appointment deleted successfully.'
      });
    } catch (err) {
      next(err);
    }
  };
}
