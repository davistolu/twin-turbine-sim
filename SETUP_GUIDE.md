# Setup & Deployment Guide

## Quick Start

### 1. Install Dependencies

The project uses **pnpm** as the package manager. Dependencies are auto-detected, but ensure they're installed:

```bash
pnpm install
```

Key packages added:
- `zustand@^4.4.0` - State management
- `framer-motion@^11.0.0` - Animations
- `three@^r128` - 3D graphics
- `@react-three/fiber@^8.13.0` - React for Three.js
- `@react-three/drei@^9.88.0` - Three.js helpers

### 2. Run Development Server

```bash
pnpm dev
```

The app will be available at `http://localhost:3000`

The preview will automatically detect the dev server and display the application with hot module replacement (HMR).

### 3. Build for Production

```bash
pnpm build
pnpm start
```

## Architecture Overview

### Simulation Engine (Pure JavaScript/TypeScript)

**Location**: `/src/simulation/`

The simulation engine is **completely independent** from React and can run:
- In the main thread
- In Web Workers
- In Node.js for testing
- In any JavaScript environment

**Core function**: `simulatePlant(parameters) → SimulationResults`

This is the "brain" of the application—all physics calculations happen here.

### State Management (Zustand)

**Location**: `/src/store/plantStore.ts`

Centralized global state store managing:
- Current parameters
- Simulation results
- History (for charts)
- Optimization progress
- Baseline data

**Key pattern**: Use selectors to subscribe to specific state slices for optimal performance.

### UI Components (React)

**Location**: `/src/components/` and `/src/modules/`

Organized by feature:
- **Dashboard.tsx**: Main layout coordinator
- **ControlPanel.tsx**: Parameter sliders and scenario selection
- **MetricsPanel.tsx**: KPI cards and comparison
- **PlantViewer.tsx**: 3D visualization container
- **ChartsPanel.tsx**: Real-time analytics
- **OptimizationPanel.tsx**: GA control

### 3D Visualization (React Three Fiber)

**Location**: `/src/modules/Plant3D/`

Using React Three Fiber for WebGL rendering:
- **PlantScene.tsx**: Main Canvas and scene setup
- **Boiler.tsx**, **Turbine.tsx**, **Pump.tsx**, etc.: Individual plant components

Each component:
- Reads current simulation state via hooks
- Updates geometry/material based on state
- Animates based on `useFrame()` callbacks
- Supports dynamic color/transformation based on parameters

### Optimization (Web Worker + GA)

**Location**: `/src/simulation/optimization/`

- **genetic.ts**: Pure GA implementation (no dependencies)
- **worker.ts**: Web Worker entry point

The GA:
1. Runs in a separate thread (non-blocking)
2. Executes 75 generations of 40-individual populations
3. Mutates/crosses over parameter vectors
4. Evaluates fitness using the simulation engine
5. Returns best individual when done

**Design**: Web Worker can run the exact same GA code as the main thread—it's pure functional code.

## Key Design Decisions

### 1. No Backend Required

Everything runs in the browser:
- ✅ Simulation engine
- ✅ Optimization algorithm
- ✅ State management
- ✅ 3D rendering
- ✅ Charts and analytics

**Advantage**: No API latency, works offline, instant feedback, zero server costs.

### 2. Modular Simulation

The simulation is broken into 5 independent models that can be:
- Combined (full plant simulation)
- Tested individually
- Replaced (swap models without affecting others)
- Reused (in Web Worker, Node.js tests, etc.)

### 3. Zustand over Redux

Chosen for:
- **Simplicity**: Much less boilerplate than Redux
- **Bundle size**: ~1KB vs Redux ~10KB
- **Direct API**: Can call actions directly, no dispatch/selectors required (though selectors are recommended)
- **TypeScript**: First-class support

### 4. React Three Fiber instead of raw Three.js

Chosen for:
- **React integration**: Components, hooks, state-driven rendering
- **Declarative**: Describe scene as JSX instead of imperative Three.js calls
- **Performance**: Automatic optimization, proper cleanup
- **Community**: Rich ecosystem (drei, suspense, etc.)

### 5. Tailwind CSS + shadcn/ui

Chosen for:
- **Consistency**: Pre-built, well-tested components
- **Customization**: Full control via Tailwind utilities
- **Dark theme**: Built-in dark mode support
- **Accessibility**: WCAG compliant components

## Testing the Application

### Manual Testing Checklist

- [ ] App loads without errors
- [ ] Default scenario displays (Normal Operation)
- [ ] Adjusting sliders updates simulation in real-time
- [ ] 3D plant rotates and components animate
- [ ] Metrics panel shows KPI values
- [ ] Charts populate with history (after adjusting parameters)
- [ ] Capturing baseline allows comparison
- [ ] Switching scenarios loads presets
- [ ] Optimization runs and shows progress
- [ ] Optimized parameters load after completion
- [ ] Charts display correctly with smooth animations

