import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Calculator, HelpCircle, CheckCircle, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { z } from "zod";
import { socApi } from "@/services/soc-api";
import type { SampleSizeRequest } from "@/types/soc";

type SampleSizeFormData = {
  mu_1: number;
  mu_2: number;
  sigma_1: number;
  sigma_2: number;
  rho: number;
  sigma_delta: number;
  alpha: number;
  target_power: number;
  safety_factor: number;
};

const sampleSizeSchema = z.object({
  mu_1: z.number().min(0, "Baseline SOC must be positive"),
  mu_2: z.number().min(0, "Target SOC must be positive"),
  sigma_1: z.number().min(0.01, "Standard deviation must be positive"),
  sigma_2: z.number().min(0.01, "Standard deviation must be positive"),
  rho: z.number().min(0).max(1, "Correlation must be between 0 and 1"),
  sigma_delta: z.number().min(0, "Measurement error must be non-negative"),
  alpha: z.number().min(0.001).max(0.1, "Significance level must be between 0.001 and 0.1"),
  target_power: z.number().min(0.1).max(0.99, "Target power must be between 0.1 and 0.99"),
  safety_factor: z.number().min(1, "Safety factor must be at least 1").max(3, "Safety factor should not exceed 3"),
});

interface SampleSizeCalculatorProps {
  onParamsChange?: (params: SampleSizeRequest) => void;
  onResultChange?: (result: number) => void;
}

