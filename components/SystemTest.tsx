'use client';

/**
 * System Test Component
 * Simple test to verify all systems are working
 */

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CheckCircle, AlertCircle, XCircle } from 'lucide-react';
import { usePlantStore } from '@/lib/store/plantStore';
import { simulatePlant } from '@/lib/simulation/simulationEngine';
import { DEFAULT_PARAMETERS } from '@/lib/constants';

interface TestResult {
  name: string;
  status: 'pending' | 'success' | 'error';
  message: string;
  details?: any;
}

export function SystemTest() {
  const [tests, setTests] = useState<TestResult[]>([
    { name: 'Store Initialization', status: 'pending', message: 'Testing store...' },
    { name: 'Simulation Engine', status: 'pending', message: 'Testing simulation...' },
    { name: 'Parameter Updates', status: 'pending', message: 'Testing parameters...' },
    { name: 'Performance Evaluation', status: 'pending', message: 'Testing evaluation...' },
    { name: 'Optimization System', status: 'pending', message: 'Testing optimization...' },
  ]);

  const { parameters, simulationResults, updateParameter, runSimulation } = usePlantStore();

  useEffect(() => {
    runTests();
  }, []);

  const runTests = async () => {
    const updatedTests = [...tests];

    // Test 1: Store Initialization
    try {
      if (parameters && Object.keys(parameters).length > 0) {
        updatedTests[0] = { 
          name: 'Store Initialization', 
          status: 'success', 
          message: 'Store initialized successfully',
          details: `Parameters loaded: ${Object.keys(parameters).length}`
        };
      } else {
        updatedTests[0] = { 
          name: 'Store Initialization', 
          status: 'error', 
          message: 'Store initialization failed' 
        };
      }
    } catch (error) {
      updatedTests[0] = { 
        name: 'Store Initialization', 
        status: 'error', 
        message: `Error: ${error}` 
      };
    }

    // Test 2: Simulation Engine
    try {
      const testResults = simulatePlant(DEFAULT_PARAMETERS);
      if (testResults && testResults.efficiency > 0) {
        updatedTests[1] = { 
          name: 'Simulation Engine', 
          status: 'success', 
          message: 'Simulation running successfully',
          details: `Efficiency: ${testResults.efficiency.toFixed(1)}%`
        };
      } else {
        updatedTests[1] = { 
          name: 'Simulation Engine', 
          status: 'error', 
          message: 'Invalid simulation results' 
        };
      }
    } catch (error) {
      updatedTests[1] = { 
        name: 'Simulation Engine', 
        status: 'error', 
        message: `Error: ${error}` 
      };
    }

    // Test 3: Parameter Updates
    try {
      const originalFuelFlow = parameters.fuelFlowRate;
      updateParameter('fuelFlowRate', originalFuelFlow + 1);
      
      setTimeout(() => {
        const newFuelFlow = parameters.fuelFlowRate;
        if (newFuelFlow !== originalFuelFlow) {
          updatedTests[2] = { 
            name: 'Parameter Updates', 
            status: 'success', 
            message: 'Parameter updates working',
            details: `Fuel flow: ${originalFuelFlow} -> ${newFuelFlow}`
          };
        } else {
          updatedTests[2] = { 
            name: 'Parameter Updates', 
            status: 'error', 
            message: 'Parameter update failed' 
          };
        }
        setTests(updatedTests);
      }, 100);
    } catch (error) {
      updatedTests[2] = { 
        name: 'Parameter Updates', 
        status: 'error', 
        message: `Error: ${error}` 
      };
    }

    // Test 4: Performance Evaluation
    try {
      const { defaultEvaluator } = await import('@/lib/simulation/performanceEvaluation');
      const testResults = simulatePlant(DEFAULT_PARAMETERS);
      const baselineResults = simulatePlant(DEFAULT_PARAMETERS);
      
      if (testResults && baselineResults) {
        const performance = defaultEvaluator.evaluatePerformance(
          testResults,
          baselineResults,
          DEFAULT_PARAMETERS
        );
        
        if (performance && performance.overallScore) {
          updatedTests[3] = { 
            name: 'Performance Evaluation', 
            status: 'success', 
            message: 'Performance evaluation working',
            details: `Overall score: ${performance.overallScore.current}/100`
          };
        } else {
          updatedTests[3] = { 
            name: 'Performance Evaluation', 
            status: 'error', 
            message: 'Performance evaluation failed' 
          };
        }
      }
    } catch (error) {
      updatedTests[3] = { 
        name: 'Performance Evaluation', 
        status: 'error', 
        message: `Error: ${error}` 
      };
    }

    // Test 5: Optimization System
    try {
      const { defaultOptimizer } = await import('@/lib/simulation/controlParameterOptimizer');
      const summary = defaultOptimizer.getOptimizationSummary(DEFAULT_PARAMETERS);
      
      if (summary && summary.criticalParameters) {
        updatedTests[4] = { 
          name: 'Optimization System', 
          status: 'success', 
          message: 'Optimization system working',
          details: `Critical parameters: ${summary.criticalParameters.length}`
        };
      } else {
        updatedTests[4] = { 
          name: 'Optimization System', 
          status: 'error', 
          message: 'Optimization system failed' 
        };
      }
    } catch (error) {
      updatedTests[4] = { 
        name: 'Optimization System', 
        status: 'error', 
        message: `Error: ${error}` 
      };
    }

    setTests(updatedTests);
  };

  const getStatusIcon = (status: TestResult['status']) => {
    switch (status) {
      case 'success': return <CheckCircle className="w-5 h-5 text-green-500" />;
      case 'error': return <XCircle className="w-5 h-5 text-red-500" />;
      case 'pending': return <AlertCircle className="w-5 h-5 text-yellow-500" />;
    }
  };

  const getStatusBadge = (status: TestResult['status']) => {
    switch (status) {
      case 'success': return <Badge className="bg-green-500">Success</Badge>;
      case 'error': return <Badge variant="destructive">Error</Badge>;
      case 'pending': return <Badge className="bg-yellow-500">Pending</Badge>;
    }
  };

  const allPassed = tests.every(test => test.status === 'success');
  const hasErrors = tests.some(test => test.status === 'error');

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            System Health Check
            {allPassed && <CheckCircle className="w-5 h-5 text-green-500" />}
            {hasErrors && <XCircle className="w-5 h-5 text-red-500" />}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {tests.map((test, index) => (
              <div key={index} className="flex items-center justify-between p-4 border rounded-lg">
                <div className="flex items-center gap-3">
                  {getStatusIcon(test.status)}
                  <div>
                    <div className="font-medium">{test.name}</div>
                    <div className="text-sm text-muted-foreground">{test.message}</div>
                    {test.details && (
                      <div className="text-xs text-muted-foreground mt-1">{test.details}</div>
                    )}
                  </div>
                </div>
                {getStatusBadge(test.status)}
              </div>
            ))}
            
            <div className="flex justify-center pt-4">
              <Button onClick={runTests} variant="outline">
                Run Tests Again
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Current System Status */}
      <Card>
        <CardHeader>
          <CardTitle>Current System Status</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold">{parameters.fuelFlowRate.toFixed(1)}</div>
              <div className="text-sm text-muted-foreground">Fuel Flow (kg/s)</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold">{parameters.steamPressure.toFixed(0)}</div>
              <div className="text-sm text-muted-foreground">Steam Pressure (bar)</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold">{simulationResults?.efficiency.toFixed(1) || '0.0'}%</div>
              <div className="text-sm text-muted-foreground">Efficiency</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold">{(simulationResults?.powerOutput || 0 / 1000).toFixed(1)}</div>
              <div className="text-sm text-muted-foreground">Power (MW)</div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