### Browser DevTools Tips

1. **Console**: Check for any errors (should be none)
2. **Network**: No API calls should occur (all client-side)
3. **Performance**: 3D rendering should maintain 60fps (check GPU activity)
4. **Storage**: Check Zustand store (no localStorage needed)

## Deployment

### Vercel (Recommended)

```bash
# Connect GitHub repo in Vercel dashboard
# Auto-deploys on push to main
```

### Self-Hosted

```bash
# Build static export
pnpm build

# Deploy .next folder to any static host
# Or run 'pnpm start' for Node.js server
```

### Docker

```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package.json pnpm-lock.yaml ./
RUN pnpm install
COPY . .
RUN pnpm build
CMD ["pnpm", "start"]
```

## Performance Tuning

### Simulation Performance

The simulation engine is intentionally simple to maximize browser performance:

- **Target**: Run 1000s of simulations/second
- **Actual**: ~1-3ms per simulation on modern hardware
- **Web Worker**: Enables parallel GA without UI blocking

Test via:
```typescript
import { benchmarkSimulation } from '@/simulation/simulationEngine';
const stats = benchmarkSimulation(1000);
console.log(`Avg: ${stats.avg.toFixed(3)}ms`);
```

### 3D Rendering Performance

The Three.js scene is optimized for:
- **DPR**: Uses `[1, 2]` for Retina support
- **Antialiasing**: Enabled for smooth edges
- **Lighting**: Minimal lights (2 point + 1 ambient)
- **Geometry**: Mostly primitive geometries (box, cylinder, sphere)
- **Materials**: Standard material with metalness/roughness

Maintain 60fps by:
- Limiting geometry complexity
- Using instanced rendering if adding many objects
- Frustum culling (built into Three.js)

### React Optimization

Using Zustand selectors:
```typescript
// BAD: Re-renders on any state change
const all = usePlantStore();

// GOOD: Only re-renders when specific value changes
const efficiency = usePlantStore(state => state.simulationResults?.efficiency);
```

## Troubleshooting

### Issue: White/black screen in 3D viewer

**Solution**: Check browser console for WebGL errors. Ensure GPU drivers are updated.

### Issue: Optimization doesn't complete

**Solution**: Check browser console for Web Worker errors. Some browsers restrict Worker creation from file:// URLs.

### Issue: Charts show no data

**Solution**: Ensure you've adjusted parameters to generate history. Charts need at least 2 data points.

### Issue: Performance degradation over time

**Solution**: History array grows to 100 items. Older items are automatically trimmed. If still slow, check browser memory (DevTools → Memory tab).

## File Structure Reference

```
src/
├── app/
│   ├── page.tsx               # Entry point
│   ├── layout.tsx             # Root layout
│   └── globals.css            # Global styles + theme
│
├── components/                # React components
│   ├── Dashboard.tsx
│   ├── ControlPanel.tsx
│   ├── MetricsPanel.tsx
│   ├── PlantViewer.tsx
│   ├── ChartsPanel.tsx
│   └── OptimizationPanel.tsx
│
├── modules/                   # Feature modules
│   ├── Controls/
│   │   ├── SliderControl.tsx
│   │   └── ParameterGroup.tsx
│   └── Plant3D/
│       ├── PlantScene.tsx
│       ├── Boiler.tsx
│       ├── Turbine.tsx
│       ├── Pump.tsx
│       ├── Pipes.tsx
│       ├── Valves.tsx
│       └── CoolingUnit.tsx
│
├── simulation/                # Pure simulation logic
│   ├── models/
│   │   ├── boilerModel.ts
│   │   ├── turbineModel.ts
│   │   ├── pumpModel.ts
│   │   ├── efficiencyModel.ts
│   │   └── heatRateModel.ts
│   ├── optimization/
│   │   ├── genetic.ts
│   │   └── worker.ts
│   ├── simulationEngine.ts
│   ├── scenarios.ts
│   ├── types.ts
│   └── utils.ts
│
├── store/                     # State management
│   └── plantStore.ts
│
├── hooks/                     # Custom hooks
│   ├── useSimulation.ts
│   ├── useOptimization.ts
│   └── useChartData.ts
│
└── utils/                     # Utilities
    └── constants.ts
```

## Next Steps

1. **Run locally**: `pnpm dev`
2. **Explore the UI**: Try different scenarios and optimization objectives
3. **Examine the code**: Start with `/src/simulation/simulationEngine.ts`
4. **Extend**: Add new components, models, or optimization objectives
5. **Deploy**: Push to GitHub and auto-deploy via Vercel

---

**Questions or issues?** Check the DIGITAL_TWIN_README.md for detailed documentation.