export default function SampleSizeCalculator({ onParamsChange, onResultChange }: SampleSizeCalculatorProps) {
  const [result, setResult] = useState<number | null>(null);
  const queryClient = useQueryClient();

  const form = useForm<SampleSizeFormData>({
    resolver: zodResolver(sampleSizeSchema),
    defaultValues: {
      mu_1: 40,
      mu_2: 43,
      sigma_1: 12.35,
      sigma_2: 12.35,
      rho: 0.8,
      sigma_delta: 0,
      alpha: 0.05,
      target_power: 0.8,
      safety_factor: 1.2,
    },
  });

  const calculateMutation = useMutation({
    mutationFn: socApi.calculateSampleSize,
    onSuccess: (data) => {
      setResult(data.required_sample_size);
      onResultChange?.(data.required_sample_size);
      queryClient.invalidateQueries({ queryKey: ["/api/power-curve"] });
    },
  });

  const onSubmit = (data: SampleSizeFormData) => {
    // Remove safety_factor from the API call parameters
    const { safety_factor, ...apiParams } = data;
    onParamsChange?.(apiParams as SampleSizeRequest);
    calculateMutation.mutate(apiParams as SampleSizeRequest);
  };

  const watchedValues = form.watch();

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
            <Calculator className="w-5 h-5 text-primary" />
          </div>
          <span>Sample Size Calculator</span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <TooltipProvider>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              
              {/* Baseline SOC */}
              <div className="space-y-2">
                <div className="flex items-center space-x-2">
                  <Label htmlFor="mu_1">Baseline SOC (μ₁) - t/ha</Label>
                  <Tooltip>
                    <TooltipTrigger type="button">
                      <HelpCircle className="w-4 h-4 text-muted-foreground" />
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>Average soil organic carbon content before intervention</p>
                    </TooltipContent>
                  </Tooltip>
                </div>
                <Input
                  id="mu_1"
                  type="number"
                  step="0.01"
                  {...form.register("mu_1", { valueAsNumber: true })}
                />
                {form.formState.errors.mu_1 && (
                  <p className="text-sm text-destructive">{form.formState.errors.mu_1.message}</p>
                )}
              </div>

              {/* Target SOC */}
              <div className="space-y-2">
                <div className="flex items-center space-x-2">
                  <Label htmlFor="mu_2">Target SOC (μ₂) - t/ha</Label>
                  <Tooltip>
                    <TooltipTrigger type="button">
                      <HelpCircle className="w-4 h-4 text-muted-foreground" />
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>Expected soil organic carbon content after intervention</p>
                    </TooltipContent>
                  </Tooltip>
                </div>
                <Input
                  id="mu_2"
                  type="number"
                  step="0.01"
                  {...form.register("mu_2", { valueAsNumber: true })}
                />
                {form.formState.errors.mu_2 && (
                  <p className="text-sm text-destructive">{form.formState.errors.mu_2.message}</p>
                )}
              </div>

              {/* Std Dev Baseline */}
              <div className="space-y-2">
                <Label htmlFor="sigma_1">Std Dev Baseline (σ₁) - t/ha</Label>
                <Input
                  id="sigma_1"
                  type="number"
                  step="0.01"
                  {...form.register("sigma_1", { valueAsNumber: true })}
                />
                {form.formState.errors.sigma_1 && (
                  <p className="text-sm text-destructive">{form.formState.errors.sigma_1.message}</p>
                )}
              </div>

              {/* Std Dev Target */}
              <div className="space-y-2">
                <Label htmlFor="sigma_2">Std Dev Target (σ₂) - t/ha</Label>
                <Input
                  id="sigma_2"
                  type="number"
                  step="0.01"
                  {...form.register("sigma_2", { valueAsNumber: true })}
                />
                {form.formState.errors.sigma_2 && (
                  <p className="text-sm text-destructive">{form.formState.errors.sigma_2.message}</p>
                )}
              </div>

              {/* Correlation */}
              <div className="space-y-2">
                <div className="flex items-center space-x-2">
                  <Label htmlFor="rho">Correlation (ρ)</Label>
                  <Tooltip>
                    <TooltipTrigger type="button">
                      <HelpCircle className="w-4 h-4 text-muted-foreground" />
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>Correlation between baseline and target measurements (0-1)</p>
                    </TooltipContent>
                  </Tooltip>
                </div>
                <Input
                  id="rho"
                  type="number"
                  step="0.01"
                  min="0"
                  max="1"
                  {...form.register("rho", { valueAsNumber: true })}
                />
                {form.formState.errors.rho && (
                  <p className="text-sm text-destructive">{form.formState.errors.rho.message}</p>
                )}
              </div>

              {/* Measurement Error */}
              <div className="space-y-2">
                <div className="flex items-center space-x-2">
                  <Label htmlFor="sigma_delta">Measurement Error (σ_δ)</Label>
                  <Tooltip>
                    <TooltipTrigger type="button">
                      <HelpCircle className="w-4 h-4 text-muted-foreground" />
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>Lab error of a single measurement. Applied independently at baseline and follow-up (2σδ²).</p>
                    </TooltipContent>
                  </Tooltip>
                </div>
                <Input
                  id="sigma_delta"
                  type="number"
                  step="0.01"
                  {...form.register("sigma_delta", { valueAsNumber: true })}
                />
                {form.formState.errors.sigma_delta && (
                  <p className="text-sm text-destructive">{form.formState.errors.sigma_delta.message}</p>
                )}
              </div>

              {/* Significance Level */}
              <div className="space-y-2">
                <Label htmlFor="alpha">Significance Level (α)</Label>
                <Input
                  id="alpha"
                  type="number"
                  step="0.01"
                  min="0.01"
                  max="0.1"
                  {...form.register("alpha", { valueAsNumber: true })}
                />
                {form.formState.errors.alpha && (
                  <p className="text-sm text-destructive">{form.formState.errors.alpha.message}</p>
                )}
              </div>

              {/* Desired Power */}
              <div className="space-y-2">
                <Label htmlFor="target_power">Desired Power</Label>
                <Input
                  id="target_power"
                  type="number"
                  step="0.01"
                  min="0.1"
                  max="0.99"
                  {...form.register("target_power", { valueAsNumber: true })}
                />
                {form.formState.errors.target_power && (
                  <p className="text-sm text-destructive">{form.formState.errors.target_power.message}</p>
                )}
              </div>

              {/* Safety Factor */}
              <div className="space-y-2">
                <div className="flex items-center space-x-2">
                  <Label htmlFor="safety_factor">Safety Factor</Label>
                  <Tooltip>
                    <TooltipTrigger type="button">
                      <HelpCircle className="w-4 h-4 text-muted-foreground" />
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>Multiplier to add safety margin to sample size calculation (1.0 = no safety, 1.2 = 20% extra samples)</p>
                    </TooltipContent>
                  </Tooltip>
                </div>
                <Input
                  id="safety_factor"
                  type="number"
                  step="0.1"
                  min="1.0"
                  max="3.0"
                  {...form.register("safety_factor", { valueAsNumber: true })}
                />
                {form.formState.errors.safety_factor && (
                  <p className="text-sm text-destructive">{form.formState.errors.safety_factor.message}</p>
                )}
              </div>
            </div>

            <Button 
              type="submit" 
              className="w-full"
              disabled={calculateMutation.isPending}
            >
              <Calculator className="w-4 h-4 mr-2" />
              {calculateMutation.isPending ? "Calculating..." : "Calculate Required Sample Size"}
            </Button>

            {calculateMutation.error && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  {calculateMutation.error instanceof Error 
                    ? calculateMutation.error.message 
                    : "An error occurred during calculation"}
                </AlertDescription>
              </Alert>
            )}

            {result !== null && (
              <Alert>
                <CheckCircle className="h-4 w-4" />
                <AlertDescription>
                  <div className="space-y-3">
                    <div className="font-medium">Sample Size Results</div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <div className="text-sm text-muted-foreground">Statistical minimum per round</div>
                        <div className="text-lg font-bold text-primary">{result} samples</div>
                        <div className="text-xs text-muted-foreground">For one measurement round</div>
                      </div>
                      
                      <div className="space-y-1">
                        <div className="text-sm text-muted-foreground">Total for both rounds</div>
                        <div className="text-lg font-bold text-orange-600">{result * 2} samples</div>
                        <div className="text-xs text-muted-foreground">Baseline + follow-up</div>
                      </div>
                    </div>

                    {watchedValues.safety_factor && watchedValues.safety_factor > 1 && (
                      <div className="border-t pt-3">
                        <div className="space-y-2">
                          <div className="text-sm font-medium text-muted-foreground">Final recommendation (with safety factor)</div>
                          <div className="space-y-1">
                            <div className="text-xs text-muted-foreground">Per round with {((watchedValues.safety_factor - 1) * 100).toFixed(0)}% safety margin</div>
                            <div className="text-xl font-bold text-green-600">{Math.ceil(result * watchedValues.safety_factor)} samples</div>
                            <div className="text-xs text-muted-foreground">Total recommended: {Math.ceil(result * watchedValues.safety_factor) * 2} samples</div>
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="text-xs text-muted-foreground border-t pt-2">
                      These calculations assume paired sample design with correlation ρ = {watchedValues.rho}
                    </div>
                  </div>
                </AlertDescription>
              </Alert>
            )}
          </form>
        </TooltipProvider>
      </CardContent>
    </Card>
  );
}
