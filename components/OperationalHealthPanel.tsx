'use client';

/**
 * Operational Health Monitoring Panel
 * Displays component health, maintenance status, and plant reliability
 */

import React, { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useSimulationResults } from '@/hooks/useSimulation';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { 
  Heart, 
  AlertTriangle, 
  Wrench, 
  Clock, 
  CheckCircle, 
  XCircle,
  Activity
} from 'lucide-react';

export function OperationalHealthPanel() {
  const results = useSimulationResults();
  const [isClient, setIsClient] = React.useState(false);

  React.useEffect(() => {
    setIsClient(true);
  }, []);

  const metrics = useMemo(() => {
    if (!results) {
      return {
        plantMode: 'shutdown' as const,
        availability: 0,
        reliability: 0,
        hoursSinceLastMaintenance: 0,
        predictedMaintenanceHours: 0,
        componentHealth: {
          boiler: 0,
          turbine: 0,
          pump: 0,
          condenser: 0,
        },
      };
    }

    return {
      plantMode: results.operationalStatus.plantMode,
      availability: results.operationalStatus.availability,
      reliability: results.operationalStatus.reliability,
      hoursSinceLastMaintenance: results.operationalStatus.maintenance.hoursSinceLastMaintenance,
      predictedMaintenanceHours: results.operationalStatus.maintenance.predictedMaintenanceHours,
      componentHealth: results.operationalStatus.maintenance.componentHealthRatings,
    };
  }, [results]);

  const getHealthColor = (health: number) => {
    if (health >= 90) return 'bg-green-500';
    if (health >= 75) return 'bg-yellow-500';
    if (health >= 60) return 'bg-orange-500';
    return 'bg-red-500';
  };

  const getHealthStatus = (health: number) => {
    if (health >= 90) return 'Excellent';
    if (health >= 75) return 'Good';
    if (health >= 60) return 'Fair';
    return 'Poor';
  };

  const getPlantModeColor = (mode: string) => {
    switch (mode) {
      case 'steady-state': return 'bg-green-500';
      case 'startup': return 'bg-yellow-500';
      case 'shutdown': return 'bg-red-500';
      case 'maintenance': return 'bg-blue-500';
      case 'emergency': return 'bg-red-600';
      default: return 'bg-gray-500';
    }
  };

  const getMaintenanceUrgency = (predictedHours: number) => {
    if (predictedHours < 100) return { status: 'Urgent', color: 'bg-red-500' };
    if (predictedHours < 500) return { status: 'Soon', color: 'bg-yellow-500' };
    return { status: 'Scheduled', color: 'bg-green-500' };
  };

  const maintenanceUrgency = getMaintenanceUrgency(metrics.predictedMaintenanceHours);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center gap-2">
        <Heart className="h-5 w-5 text-red-500" />
        <h3 className="text-lg font-semibold">Operational Health</h3>
      </div>

      {/* Plant Status */}
      <Card className="border-border/50 bg-card/40">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
            Plant Status
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex justify-between items-center">
            <span className="text-sm text-muted-foreground">Operating Mode</span>
            <Badge className={`${getPlantModeColor(metrics.plantMode)} text-white`}>
              {metrics.plantMode.toUpperCase()}
            </Badge>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-sm text-muted-foreground">Availability</span>
            <div className="flex items-center gap-2">
              <div className="text-sm font-semibold">{metrics.availability}%</div>
              <div className="w-16">
                <Progress value={metrics.availability} className="h-2" />
              </div>
            </div>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-sm text-muted-foreground">Reliability</span>
            <div className="flex items-center gap-2">
              <div className="text-sm font-semibold">{metrics.reliability}%</div>
              <div className="w-16">
                <Progress value={metrics.reliability} className="h-2" />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Component Health */}
      <Card className="border-border/50 bg-card/40">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-2">
            <Activity className="h-4 w-4" />
            Component Health
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {Object.entries(metrics.componentHealth).map(([component, health]) => (
            <div key={component} className="space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground capitalize">{component}</span>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold">{health}%</span>
                  <Badge className={`${getHealthColor(health)} text-white text-xs`}>
                    {getHealthStatus(health)}
                  </Badge>
                </div>
              </div>
              <Progress value={health} className="h-2" />
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Maintenance Status */}
      <Card className="border-border/50 bg-card/40">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-2">
            <Wrench className="h-4 w-4" />
            Maintenance Status
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex justify-between items-center">
            <span className="text-sm text-muted-foreground">Hours Since Last Maintenance</span>
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-semibold">
                {isClient ? metrics.hoursSinceLastMaintenance.toFixed(0) : '0'}h
              </span>
            </div>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-sm text-muted-foreground">Next Maintenance In</span>
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-semibold">
                {isClient ? metrics.predictedMaintenanceHours.toFixed(0) : '0'}h
              </span>
              <Badge className={`${maintenanceUrgency.color} text-white text-xs`}>
                {maintenanceUrgency.status}
              </Badge>
            </div>
          </div>
          <div className="space-y-1">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Maintenance Cycle</span>
              <span>{((metrics.hoursSinceLastMaintenance / 2000) * 100).toFixed(1)}%</span>
            </div>
            <Progress value={(metrics.hoursSinceLastMaintenance / 2000) * 100} className="h-2" />
          </div>
        </CardContent>
      </Card>

      {/* Failure Probability */}
      <Card className="border-border/50 bg-card/40">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-2">
            <AlertTriangle className="h-4 w-4" />
            Failure Probability
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {results && Object.entries(results.predictions.failureProbability).map(([component, probability]) => (
            <div key={component} className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground capitalize">{component}</span>
              <div className="flex items-center gap-2">
                <div className="text-sm font-semibold">
                  {(probability * 100).toFixed(1)}%
                </div>
                {probability < 0.05 ? (
                  <CheckCircle className="h-4 w-4 text-green-500" />
                ) : probability < 0.1 ? (
                  <AlertTriangle className="h-4 w-4 text-yellow-500" />
                ) : (
                  <XCircle className="h-4 w-4 text-red-500" />
                )}
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
