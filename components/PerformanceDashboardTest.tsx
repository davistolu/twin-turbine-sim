'use client';

/**
 * Test component to verify the Performance Dashboard functionality
 */

import React from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { PerformanceDashboard } from './PerformanceDashboard';
import { usePerformanceComparison } from '@/hooks/usePerformanceComparison';

export function PerformanceDashboardTest() {
  const { hasBaseline, hasComparison, captureBaseline, runOptimization } = usePerformanceComparison();

  return (
    <div className="container mx-auto p-6 space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Performance Dashboard Test</CardTitle>
          <CardDescription>
            Test the performance analysis system functionality
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 border rounded-lg">
              <h3 className="font-medium mb-2">Baseline Status</h3>
              <p className="text-sm text-muted-foreground">
                {hasBaseline ? '✅ Baseline captured' : '❌ No baseline'}
              </p>
              {!hasBaseline && (
                <Button onClick={captureBaseline} className="mt-2" size="sm">
                  Capture Baseline
                </Button>
              )}
            </div>
            
            <div className="p-4 border rounded-lg">
              <h3 className="font-medium mb-2">Comparison Status</h3>
              <p className="text-sm text-muted-foreground">
                {hasComparison ? '✅ Comparison ready' : '❌ No comparison'}
              </p>
              {hasBaseline && !hasComparison && (
                <Button onClick={runOptimization} className="mt-2" size="sm">
                  Run Optimization
                </Button>
              )}
            </div>
            
            <div className="p-4 border rounded-lg">
              <h3 className="font-medium mb-2">System Status</h3>
              <p className="text-sm text-muted-foreground">
                ✅ Performance analysis system ready
              </p>
            </div>
          </div>
          
          <div className="mt-6 p-4 bg-muted rounded-lg">
            <h3 className="font-medium mb-2">System Features</h3>
            <ul className="text-sm space-y-1">
              <li>✅ Performance metrics calculation</li>
              <li>✅ Baseline vs optimized comparison</li>
              <li>✅ Tabulated results export (JSON, CSV, Excel, HTML)</li>
              <li>✅ Response plots generation</li>
              <li>✅ Comparative performance indicators dashboard</li>
              <li>✅ Multi-algorithm optimization support</li>
              <li>✅ Economic and environmental impact analysis</li>
            </ul>
          </div>
        </CardContent>
      </Card>

      {/* Show the actual dashboard when ready */}
      {(hasBaseline || hasComparison) && (
        <div className="mt-8">
          <h2 className="text-2xl font-bold mb-4">Performance Dashboard</h2>
          <PerformanceDashboard />
        </div>
      )}
    </div>
  );
}
