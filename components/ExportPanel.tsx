'use client';

/**
 * Export Panel Component
 * 
 * Provides comprehensive export functionality for academic reports,
 * simulation data, and analysis results in DOCX format.
 */

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { 
  Download, 
  FileText, 
  Settings, 
  Calculator, 
  BarChart3, 
  Sliders,
  BookOpen,
  CheckCircle,
  AlertCircle,
  Loader2,
  Activity
} from 'lucide-react';
import { generateAcademicReport, ReportConfig } from '@/lib/utils/reportGenerator';
import { useCentralizedSimulation } from '@/lib/simulation/centralizedSimulationManager';
import { useToast } from '@/hooks/use-toast';
import { 
  exportEnhancedResults, 
  EnhancedExportOptions, 
  defaultEnhancedExportOptions 
} from '@/lib/utils/enhancedResultsExporter';
import { 
  exportComprehensiveResults, 
  ComprehensiveExportOptions, 
  defaultComprehensiveExportOptions 
} from '@/lib/utils/comprehensiveResultsExporter';
import { RuntimeDisplay } from './RuntimeDisplay';

// Import new comprehensive export system
import { 
  SimulationExporter, 
  ExportOptions,
  quickExport,
  exportOptimization
} from '@/lib/simulation/export/simulationExport';
import { 
  exportCurrentSimulationState, 
  exportOptimizationResults 
} from '@/lib/simulation/export/integration';

interface ExportPanelProps {
  className?: string;
}

