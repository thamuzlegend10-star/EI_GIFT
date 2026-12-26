import { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { IslandEngine } from '../island/IslandEngine';

export function IslandBackdrop() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new IslandEngine(canvas, {
      ambient: true,
      time: 'dusk',
      season: 'spring',
      weather: 'clear',
    });
    return () => engine.destroy();
  }, []);

  return (
    <motion.div
      aria-hidden="true"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden bg-[#19314A]"
    >
      <canvas
        ref={canvasRef}
        className="w-full h-full block"
        style={{ imageRendering: 'pixelated' }}
      />
      {/* Warm twilight scrim so foreground cards and serif text stay crisp */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#120D0A]/36 via-[#120D0A]/48 to-[#120D0A]/72" />
    </motion.div>
  );
}
