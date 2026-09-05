import React from 'react';

/**
 * CalmAtmosphericBackdrop
 * Claude.com-style warm charcoal (#141413) with a very subtle, elegant
 * ambient crimson warmth behind the hero and a delicate micro-grid texture.
 * Completely calm, zero motion, zero battery drain, beautiful on mobile & desktop.
 */
export default function CyberLaserCanvas() {
  return (
    <div 
      id="hypnotic-canvas" 
      aria-hidden="true" 
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100vw',
        height: '100vh',
        background: '#141413',
        pointerEvents: 'none',
        zIndex: 0,
        overflow: 'hidden'
      }} 
    >
      {/* Primary subtle top-center ambient warmth in exact logo red (#bc363e) */}
      <div 
        style={{
          position: 'absolute',
          top: '-15%',
          left: '50%',
          transform: 'translateX(-50%)',
          width: '90vw',
          maxWidth: '1200px',
          height: '60vh',
          background: 'radial-gradient(ellipse at center, rgba(188, 54, 62, 0.11) 0%, rgba(204, 120, 92, 0.04) 40%, rgba(20, 20, 19, 0) 72%)',
          filter: 'blur(50px)',
          pointerEvents: 'none'
        }}
      />

      {/* Secondary gentle right-side ambient accent glow */}
      <div 
        style={{
          position: 'absolute',
          top: '35%',
          right: '-10%',
          width: '50vw',
          maxWidth: '650px',
          height: '50vh',
          background: 'radial-gradient(circle, rgba(188, 54, 62, 0.05) 0%, rgba(20, 20, 19, 0) 70%)',
          filter: 'blur(60px)',
          pointerEvents: 'none'
        }}
      />

      {/* Very delicate, subtle static architectural grid overlay */}
      <div 
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          backgroundImage: 'radial-gradient(rgba(255, 255, 255, 0.05) 1px, transparent 1px)',
          backgroundSize: '36px 36px',
          opacity: 0.7,
          maskImage: 'linear-gradient(to bottom, black 35%, transparent 95%)',
          WebkitMaskImage: 'linear-gradient(to bottom, black 35%, transparent 95%)',
          pointerEvents: 'none'
        }}
      />
    </div>
  );
}
