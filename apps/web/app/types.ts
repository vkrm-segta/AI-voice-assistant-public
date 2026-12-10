export type VoiceConnectionState =
  | 'idle'
  | 'connecting'
  | 'connected'
  | 'listening'
  | 'thinking'
  | 'speaking'
  | 'error'
  | 'disconnected';

export type AppointmentStatus = 'confirmed' | 'cancelled' | 'completed';

export interface Appointment {
  id: string;
  name: string;
  email: string;
  bookingDate: string;
  bookingTime: string;
  startTime?: string;
  status: AppointmentStatus;
  notes?: string;
  meetLink?: string;
  calendarEventId?: string;
  userTimezone?: string; // e.g. 'America/New_York' — the timezone the user stated their time in
  createdAt: Date | string;
}


