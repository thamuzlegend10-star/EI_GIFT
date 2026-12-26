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
      className="fixed inset-x-0 top-0 h-[100lvh] min-h-dvh z-0 pointer-events-none overflow-hidden bg-gradient-to-b from-[#232046] via-[#6E3E66] to-[#19314A]"
    >
      <canvas
        ref={canvasRef}
        className="w-full h-full block"
        style={{ imageRendering: 'pixelated' }}
      />
      {/* Light warm twilight scrim so animation shines vividly behind crisp text */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#120D0A]/18 via-[#120D0A]/28 to-[#120D0A]/48" />
    </motion.div>
  );
}
