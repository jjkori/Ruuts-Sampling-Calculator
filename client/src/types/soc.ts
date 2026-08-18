export interface SOCAnalysisParams {
  mu_1: number;      // Baseline SOC
  mu_2: number;      // Target SOC
  sigma_1: number;   // Std dev baseline
  sigma_2: number;   // Std dev target
  rho: number;       // Correlation
  sigma_delta: number; // Lab error of a single measurement (applied at both times)
  alpha: number;     // Significance level
}

export interface SampleSizeRequest extends SOCAnalysisParams {
  target_power: number;
  safety_factor?: number;
}

export interface PowerCalculationRequest extends SOCAnalysisParams {
  n_samples: number;
}

export interface SampleSizeResponse {
  required_sample_size: number;
}

export interface PowerCalculationResponse {
  calculated_power: number;
}

export interface PowerCurveDataPoint {
  sample_size: number;
  power: number;
}

export interface PowerCurveData {
  data: PowerCurveDataPoint[];
}

export interface AnalysisSummary {
  effect_size: number;
  recommended_samples: number;
  expected_power: number;
  confidence_level: number;
}
