'use client';

/**
 * Center viewer area - 3D plant visualization
 */

import dynamic from 'next/dynamic';

const PlantScene = dynamic(
  () =>
    import('@/lib/Plant3D/IntegratedPlantScene').then((mod) => ({
      default: mod.IntegratedPlantScene,
    })),
  {
    ssr: false,
    loading: () => <LoadingPlaceholder />,
  }
);

function LoadingPlaceholder() {
  return (
    <div className="h-full w-full flex items-center justify-center bg-gradient-to-b from-slate-900 to-slate-950 border-l border-r border-border/50 overflow-hidden">
      <div className="text-center">
        <div className="text-4xl mb-4">🏭</div>
        <p className="text-foreground">Loading 3D Plant...</p>
      </div>
    </div>
  );
}

export function PlantViewer() {
  return (
    <div className="relative flex-1 min-h-0 h-full w-full overflow-hidden bg-background border-l border-r border-border/50">
      <div className="absolute inset-0">
        <PlantScene />
      </div>
    </div>
  );
}