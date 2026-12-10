import { Router } from 'express';
import { AppointmentController } from './appointment.controller.js';

const router: Router = Router();
const controller = new AppointmentController();

// Tool endpoint for booking calls (called by AI Voice agent or client)
router.post('/book', controller.bookAppointment);

// Admin Calendar endpoints
router.get('/', controller.getAppointments);
router.patch('/:id/status', controller.updateStatus);
router.delete('/:id', controller.deleteAppointment);

export default router;
