import { FileText, FileSpreadsheet, Share2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

interface ExportOptionsProps {
  data?: {
    sampleSize?: number;
    power?: number;
    parameters?: Record<string, number>;
    powerCurveData?: Array<{ sample_size: number; power: number }>;
  };
}

export default function ExportOptions({ data }: ExportOptionsProps) {
  const { toast } = useToast();

  const handleExportPDF = () => {
    // Placeholder for PDF export functionality
    toast({
      title: "Export to PDF",
      description: "PDF export functionality would be implemented here",
    });
  };

  const handleExportExcel = () => {
    if (!data?.powerCurveData) {
      toast({
        title: "No data available",
        description: "Please calculate power curve data first",
        variant: "destructive",
      });
      return;
    }

    // Create CSV content for Excel
    const headers = ["Sample Size", "Statistical Power", "Power (%)"];
    const rows = data.powerCurveData.map(point => [
      point.sample_size,
      point.power.toFixed(6),
      (point.power * 100).toFixed(2)
    ]);

    const csvContent = [
      headers.join(","),
      ...rows.map(row => row.join(","))
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "soc_power_analysis.csv";
    link.click();
    window.URL.revokeObjectURL(url);

    toast({
      title: "Data exported",
      description: "Power analysis data has been exported to CSV",
    });
  };

  const handleShare = () => {
    if (navigator.share && data) {
      navigator.share({
        title: "SOC Power Analysis Results",
        text: `Sample Size: ${data.sampleSize || "N/A"}, Power: ${data.power ? (data.power * 100).toFixed(1) + "%" : "N/A"}`,
        url: window.location.href,
      }).catch(() => {
        // Fallback to copying URL
        copyToClipboard();
      });
    } else {
      copyToClipboard();
    }
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(window.location.href).then(() => {
      toast({
        title: "Link copied",
        description: "Analysis URL has been copied to clipboard",
      });
    }).catch(() => {
      toast({
        title: "Share failed",
        description: "Unable to share or copy link",
        variant: "destructive",
      });
    });
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>Export Results</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          <Button
            variant="outline"
            className="w-full justify-start"
            onClick={handleExportPDF}
          >
            <FileText className="w-4 h-4 mr-2" />
            Export Report (PDF)
          </Button>
          <Button
            variant="outline"
            className="w-full justify-start"
            onClick={handleExportExcel}
          >
            <FileSpreadsheet className="w-4 h-4 mr-2" />
            Export Data (Excel)
          </Button>
          <Button
            variant="outline"
            className="w-full justify-start"
            onClick={handleShare}
          >
            <Share2 className="w-4 h-4 mr-2" />
            Share Analysis
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
