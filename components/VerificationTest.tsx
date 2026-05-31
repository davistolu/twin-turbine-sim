'use client';

/**
 * Verification Test Component
 * Quick test to verify all systems are working without errors
 */

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import { usePlantStore } from '@/lib/store/plantStore';

interface SystemStatus {
  name: string;
  status: 'loading' | 'success' | 'error';
  message: string;
}

export function VerificationTest() {
  const [systems, setSystems] = useState<SystemStatus[]>([
    { name: 'Plant Store', status: 'loading', message: 'Initializing...' },
    { name: 'Simulation Engine', status: 'loading', message: 'Testing...' },
    { name: 'Performance Evaluation', status: 'loading', message: 'Testing...' },
    { name: 'Control Optimizer', status: 'loading', message: 'Testing...' },
    { name: 'Real-time Monitor', status: 'loading', message: 'Testing...' },
  ]);

  const { parameters, simulationResults, runSimulation } = usePlantStore();

  useEffect(() => {
    const runVerification = async () => {
      const updatedSystems = [...systems];

      // Test 1: Plant Store
      try {
        if (parameters && Object.keys(parameters).length > 0) {
          updatedSystems[0] = { 
            name: 'Plant Store', 
            status: 'success', 
            message: `Loaded ${Object.keys(parameters).length} parameters` 
          };
        } else {
          updatedSystems[0] = { 
            name: 'Plant Store', 
            status: 'error', 
            message: 'No parameters loaded' 
          };
        }
      } catch (error) {
        updatedSystems[0] = { 
          name: 'Plant Store', 
          status: 'error', 
          message: 'Store initialization failed' 
        };
      }

      // Test 2: Simulation Engine
      try {
        const { simulatePlant } = await import('@/lib/simulation/simulationEngine');
        const { DEFAULT_PARAMETERS } = await import('@/lib/constants');
        const testResults = simulatePlant(DEFAULT_PARAMETERS);
        
        if (testResults && testResults.efficiency > 0) {
          updatedSystems[1] = { 
            name: 'Simulation Engine', 
            status: 'success', 
            message: `Efficiency: ${testResults.efficiency.toFixed(1)}%` 
          };
        } else {
          updatedSystems[1] = { 
            name: 'Simulation Engine', 
            status: 'error', 
            message: 'Invalid simulation results' 
          };
        }
      } catch (error) {
        updatedSystems[1] = { 
          name: 'Simulation Engine', 
          status: 'error', 
          message: 'Simulation engine failed' 
        };
      }

      // Test 3: Performance Evaluation
      try {
        const { defaultEvaluator } = await import('@/lib/simulation/performanceEvaluation');
        const { simulatePlant } = await import('@/lib/simulation/simulationEngine');
        const { DEFAULT_PARAMETERS } = await import('@/lib/constants');
        
        const testResults = simulatePlant(DEFAULT_PARAMETERS);
        const baselineResults = simulatePlant(DEFAULT_PARAMETERS);
        
        if (testResults && baselineResults) {
          const performance = defaultEvaluator.evaluatePerformance(
            testResults,
            baselineResults,
            DEFAULT_PARAMETERS
          );
          
          if (performance && performance.overallScore) {
            updatedSystems[2] = { 
              name: 'Performance Evaluation', 
              status: 'success', 
              message: `Score: ${performance.overallScore.current}/100` 
            };
          } else {
            updatedSystems[2] = { 
              name: 'Performance Evaluation', 
              status: 'error', 
              message: 'Performance evaluation failed' 
            };
          }
        }
      } catch (error) {
        updatedSystems[2] = { 
          name: 'Performance Evaluation', 
          status: 'error', 
          message: 'Performance evaluation failed' 
        };
      }

      // Test 4: Control Optimizer
      try {
        const { defaultOptimizer } = await import('@/lib/simulation/controlParameterOptimizer');
        const { DEFAULT_PARAMETERS } = await import('@/lib/constants');
        
        const summary = defaultOptimizer.getOptimizationSummary(DEFAULT_PARAMETERS);
        
        if (summary && summary.criticalParameters) {
          updatedSystems[3] = { 
            name: 'Control Optimizer', 
            status: 'success', 
            message: `${summary.criticalParameters.length} critical parameters` 
          };
        } else {
          updatedSystems[3] = { 
            name: 'Control Optimizer', 
            status: 'error', 
            message: 'Control optimizer failed' 
          };
        }
      } catch (error) {
        updatedSystems[3] = { 
          name: 'Control Optimizer', 
          status: 'error', 
          message: 'Control optimizer failed' 
        };
      }

      // Test 5: Real-time Monitor
      try {
        const { globalMonitor } = await import('@/lib/simulation/realTimeMonitor');
        const { DEFAULT_PARAMETERS } = await import('@/lib/constants');
        
        // Test basic functionality
        globalMonitor.startMonitoring(DEFAULT_PARAMETERS);
        globalMonitor.stopMonitoring();
        
        updatedSystems[4] = { 
          name: 'Real-time Monitor', 
          status: 'success', 
          message: 'Monitor system operational' 
        };
      } catch (error) {
        updatedSystems[4] = { 
          name: 'Real-time Monitor', 
          status: 'error', 
          message: 'Monitor system failed' 
        };
      }

      setSystems(updatedSystems);
    };

    // Run verification with a delay to allow imports to settle
    const timer = setTimeout(runVerification, 1000);
    return () => clearTimeout(timer);
  }, []);

  const getStatusIcon = (status: SystemStatus['status']) => {
    switch (status) {
      case 'success': return <CheckCircle className="w-5 h-5 text-green-500" />;
      case 'error': return <AlertCircle className="w-5 h-5 text-red-500" />;
      case 'loading': return <Loader2 className="w-5 h-5 text-blue-500 animate-spin" />;
    }
  };

  const getStatusBadge = (status: SystemStatus['status']) => {
    switch (status) {
      case 'success': return <Badge className="bg-green-500">Success</Badge>;
      case 'error': return <Badge variant="destructive">Error</Badge>;
      case 'loading': return <Badge className="bg-blue-500">Loading</Badge>;
    }
  };

  const allSuccess = systems.every(system => system.status === 'success');
  const hasErrors = systems.some(system => system.status === 'error');

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            System Verification
            {allSuccess && <CheckCircle className="w-5 h-5 text-green-500" />}
            {hasErrors && <AlertCircle className="w-5 h-5 text-red-500" />}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {systems.map((system, index) => (
              <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                <div className="flex items-center gap-3">
                  {getStatusIcon(system.status)}
                  <div>
                    <div className="font-medium">{system.name}</div>
                    <div className="text-sm text-muted-foreground">{system.message}</div>
                  </div>
                </div>
                {getStatusBadge(system.status)}
              </div>
            ))}
          </div>
          
          <div className="flex justify-center pt-4">
            <Button onClick={() => window.location.reload()} variant="outline">
              Refresh System
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Current Status */}
      <Card>
        <CardHeader>
          <CardTitle>Current Plant Status</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold">{parameters?.fuelFlowRate.toFixed(1) || '0.0'}</div>
              <div className="text-sm text-muted-foreground">Fuel Flow (kg/s)</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold">{parameters?.steamPressure.toFixed(0) || '0'}</div>
              <div className="text-sm text-muted-foreground">Steam Pressure (bar)</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold">{simulationResults?.efficiency.toFixed(1) || '0.0'}%</div>
              <div className="text-sm text-muted-foreground">Efficiency</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold">{((simulationResults?.powerOutput || 0) / 1000).toFixed(1)}</div>
              <div className="text-sm text-muted-foreground">Power (MW)</div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
