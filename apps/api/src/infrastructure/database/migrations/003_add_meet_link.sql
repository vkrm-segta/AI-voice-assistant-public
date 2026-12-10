-- Add Google Meet link and calendar event ID columns to appointments table
ALTER TABLE appointments ADD COLUMN IF NOT EXISTS meet_link VARCHAR(500);
ALTER TABLE appointments ADD COLUMN IF NOT EXISTS calendar_event_id VARCHAR(255);
