'use client';

import { IntegratedPlantScene } from '@/lib/Plant3D/IntegratedPlantScene';
import { DigitalTwinPanel } from '@/components/DigitalTwinPanel';
import { RealTimeVisualization } from '@/components/RealTimeVisualization';
import { PlantControl } from '@/components/PlantControl';

export default function Home() {
  return (
    <div className="min-h-screen bg-background">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 p-6">
        {/* 3D Visualization - takes 2/3 of the space */}
        <div className="lg:col-span-2">
          {/* Plant Control - Master control for the entire plant */}
          <div className="mb-6">
            <PlantControl />
          </div>
          
          <div className="h-[600px] rounded-lg overflow-hidden border">
            <IntegratedPlantScene />
          </div>
          
          {/* Real-time Data Visualization */}
          <div className="mt-6">
            <RealTimeVisualization />
          </div>
        </div>
        
        {/* Control Panel - takes 1/3 of the space */}
        <div className="lg:col-span-1">
          <DigitalTwinPanel />
        </div>
      </div>
    </div>
  );
}
