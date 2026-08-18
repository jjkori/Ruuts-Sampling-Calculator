import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Zap, AlertCircle, HelpCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { z } from "zod";
import { socApi } from "@/services/soc-api";
import type { PowerCalculationRequest } from "@/types/soc";

const powerCalculationSchema = z.object({
  n_samples: z.number().int().min(1, "Sample size must be at least 1"),
  mu_1: z.number().min(0, "Baseline SOC must be positive"),
  mu_2: z.number().min(0, "Target SOC must be positive"),
  sigma_1: z.number().min(0.01, "Standard deviation must be positive"),
  sigma_2: z.number().min(0.01, "Standard deviation must be positive"),
  rho: z.number().min(0).max(1, "Correlation must be between 0 and 1"),
  sigma_delta: z.number().min(0, "Measurement error must be non-negative"),
  alpha: z.number().min(0.001).max(0.1, "Significance level must be between 0.001 and 0.1"),
});

interface PowerCalculatorProps {
  onParamsChange?: (params: PowerCalculationRequest) => void;
  onResultChange?: (result: number) => void;
  initialSampleSize?: number;
}

export default function PowerCalculator({ onParamsChange, onResultChange, initialSampleSize }: PowerCalculatorProps) {
  const [result, setResult] = useState<number | null>(null);
  const queryClient = useQueryClient();

  const form = useForm<PowerCalculationRequest>({
    resolver: zodResolver(powerCalculationSchema),
    defaultValues: {
      n_samples: initialSampleSize || 156,
      mu_1: 40,
      mu_2: 43,
      sigma_1: 12.35,
      sigma_2: 12.35,
      rho: 0.8,
      sigma_delta: 0,
      alpha: 0.05,
    },
  });

  const calculateMutation = useMutation({
    mutationFn: socApi.calculatePower,
    onSuccess: (data) => {
      setResult(data.calculated_power);
      onResultChange?.(data.calculated_power);
      queryClient.invalidateQueries({ queryKey: ["/api/power-curve"] });
    },
  });

  const onSubmit = (data: PowerCalculationRequest) => {
    onParamsChange?.(data);
    calculateMutation.mutate(data);
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-amber-100 rounded-lg flex items-center justify-center">
            <Zap className="w-5 h-5 text-amber-600" />
          </div>
          <span>Power Calculator</span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            
            {/* Sample Size Input */}
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="n_samples">Sample Size (n)</Label>
              <Input
                id="n_samples"
                type="number"
                step="1"
                min="1"
                {...form.register("n_samples", { valueAsNumber: true })}
              />
              {form.formState.errors.n_samples && (
                <p className="text-sm text-destructive">{form.formState.errors.n_samples.message}</p>
              )}
            </div>

            {/* Baseline SOC */}
            <div className="space-y-2">
              <Label htmlFor="power_mu_1">Baseline SOC (μ₁) - t/ha</Label>
              <Input
                id="power_mu_1"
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
              <Label htmlFor="power_mu_2">Target SOC (μ₂) - t/ha</Label>
              <Input
                id="power_mu_2"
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
              <Label htmlFor="power_sigma_1">Std Dev Baseline (σ₁) - t/ha</Label>
              <Input
                id="power_sigma_1"
                type="number"
                step="0.01"
                {...form.register("sigma_1", { valueAsNumber: true })}
              />
            </div>

            {/* Std Dev Target */}
            <div className="space-y-2">
              <Label htmlFor="power_sigma_2">Std Dev Target (σ₂) - t/ha</Label>
              <Input
                id="power_sigma_2"
                type="number"
                step="0.01"
                {...form.register("sigma_2", { valueAsNumber: true })}
              />
            </div>

            {/* Correlation */}
            <div className="space-y-2">
              <Label htmlFor="power_rho">Correlation (ρ)</Label>
              <Input
                id="power_rho"
                type="number"
                step="0.01"
                min="0"
                max="1"
                {...form.register("rho", { valueAsNumber: true })}
              />
            </div>

            {/* Measurement Error */}
            <div className="space-y-2">
              <div className="flex items-center space-x-2">
                <Label htmlFor="power_sigma_delta">Measurement Error (σ_δ)</Label>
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
                id="power_sigma_delta"
                type="number"
                step="0.01"
                {...form.register("sigma_delta", { valueAsNumber: true })}
              />
            </div>

            {/* Significance Level */}
            <div className="space-y-2">
              <Label htmlFor="power_alpha">Significance Level (α)</Label>
              <Input
                id="power_alpha"
                type="number"
                step="0.01"
                min="0.01"
                max="0.1"
                {...form.register("alpha", { valueAsNumber: true })}
              />
            </div>
          </div>

          <Button 
            type="submit" 
            className="w-full bg-amber-600 hover:bg-amber-700"
            disabled={calculateMutation.isPending}
          >
            <Zap className="w-4 h-4 mr-2" />
            {calculateMutation.isPending ? "Calculating..." : "Calculate Statistical Power"}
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
              <Zap className="h-4 w-4 text-amber-600" />
              <AlertDescription>
                <div className="space-y-1">
                  <div className="font-medium">Statistical Power</div>
                  <div className="text-2xl font-bold text-amber-600">
                    {result.toFixed(3)} ({(result * 100).toFixed(1)}%)
                  </div>
                  <div className="text-sm text-muted-foreground">Power to detect the specified effect size</div>
                </div>
              </AlertDescription>
            </Alert>
          )}
        </form>
      </CardContent>
    </Card>
  );
}
