import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { TrendingUp, Download, RefreshCw, Loader2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from "recharts";
import { socApi } from "@/services/soc-api";
import type { SOCAnalysisParams, PowerCurveDataPoint } from "@/types/soc";

interface PowerCurveChartProps {
  params?: SOCAnalysisParams;
  currentSampleSize?: number;
  currentPower?: number;
}

export default function PowerCurveChart({ params, currentSampleSize, currentPower }: PowerCurveChartProps) {
  const [chartData, setChartData] = useState<PowerCurveDataPoint[]>([]);

  const defaultParams: SOCAnalysisParams = {
    mu_1: 47.62,
    mu_2: 56.32,
    sigma_1: 12.35,
    sigma_2: 12.35,
    rho: 0.8,
    sigma_delta: 0,
    alpha: 0.05,
  };

  const queryParams = params || defaultParams;

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["/api/power-curve", queryParams],
    queryFn: () => socApi.getPowerCurve(queryParams, 300),
    enabled: true,
  });

  useEffect(() => {
    if (data?.data) {
      setChartData(data.data);
    }
  }, [data]);

  const handleExport = () => {
    const csvContent = [
      "Sample Size,Power",
      ...chartData.map(point => `${point.sample_size},${point.power}`)
    ].join("\n");
    
    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "soc_power_curve.csv";
    link.click();
    window.URL.revokeObjectURL(url);
  };

  const formatTooltip = (value: number, name: string) => {
    if (name === "power") {
      return [`${(value * 100).toFixed(1)}%`, "Power"];
    }
    return [value, name];
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-indigo-100 rounded-lg flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-indigo-600" />
            </div>
            <span>Power Curve</span>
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
      <CardContent>
        <div className="h-80 w-full">
          {isLoading ? (
            <div className="flex items-center justify-center h-full">
              <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
            </div>
          ) : isError ? (
            <div className="flex items-center justify-center h-full text-muted-foreground">
              Failed to load power curve data
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis 
                  dataKey="sample_size" 
                  stroke="hsl(var(--muted-foreground))"
                  label={{ value: 'Sample Size (n)', position: 'insideBottom', offset: -5 }}
                />
                <YAxis 
                  domain={[0, 1]}
                  tickFormatter={(value) => `${(value * 100).toFixed(0)}%`}
                  stroke="hsl(var(--muted-foreground))"
                  label={{ value: 'Statistical Power', angle: -90, position: 'insideLeft' }}
                />
                <Tooltip 
                  formatter={formatTooltip}
                  labelFormatter={(label) => `Sample Size: ${label}`}
                  contentStyle={{
                    backgroundColor: "hsl(var(--background))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "6px",
                  }}
                />
                <Line 
                  type="monotone" 
                  dataKey="power" 
                  stroke="#000000" 
                  strokeWidth={2}
                  dot={{ fill: "#f97316", strokeWidth: 0, r: 3 }}
                  activeDot={{ r: 6, fill: "#f97316", stroke: "#000000", strokeWidth: 2 }}
                  connectNulls={true}
                />
                {currentSampleSize && currentPower && (
                  <ReferenceLine 
                    x={currentSampleSize} 
                    stroke="hsl(var(--destructive))" 
                    strokeDasharray="5 5"
                    strokeWidth={2}
                  />
                )}
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="mt-4 flex items-center justify-between text-sm text-muted-foreground">
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 bg-orange-500 rounded-full"></div>
              <span>Power Curve</span>
            </div>
            {currentSampleSize && (
              <div className="flex items-center space-x-2">
                <div className="w-3 h-3 bg-destructive rounded-full"></div>
                <span>Current Sample Size</span>
              </div>
            )}
          </div>
          <span>Samples vs Statistical Power</span>
        </div>
      </CardContent>
    </Card>
  );
}
