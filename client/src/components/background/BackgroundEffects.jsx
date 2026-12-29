import GradientBlobs from './GradientBlobs';
import CyberGrid from './CyberGrid';
import Starfield3D from './Starfield3D';
import { usePerformanceMode } from '../performance/PerformanceProvider';

export default function BackgroundEffects() {
  const { mode } = usePerformanceMode();

  return (
    <div className="fixed inset-0 z-[-50] bg-[#05070D] overflow-hidden pointer-events-none">
      {mode === 'high' && <Starfield3D density={70} />}
      <GradientBlobs simplified={mode !== 'high'} />
      <CyberGrid />
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[#05070D]/60 to-[#05070D] z-0 pointer-events-none" />
    </div>
  );
}
