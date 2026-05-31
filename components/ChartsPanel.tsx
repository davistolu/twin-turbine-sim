'use client';

/**
 * Bottom charts panel - analytics and visualization
 */

import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useHistoryChartData, useComparisonChartData, useEfficiencyTrend } from '@/hooks/useChartData';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

export function ChartsPanel() {
  const historyData = useHistoryChartData();
  const comparisonData = useComparisonChartData();
  const efficiencyTrend = useEfficiencyTrend();

  const hasHistory = historyData.length > 0;
  const hasComparison = comparisonData.length > 0;

  return (
    <div className="h-80 flex gap-4 p-4 bg-background border-t border-border/50 overflow-x-auto">
      {/* Efficiency Trend Chart */}
      <Card className="flex-1 min-w-96 border-border/50 bg-card/40">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Efficiency Trend</CardTitle>
          <CardDescription className="text-xs">Real-time efficiency over time</CardDescription>
        </CardHeader>
        <CardContent className="h-64">
          {hasHistory ? (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={historyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                <XAxis dataKey="index" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#1a1a1a', border: '1px solid #333' }}
                  formatter={(value: any) => value.toFixed(2)}
                />
                <Line
                  type="monotone"
                  dataKey="efficiency"
                  stroke="#1db8d8"
                  dot={false}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-full text-muted-foreground text-sm">
              No data yet - adjust parameters to generate history
            </div>
          )}
        </CardContent>
      </Card>

      {/* Power Output Chart */}
      <Card className="flex-1 min-w-96 border-border/50 bg-card/40">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Power Output</CardTitle>
          <CardDescription className="text-xs">Net electrical power generated</CardDescription>
        </CardHeader>
        <CardContent className="h-64">
          {hasHistory ? (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={historyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                <XAxis dataKey="index" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#1a1a1a', border: '1px solid #333' }}
                  formatter={(value: any) => value.toFixed(0)}
                />
                <Line
                  type="monotone"
                  dataKey="powerOutput"
                  stroke="#4ade80"
                  dot={false}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-full text-muted-foreground text-sm">
              No data yet
            </div>
          )}
        </CardContent>
      </Card>

      {/* Comparison Chart */}
      <Card className="flex-1 min-w-96 border-border/50 bg-card/40">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">vs Baseline</CardTitle>
          <CardDescription className="text-xs">Comparison with captured baseline</CardDescription>
        </CardHeader>
        <CardContent className="h-64">
          {hasComparison ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={comparisonData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                <XAxis dataKey="parameter" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#1a1a1a', border: '1px solid #333' }}
                  formatter={(value: any) => value.toFixed(2)}
                />
                <Bar dataKey="baseline" fill="#666" name="Baseline" radius={[4, 4, 0, 0]} />
                <Bar dataKey="current" fill="#1db8d8" name="Current" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-full text-muted-foreground text-sm">
              Capture a baseline first
            </div>
          )}
        </CardContent>
      </Card>

      {/* Heat Rate Chart */}
      <Card className="flex-1 min-w-96 border-border/50 bg-card/40">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Heat Rate</CardTitle>
          <CardDescription className="text-xs">BTU/kWh (lower is better)</CardDescription>
        </CardHeader>
        <CardContent className="h-64">
          {hasHistory ? (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={historyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                <XAxis dataKey="index" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#1a1a1a', border: '1px solid #333' }}
                  formatter={(value: any) => value.toFixed(0)}
                />
                <Line
                  type="monotone"
                  dataKey="heatRate"
                  stroke="#fbbf24"
                  dot={false}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-full text-muted-foreground text-sm">
              No data yet
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
