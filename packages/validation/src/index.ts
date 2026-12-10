import { z } from 'zod';

export const RawProjectItemSchema = z.object({
  id: z.number(),
  name: z.string(),
  description: z.string().nullable().optional().default(''),
  enriched_description: z.string().nullable().optional(),
  category: z.string().default('Other'),
  tech_stacks: z.string().nullable().optional().default(''),
  url: z.string().nullable().optional().default(''),
  android_url: z.string().nullable().optional().default(''),
  image_url: z.string().nullable().optional().default(''),
  country: z.string().nullable().optional().default(''),
  niche: z.string().nullable().optional().default(''),
  case_study_url: z.string().nullable().optional(),
  status: z.string().default('active'),
  testimonial: z.string().nullable().optional(),
  testimonial_author: z.string().nullable().optional(),
});

export const ProjectApiResponseSchema = z.array(RawProjectItemSchema);

export const ToolSearchQuerySchema = z.object({
  query: z.string().min(2, 'Query must be at least 2 characters long').max(500, 'Query exceeds maximum length of 500 characters'),
  topK: z.number().optional().default(5),
  minScore: z.number().optional().default(0.65),
  language: z.string().optional().default('en'),
  locale: z.string().optional().default('en-US'),
});

export type RawProjectItem = z.infer<typeof RawProjectItemSchema>;
export type ToolSearchQuery = z.infer<typeof ToolSearchQuerySchema>;

export const BookAppointmentSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100),
  email: z.string().email('Invalid email address'),
  date: z.string().min(1, 'Date is required'),
  time: z.string().min(1, 'Time is required'),
  timezone: z.string().optional(), // e.g. "America/New_York", "Asia/Kolkata"
  notes: z.string().optional()
});


export const AppointmentQuerySchema = z.object({
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  status: z.enum(['confirmed', 'cancelled', 'completed']).optional(),
  search: z.string().optional()
});

export type BookAppointmentInput = z.infer<typeof BookAppointmentSchema>;
export type AppointmentQueryInput = z.infer<typeof AppointmentQuerySchema>;

