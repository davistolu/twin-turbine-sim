/**
 * Components index file
 * Centralized exports for all UI components
 */

export { Dashboard } from './Dashboard';
export { ComprehensiveDashboard, DashboardOverview } from './ComprehensiveDashboard';
export { ControlPanel } from './ControlPanel';
export { PlantViewer } from './PlantViewer';
export { MetricsPanel } from './MetricsPanel';
export { ChartsPanel } from './ChartsPanel';

// New Digital Twin Components
export { EnvironmentalPanel } from './EnvironmentalPanel';
export { EconomicPanel } from './EconomicPanel';
export { OperationalHealthPanel } from './OperationalHealthPanel';
export { GridIntegrationPanel } from './GridIntegrationPanel';
export { PredictivePanel } from './PredictivePanel';

// Performance Analysis Components
export { PerformanceDashboard } from './PerformanceDashboard';
export { PerformanceDashboardTest } from './PerformanceDashboardTest';

// Runtime Display Components
export { RuntimeDisplay, RuntimeCard, CompactRuntime } from './RuntimeDisplay';

// UI Components (shadcn/ui re-exports for convenience)
export { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
export { Badge } from '@/components/ui/badge';
export { Progress } from '@/components/ui/progress';
export { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
