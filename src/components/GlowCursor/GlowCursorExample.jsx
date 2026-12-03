import React from 'react';
import GlowCursor from './GlowCursor';

export function GlowCursorDemo() {
  return (
    <div style={{ position: 'relative', width: '100%', height: '500px', background: '#050610' }}>
      <GlowCursor
        color="#67E8F9"
        secondaryColor="#A78BFA"
        trailLength={36}
        trailWidth={5.5}
        trailTaper={0.8}
        followSpeed={0.16}
        glowIntensity={0.85}
        glowSpread={0.75}
        hotspot={0.3}
        brightness={0.95}
        opacity={0.85}
        pulseSpeed={0.9}
        noiseStrength={0.025}
        idleFade
        idleTimeout={700}
        fadeDuration={900}
        blendMode="screen"
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: '#ffffff', fontFamily: 'sans-serif' }}>
          <h2>Interactive Glow Cursor Demo</h2>
        </div>
      </GlowCursor>
    </div>
  );
}

export default GlowCursorDemo;
