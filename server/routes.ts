import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { 
  sampleSizeRequestSchema, 
  powerCalculationRequestSchema, 
  socAnalysisSchema,
  type SampleSizeRequest,
  type PowerCalculationRequest,
  type SocAnalysisParams
} from "@shared/schema";
import { 
  calculateSampleSizePrecise, 
  calculatePowerPrecise, 
  generatePowerCurveData,
  generateCO2SamplesCurve,
  validateSOCParameters 
} from "./soc-calculations";

export async function registerRoutes(app: Express): Promise<Server> {
  
  // SOC Power Analysis endpoints
  app.post("/api/calculate-sample-size", async (req, res) => {
    try {
      const params = sampleSizeRequestSchema.parse(req.body);
      
      // Validate SOC parameters
      const validation = validateSOCParameters(params);
      if (!validation.valid) {
        return res.status(400).json({ 
          message: "Invalid parameters", 
          errors: validation.errors 
        });
      }
      
      const required_sample_size = calculateSampleSizePrecise(params);
      
      res.json({ required_sample_size });
    } catch (error) {
      console.error("Error calculating sample size:", error);
      res.status(400).json({ 
        message: error instanceof Error ? error.message : "Invalid parameters" 
      });
    }
  });

  app.post("/api/calculate-power", async (req, res) => {
    try {
      const params = powerCalculationRequestSchema.parse(req.body);
      
      // Validate SOC parameters
      const validation = validateSOCParameters(params);
      if (!validation.valid) {
        return res.status(400).json({ 
          message: "Invalid parameters", 
          errors: validation.errors 
        });
      }
      
      const calculated_power = calculatePowerPrecise(params);
      
      res.json({ calculated_power });
    } catch (error) {
      console.error("Error calculating power:", error);
      res.status(400).json({ 
        message: error instanceof Error ? error.message : "Invalid parameters" 
      });
    }
  });

  app.post("/api/power-curve", async (req, res) => {
    try {
      const params = socAnalysisSchema.parse(req.body);
      const maxSamples = req.body.max_samples || 300;
      
      // Validate SOC parameters
      const validation = validateSOCParameters(params);
      if (!validation.valid) {
        return res.status(400).json({ 
          message: "Invalid parameters", 
          errors: validation.errors 
        });
      }
      
      const data = generatePowerCurveData(params, maxSamples);
      
      res.json({ data });
    } catch (error) {
      console.error("Error generating power curve:", error);
      res.status(400).json({ 
        message: error instanceof Error ? error.message : "Invalid parameters" 
      });
    }
  });

  // New endpoint for CO2 sequestering vs required samples curve
  app.post("/api/co2-samples-curve", async (req, res) => {
    try {
      const params = socAnalysisSchema.parse(req.body);
      const targetPower = req.body.target_power || 0.8;
      
      // Validate SOC parameters
      const validation = validateSOCParameters(params);
      if (!validation.valid) {
        return res.status(400).json({ 
          message: "Invalid parameters", 
          errors: validation.errors 
        });
      }
      
      const data = generateCO2SamplesCurve(params, targetPower);
      
      res.json({ data });
    } catch (error) {
      console.error("Error generating CO2 samples curve:", error);
      res.status(400).json({ 
        message: error instanceof Error ? error.message : "Invalid parameters" 
      });
    }
  });

  // Health check endpoint
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
  });

  const httpServer = createServer(app);
  return httpServer;
}
