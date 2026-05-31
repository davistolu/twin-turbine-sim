'use client';

/**
 * Economic Analysis Panel
 * Displays costs, revenue, profit, and economic metrics
 */

import React, { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useSimulationResults } from '@/hooks/useSimulation';
import { Badge } from '@/components/ui/badge';
import { DollarSign, TrendingUp, TrendingDown, AlertCircle } from 'lucide-react';

export function EconomicPanel() {
  const results = useSimulationResults();
  const [isClient, setIsClient] = React.useState(false);

  React.useEffect(() => {
    setIsClient(true);
  }, []);

  const metrics = useMemo(() => {
    if (!results) {
      return {
        fuelCost: 0,
        operatingCost: 0,
        maintenanceCost: 0,
        revenue: 0,
        profit: 0,
        lcoe: 0,
      };
    }

    return {
      fuelCost: results.economics.fuelCost,
      operatingCost: results.economics.operatingCost,
      maintenanceCost: results.economics.maintenanceCost,
      revenue: results.economics.revenue,
      profit: results.economics.profit,
      lcoe: results.economics.levelizedCostOfElectricity,
    };
  }, [results]);

  const getProfitabilityStatus = (profit: number) => {
    if (profit > 1000) return { status: 'Highly Profitable', color: 'bg-green-500', icon: TrendingUp };
    if (profit > 0) return { status: 'Profitable', color: 'bg-green-400', icon: TrendingUp };
    if (profit > -500) return { status: 'Break-even', color: 'bg-yellow-500', icon: AlertCircle };
    return { status: 'Loss Making', color: 'bg-red-500', icon: TrendingDown };
  };

  const profitability = getProfitabilityStatus(metrics.profit);
  const ProfitIcon = profitability.icon;

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center gap-2">
        <DollarSign className="h-5 w-5 text-green-500" />
        <h3 className="text-lg font-semibold">Economic Analysis</h3>
      </div>

      {/* Profitability Overview */}
      <Card className="border-border/50 bg-card/40">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
            Profitability
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div>
              <div className="text-2xl font-bold">
                ${isClient ? metrics.profit.toFixed(0) : '0'}/hr
              </div>
              <div className="text-sm text-muted-foreground">Net Profit</div>
            </div>
            <div className="flex flex-col items-end gap-2">
              <Badge className={`${profitability.color} text-white`}>
                {profitability.status}
              </Badge>
              <ProfitIcon className="h-4 w-4 text-muted-foreground" />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Revenue & Costs */}
      <Card className="border-border/50 bg-card/40">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
            Revenue & Costs ($/hour)
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex justify-between items-center">
            <span className="text-sm text-muted-foreground">Revenue</span>
            <span className="font-semibold text-green-400">
              ${isClient ? metrics.revenue.toFixed(0) : '0'}
            </span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-sm text-muted-foreground">Operating Cost</span>
            <span className="font-semibold text-red-400">
              ${isClient ? metrics.operatingCost.toFixed(0) : '0'}
            </span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-sm text-muted-foreground">Fuel Cost</span>
            <span className="font-semibold text-orange-400">
              ${isClient ? metrics.fuelCost.toFixed(0) : '0'}
            </span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-sm text-muted-foreground">Maintenance Cost</span>
            <span className="font-semibold text-yellow-400">
              ${isClient ? metrics.maintenanceCost.toFixed(0) : '0'}
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Cost Breakdown */}
      <Card className="border-border/50 bg-card/40">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
            Cost Structure
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {metrics.operatingCost > 0 && (
            <>
              <div className="space-y-1">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Fuel Cost</span>
                  <span>{((metrics.fuelCost / metrics.operatingCost) * 100).toFixed(1)}%</span>
                </div>
                <div className="w-full bg-gray-700 rounded-full h-2">
                  <div 
                    className="bg-orange-400 h-2 rounded-full" 
                    style={{ width: `${(metrics.fuelCost / metrics.operatingCost) * 100}%` }}
                  />
                </div>
              </div>
              <div className="space-y-1">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Maintenance Cost</span>
                  <span>{((metrics.maintenanceCost / metrics.operatingCost) * 100).toFixed(1)}%</span>
                </div>
                <div className="w-full bg-gray-700 rounded-full h-2">
                  <div 
                    className="bg-yellow-400 h-2 rounded-full" 
                    style={{ width: `${(metrics.maintenanceCost / metrics.operatingCost) * 100}%` }}
                  />
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Economic Indicators */}
      <Card className="border-border/50 bg-card/40">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
            Economic Indicators
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex justify-between items-center">
            <span className="text-sm text-muted-foreground">LCOE</span>
            <span className="font-semibold text-purple-400">
              ${isClient ? metrics.lcoe.toFixed(2) : '0.00'}/MWh
            </span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-sm text-muted-foreground">Profit Margin</span>
            <span className="font-semibold text-cyan-400">
              {metrics.revenue > 0 
                ? `${((metrics.profit / metrics.revenue) * 100).toFixed(1)}%`
                : '0.0%'
              }
            </span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-sm text-muted-foreground">Cost per MWh</span>
            <span className="font-semibold text-pink-400">
              ${results && results.powerOutput > 0 
                ? (metrics.operatingCost / (results.powerOutput / 1000)).toFixed(2)
                : '0.00'
              }/MWh
            </span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
