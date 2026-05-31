'use client';

/**
 * Comprehensive Performance Dashboard
 * 
 * Displays comparative performance indicators between baseline and optimized plant states
 * with interactive charts, tables, and actionable insights
 */

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  Download, 
  TrendingUp, 
  TrendingDown, 
  Zap, 
  Droplets, 
  DollarSign,
  Leaf,
  AlertTriangle,
  CheckCircle,
  BarChart3,
  Activity,
  Settings,
  FileText
} from 'lucide-react';

import { usePerformanceComparison } from '@/hooks/usePerformanceComparison';
import { PerformanceReport } from '@/lib/simulation/performanceAnalysis';
import { exportResults } from '@/lib/utils/resultsExporter';
import { generateAllPlots, ChartData } from '@/lib/visualization/plotGenerator';
import { RuntimeDisplay } from './RuntimeDisplay';

interface MetricCardProps {
  title: string;
  value: string;
  unit: string;
  change: number;
  changePercent: number;
  icon: React.ReactNode;
  trend: 'up' | 'down' | 'neutral';
  significance: 'High' | 'Medium' | 'Low';
}

function MetricCard({ title, value, unit, change, changePercent, icon, trend, significance }: MetricCardProps) {
  const getSignificanceColor = (sig: string) => {
    switch (sig) {
      case 'High': return 'text-red-600 bg-red-50';
      case 'Medium': return 'text-orange-600 bg-orange-50';
      case 'Low': return 'text-green-600 bg-green-50';
      default: return 'text-gray-600 bg-gray-50';
    }
  };

  const getTrendIcon = () => {
    if (trend === 'up') return <TrendingUp className="h-4 w-4 text-green-600" />;
    if (trend === 'down') return <TrendingDown className="h-4 w-4 text-red-600" />;
    return <Activity className="h-4 w-4 text-gray-600" />;
  };

  const getTrendColor = () => {
    if (trend === 'up') return 'text-green-600';
    if (trend === 'down') return 'text-red-600';
    return 'text-gray-600';
  };

  return (
    <Card className="relative overflow-hidden">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        <div className="flex items-center space-x-2">
          {icon}
          <Badge className={getSignificanceColor(significance)} variant="secondary">
            {significance}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
        <div className="flex items-center space-x-2 text-xs text-muted-foreground">
          <span>{unit}</span>
          <div className="flex items-center space-x-1">
            {getTrendIcon()}
            <span className={getTrendColor()}>
              {change >= 0 ? '+' : ''}{change.toFixed(2)} ({changePercent >= 0 ? '+' : ''}{changePercent.toFixed(1)}%)
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

interface ComparisonTableProps {
  title: string;
  data: Array<{
    category: string;
    metric: string;
    unit: string;
    baseline: string | number;
    optimized: string | number;
    change: string | number;
    changePercent: string | number;
    significance: string;
  }>;
}

function ComparisonTable({ title, data }: ComparisonTableProps) {
  const getSignificanceBadge = (significance: string) => {
    const variants = {
      High: 'destructive',
      Medium: 'secondary',
      Low: 'outline',
      Neutral: 'outline'
    } as const;
    
    return <Badge variant={variants[significance as keyof typeof variants] || 'outline'}>
      {significance}
    </Badge>;
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center space-x-2">
          <BarChart3 className="h-5 w-5" />
          <span>{title}</span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b">
                <th className="text-left p-2">Category</th>
                <th className="text-left p-2">Metric</th>
                <th className="text-left p-2">Unit</th>
                <th className="text-right p-2">Baseline</th>
                <th className="text-right p-2">Optimized</th>
                <th className="text-right p-2">Change</th>
                <th className="text-right p-2">Change %</th>
                <th className="text-center p-2">Significance</th>
              </tr>
            </thead>
            <tbody>
              {data.map((row, index) => (
                <tr key={index} className="border-b hover:bg-muted/50">
                  <td className="p-2">{row.category}</td>
                  <td className="p-2 font-medium">{row.metric}</td>
                  <td className="p-2">{row.unit}</td>
                  <td className="p-2 text-right">{row.baseline}</td>
                  <td className="p-2 text-right font-medium">{row.optimized}</td>
                  <td className={`p-2 text-right font-medium ${
                    typeof row.change === 'string' && row.change.startsWith('+') ? 'text-green-600' :
                    typeof row.change === 'string' && row.change.startsWith('-') ? 'text-red-600' : ''
                  }`}>
                    {row.change}
                  </td>
                  <td className={`p-2 text-right font-medium ${
                    typeof row.changePercent === 'string' && row.changePercent.startsWith('+') ? 'text-green-600' :
                    typeof row.changePercent === 'string' && row.changePercent.startsWith('-') ? 'text-red-600' : ''
                  }`}>
                    {row.changePercent}
                  </td>
                  <td className="p-2 text-center">
                    {getSignificanceBadge(row.significance)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}

export function PerformanceDashboard() {
  const {
    baselineResults,
    optimizedResults,
    hasBaseline,
    hasComparison,
    performanceReport,
    isOptimizing,
    optimizationProgress,
    optimizationMethod,
    setOptimizationMethod,
    captureBaseline,
    runOptimization,
    exportComparison,
    applyOptimizedParameters,
  } = usePerformanceComparison();

  const [exportFormat, setExportFormat] = useState<'json' | 'csv' | 'excel' | 'html'>('json');
  const [activeTab, setActiveTab] = useState('overview');

  // Generate plots when report is available
  const [plots, setPlots] = useState<{
    comparisonBar: ChartData | null;
    economicImpact: ChartData | null;
    environmentalImpact: ChartData | null;
    improvementChart: ChartData | null;
  }>({
    comparisonBar: null,
    economicImpact: null,
    environmentalImpact: null,
    improvementChart: null,
  });

  useEffect(() => {
    if (performanceReport) {
      const allPlots = generateAllPlots(performanceReport);
      setPlots({
        comparisonBar: allPlots.comparisonBar,
        economicImpact: allPlots.economicImpact,
        environmentalImpact: allPlots.environmentalImpact,
        improvementChart: allPlots.improvementChart,
      });
    }
  }, [performanceReport]);

  const handleExport = () => {
    if (performanceReport) {
      exportComparison(exportFormat);
    }
  };

  if (!hasBaseline) {
    return (
      <div className="container mx-auto p-6">
        <Card className="max-w-2xl mx-auto">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl">Performance Analysis Dashboard</CardTitle>
            <CardDescription>
              Waiting for plant simulation to start automatically...
            </CardDescription>
          </CardHeader>
          <CardContent className="text-center space-y-4">
            <div className="flex justify-center">
              <Activity className="h-16 w-16 text-muted-foreground animate-pulse" />
            </div>
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground">
                The baseline will be captured automatically when the plant starts running.
              </p>
              <p className="text-sm text-muted-foreground">
                Start the plant to begin performance analysis.
              </p>
            </div>
            <Button onClick={captureBaseline} size="lg" className="w-full max-w-xs" variant="outline">
                <FileText className="mr-2 h-4 w-4" />
                Manual Baseline Capture
              </Button>
            </CardContent>
        </Card>
      </div>
    );
  }

  if (!hasComparison) {
    return (
      <div className="container mx-auto p-6">
        <Card className="max-w-2xl mx-auto">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl">Run Optimization Analysis</CardTitle>
            <CardDescription>
              Baseline captured automatically! Now optimize plant parameters for comparison
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Optimization Method</label>
                <Select value={optimizationMethod} onValueChange={(value: any) => setOptimizationMethod(value)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pso">Particle Swarm Optimization (PSO)</SelectItem>
                    <SelectItem value="genetic">Genetic Algorithm</SelectItem>
                    <SelectItem value="gradient">Gradient-Based</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <Button 
                onClick={runOptimization} 
                disabled={isOptimizing}
                size="lg" 
                className="w-full"
              >
                {isOptimizing ? (
                  <>
                    <Activity className="mr-2 h-4 w-4 animate-spin" />
                    Optimizing... {optimizationProgress.toFixed(0)}%
                  </>
                ) : (
                  <>
                    <Zap className="mr-2 h-4 w-4" />
                    Run Optimization
                  </>
                )}
              </Button>
              
              {isOptimizing && (
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Optimization Progress</span>
                    <span>{optimizationProgress.toFixed(0)}%</span>
                  </div>
                  <Progress value={optimizationProgress} className="w-full" />
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!performanceReport) {
    return (
      <div className="container mx-auto p-6">
        <Card className="max-w-2xl mx-auto">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl">Processing Results</CardTitle>
            <CardDescription>
              Analyzing optimization results and generating performance comparison
            </CardDescription>
          </CardHeader>
          <CardContent className="text-center">
            <Activity className="h-16 w-16 text-muted-foreground animate-pulse mx-auto" />
          </CardContent>
        </Card>
      </div>
    );
  }

  const { summary, metrics, tables, recommendations } = performanceReport;

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header with Actions */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center space-y-4 sm:space-y-0">
        <div>
          <h1 className="text-3xl font-bold">Performance Analysis Dashboard</h1>
          <p className="text-muted-foreground">
            Comparative analysis between baseline and optimized plant performance
          </p>
          <div className="mt-2">
            <RuntimeDisplay size="small" />
          </div>
        </div>
        
        <div className="flex flex-wrap gap-2">
          <Select value={exportFormat} onValueChange={(value: any) => setExportFormat(value)}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="json">JSON</SelectItem>
              <SelectItem value="csv">CSV</SelectItem>
              <SelectItem value="excel">Excel</SelectItem>
              <SelectItem value="html">HTML</SelectItem>
            </SelectContent>
          </Select>
          
          <Button onClick={handleExport} variant="outline">
            <Download className="mr-2 h-4 w-4" />
            Export
          </Button>
          
          <Button onClick={applyOptimizedParameters}>
            <Settings className="mr-2 h-4 w-4" />
            Apply Optimized
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        <MetricCard
          title="Efficiency Improvement"
          value={`${summary.overallEfficiencyImprovement.toFixed(2)}`}
          unit="%"
          change={metrics.efficiency.improvement}
          changePercent={metrics.efficiency.improvementPercent}
          icon={<Zap className="h-4 w-4 text-blue-600" />}
          trend={metrics.efficiency.improvement > 0 ? 'up' : 'down'}
          significance={Math.abs(metrics.efficiency.improvementPercent) > 5 ? 'High' : 
                      Math.abs(metrics.efficiency.improvementPercent) > 2 ? 'Medium' : 'Low'}
        />
        
        <MetricCard
          title="Heat Rate Reduction"
          value={`${summary.totalHeatRateReduction.toFixed(2)}`}
          unit="%"
          change={-metrics.heatRate.reduction}
          changePercent={-metrics.heatRate.reductionPercent}
          icon={<Activity className="h-4 w-4 text-orange-600" />}
          trend={metrics.heatRate.reduction > 0 ? 'up' : 'down'}
          significance={Math.abs(metrics.heatRate.reductionPercent) > 3 ? 'High' : 
                      Math.abs(metrics.heatRate.reductionPercent) > 1 ? 'Medium' : 'Low'}
        />
        
        <MetricCard
          title="Annual Fuel Savings"
          value={`${summary.annualFuelSavings.toFixed(0)}`}
          unit="tonnes"
          change={metrics.fuelConsumption.annualSavings}
          changePercent={metrics.fuelConsumption.savingsPercent}
          icon={<Droplets className="h-4 w-4 text-cyan-600" />}
          trend={metrics.fuelConsumption.savings > 0 ? 'up' : 'down'}
          significance={Math.abs(metrics.fuelConsumption.savingsPercent) > 5 ? 'High' : 
                      Math.abs(metrics.fuelConsumption.savingsPercent) > 2 ? 'Medium' : 'Low'}
        />
        
        <MetricCard
          title="Annual Cost Savings"
          value={`$${summary.annualCostSavings.toFixed(0)}`}
          unit="/year"
          change={metrics.economics.profitImprovement.annual}
          changePercent={metrics.economics.profitImprovement.percent}
          icon={<DollarSign className="h-4 w-4 text-green-600" />}
          trend={metrics.economics.profitImprovement.annual > 0 ? 'up' : 'down'}
          significance={metrics.economics.profitImprovement.annual > 100000 ? 'High' : 
                      metrics.economics.profitImprovement.annual > 50000 ? 'Medium' : 'Low'}
        />
        
        <MetricCard
          title="CO₂ Reduction"
          value={`${summary.annualCO2Reduction.toFixed(0)}`}
          unit="tonnes/year"
          change={metrics.environmental.reductions.annualCO2Reduction}
          changePercent={(metrics.environmental.reductions.co2Reduction / metrics.environmental.baseline.co2Emissions) * 100}
          icon={<Leaf className="h-4 w-4 text-green-600" />}
          trend={metrics.environmental.reductions.annualCO2Reduction > 0 ? 'up' : 'down'}
          significance={metrics.environmental.reductions.annualCO2Reduction > 1000 ? 'High' : 
                      metrics.environmental.reductions.annualCO2Reduction > 500 ? 'Medium' : 'Low'}
        />
      </div>

      {/* Detailed Analysis Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="performance">Performance</TabsTrigger>
          <TabsTrigger value="economic">Economic</TabsTrigger>
          <TabsTrigger value="environmental">Environmental</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <ComparisonTable
              title="Performance Comparison"
              data={tables.performanceComparison}
            />
            <ComparisonTable
              title="Parameter Changes"
              data={tables.parameterChanges}
            />
          </div>
          
          {recommendations.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <AlertTriangle className="h-5 w-5" />
                  <span>Recommendations</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {recommendations.map((rec, index) => (
                    <div key={index} className="border rounded-lg p-4 space-y-2">
                      <div className="flex items-center justify-between">
                        <h4 className="font-medium">{rec.action}</h4>
                        <div className="flex items-center space-x-2">
                          <Badge variant={rec.priority === 'High' ? 'destructive' : 
                                        rec.priority === 'Medium' ? 'secondary' : 'outline'}>
                            {rec.priority}
                          </Badge>
                          <Badge variant="outline">{rec.category}</Badge>
                        </div>
                      </div>
                      <p className="text-sm text-muted-foreground">{rec.expectedBenefit}</p>
                      <p className="text-xs text-muted-foreground">
                        Implementation Cost: <span className="font-medium">{rec.implementationCost}</span>
                      </p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="performance" className="space-y-6">
          <ComparisonTable
            title="Detailed Performance Analysis"
            data={tables.performanceComparison}
          />
          
          {/* Placeholder for performance charts */}
          <Card>
            <CardHeader>
              <CardTitle>Performance Trends</CardTitle>
              <CardDescription>
                Interactive charts showing performance improvements across different metrics
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-64 flex items-center justify-center text-muted-foreground">
                <BarChart3 className="h-16 w-16 mr-4" />
                <span>Performance charts will be rendered here with Chart.js integration</span>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="economic" className="space-y-6">
          <ComparisonTable
            title="Economic Impact Analysis"
            data={tables.economicAnalysis}
          />
          
          {/* Placeholder for economic charts */}
          <Card>
            <CardHeader>
              <CardTitle>Economic Performance</CardTitle>
              <CardDescription>
                Cost-benefit analysis and profitability improvements
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-64 flex items-center justify-center text-muted-foreground">
                <DollarSign className="h-16 w-16 mr-4" />
                <span>Economic charts will be rendered here with Chart.js integration</span>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="environmental" className="space-y-6">
          <ComparisonTable
            title="Environmental Impact Assessment"
            data={tables.environmentalImpact}
          />
          
          {/* Placeholder for environmental charts */}
          <Card>
            <CardHeader>
              <CardTitle>Environmental Performance</CardTitle>
              <CardDescription>
                Emission reductions and environmental impact improvements
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-64 flex items-center justify-center text-muted-foreground">
                <Leaf className="h-16 w-16 mr-4" />
                <span>Environmental charts will be rendered here with Chart.js integration</span>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