export function ExportPanel({ className }: ExportPanelProps) {
  const [isExporting, setIsExporting] = useState(false);
  const [lastPlantState, setLastPlantState] = useState<string>('');
  const [autoRefresh, setAutoRefresh] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const [reportConfig, setReportConfig] = useState<ReportConfig>({
    includeAlgorithms: true,
    includeModels: true,
    includeOptimization: true,
    includeResults: true,
    includeParameters: true,
    title: 'Turbine Simulation Academic Report',
    author: 'Digital Twin System',
    institution: 'Department of Engineering Simulation'
  });

  // Enhanced export options
  const [enhancedExportOptions, setEnhancedExportOptions] = useState<EnhancedExportOptions>(defaultEnhancedExportOptions);
  const [selectedExportFormat, setSelectedExportFormat] = useState<EnhancedExportOptions['format']>('html');

  // Comprehensive export options
  const [comprehensiveExportOptions, setComprehensiveExportOptions] = useState<ComprehensiveExportOptions>(defaultComprehensiveExportOptions);
  const [selectedComprehensiveFormat, setSelectedComprehensiveFormat] = useState<ComprehensiveExportOptions['format']>('html');

  const simulation = useCentralizedSimulation();
  const { toast } = useToast();

  // Prevent hydration mismatch
  useEffect(() => { setIsMounted(true); }, []);

  // Update plant state description for display
  React.useEffect(() => {
    const state = simulation.isPlantRunning ? 
      (simulation.isPaused ? 'RUNNING (PAUSED)' : 'RUNNING (ACTIVE)') : 
      'STOPPED';
    setLastPlantState(state);
  }, [simulation.isPlantRunning, simulation.isPaused]);

  // Auto-refresh reports when plant state changes
  React.useEffect(() => {
    if (autoRefresh && simulation.isPlantRunning && simulation.results) {
      // Auto-generate report every 30 seconds when plant is running
      const interval = setInterval(() => {
        console.log('Auto-refreshing report with current plant state...');
      }, 30000);
      return () => clearInterval(interval);
    }
  }, [autoRefresh, simulation.isPlantRunning, simulation.results]);

  const handleExport = async (reportType: 'academic' | 'simulation' | 'parameters' | 'results' | 'methodology' | 'enhanced' | 'comprehensive') => {
    setIsExporting(true);
    
    try {
      if (reportType === 'enhanced') {
        // Use enhanced export system with runtime tracking
        const exportOptions: EnhancedExportOptions = {
          ...enhancedExportOptions,
          format: selectedExportFormat,
        };
        
        exportEnhancedResults(exportOptions);
        
        toast({
          title: "Enhanced Export Successful",
          description: `Simulation results exported as ${selectedExportFormat.toUpperCase()} with runtime information.`,
        });
      } else if (reportType === 'comprehensive') {
        // Use comprehensive export system with full technical documentation
        const exportOptions: ComprehensiveExportOptions = {
          ...comprehensiveExportOptions,
          format: selectedComprehensiveFormat,
        };
        
        exportComprehensiveResults(exportOptions);
        
        toast({
          title: "Comprehensive Export Successful",
          description: `Full technical documentation exported as ${selectedComprehensiveFormat.toUpperCase()} with calculations, models, and formulas.`,
        });
      } else {
        // Use existing academic report system
        let config: Partial<ReportConfig> = {};
        
        switch (reportType) {
          case 'academic':
            config = reportConfig;
            break;
          case 'simulation':
            config = {
              includeAlgorithms: true,
              includeModels: true,
              includeOptimization: false,
              includeResults: false,
              includeParameters: false,
              title: 'Simulation Engine Documentation',
              author: 'Digital Twin System'
            };
            break;
          case 'parameters':
            config = {
              includeAlgorithms: false,
              includeModels: false,
              includeOptimization: false,
              includeResults: false,
              includeParameters: true,
              title: 'Plant Parameters Report',
              author: 'Digital Twin System'
            };
            break;
          case 'results':
            config = {
              includeAlgorithms: false,
              includeModels: false,
              includeOptimization: false,
              includeResults: true,
              includeParameters: true,
              title: 'Simulation Results Report',
              author: 'Digital Twin System'
            };
            break;
          case 'methodology':
            config = {
              includeAlgorithms: true,
              includeModels: true,
              includeOptimization: true,
              includeResults: false,
              includeParameters: false,
              title: 'Research Methodology - Digital Twin Power Plant Simulation',
              author: 'Digital Twin Research Team',
              institution: 'Department of Engineering Simulation Research'
            };
            break;
        }

        await generateAcademicReport(config);
        
        toast({
          title: "Export Successful",
          description: `${reportType.charAt(0).toUpperCase() + reportType.slice(1)} report has been generated and downloaded.`,
        });
      }
    } catch (error) {
      console.error('Export failed:', error);
      toast({
        title: "Export Failed",
        description: "There was an error generating the report. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsExporting(false);
    }
  };

  const updateConfig = (key: keyof ReportConfig, value: any) => {
    setReportConfig(prev => ({ ...prev, [key]: value }));
  };

  const hasResults = isMounted && Boolean(simulation.results);
  const isPlantRunning = isMounted && Boolean(simulation.isPlantRunning);
  const plantStatusText = isMounted ? lastPlantState : 'Initializing...';
  const canGenerateReport = isMounted && (hasResults || !isPlantRunning);

  return (
    <div className={`space-y-6 ${className || ''}`}>
      {/* Export Status */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Download className="w-5 h-5" />
            Export Reports
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div className="flex items-center gap-2">
              <div className={`w-3 h-3 rounded-full ${hasResults ? 'bg-green-500' : 'bg-yellow-500'}`} />
              <span className="text-sm">
                Simulation Results: {hasResults ? 'Available' : 'Not Available'}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <div className={`w-3 h-3 rounded-full ${isPlantRunning ? 'bg-blue-500' : 'bg-gray-500'}`} />
              <span className="text-sm">
                Plant Status: {plantStatusText}
              </span>
            </div>
          </div>
          
          {/* Runtime Display */}
          <div className="flex items-center justify-between p-3 bg-muted rounded-lg">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-blue-600" />
              <span className="text-sm font-medium">Plant Runtime</span>
            </div>
            <RuntimeDisplay size="small" />
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
            <div className="flex items-center gap-2">
              <div className={`w-3 h-3 rounded-full ${canGenerateReport ? 'bg-green-500' : 'bg-red-500'}`} />
              <span className="text-sm">
                Report Ready: {canGenerateReport ? 'Yes' : 'No'}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <div className={`w-3 h-3 rounded-full ${autoRefresh ? 'bg-green-500' : 'bg-gray-500'}`} />
              <span className="text-sm">
                Auto Refresh: {autoRefresh ? 'Enabled' : 'Disabled'}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Quick Export Options */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="w-5 h-5" />
            Quick Export
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <Button
              onClick={() => handleExport('academic')}
              disabled={isExporting || !canGenerateReport}
              className="flex items-center gap-2 h-auto p-4 flex-col"
              variant="outline"
            >
              <BookOpen className="w-8 h-8" />
              <div className="text-center">
                <div className="font-medium">Academic Report</div>
                <div className="text-xs text-muted-foreground">
                  Complete technical documentation
                </div>
                <div className="text-xs text-blue-600 mt-1">
                  {isPlantRunning ? '🟢 Plant Running' : '⚪ Plant Stopped'}
                </div>
              </div>
            </Button>

            <Button
              onClick={() => handleExport('simulation')}
              disabled={isExporting}
              className="flex items-center gap-2 h-auto p-4 flex-col"
              variant="outline"
            >
              <Calculator className="w-8 h-8" />
              <div className="text-center">
                <div className="font-medium">Simulation Engine</div>
                <div className="text-xs text-muted-foreground">
                  Algorithms and models only
                </div>
              </div>
            </Button>

            <Button
              onClick={() => handleExport('methodology')}
              disabled={isExporting}
              className="flex items-center gap-2 h-auto p-4 flex-col"
              variant="outline"
            >
              <Settings className="w-8 h-8" />
              <div className="text-center">
                <div className="font-medium">Research Methodology</div>
                <div className="text-xs text-muted-foreground">
                  Complete methodology documentation
                </div>
                <div className="text-xs text-purple-600 mt-1">
                   Academic Research
                </div>
              </div>
            </Button>

            <Button
              onClick={() => handleExport('parameters')}
              disabled={isExporting}
              className="flex items-center gap-2 h-auto p-4 flex-col"
              variant="outline"
            >
              <Sliders className="w-8 h-8" />
              <div className="text-center">
                <div className="font-medium">Parameters</div>
                <div className="text-xs text-muted-foreground">
                  Current plant parameters
                </div>
              </div>
            </Button>

            <Button
              onClick={() => handleExport('results')}
              disabled={isExporting || !hasResults}
              className="flex items-center gap-2 h-auto p-4 flex-col"
              variant="outline"
            >
              <BarChart3 className="w-8 h-8" />
              <div className="text-center">
                <div className="font-medium">Results</div>
                <div className="text-xs text-muted-foreground">
                  Simulation results & analysis
                </div>
                <div className="text-xs text-orange-600 mt-1">
                  {hasResults ? '📊 Data Available' : '⏳ No Data'}
                </div>
              </div>
            </Button>
          </div>

          {isExporting && (
            <div className="mt-4 flex items-center justify-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="w-4 h-4 animate-spin" />
              Generating report...
            </div>
          )}
        </CardContent>
      </Card>

      {/* Enhanced Export with Runtime Tracking */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="w-5 h-5" />
            Enhanced Export with Runtime Tracking
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Export Format Selection */}
          <div className="space-y-4">
            <h4 className="text-sm font-medium">Export Format</h4>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2">
              {(['json', 'csv', 'excel', 'html', 'pdf', 'docx'] as const).map((format) => (
                <Button
                  key={format}
                  onClick={() => setSelectedExportFormat(format)}
                  variant={selectedExportFormat === format ? 'default' : 'outline'}
                  size="sm"
                  className="text-xs"
                >
                  {format.toUpperCase()}
                </Button>
              ))}
            </div>
          </div>

          {/* Export Options */}
          <div className="space-y-4">
            <h4 className="text-sm font-medium">Export Options</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Settings className="w-4 h-4" />
                  <Label htmlFor="include-metadata">Include Metadata</Label>
                </div>
                <Switch
                  id="include-metadata"
                  checked={enhancedExportOptions.includeMetadata}
                  onCheckedChange={(checked) => 
                    setEnhancedExportOptions(prev => ({ ...prev, includeMetadata: checked }))
                  }
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sliders className="w-4 h-4" />
                  <Label htmlFor="include-parameters">Include Parameters</Label>
                </div>
                <Switch
                  id="include-parameters"
                  checked={enhancedExportOptions.includeParameters}
                  onCheckedChange={(checked) => 
                    setEnhancedExportOptions(prev => ({ ...prev, includeParameters: checked }))
                  }
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Activity className="w-4 h-4" />
                  <Label htmlFor="include-runtime">Include Runtime</Label>
                </div>
                <Switch
                  id="include-runtime"
                  checked={enhancedExportOptions.includeRuntime}
                  onCheckedChange={(checked) => 
                    setEnhancedExportOptions(prev => ({ ...prev, includeRuntime: checked }))
                  }
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4" />
                  <Label htmlFor="include-timestamps">Include Timestamps</Label>
                </div>
                <Switch
                  id="include-timestamps"
                  checked={enhancedExportOptions.includeTimestamps}
                  onCheckedChange={(checked) => 
                    setEnhancedExportOptions(prev => ({ ...prev, includeTimestamps: checked }))
                  }
                />
              </div>
            </div>
          </div>

          {/* Export Button */}
          <div className="pt-4 border-t">
            <Button
              onClick={() => handleExport('enhanced')}
              disabled={isExporting || !hasResults}
              className="w-full"
              size="lg"
            >
              {isExporting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Exporting...
                </>
              ) : (
                <>
                  <Download className="w-4 h-4 mr-2" />
                  Export Enhanced Results ({selectedExportFormat.toUpperCase()})
                </>
              )}
            </Button>
            
            <div className="mt-2 text-xs text-muted-foreground text-center">
              Includes runtime tracking, performance metrics, and comprehensive simulation data
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Comprehensive Technical Documentation Export */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BookOpen className="w-5 h-5" />
            Comprehensive Technical Documentation
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Export Format Selection */}
          <div className="space-y-4">
            <h4 className="text-sm font-medium">Export Format</h4>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2">
              {(['json', 'csv', 'excel', 'html', 'pdf', 'docx'] as const).map((format) => (
                <Button
                  key={format}
                  onClick={() => setSelectedComprehensiveFormat(format)}
                  variant={selectedComprehensiveFormat === format ? 'default' : 'outline'}
                  size="sm"
                  className="text-xs"
                >
                  {format.toUpperCase()}
                </Button>
              ))}
            </div>
          </div>

          {/* Detail Level Selection */}
          <div className="space-y-4">
            <h4 className="text-sm font-medium">Detail Level</h4>
            <div className="grid grid-cols-3 gap-2">
              {(['summary', 'detailed', 'comprehensive'] as const).map((level) => (
                <Button
                  key={level}
                  onClick={() => 
                    setComprehensiveExportOptions(prev => ({ ...prev, detailLevel: level }))
                  }
                  variant={comprehensiveExportOptions.detailLevel === level ? 'default' : 'outline'}
                  size="sm"
                  className="text-xs capitalize"
                >
                  {level}
                </Button>
              ))}
            </div>
          </div>

          {/* Content Selection */}
          <div className="space-y-4">
            <h4 className="text-sm font-medium">Include in Documentation</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Calculator className="w-4 h-4" />
                  <Label htmlFor="include-calculations">Detailed Calculations</Label>
                </div>
                <Switch
                  id="include-calculations"
                  checked={comprehensiveExportOptions.includeCalculations}
                  onCheckedChange={(checked) => 
                    setComprehensiveExportOptions(prev => ({ ...prev, includeCalculations: checked }))
                  }
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Settings className="w-4 h-4" />
                  <Label htmlFor="include-models">Mathematical Models</Label>
                </div>
                <Switch
                  id="include-models"
                  checked={comprehensiveExportOptions.includeModels}
                  onCheckedChange={(checked) => 
                    setComprehensiveExportOptions(prev => ({ ...prev, includeModels: checked }))
                  }
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4" />
                  <Label htmlFor="include-formulas">Formulas & Equations</Label>
                </div>
                <Switch
                  id="include-formulas"
                  checked={comprehensiveExportOptions.includeFormulas}
                  onCheckedChange={(checked) => 
                    setComprehensiveExportOptions(prev => ({ ...prev, includeFormulas: checked }))
                  }
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <BarChart3 className="w-4 h-4" />
                  <Label htmlFor="include-machinery">Machinery Specs</Label>
                </div>
                <Switch
                  id="include-machinery"
                  checked={comprehensiveExportOptions.includeMachinery}
                  onCheckedChange={(checked) => 
                    setComprehensiveExportOptions(prev => ({ ...prev, includeMachinery: checked }))
                  }
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sliders className="w-4 h-4" />
                  <Label htmlFor="include-parameters">Parameters & Ranges</Label>
                </div>
                <Switch
                  id="include-parameters"
                  checked={comprehensiveExportOptions.includeParameters}
                  onCheckedChange={(checked) => 
                    setComprehensiveExportOptions(prev => ({ ...prev, includeParameters: checked }))
                  }
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <BookOpen className="w-4 h-4" />
                  <Label htmlFor="include-methodology">Methodology</Label>
                </div>
                <Switch
                  id="include-methodology"
                  checked={comprehensiveExportOptions.includeMethodology}
                  onCheckedChange={(checked) => 
                    setComprehensiveExportOptions(prev => ({ ...prev, includeMethodology: checked }))
                  }
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-4 h-4" />
                  <Label htmlFor="include-constraints">Constraints & Limits</Label>
                </div>
                <Switch
                  id="include-constraints"
                  checked={comprehensiveExportOptions.includeConstraints}
                  onCheckedChange={(checked) => 
                    setComprehensiveExportOptions(prev => ({ ...prev, includeConstraints: checked }))
                  }
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Activity className="w-4 h-4" />
                  <Label htmlFor="include-thermodynamics">Thermodynamics</Label>
                </div>
                <Switch
                  id="include-thermodynamics"
                  checked={comprehensiveExportOptions.includeThermodynamics}
                  onCheckedChange={(checked) => 
                    setComprehensiveExportOptions(prev => ({ ...prev, includeThermodynamics: checked }))
                  }
                />
              </div>
            </div>
          </div>

          {/* Export Button */}
          <div className="pt-4 border-t">
            <Button
              onClick={() => handleExport('comprehensive')}
              disabled={isExporting || !hasResults}
              className="w-full"
              size="lg"
            >
              {isExporting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Generating Comprehensive Report...
                </>
              ) : (
                <>
                  <Download className="w-4 h-4 mr-2" />
                  Export Full Technical Documentation (${selectedComprehensiveFormat.toUpperCase()})
                </>
              )}
            </Button>
            
            <div className="mt-2 text-xs text-muted-foreground text-center">
              Includes all calculations, models, formulas, machinery specs, parameters, methodology, and constraints
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Custom Report Configuration */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="w-5 h-5" />
            Custom Report Configuration
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Report Sections */}
          <div className="space-y-4">
            <h4 className="text-sm font-medium">Include Sections</h4>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Calculator className="w-4 h-4" />
                  <Label htmlFor="include-algorithms">Algorithms</Label>
                </div>
                <Switch
                  id="include-algorithms"
                  checked={reportConfig.includeAlgorithms}
                  onCheckedChange={(checked) => updateConfig('includeAlgorithms', checked)}
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Settings className="w-4 h-4" />
                  <Label htmlFor="include-models">Mathematical Models</Label>
                </div>
                <Switch
                  id="include-models"
                  checked={reportConfig.includeModels}
                  onCheckedChange={(checked) => updateConfig('includeModels', checked)}
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <BarChart3 className="w-4 h-4" />
                  <Label htmlFor="include-optimization">Optimization</Label>
                </div>
                <Switch
                  id="include-optimization"
                  checked={reportConfig.includeOptimization}
                  onCheckedChange={(checked) => updateConfig('includeOptimization', checked)}
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4" />
                  <Label htmlFor="include-results">Results</Label>
                </div>
                <Switch
                  id="include-results"
                  checked={reportConfig.includeResults}
                  onCheckedChange={(checked) => updateConfig('includeResults', checked)}
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sliders className="w-4 h-4" />
                  <Label htmlFor="include-parameters">Parameters</Label>
                </div>
                <Switch
                  id="include-parameters"
                  checked={reportConfig.includeParameters}
                  onCheckedChange={(checked) => updateConfig('includeParameters', checked)}
                />
              </div>
            </div>
          </div>

          <Separator />

          {/* Report Metadata */}
          <div className="space-y-4">
            <h4 className="text-sm font-medium">Report Information</h4>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="report-title">Report Title</Label>
                <input
                  id="report-title"
                  type="text"
                  value={reportConfig.title}
                  onChange={(e) => updateConfig('title', e.target.value)}
                  className="w-full px-3 py-2 border border-input bg-background text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded-md"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="report-author">Author</Label>
                <input
                  id="report-author"
                  type="text"
                  value={reportConfig.author}
                  onChange={(e) => updateConfig('author', e.target.value)}
                  className="w-full px-3 py-2 border border-input bg-background text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded-md"
                />
              </div>
            </div>
          </div>

          <Separator />

          {/* Export Button */}
          <div className="flex justify-center">
            <Button
              onClick={() => handleExport('academic')}
              disabled={isExporting}
              className="min-w-48"
            >
              {isExporting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <Download className="w-4 h-4 mr-2" />
                  Generate Custom Report
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Export Information */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertCircle className="w-5 h-5" />
            Export Information
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <h5 className="text-sm font-medium flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-green-500" />
                What's Included
              </h5>
              <ul className="text-sm text-muted-foreground space-y-1 ml-6">
                <li>• Complete mathematical models</li>
                <li>• Algorithm implementations</li>
                <li>• Current simulation results</li>
                <li>• Parameter configurations</li>
                <li>• Performance analysis</li>
                <li>• Academic references</li>
              </ul>
            </div>
            
            <div className="space-y-2">
              <h5 className="text-sm font-medium">Format & Features</h5>
              <ul className="text-sm text-muted-foreground space-y-1 ml-6">
                <li>• Microsoft Word (.docx) format</li>
                <li>• Professional formatting</li>
                <li>• Mathematical equations</li>
                <li>• Tables and figures</li>
                <li>• Academic citations</li>
                <li>• Executive summary</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
