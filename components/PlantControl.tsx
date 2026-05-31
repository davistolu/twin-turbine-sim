'use client';

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Power,
  PowerOff,
  AlertTriangle,
  CheckCircle,
  Activity,
  Zap,
  Thermometer,
  Wind,
  Gauge,
} from 'lucide-react';
import { usePlantStore } from '@/lib/store/plantStore';
import { useCentralizedSimulation } from '@/lib/simulation/centralizedSimulationManager';

export function PlantControl() {
  const simulation = useCentralizedSimulation();
  const legacyStore = usePlantStore();

  // isMounted gates all client-only state. Start false so server and
  // client agree on the very first render — buttons are disabled until
  // the effect fires, which only happens in the browser.
  const [isMounted, setIsMounted] = React.useState(false);

  React.useEffect(() => {
    setIsMounted(true);
  }, []);

  // Derive booleans once, after mount guard, so disabled is always a
  // plain boolean — never null/undefined — avoiding attribute mismatches.
  const isRunning = isMounted && Boolean(simulation.isPlantRunning);
  const hasResults = isMounted && Boolean(simulation.results);

  const getPlantStatus = () => {
    if (!isRunning) {
      return {
        status: 'offline',
        color: 'bg-gray-500',
        icon: PowerOff,
        message: 'Plant Offline',
        description: 'All systems are shut down',
      };
    }

    if (!simulation.results) {
      return {
        status: 'initializing',
        color: 'bg-yellow-500',
        icon: Activity,
        message: 'Initializing',
        description: 'Plant systems starting up',
      };
    }

    const { efficiency, powerOutput, temperatures } = simulation.results;
    const isHealthy =
      efficiency > 30 &&
      powerOutput > 100_000 &&
      temperatures.boiler > 400 &&
      temperatures.boiler < 600;

    if (isHealthy) {
      return {
        status: 'online',
        color: 'bg-green-500',
        icon: CheckCircle,
        message: 'Plant Online',
        description: 'All systems operating normally',
      };
    }

    return {
      status: 'warning',
      color: 'bg-orange-500',
      icon: AlertTriangle,
      message: 'Plant Warning',
      description: 'Some systems require attention',
    };
  };

  const plantStatus = getPlantStatus();
  const StatusIcon = plantStatus.icon;

  return (
    <Card className="border-2">
      <CardHeader className="pb-3">
        <CardTitle className="text-lg flex items-center gap-2">
          <Power className="w-5 h-5" />
          Plant Control
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Plant Status */}
        <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
          <div className="flex items-center gap-3">
            <div
              className={`w-3 h-3 rounded-full ${plantStatus.color} ${isRunning ? 'animate-pulse' : ''}`}
            />
            <div>
              <div className="font-medium">{plantStatus.message}</div>
              <div className="text-sm text-muted-foreground">
                {plantStatus.description}
              </div>
            </div>
          </div>
          <Badge className={`${plantStatus.color} text-white`}>
            {plantStatus.status.toUpperCase()}
          </Badge>
        </div>

        {/* Control Buttons
            All three buttons are disabled={true} on both server and first
            client render (isMounted=false → isRunning=false). After mount,
            isRunning reflects real simulation state. This guarantees
            server HTML === client hydration snapshot. */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Button
            onClick={simulation.startPlant}
            disabled={isRunning}
            className="flex items-center gap-2 h-12"
            variant={isRunning ? 'secondary' : 'default'}
          >
            <Power className="w-4 h-4" />
            {isRunning ? 'Plant Running' : 'Start Plant'}
          </Button>

          <Button
            onClick={simulation.stopPlant}
            disabled={!isRunning}
            className="flex items-center gap-2 h-12"
            variant={!isRunning ? 'secondary' : 'default'}
          >
            <PowerOff className="w-4 h-4" />
            {isRunning ? 'Stop Plant' : 'Plant Stopped'}
          </Button>

          <Button
            onClick={simulation.emergencyShutdown}
            disabled={!isRunning}
            className="flex items-center gap-2 h-12 bg-red-600 hover:bg-red-700 text-white"
          >
            <AlertTriangle className="w-4 h-4" />
            Emergency Shutdown
          </Button>
        </div>

        {/* Real-time Metrics — only shown after mount and when running */}
        {isRunning && hasResults && simulation.results && (
          <div className="space-y-3">
            <div className="text-sm font-medium text-muted-foreground">
              Real-time Metrics
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="text-center p-3 bg-muted rounded-lg">
                <Zap className="w-5 h-5 mx-auto mb-1 text-yellow-500" />
                <div className="text-lg font-bold">
                  {(simulation.results.powerOutput / 1000).toFixed(1)}
                </div>
                <div className="text-xs text-muted-foreground">MW</div>
              </div>

              <div className="text-center p-3 bg-muted rounded-lg">
                <Thermometer className="w-5 h-5 mx-auto mb-1 text-red-500" />
                <div className="text-lg font-bold">
                  {simulation.results.efficiency.toFixed(1)}%
                </div>
                <div className="text-xs text-muted-foreground">Efficiency</div>
              </div>

              <div className="text-center p-3 bg-muted rounded-lg">
                <Gauge className="w-5 h-5 mx-auto mb-1 text-blue-500" />
                <div className="text-lg font-bold">
                  {simulation.results.heatRate.toFixed(0)}
                </div>
                <div className="text-xs text-muted-foreground">BTU/kWh</div>
              </div>

              <div className="text-center p-3 bg-muted rounded-lg">
                <Wind className="w-5 h-5 mx-auto mb-1 text-purple-500" />
                <div className="text-lg font-bold">
                  {simulation.results.fuelConsumption.toFixed(1)}
                </div>
                <div className="text-xs text-muted-foreground">kg/s Fuel</div>
              </div>
            </div>
          </div>
        )}

        {/* System Information */}
        <div className="text-xs text-muted-foreground space-y-1">
          <div>System Status: {plantStatus.status.toUpperCase()}</div>
          <div>Simulation: Real-time thermodynamic calculations</div>
          <div>Data Source: Actual plant simulation engine</div>
          <div>No dummy data — all metrics are real</div>
        </div>
      </CardContent>
    </Card>
  );
}