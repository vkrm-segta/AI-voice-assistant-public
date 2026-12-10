'use client';

import React, { useEffect, useRef } from 'react';
import { VoiceConnectionState } from '../types';

interface AudioVisualizerProps {
  state: VoiceConnectionState;
}

export default function AudioVisualizer({ state }: AudioVisualizerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let phase = 0;

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const isActive = state === 'speaking' || state === 'listening' || state === 'thinking';
      const color1 = state === 'speaking' ? '#6366f1' : '#06b6d4';
      const color2 = state === 'speaking' ? '#a855f7' : '#3b82f6';
      const amplitude = isActive ? (state === 'speaking' ? 32 : 20) : 5;
      const speed = isActive ? 0.08 : 0.025;

      phase += speed;

      // Draw dual animated sine waves
      for (let i = 0; i < 2; i++) {
        ctx.beginPath();
        ctx.lineWidth = i === 0 ? 3 : 2;
        ctx.strokeStyle = i === 0 ? color1 : color2;

        const width = canvas.width;
        const height = canvas.height;
        const midY = height / 2;

        for (let x = 0; x < width; x++) {
          const mult = Math.sin((x / width) * Math.PI); // Taper at edges
          const y = midY + Math.sin(x * 0.015 + phase + (i * Math.PI / 2)) * amplitude * mult;
          if (x === 0) {
            ctx.moveTo(x, y);
          } else {
            ctx.lineTo(x, y);
          }
        }
        ctx.stroke();
      }

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [state]);

  return (
    <div className="visualizer-container">
      <canvas ref={canvasRef} width={600} height={180} className="waveform-canvas" />
    </div>
  );
}
