import { apiRequest } from "@/lib/queryClient";
import type { 
  SampleSizeRequest, 
  PowerCalculationRequest, 
  SampleSizeResponse, 
  PowerCalculationResponse,
  PowerCurveData,
  SOCAnalysisParams
} from "@/types/soc";

export const socApi = {
  calculateSampleSize: async (params: SampleSizeRequest): Promise<SampleSizeResponse> => {
    const response = await apiRequest("POST", "/api/calculate-sample-size", params);
    return response.json();
  },

  calculatePower: async (params: PowerCalculationRequest): Promise<PowerCalculationResponse> => {
    const response = await apiRequest("POST", "/api/calculate-power", params);
    return response.json();
  },

  getPowerCurve: async (params: SOCAnalysisParams, maxSamples?: number): Promise<PowerCurveData> => {
    const response = await apiRequest("POST", "/api/power-curve", { 
      ...params, 
      max_samples: maxSamples 
    });
    return response.json();
  },

  getCO2SamplesCurve: async (params: SOCAnalysisParams, targetPower?: number): Promise<{data: Array<{co2_sequestering: number, required_samples: number}>}> => {
    const response = await apiRequest("POST", "/api/co2-samples-curve", { 
      ...params, 
      target_power: targetPower 
    });
    return response.json();
  },

  healthCheck: async (): Promise<{ status: string; timestamp: string }> => {
    const response = await apiRequest("GET", "/api/health");
    return response.json();
  }
};
