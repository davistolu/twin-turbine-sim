'use client';

/**
 * Environmental Impact Monitoring Panel
 * Displays emissions, carbon intensity, and environmental compliance
 */

import React, { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useSimulationResults } from '@/hooks/useSimulation';
import { Badge } from '@/components/ui/badge';
import { AlertTriangle, Leaf, TrendingUp } from 'lucide-react';

export function EnvironmentalPanel() {
  const results = useSimulationResults();
  const [isClient, setIsClient] = React.useState(false);

  React.useEffect(() => {
    setIsClient(true);
  }, []);

  const metrics = useMemo(() => {
    if (!results) {
      return {
        co2Emissions: 0,
        noxEmissions: 0,
        soxEmissions: 0,
        particulateMatter: 0,
        carbonIntensity: 0,
      };
    }

    return {
      co2Emissions: results.environmental.co2Emissions,
      noxEmissions: results.environmental.noxEmissions,
      soxEmissions: results.environmental.soxEmissions,
      particulateMatter: results.environmental.particulateMatter,
      carbonIntensity: results.environmental.carbonIntensity,
    };
  }, [results]);

  const getComplianceStatus = (intensity: number) => {
    if (intensity < 0.4) return { status: 'Excellent', color: 'bg-green-500' };
    if (intensity < 0.6) return { status: 'Good', color: 'bg-yellow-500' };
    if (intensity < 0.8) return { status: 'Fair', color: 'bg-orange-500' };
    return { status: 'Poor', color: 'bg-red-500' };
  };

  const compliance = getComplianceStatus(metrics.carbonIntensity);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center gap-2">
        <Leaf className="h-5 w-5 text-green-500" />
        <h3 className="text-lg font-semibold">Environmental Impact</h3>
      </div>

      {/* Carbon Intensity Card */}
      <Card className="border-border/50 bg-card/40">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
            Carbon Intensity
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div>
              <div className="text-2xl font-bold">
                {isClient ? metrics.carbonIntensity.toFixed(3) : '0.000'}
              </div>
              <div className="text-sm text-muted-foreground">kg CO2/MWh</div>
            </div>
            <div className="flex flex-col items-end gap-2">
              <Badge className={`${compliance.color} text-white`}>
                {compliance.status}
              </Badge>
              {metrics.carbonIntensity > 0.6 && (
                <div className="flex items-center gap-1 text-amber-500">
                  <AlertTriangle className="h-4 w-4" />
                  <span className="text-xs">High emissions</span>
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Emissions Breakdown */}
      <Card className="border-border/50 bg-card/40">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
            Emissions (kg/hour)
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex justify-between items-center">
            <span className="text-sm text-muted-foreground">CO2</span>
            <span className="font-semibold text-red-400">
              {isClient ? metrics.co2Emissions.toFixed(1) : '0.0'}
            </span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-sm text-muted-foreground">NOx</span>
            <span className="font-semibold text-orange-400">
              {isClient ? metrics.noxEmissions.toFixed(3) : '0.000'}
            </span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-sm text-muted-foreground">SOx</span>
            <span className="font-semibold text-yellow-400">
              {isClient ? metrics.soxEmissions.toFixed(3) : '0.000'}
            </span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-sm text-muted-foreground">Particulate Matter</span>
            <span className="font-semibold text-gray-400">
              {isClient ? metrics.particulateMatter.toFixed(3) : '0.000'}
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Environmental Compliance */}
      <Card className="border-border/50 bg-card/40">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
            Compliance Status
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex justify-between items-center">
            <span className="text-sm text-muted-foreground">Emissions Standard</span>
            <Badge className={results?.safety.complianceStatus.emissions ? 'bg-green-500' : 'bg-red-500'}>
              {results?.safety.complianceStatus.emissions ? 'Compliant' : 'Non-Compliant'}
            </Badge>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-sm text-muted-foreground">Safety Standard</span>
            <Badge className={results?.safety.complianceStatus.safety ? 'bg-green-500' : 'bg-red-500'}>
              {results?.safety.complianceStatus.safety ? 'Compliant' : 'Non-Compliant'}
            </Badge>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-sm text-muted-foreground">Efficiency Standard</span>
            <Badge className={results?.safety.complianceStatus.efficiency ? 'bg-green-500' : 'bg-red-500'}>
              {results?.safety.complianceStatus.efficiency ? 'Compliant' : 'Non-Compliant'}
            </Badge>
          </div>
        </CardContent>
      </Card>

      {/* Recommendations */}
      {results && results.predictions && results.predictions.recommendedActions && results.predictions.recommendedActions.length > 0 && (
        <Card className="border-border/50 bg-card/40">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-2">
              <TrendingUp className="h-4 w-4" />
              Environmental Recommendations
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {results.predictions.recommendedActions.map((action, index) => (
                <div key={index} className="text-sm text-muted-foreground bg-blue-500/10 p-2 rounded">
                  {action}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
