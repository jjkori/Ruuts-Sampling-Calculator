import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { TrendingDown, Download, RefreshCw, Loader2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from "recharts";
import { socApi } from "@/services/soc-api";
import type { SOCAnalysisParams } from "@/types/soc";
import { SOC_TO_CO2EQ } from "@shared/schema";

interface CO2SamplesChartProps {
  params?: SOCAnalysisParams;
  targetPower?: number;
  currentCO2Rate?: number;
  currentSampleSize?: number;
}

interface CO2SamplesDataPoint {
  co2_sequestering: number;
  required_samples: number;
}

export default function CO2SamplesChart({ params, targetPower = 0.8, currentCO2Rate, currentSampleSize }: CO2SamplesChartProps) {
  const [chartData, setChartData] = useState<CO2SamplesDataPoint[]>([]);

  const defaultParams: SOCAnalysisParams = {
    mu_1: 40,
    mu_2: 43,
    sigma_1: 12.35,
    sigma_2: 12.35,
    rho: 0.8,
    sigma_delta: 0,
    alpha: 0.05,
  };

  const queryParams = params || defaultParams;

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["/api/co2-samples-curve", queryParams, targetPower],
    queryFn: () => socApi.getCO2SamplesCurve(queryParams, targetPower),
    enabled: true,
  });

  useEffect(() => {
    if (data?.data) {
      setChartData(data.data);
    }
  }, [data]);

  const handleExport = () => {
    const csvContent = [
      "CO2 Sequestering (t CO2-eq/ha),Required Samples",
      ...chartData.map(point => `${point.co2_sequestering},${point.required_samples}`)
    ].join("\n");
    
    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "co2_sequestering_vs_samples.csv";
    link.click();
    window.URL.revokeObjectURL(url);
  };

  const formatTooltip = (value: number, name: string) => {
    if (name === "required_samples") {
      return [`${value} samples`, "Required Samples"];
    }
    if (name === "co2_sequestering") {
      return [`${value} t CO2-eq/ha`, "CO2 Sequestering"];
    }
    return [value, name];
  };

  // Calculate current CO2 rate from parameters if not provided
  const effectiveCO2Rate = currentCO2Rate || (params ? Math.abs(params.mu_2 - params.mu_1) * SOC_TO_CO2EQ : 0);

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-emerald-100 rounded-lg flex items-center justify-center">
              <TrendingDown className="w-5 h-5 text-emerald-600" />
            </div>
            <div>
              <span>CO2 Sequestering vs Required Samples</span>
              <p className="text-sm text-muted-foreground font-normal">Double-logarithmic relationship</p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleExport}
              disabled={!chartData.length}
            >
              <Download className="w-4 h-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => refetch()}
              disabled={isLoading}
            >
              {isLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <RefreshCw className="w-4 h-4" />
              )}
            </Button>
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent className="p-6">
        <div className="h-96 w-full">
          {isLoading ? (
            <div className="flex items-center justify-center h-full">
              <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
            </div>
          ) : isError ? (
            <div className="flex items-center justify-center h-full text-muted-foreground">
              Failed to load CO2 sequestering curve data
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 5, right: 5, left: 5, bottom: 40 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis 
                  dataKey="co2_sequestering" 
                  stroke="hsl(var(--muted-foreground))"
                  scale="log"
                  domain={['dataMin', 'dataMax']}
                  tick={{ fontSize: 12 }}
                  tickFormatter={(value) => `${value}`}
                  label={{ 
                    value: 'CO2 Sequestering (t CO2-eq/ha)', 
                    position: 'insideBottom', 
                    offset: -10,
                    style: { textAnchor: 'middle', fontSize: '14px', fontWeight: '500' }
                  }}
                />
                <YAxis 
                  scale="log"
                  domain={['dataMin', 'dataMax']}
                  tick={{ fontSize: 12 }}
                  tickFormatter={(value) => `${value}`}
                  stroke="hsl(var(--muted-foreground))"
                  label={{ 
                    value: 'Required Samples (n)', 
                    angle: -90, 
                    position: 'insideLeft',
                    style: { textAnchor: 'middle', fontSize: '14px', fontWeight: '500' }
                  }}
                />
                <Tooltip 
                  formatter={formatTooltip}
                  labelFormatter={(label) => `CO2 Sequestering: ${label} t CO2-eq/ha`}
                  contentStyle={{
                    backgroundColor: "hsl(var(--background))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "8px",
                    boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)",
                    fontSize: "14px",
                    padding: "12px"
                  }}
                />
                <Line 
                  type="monotone" 
                  dataKey="required_samples" 
                  stroke="#000000" 
                  strokeWidth={2}
                  dot={{ fill: "#f97316", strokeWidth: 0, r: 3 }}
                  activeDot={{ r: 6, fill: "#f97316", stroke: "#000000", strokeWidth: 2 }}
                  connectNulls={true}
                />
                {effectiveCO2Rate > 0 && currentSampleSize && (
                  <ReferenceLine 
                    x={effectiveCO2Rate} 
                    stroke="hsl(var(--destructive))" 
                    strokeDasharray="5 5"
                    strokeWidth={2}
                  />
                )}
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="mt-6 p-4 bg-muted/30 rounded-lg">
          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <div className="w-4 h-4 bg-orange-500 rounded-full border-2 border-white shadow-sm"></div>
                <span className="font-medium text-foreground">Required Samples Curve</span>
              </div>
              {effectiveCO2Rate > 0 && (
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-3 bg-destructive rounded-full"></div>
                  <span>Current CO2 Rate</span>
                </div>
              )}
            </div>
            <div className="text-right">
              <span className="text-muted-foreground">Target Power: </span>
              <span className="font-semibold text-primary">{(targetPower * 100).toFixed(0)}%</span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}