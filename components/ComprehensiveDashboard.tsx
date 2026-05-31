'use client';

/**
 * Comprehensive Digital Twin Dashboard
 * Displays all advanced features with tabbed interface
 */

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { ControlPanel } from './ControlPanel';
import { PlantViewer } from './PlantViewer';
import { MetricsPanel } from './MetricsPanel';
import { ChartsPanel } from './ChartsPanel';
import { EnvironmentalPanel } from './EnvironmentalPanel';
import { EconomicPanel } from './EconomicPanel';
import { OperationalHealthPanel } from './OperationalHealthPanel';
import { GridIntegrationPanel } from './GridIntegrationPanel';
import { PredictivePanel } from './PredictivePanel';

export function ComprehensiveDashboard() {
  const [activeTab, setActiveTab] = useState('overview');

  return (
    <div className="flex flex-col w-full h-screen bg-background">
      {/* Main Content Area */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left Panel - Controls */}
        <div className="hidden lg:block w-80 border-r border-border/50">
          <ControlPanel />
        </div>

        {/* Center - Main Content */}
        <div className="flex-1 flex flex-col overflow-hidden">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col">
            {/* Tab Navigation */}
            <div className="border-b border-border/50 p-4">
              <TabsList className="grid w-full grid-cols-6">
                <TabsTrigger value="overview" className="text-xs">
                  Overview
                </TabsTrigger>
                <TabsTrigger value="environmental" className="text-xs">
                  Environmental
                </TabsTrigger>
                <TabsTrigger value="economic" className="text-xs">
                  Economic
                </TabsTrigger>
                <TabsTrigger value="health" className="text-xs">
                  Health
                </TabsTrigger>
                <TabsTrigger value="grid" className="text-xs">
                  Grid
                </TabsTrigger>
                <TabsTrigger value="predictive" className="text-xs">
                  Predictive
                </TabsTrigger>
              </TabsList>
            </div>

            {/* Tab Content */}
            <div className="flex-1 overflow-hidden">
              <TabsContent value="overview" className="h-full m-0">
                <div className="flex h-full">
                  <div className="flex-1">
                    <PlantViewer />
                  </div>
                  <div className="hidden lg:block w-80 border-l border-border/50">
                    <MetricsPanel />
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="environmental" className="h-full m-0">
                <div className="h-full overflow-auto p-4">
                  <div className="max-w-2xl mx-auto">
                    <EnvironmentalPanel />
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="economic" className="h-full m-0">
                <div className="h-full overflow-auto p-4">
                  <div className="max-w-2xl mx-auto">
                    <EconomicPanel />
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="health" className="h-full m-0">
                <div className="h-full overflow-auto p-4">
                  <div className="max-w-2xl mx-auto">
                    <OperationalHealthPanel />
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="grid" className="h-full m-0">
                <div className="h-full overflow-auto p-4">
                  <div className="max-w-2xl mx-auto">
                    <GridIntegrationPanel />
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="predictive" className="h-full m-0">
                <div className="h-full overflow-auto p-4">
                  <div className="max-w-2xl mx-auto">
                    <PredictivePanel />
                  </div>
                </div>
              </TabsContent>
            </div>
          </Tabs>
        </div>
      </div>

      {/* Bottom Panel - Charts (always visible) */}
      <div className="border-t border-border/50 h-64">
        <ChartsPanel />
      </div>
    </div>
  );
}

/**
 * Enhanced Dashboard with Status Overview
 * Shows key metrics from all panels at a glance
 */
export function DashboardOverview() {
  return (
    <div className="space-y-4 p-4">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Quick Status Cards */}
        <Card className="border-border/50 bg-card/40">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Plant Status</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-400">Operational</div>
            <div className="text-sm text-muted-foreground">95% Availability</div>
          </CardContent>
        </Card>

        <Card className="border-border/50 bg-card/40">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Efficiency</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-cyan-400">38.2%</div>
            <div className="text-sm text-muted-foreground">+2.1% vs baseline</div>
          </CardContent>
        </Card>

        <Card className="border-border/50 bg-card/40">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Profit</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-400">$1,247/hr</div>
            <div className="text-sm text-muted-foreground">12.5% margin</div>
          </CardContent>
        </Card>

        <Card className="border-border/50 bg-card/40">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Emissions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-400">0.382</div>
            <div className="text-sm text-muted-foreground">kg CO2/MWh</div>
          </CardContent>
        </Card>
      </div>

      {/* Alert Summary */}
      <Card className="border-border/50 bg-card/40">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">Active Alerts</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-2">
            <Badge className="bg-yellow-500">Maintenance Due (500h)</Badge>
            <Badge className="bg-blue-500">Grid Frequency Deviation</Badge>
            <Badge className="bg-green-500">All Systems Normal</Badge>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
