import React, { Suspense, useState, useEffect } from 'react';
import HologramOrb from './HologramOrb';
import LoadingOrb from './LoadingOrb';

// Lazy load react-spline to prevent initial bundle bloat and page block
const SplineReact = React.lazy(() => import('@splinetool/react-spline'));

// Class Error Boundary to catch any heavy 3D/WebGL rendering exceptions gracefully
class SplineErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    console.error("Spline Rendering Exception caught:", error, errorInfo);
    if (this.props.onError) {
      this.props.onError();
    }
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

export default function SplineComponent({
  scene = 'https://prod.spline.design/kZDDjO5HuC9GJUM2/scene.splinecode',
  className = '',
  fallbackToOrb = true,
}) {
  const [isMobile, setIsMobile] = useState(() => typeof window !== 'undefined' && window.innerWidth < 1024);
  const [nearViewport, setNearViewport] = useState(false);
  const wrapRef = React.useRef(null);
  const [hasError, setHasError] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const checkScreen = () => {
      // Disable heavy 3D rendering on small screens (mobile) for supreme fluid performance
      setIsMobile(window.innerWidth < 1024);
    };

    checkScreen();
    window.addEventListener('resize', checkScreen);
    return () => window.removeEventListener('resize', checkScreen);
  }, []);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el || isMobile) return;
    const io = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) { setNearViewport(true); io.disconnect(); } },
      { rootMargin: '400px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [isMobile]);

  const handleLoad = () => {
    setIsLoading(false);
  };

  const handleError = () => {
    setHasError(true);
    setIsLoading(false);
  };

  // If on mobile or Spline failed to load/render, fall back to our lightweight, premium CSS HologramOrb
  if (isMobile || (hasError && fallbackToOrb)) {
    return (
      <div className={`flex items-center justify-center w-full h-full ${className}`}>
        <HologramOrb className="h-64 w-64 opacity-80 md:h-96 md:w-96" />
      </div>
    );
  }

  return (
    <div ref={wrapRef} className={`relative w-full h-full min-h-[300px] overflow-hidden ${className}`}>
      {/* Loading Overlay */}
      {isLoading && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-transparent">
          <LoadingOrb text="Initializing Neural Scene..." />
        </div>
      )}

      {/* Cyber Hologram Ambient Overlays */}
      <div className="absolute inset-0 pointer-events-none z-10">
        {/* Holographic grid scanline */}
        <div className="absolute inset-0 bg-[linear-gradient(transparent_50%,rgba(124,58,237,0.05)_50%)] bg-[length:100%_4px]" />
        
        {/* Glowing holographic pulse */}
        <div className="absolute inset-0 bg-radial-gradient from-transparent via-neon-purple/5 to-black/30 mix-blend-overlay" />
      </div>

      {/* Wrapping the 3D scene in an Error Boundary and Suspense to prevent blank screen crashes */}
      <SplineErrorBoundary
        fallback={
          <div className="flex items-center justify-center w-full h-full">
            <HologramOrb className="h-64 w-64 opacity-80 md:h-96 md:w-96" />
          </div>
        }
        onError={handleError}
      >
        <Suspense fallback={<div className="flex items-center justify-center w-full h-full"><LoadingOrb text="Activating Hologram..." /></div>}>
          {nearViewport ? <SplineReact
            scene={scene}
            onLoad={handleLoad}
            onError={handleError}
            className="w-full h-full object-cover"
          /> : <div className="flex items-center justify-center w-full h-full"><HologramOrb className="h-64 w-64 opacity-80 md:h-96 md:w-96" /></div>}
        </Suspense>
      </SplineErrorBoundary>
    </div>
  );
}
