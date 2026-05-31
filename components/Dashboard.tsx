'use client';

/**
 * Main dashboard layout
 * Coordinates all subcomponents with proper layout
 */

import React from 'react';
import { ControlPanel } from './ControlPanel';
import { PlantViewer } from './PlantViewer';
import { MetricsPanel } from './MetricsPanel';
import { ChartsPanel } from './ChartsPanel';

export function Dashboard() {
  return (
    <div className="flex flex-col w-full h-screen bg-background">
      {/* Main Content Area - 3 column layout */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left Panel - Controls */}
        <div className="hidden lg:block">
          <ControlPanel />
        </div>

        {/* Center - Plant Viewer */}
        <PlantViewer />

        {/* Right Panel - Metrics */}
        <div className="hidden lg:block">
          <MetricsPanel />
        </div>
      </div>

      {/* Bottom Panel - Charts */}
      <ChartsPanel />
    </div>
  );
}
