'use client';

/**
 * Grid Integration Monitoring Panel
 * Displays grid metrics, power quality, and stability indicators
 */

import React, { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useSimulationResults } from '@/hooks/useSimulation';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Zap, Activity, TrendingUp, AlertTriangle } from 'lucide-react';

export function GridIntegrationPanel() {
  const results = useSimulationResults();
  const [isClient, setIsClient] = React.useState(false);

  React.useEffect(() => {
    setIsClient(true);
  }, []);

  const metrics = useMemo(() => {
    if (!results) {
      return {
        frequency: 50,
        voltage: 11,
        powerFactor: 0,
        gridStabilityMargin: 0,
        responseTime: 0,
        rampRate: 0,
      };
    }

    return {
      frequency: results.gridIntegration.frequency,
      voltage: results.gridIntegration.voltage,
      powerFactor: results.gridIntegration.powerFactor,
      gridStabilityMargin: results.gridIntegration.gridStabilityMargin,
      responseTime: results.gridIntegration.responseTime,
      rampRate: results.gridIntegration.rampRate,
    };
  }, [results]);

  const getPowerFactorQuality = (pf: number) => {
    if (pf >= 0.95) return { status: 'Excellent', color: 'bg-green-500' };
    if (pf >= 0.90) return { status: 'Good', color: 'bg-blue-500' };
    if (pf >= 0.85) return { status: 'Fair', color: 'bg-yellow-500' };
    return { status: 'Poor', color: 'bg-red-500' };
  };

  const getStabilityStatus = (margin: number) => {
    if (margin >= 30) return { status: 'Very Stable', color: 'bg-green-500' };
    if (margin >= 20) return { status: 'Stable', color: 'bg-blue-500' };
    if (margin >= 10) return { status: 'Marginal', color: 'bg-yellow-500' };
    return { status: 'Unstable', color: 'bg-red-500' };
  };

  const getFrequencyStatus = (freq: number) => {
    const deviation = Math.abs(freq - 50);
    if (deviation <= 0.1) return { status: 'Normal', color: 'bg-green-500' };
    if (deviation <= 0.5) return { status: 'Acceptable', color: 'bg-yellow-500' };
    return { status: 'Critical', color: 'bg-red-500' };
  };

  const pfQuality = getPowerFactorQuality(metrics.powerFactor);
  const stabilityStatus = getStabilityStatus(metrics.gridStabilityMargin);
  const frequencyStatus = getFrequencyStatus(metrics.frequency);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center gap-2">
        <Zap className="h-5 w-5 text-yellow-500" />
        <h3 className="text-lg font-semibold">Grid Integration</h3>
      </div>

      {/* Grid Connection Status */}
      <Card className="border-border/50 bg-card/40">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
            Connection Status
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex justify-between items-center">
            <span className="text-sm text-muted-foreground">Frequency</span>
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold">
                {isClient ? metrics.frequency.toFixed(2) : '50.00'} Hz
              </span>
              <Badge className={`${frequencyStatus.color} text-white text-xs`}>
                {frequencyStatus.status}
              </Badge>
            </div>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-sm text-muted-foreground">Voltage</span>
            <span className="text-sm font-semibold">
              {isClient ? metrics.voltage.toFixed(1) : '11.0'} kV
            </span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-sm text-muted-foreground">Power Factor</span>
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold">
                {isClient ? metrics.powerFactor.toFixed(3) : '0.000'}
              </span>
              <Badge className={`${pfQuality.color} text-white text-xs`}>
                {pfQuality.status}
              </Badge>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Grid Stability */}
      <Card className="border-border/50 bg-card/40">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-2">
            <Activity className="h-4 w-4" />
            Grid Stability
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex justify-between items-center">
            <span className="text-sm text-muted-foreground">Stability Margin</span>
            <div className="flex items-center gap-2">
              <div className="text-sm font-semibold">{metrics.gridStabilityMargin}%</div>
              <Badge className={`${stabilityStatus.color} text-white text-xs`}>
                {stabilityStatus.status}
              </Badge>
            </div>
          </div>
          <div className="space-y-1">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Stability Level</span>
              <span>{Math.min(100, metrics.gridStabilityMargin * 2)}%</span>
            </div>
            <Progress value={Math.min(100, metrics.gridStabilityMargin * 2)} className="h-2" />
          </div>
        </CardContent>
      </Card>

      {/* Response Characteristics */}
      <Card className="border-border/50 bg-card/40">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-2">
            <TrendingUp className="h-4 w-4" />
            Response Characteristics
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex justify-between items-center">
            <span className="text-sm text-muted-foreground">Response Time</span>
            <div className="flex items-center gap-2">
              <div className="text-sm font-semibold">
                {isClient ? metrics.responseTime.toFixed(1) : '0.0'}s
              </div>
              {metrics.responseTime <= 5 ? (
                <Badge className="bg-green-500 text-white text-xs">Fast</Badge>
              ) : metrics.responseTime <= 10 ? (
                <Badge className="bg-yellow-500 text-white text-xs">Normal</Badge>
              ) : (
                <Badge className="bg-red-500 text-white text-xs">Slow</Badge>
              )}
            </div>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-sm text-muted-foreground">Ramp Rate</span>
            <div className="flex items-center gap-2">
              <div className="text-sm font-semibold">
                {isClient ? metrics.rampRate.toFixed(1) : '0.0'} MW/min
              </div>
              {metrics.rampRate >= 50 ? (
                <Badge className="bg-green-500 text-white text-xs">High</Badge>
              ) : metrics.rampRate >= 25 ? (
                <Badge className="bg-blue-500 text-white text-xs">Medium</Badge>
              ) : (
                <Badge className="bg-yellow-500 text-white text-xs">Low</Badge>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Power Quality Metrics */}
      <Card className="border-border/50 bg-card/40">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
            Power Quality
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Power Factor Quality</span>
              <span>{(metrics.powerFactor * 100).toFixed(1)}%</span>
            </div>
            <Progress value={metrics.powerFactor * 100} className="h-2" />
          </div>
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Frequency Deviation</span>
              <span>{Math.abs(metrics.frequency - 50).toFixed(2)} Hz</span>
            </div>
            <Progress 
              value={Math.max(0, 100 - Math.abs(metrics.frequency - 50) * 200)} 
              className="h-2" 
            />
          </div>
          <div className="flex justify-between items-center">
            <span className="text-sm text-muted-foreground">Grid Compliance</span>
            <Badge className={
              metrics.powerFactor >= 0.85 && Math.abs(metrics.frequency - 50) <= 0.5
                ? 'bg-green-500 text-white'
                : 'bg-red-500 text-white'
            }>
              {metrics.powerFactor >= 0.85 && Math.abs(metrics.frequency - 50) <= 0.5
                ? 'Compliant'
                : 'Non-Compliant'
              }
            </Badge>
          </div>
        </CardContent>
      </Card>

      {/* Grid Alerts */}
      {(metrics.powerFactor < 0.85 || Math.abs(metrics.frequency - 50) > 0.5) && (
        <Card className="border-border/50 bg-red-500/10">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-red-400 uppercase tracking-wider flex items-center gap-2">
              <AlertTriangle className="h-4 w-4" />
              Grid Alerts
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {metrics.powerFactor < 0.85 && (
              <div className="text-sm text-red-400 bg-red-500/10 p-2 rounded">
                Low power factor - consider reactive power compensation
              </div>
            )}
            {Math.abs(metrics.frequency - 50) > 0.5 && (
              <div className="text-sm text-red-400 bg-red-500/10 p-2 rounded">
                Frequency deviation exceeds acceptable limits
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
