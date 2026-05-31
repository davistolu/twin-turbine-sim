'use client';

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Progress } from '@/components/ui/progress';
import { 
  Download, 
  FileJson, 
  FileSpreadsheet, 
  FileText, 
  Image,
  Settings,
  CheckCircle,
  AlertCircle,
  Loader2,
  BarChart3
} from 'lucide-react';

import { SimulationExporter, ExportOptions } from '@/lib/simulation/export/simulationExport';
import { useCentralizedSimulation } from '@/lib/simulation/centralizedSimulationManager';
import { useToast } from '@/hooks/use-toast';

interface ComprehensiveExportPanelProps {
  className?: string;
}

export function ComprehensiveExportPanel({ className }: ComprehensiveExportPanelProps) {
  const simulation = useCentralizedSimulation();
  const { toast } = useToast();
  
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [exportStatus, setExportStatus] = useState('');
  const [lastExportResult, setLastExportResult] = useState<any>(null);
  
  // Export options
  const [selectedFormats, setSelectedFormats] = useState<string[]>(['excel', 'json']);
  const [includePlots, setIncludePlots] = useState(true);
  const [includeRawData, setIncludeRawData] = useState(true);
  const [includeValidation, setIncludeValidation] = useState(true);
  const [filenamePrefix, setFilenamePrefix] = useState('simulation_export');

  const formatOptions = [
    { value: 'json', label: 'JSON', icon: FileJson, description: 'Complete structured data' },
    { value: 'csv', label: 'CSV', icon: FileSpreadsheet, description: 'Tabular data format' },
    { value: 'excel', label: 'Excel', icon: FileSpreadsheet, description: 'Multi-sheet workbook' },
    { value: 'pdf', label: 'PDF', icon: FileText, description: 'Summary report' },
    { value: 'mat', label: 'MATLAB', icon: Settings, description: 'MATLAB compatible' },
    { value: 'png', label: 'PNG', icon: Image, description: 'Plot images' },
    { value: 'svg', label: 'SVG', icon: Image, description: 'Vector plots' }
  ];

  const handleFormatToggle = (format: string, checked: boolean) => {
    if (checked) {
      setSelectedFormats(prev => [...prev, format]);
    } else {
      setSelectedFormats(prev => prev.filter(f => f !== format));
    }
  };

  const handleExport = async (exportType: 'current' | 'comparison') => {
    if (!simulation.results) {
      setExportStatus('No simulation results available. Run a simulation first.');
      toast({
        title: "No Data Available",
        description: "Please run a simulation before exporting.",
        variant: "destructive",
      });
      return;
    }

    setIsExporting(true);
    setExportProgress(0);
    setExportStatus('Initializing export...');

    try {
      const exporter = new SimulationExporter();
      
      // Simulate progress updates
      const progressInterval = setInterval(() => {
        setExportProgress(prev => {
          if (prev >= 90) {
            clearInterval(progressInterval);
            return prev;
          }
          return prev + 10;
        });
      }, 300);

      const exportOptions: ExportOptions = {
        formats: selectedFormats as any,
        includePlots,
        includeRawData,
        includeValidation,
        filenamePrefix
      };

      let result;
      if (exportType === 'current') {
        // Export current state
        result = await exporter.exportSimulation(
          {
            baseline: simulation.results,
            baselineParams: simulation.parameters,
            history: simulation.history
          },
          exportOptions
        );
      } else {
        // For comparison, we'd need baseline data
        // For now, just export current as optimized
        result = await exporter.exportSimulation(
          {
            baseline: simulation.results,
            optimized: simulation.results,
            baselineParams: simulation.parameters,
            optimizedParams: simulation.parameters,
            history: simulation.history
          },
          exportOptions
        );
      }

      clearInterval(progressInterval);
      setExportProgress(100);

      if (result.success) {
        setExportStatus(`✅ Export completed! ${result.exportedFiles.length} files created.`);
        setLastExportResult(result);
        
        toast({
          title: "Export Successful",
          description: `Successfully exported ${result.exportedFiles.length} files in ${selectedFormats.join(', ')} format.`,
        });
      } else {
        setExportStatus(`❌ Export failed: ${result.errors?.join(', ')}`);
        setLastExportResult(result);
        
        toast({
          title: "Export Failed",
          description: result.errors?.join(', ') || "Unknown error occurred",
          variant: "destructive",
        });
      }

    } catch (error) {
      console.error('Export error:', error);
      setExportStatus(`💥 Export error: ${error}`);
      
      toast({
        title: "Export Error",
        description: "An unexpected error occurred during export.",
        variant: "destructive",
      });
    } finally {
      setIsExporting(false);
      setTimeout(() => {
        setExportProgress(0);
        if (lastExportResult?.success) {
          setExportStatus('');
        }
      }, 5000);
    }
  };

  const hasResults = simulation.results !== null;

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <BarChart3 className="h-5 w-5" />
          Comprehensive Export System
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Status Section */}
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Badge variant={hasResults ? "default" : "secondary"}>
              {hasResults ? "Results Available" : "No Results"}
            </Badge>
          </div>
          
          {exportStatus && (
            <div className={`text-sm ${
              exportStatus.includes('✅') ? 'text-green-600' : 
              exportStatus.includes('❌') || exportStatus.includes('💥') ? 'text-red-600' : 
              'text-muted-foreground'
            }`}>
              {exportStatus}
            </div>
          )}
        </div>

        {/* Progress Bar */}
        {isExporting && (
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span className="text-sm">Exporting...</span>
            </div>
            <Progress value={exportProgress} className="w-full" />
          </div>
        )}

        <Separator />

        {/* Format Selection */}
        <div className="space-y-3">
          <Label className="text-sm font-medium">Export Formats</Label>
          <div className="grid grid-cols-1 gap-2">
            {formatOptions.map((format) => (
              <div key={format.value} className="flex items-start space-x-3 space-y-0">
                <div className="flex items-center space-x-2 mt-0.5">
                  <Switch
                    id={format.value}
                    checked={selectedFormats.includes(format.value)}
                    onCheckedChange={(checked) => 
                      handleFormatToggle(format.value, checked as boolean)
                    }
                    disabled={isExporting}
                  />
                  <format.icon className="h-4 w-4" />
                </div>
                <div className="grid gap-1.5 leading-none">
                  <Label 
                    htmlFor={format.value}
                    className="text-sm font-medium cursor-pointer"
                  >
                    {format.label}
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    {format.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Export Options */}
        <div className="space-y-3">
          <Label className="text-sm font-medium">Export Options</Label>
          <div className="space-y-2">
            <div className="flex items-center space-x-2">
              <Switch
                id="include-plots"
                checked={includePlots}
                onCheckedChange={setIncludePlots}
                disabled={isExporting}
              />
              <Label htmlFor="include-plots" className="text-sm">
                Include plots and charts
              </Label>
            </div>
            <div className="flex items-center space-x-2">
              <Switch
                id="include-raw-data"
                checked={includeRawData}
                onCheckedChange={setIncludeRawData}
                disabled={isExporting}
              />
              <Label htmlFor="include-raw-data" className="text-sm">
                Include raw time-series data
              </Label>
            </div>
            <div className="flex items-center space-x-2">
              <Switch
                id="include-validation"
                checked={includeValidation}
                onCheckedChange={setIncludeValidation}
                disabled={isExporting}
              />
              <Label htmlFor="include-validation" className="text-sm">
                Include validation data
              </Label>
            </div>
          </div>
        </div>

        {/* Filename Prefix */}
        <div className="space-y-2">
          <Label htmlFor="filename-prefix" className="text-sm font-medium">
            Filename Prefix
          </Label>
          <input
            id="filename-prefix"
            type="text"
            value={filenamePrefix}
            onChange={(e) => setFilenamePrefix(e.target.value)}
            disabled={isExporting}
            className="w-full px-3 py-2 text-sm border border-input bg-background rounded-md focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent"
            placeholder="simulation_export"
          />
        </div>

        <Separator />

        {/* Export Buttons */}
        <div className="space-y-2">
          <Button
            onClick={() => handleExport('current')}
            disabled={!hasResults || isExporting || selectedFormats.length === 0}
            className="w-full"
          >
            {isExporting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Exporting...
              </>
            ) : (
              <>
                <Download className="mr-2 h-4 w-4" />
                Export Current Results
              </>
            )}
          </Button>
          
          <Button
            onClick={() => handleExport('comparison')}
            variant="outline"
            disabled={!hasResults || isExporting || selectedFormats.length === 0}
            className="w-full"
          >
            <Download className="mr-2 h-4 w-4" />
            Export Comparison Report
          </Button>
        </div>

        {/* Last Export Result */}
        {lastExportResult && (
          <div className="space-y-2">
            <Separator />
            <div className="text-sm">
              <div className="flex items-center gap-2 mb-2">
                {lastExportResult.success ? (
                  <CheckCircle className="h-4 w-4 text-green-600" />
                ) : (
                  <AlertCircle className="h-4 w-4 text-red-600" />
                )}
                <span className="font-medium">Last Export Result</span>
              </div>
              
              {lastExportResult.success && (
                <div className="space-y-1">
                  <div>Files created: {lastExportResult.exportedFiles.length}</div>
                  <div className="text-xs text-muted-foreground">
                    {lastExportResult.exportedFiles.slice(0, 3).join(', ')}
                    {lastExportResult.exportedFiles.length > 3 && '...'}
                  </div>
                </div>
              )}
              
              {!lastExportResult.success && lastExportResult.errors && (
                <div className="text-xs text-red-600">
                  {lastExportResult.errors.slice(0, 2).join(', ')}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Help Text */}
        <div className="text-xs text-muted-foreground">
          <p className="font-medium mb-2">Export formats:</p>
          <ul className="list-disc list-inside space-y-1">
            <li><strong>JSON:</strong> Complete structured data with metadata</li>
            <li><strong>Excel:</strong> Multi-sheet workbook with organized data</li>
            <li><strong>CSV:</strong> Tabular data for analysis tools</li>
            <li><strong>PDF:</strong> Summary report for documentation</li>
            <li><strong>MATLAB:</strong> Compatible script and data files</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}
