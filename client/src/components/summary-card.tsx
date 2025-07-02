import { Info, Lightbulb } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { AnalysisSummary } from "@/types/soc";

interface SummaryCardProps {
  summary?: AnalysisSummary;
  mu_1?: number;
  mu_2?: number;
  recommendedSamples?: number;
  expectedPower?: number;
  alpha?: number;
}

export default function SummaryCard({ 
  summary, 
  mu_1, 
  mu_2, 
  recommendedSamples, 
  expectedPower,
  alpha = 0.05 
}: SummaryCardProps) {
  
  const effectSize = mu_1 && mu_2 ? Math.abs(mu_2 - mu_1) : summary?.effect_size;
  const samples = recommendedSamples || summary?.recommended_samples;
  const power = expectedPower ? (expectedPower * 100) : (summary?.expected_power ? summary.expected_power * 100 : undefined);
  const confidenceLevel = alpha ? ((1 - alpha) * 100) : (summary?.confidence_level || 95);

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-emerald-100 rounded-lg flex items-center justify-center">
            <Info className="w-5 h-5 text-emerald-600" />
          </div>
          <span>Analysis Summary</span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          <div className="flex justify-between items-center py-2 border-b border-border">
            <span className="text-muted-foreground">Effect Size</span>
            <span className="font-medium">
              {effectSize ? `${effectSize.toFixed(1)} t/ha` : "—"}
            </span>
          </div>
          <div className="flex justify-between items-center py-2 border-b border-border">
            <span className="text-muted-foreground">Recommended Samples</span>
            <span className="font-medium">
              {samples || "—"}
            </span>
          </div>
          <div className="flex justify-between items-center py-2 border-b border-border">
            <span className="text-muted-foreground">Expected Power</span>
            <span className="font-medium">
              {power ? `${power.toFixed(1)}%` : "—"}
            </span>
          </div>
          <div className="flex justify-between items-center py-2">
            <span className="text-muted-foreground">Confidence Level</span>
            <span className="font-medium">{confidenceLevel.toFixed(0)}%</span>
          </div>
        </div>

        <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-950 rounded-lg">
          <p className="text-sm text-blue-700 dark:text-blue-300">
            <Lightbulb className="w-4 h-4 inline mr-1" />
            Based on de Gruijter et al. (2016) methodology for SOC monitoring statistical analysis.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
