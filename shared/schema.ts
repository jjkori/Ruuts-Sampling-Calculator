import { pgTable, text, serial, integer, boolean, real } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

/** t CO2-eq per t C (44/12) */
export const SOC_TO_CO2EQ = 44 / 12;

// SOC Analysis schemas
export const socAnalysisSchema = z.object({
  mu_1: z.number().min(0, "Baseline SOC must be positive"),
  mu_2: z.number().min(0, "Target SOC must be positive"), 
  sigma_1: z.number().min(0.01, "Standard deviation must be positive"),
  sigma_2: z.number().min(0.01, "Standard deviation must be positive"),
  rho: z.number().min(0).max(1, "Correlation must be between 0 and 1"),
  sigma_delta: z.number().min(0, "Measurement error must be non-negative"),
  alpha: z.number().min(0.001).max(0.1, "Significance level must be between 0.001 and 0.1"),
});

export const sampleSizeRequestSchema = socAnalysisSchema.extend({
  target_power: z.number().min(0.1).max(0.99, "Target power must be between 0.1 and 0.99"),
  safety_factor: z.number().min(1, "Safety factor must be at least 1").max(3, "Safety factor should not exceed 3").optional(),
});

export const powerCalculationRequestSchema = socAnalysisSchema.extend({
  n_samples: z.number().int().min(1, "Sample size must be at least 1"),
});

export const sampleSizeResponseSchema = z.object({
  required_sample_size: z.number().int(),
});

export const powerCalculationResponseSchema = z.object({
  calculated_power: z.number(),
});

export const powerCurveDataSchema = z.object({
  data: z.array(z.object({
    sample_size: z.number().int(),
    power: z.number(),
  })),
});

// Export types
export type SocAnalysisParams = z.infer<typeof socAnalysisSchema>;
export type SampleSizeRequest = z.infer<typeof sampleSizeRequestSchema>;
export type PowerCalculationRequest = z.infer<typeof powerCalculationRequestSchema>;
export type SampleSizeResponse = z.infer<typeof sampleSizeResponseSchema>;
export type PowerCalculationResponse = z.infer<typeof powerCalculationResponseSchema>;
export type PowerCurveData = z.infer<typeof powerCurveDataSchema>;

// Keep existing user schema for compatibility
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
