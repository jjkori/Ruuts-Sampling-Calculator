/**
 * SOC Power Analysis Statistical Functions
 * Based on de Gruijter et al. (2016) methodology
 */

import { SocAnalysisParams, SampleSizeRequest, PowerCalculationRequest } from "@shared/schema";

// Normal distribution cumulative distribution function approximation
function normalCDF(x: number): number {
  const t = 1 / (1 + 0.2316419 * Math.abs(x));
  const d = 0.3989423 * Math.exp(-x * x / 2);
  const prob = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return x > 0 ? 1 - prob : prob;
}

// Inverse normal distribution function (approximation)
function normalInverse(p: number): number {
  if (p <= 0 || p >= 1) {
    throw new Error("Probability must be between 0 and 1");
  }
  
  const c0 = 2.515517;
  const c1 = 0.802853;
  const c2 = 0.010328;
  const d1 = 1.432788;
  const d2 = 0.189269;
  const d3 = 0.001308;
  
  let x: number;
  if (p > 0.5) {
    const t = Math.sqrt(-2 * Math.log(1 - p));
    x = t - (c0 + c1 * t + c2 * t * t) / (1 + d1 * t + d2 * t * t + d3 * t * t * t);
  } else {
    const t = Math.sqrt(-2 * Math.log(p));
    x = -(t - (c0 + c1 * t + c2 * t * t) / (1 + d1 * t + d2 * t * t + d3 * t * t * t));
  }
  
  return x;
}

// Calculate standard error of the difference
function calculateStandardError(params: SocAnalysisParams, n: number): number {
  const { sigma_1, sigma_2, rho, sigma_delta } = params;
  
  // Standard error based on paired t-test for SOC monitoring
  const variance = (sigma_1 * sigma_1 + sigma_2 * sigma_2 - 2 * rho * sigma_1 * sigma_2 + sigma_delta * sigma_delta) / n;
  return Math.sqrt(variance);
}

// Calculate effect size (Cohen's d equivalent for SOC)
function calculateEffectSize(params: SocAnalysisParams): number {
  const { mu_1, mu_2, sigma_1, sigma_2, rho } = params;
  const meanDifference = Math.abs(mu_2 - mu_1);
  const pooledSD = Math.sqrt((sigma_1 * sigma_1 + sigma_2 * sigma_2) / 2 - rho * sigma_1 * sigma_2);
  return meanDifference / pooledSD;
}

// Calculate required sample size for given power
export function calculateSampleSizePrecise(params: SampleSizeRequest): number {
  const { mu_1, mu_2, sigma_1, sigma_2, rho, sigma_delta, alpha, target_power } = params;
  
  const meanDifference = Math.abs(mu_2 - mu_1);
  const zAlpha = normalInverse(1 - alpha / 2); // Two-tailed test
  const zBeta = normalInverse(target_power);
  
  // Iterative approach to find sample size
  let n = 10;
  let power = 0;
  let iterations = 0;
  const maxIterations = 1000;
  
  while (Math.abs(power - target_power) > 0.001 && iterations < maxIterations) {
    const standardError = calculateStandardError({ mu_1, mu_2, sigma_1, sigma_2, rho, sigma_delta, alpha }, n);
    const t = meanDifference / standardError;
    
    // Calculate power using normal approximation
    power = 1 - normalCDF(zAlpha - t) + normalCDF(-zAlpha - t);
    
    if (power < target_power) {
      n = Math.ceil(n * 1.1); // Increase sample size
    } else if (power > target_power + 0.01) {
      n = Math.max(1, Math.floor(n * 0.95)); // Decrease sample size
    } else {
      break;
    }
    
    iterations++;
  }
  
  return Math.max(1, Math.ceil(n));
}

// Calculate statistical power for given sample size
export function calculatePowerPrecise(params: PowerCalculationRequest): number {
  const { mu_1, mu_2, sigma_1, sigma_2, rho, sigma_delta, alpha, n_samples } = params;
  
  const meanDifference = Math.abs(mu_2 - mu_1);
  const standardError = calculateStandardError({ mu_1, mu_2, sigma_1, sigma_2, rho, sigma_delta, alpha }, n_samples);
  const zAlpha = normalInverse(1 - alpha / 2); // Two-tailed test
  
  if (standardError === 0) {
    return meanDifference > 0 ? 1 : alpha;
  }
  
  const t = meanDifference / standardError;
  
  // Calculate power using normal approximation
  const power = 1 - normalCDF(zAlpha - t) + normalCDF(-zAlpha - t);
  
  return Math.max(0, Math.min(1, power));
}

// Generate power curve data
export function generatePowerCurveData(params: SocAnalysisParams, maxSamples: number = 300): Array<{sample_size: number, power: number}> {
  const { alpha } = params;
  const data: Array<{sample_size: number, power: number}> = [];
  
  // Generate points for power curve with more density for smoother visualization
  const sampleSizes = [];
  for (let i = 5; i <= maxSamples; i += Math.max(1, Math.floor(maxSamples / 80))) {
    sampleSizes.push(i);
  }
  
  for (const n of sampleSizes) {
    const power = calculatePowerPrecise({ ...params, n_samples: n, alpha });
    data.push({ sample_size: n, power });
  }
  
  return data;
}

// Generate double-logarithmic curve: CO2 sequestering vs required samples
export function generateCO2SamplesCurve(baseParams: SocAnalysisParams, targetPower: number = 0.8): Array<{co2_sequestering: number, required_samples: number}> {
  const data: Array<{co2_sequestering: number, required_samples: number}> = [];
  
  // Generate different CO2 sequestering rates (effect sizes)
  // Range from 0.1 to 100 t CO2-eq/ha (logarithmic scale with more points for smoother curve)
  const co2Rates = [];
  for (let i = 0.1; i <= 100; i *= 1.15) {
    co2Rates.push(Number(i.toFixed(2)));
  }
  
  for (const co2Rate of co2Rates) {
    // Create modified parameters with this effect size
    const modifiedParams: SampleSizeRequest = {
      ...baseParams,
      mu_1: baseParams.mu_1,
      mu_2: baseParams.mu_1 + co2Rate, // Add the CO2 sequestering effect
      target_power: targetPower
    };
    
    try {
      const requiredSamples = calculateSampleSizePrecise(modifiedParams);
      data.push({ 
        co2_sequestering: co2Rate, 
        required_samples: requiredSamples 
      });
    } catch (error) {
      // Skip points that cause calculation errors
      continue;
    }
  }
  
  return data;
}

// Additional utility functions
export function calculateEffectSizeForParams(params: SocAnalysisParams): number {
  return calculateEffectSize(params);
}

export function validateSOCParameters(params: SocAnalysisParams): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  
  if (params.mu_1 < 0) errors.push("Baseline SOC must be non-negative");
  if (params.mu_2 < 0) errors.push("Target SOC must be non-negative"); 
  if (params.sigma_1 <= 0) errors.push("Baseline standard deviation must be positive");
  if (params.sigma_2 <= 0) errors.push("Target standard deviation must be positive");
  if (params.rho < 0 || params.rho > 1) errors.push("Correlation must be between 0 and 1");
  if (params.sigma_delta < 0) errors.push("Measurement error must be non-negative");
  if (params.alpha <= 0 || params.alpha >= 1) errors.push("Significance level must be between 0 and 1");
  
  return { valid: errors.length === 0, errors };
}
