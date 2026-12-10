-- Add user_timezone column to store the caller's timezone (e.g., "America/New_York")
ALTER TABLE appointments ADD COLUMN IF NOT EXISTS user_timezone VARCHAR(100) DEFAULT 'Asia/Kolkata';
