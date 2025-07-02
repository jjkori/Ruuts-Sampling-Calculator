import { useState, useEffect } from "react";
import { Leaf, Calculator, Zap, Target, TrendingUp, Info } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import SampleSizeCalculator from "@/components/sample-size-calculator";
import PowerCalculator from "@/components/power-calculator";
import PowerCurveChart from "@/components/power-curve-chart";
import CO2SamplesChart from "@/components/co2-samples-chart";
import SummaryCard from "@/components/summary-card";
import ExportOptions from "@/components/export-options";
import type { SampleSizeRequest, PowerCalculationRequest, PowerCurveDataPoint } from "@/types/soc";

export default function Home() {
  const [currentParams, setCurrentParams] = useState<SampleSizeRequest | PowerCalculationRequest | null>(null);
  const [sampleSizeResult, setSampleSizeResult] = useState<number | null>(null);
  const [powerResult, setPowerResult] = useState<number | null>(null);
  const [powerCurveData, setPowerCurveData] = useState<PowerCurveDataPoint[]>([]);

  const handleSampleSizeParams = (params: SampleSizeRequest) => {
    setCurrentParams(params);
  };

  const handlePowerParams = (params: PowerCalculationRequest) => {
    setCurrentParams(params);
  };

  const handleSampleSizeResult = (result: number) => {
    setSampleSizeResult(result);
  };

  const handlePowerResult = (result: number) => {
    setPowerResult(result);
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-card border-b border-border shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-emerald-600 rounded-lg flex items-center justify-center">
                <Leaf className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-semibold text-foreground">SOC Power Analysis</h1>
                <p className="text-sm text-muted-foreground">Statistical power analysis for soil organic carbon monitoring</p>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Navigation Tabs */}
        <div className="mb-8">
          <Tabs defaultValue="sample-size" className="w-full">
            <TabsList className="grid w-fit grid-cols-2">
              <TabsTrigger value="sample-size" className="flex items-center space-x-2">
                <Calculator className="w-4 h-4" />
                <span>Sample Size Calculator</span>
              </TabsTrigger>
              <TabsTrigger value="power" className="flex items-center space-x-2">
                <Zap className="w-4 h-4" />
                <span>Power Calculator</span>
              </TabsTrigger>
            </TabsList>

            {/* Main Content Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mt-8">
              
              {/* Left Column: Calculator Forms */}
              <div className="space-y-6">
                <TabsContent value="sample-size" className="mt-0">
                  <SampleSizeCalculator 
                    onParamsChange={handleSampleSizeParams}
                    onResultChange={handleSampleSizeResult}
                  />
                </TabsContent>
                
                <TabsContent value="power" className="mt-0">
                  <PowerCalculator 
                    onParamsChange={handlePowerParams}
                    onResultChange={handlePowerResult}
                    initialSampleSize={sampleSizeResult || undefined}
                  />
                </TabsContent>
              </div>

              {/* Right Column: Visualization */}
              <div className="space-y-6">
                <TabsContent value="sample-size" className="mt-0">
                  <CO2SamplesChart 
                    params={currentParams || undefined}
                    targetPower={currentParams && 'target_power' in currentParams ? currentParams.target_power : 0.8}
                    currentCO2Rate={currentParams ? Math.abs(currentParams.mu_2 - currentParams.mu_1) : undefined}
                    currentSampleSize={sampleSizeResult || undefined}
                  />
                </TabsContent>
                
                <TabsContent value="power" className="mt-0">
                  <PowerCurveChart 
                    params={currentParams || undefined}
                    currentSampleSize={sampleSizeResult || undefined}
                    currentPower={powerResult || undefined}
                  />
                </TabsContent>

                <SummaryCard 
                  mu_1={currentParams?.mu_1}
                  mu_2={currentParams?.mu_2}
                  recommendedSamples={sampleSizeResult || undefined}
                  expectedPower={powerResult || undefined}
                  alpha={currentParams?.alpha}
                />

                <ExportOptions 
                  data={{
                    sampleSize: sampleSizeResult || undefined,
                    power: powerResult || undefined,
                    parameters: currentParams as Record<string, number> || undefined,
                    powerCurveData: powerCurveData.length > 0 ? powerCurveData : undefined,
                  }}
                />
              </div>
            </div>
          </Tabs>
        </div>

        {/* About Section */}
        <Card className="mt-12">
          <CardContent className="pt-6">
            <h3 className="text-lg font-semibold text-foreground mb-4">About This Tool</h3>
            <div className="prose prose-slate dark:prose-invert max-w-none">
              <p className="text-muted-foreground leading-relaxed">
                This application provides statistical power analysis for soil organic carbon (SOC) monitoring studies. 
                It implements the methodology described in de Gruijter et al. (2016) for determining optimal sample sizes 
                and assessing the power to detect changes in soil carbon stocks. The tool is designed for researchers, 
                agronomists, and carbon monitoring professionals conducting longitudinal SOC studies.
              </p>
              <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="text-center p-4 bg-muted rounded-lg">
                  <Target className="w-8 h-8 text-primary mx-auto mb-2" />
                  <h4 className="font-medium text-foreground mb-1">Sample Size</h4>
                  <p className="text-sm text-muted-foreground">Calculate minimum samples needed</p>
                </div>
                <div className="text-center p-4 bg-muted rounded-lg">
                  <Zap className="w-8 h-8 text-amber-600 mx-auto mb-2" />
                  <h4 className="font-medium text-foreground mb-1">Statistical Power</h4>
                  <p className="text-sm text-muted-foreground">Assess detection capability</p>
                </div>
                <div className="text-center p-4 bg-muted rounded-lg">
                  <TrendingUp className="w-8 h-8 text-indigo-600 mx-auto mb-2" />
                  <h4 className="font-medium text-foreground mb-1">Power Curves</h4>
                  <p className="text-sm text-muted-foreground">Visualize power relationships</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Credits Footer */}
        <div className="mt-8 text-center py-6 border-t border-border space-y-2">
          <p className="text-sm text-muted-foreground">
            Developed by Julius Koritschoner, power test algorithm by Corina Sanucci / Science Team / Ruuts by Ovis
          </p>
          <p className="text-xs text-muted-foreground">
            © 2025 Ruuts Holding LLC. Todos los derechos reservados.
          </p>
          <p className="text-xs text-muted-foreground">
            Trademark and intellectual property of Ruuts Holding LLC. Prohibido su uso sin autorización.
          </p>
        </div>
      </div>
    </div>
  );
}
