import React, { useEffect, useRef } from 'react';

/**
 * WinterMountainsCanvas
 * Immersive Winter 2K27 atmospheric backdrop featuring:
 * - Cold midnight winter twilight sky with subtle aurora borealis gradient
 * - Twinkling celestial winter starfield
 * - Majestic multi-layered snow-capped mountain ranges (SVG vector silhouette)
 * - Soft mountain valley frost mist
 * - Lightweight 60fps canvas snowfall with depth of field
 */
export default function CyberLaserCanvas() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    let animationFrameId;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };

    window.addEventListener('resize', handleResize);

    // Generate snowflake particles
    const particleCount = Math.min(85, Math.floor(window.innerWidth / 16));
    const flakes = [];

    for (let i = 0; i < particleCount; i++) {
      flakes.push({
        x: Math.random() * width,
        y: Math.random() * height,
        r: Math.random() * 2.4 + 0.6, // flake radius
        d: Math.random() * particleCount, // density/phase
        speedY: Math.random() * 0.9 + 0.4,
        speedX: Math.random() * 0.5 - 0.25,
        opacity: Math.random() * 0.65 + 0.25,
        swing: Math.random() * 2 + 1,
        swingSpeed: Math.random() * 0.015 + 0.005
      });
    }

    // Generate stars for winter night sky
    const starCount = 65;
    const stars = [];
    for (let i = 0; i < starCount; i++) {
      stars.push({
        x: Math.random() * width,
        y: Math.random() * (height * 0.55), // Top half of sky
        r: Math.random() * 1.2 + 0.3,
        alpha: Math.random() * 0.7 + 0.2,
        twinkleSpeed: Math.random() * 0.02 + 0.008
      });
    }

    let angle = 0;

    const render = () => {
      ctx.clearRect(0, 0, width, height);

      // 1. Draw twinkling winter stars
      angle += 0.01;
      for (let i = 0; i < stars.length; i++) {
        const star = stars[i];
        const currentAlpha = Math.max(0.1, star.alpha + Math.sin(angle * 2 + i) * 0.25);
        ctx.fillStyle = `rgba(224, 242, 254, ${currentAlpha})`;
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 2. Draw falling snowflakes
      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];

        // Draw flake
        ctx.fillStyle = `rgba(240, 249, 255, ${f.opacity})`;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();

        // Update position with gentle sway
        f.y += f.speedY;
        f.x += Math.sin(angle * f.swingSpeed + f.d) * f.swing * 0.5 + f.speedX;

        // Wrap around screen boundaries
        if (f.y > height + 5) {
          f.y = -5;
          f.x = Math.random() * width;
        }
        if (f.x > width + 5) {
          f.x = -5;
        } else if (f.x < -5) {
          f.x = width + 5;
        }
      }

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return (
    <div 
      id="winter-backdrop" 
      aria-hidden="true" 
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100vw',
        height: '100vh',
        background: 'linear-gradient(180deg, #060913 0%, #0a1122 38%, #0d172e 70%, #090e1a 100%)',
        pointerEvents: 'none',
        zIndex: 0,
        overflow: 'hidden'
      }} 
    >
      {/* Aurora Borealis & Cold Crimson Nebula Glow */}
      <div 
        style={{
          position: 'absolute',
          top: '-10%',
          left: '50%',
          transform: 'translateX(-50%)',
          width: '120vw',
          maxWidth: '1600px',
          height: '65vh',
          background: 'radial-gradient(ellipse at 50% 15%, rgba(56, 189, 248, 0.16) 0%, rgba(14, 165, 233, 0.08) 35%, rgba(225, 29, 72, 0.08) 60%, transparent 80%)',
          filter: 'blur(60px)',
          pointerEvents: 'none'
        }}
      />

      {/* Secondary Soft Cyan Glacial Rim Light */}
      <div 
        style={{
          position: 'absolute',
          top: '25%',
          right: '-8%',
          width: '55vw',
          maxWidth: '700px',
          height: '45vh',
          background: 'radial-gradient(circle, rgba(96, 165, 250, 0.1) 0%, rgba(13, 23, 46, 0) 70%)',
          filter: 'blur(70px)',
          pointerEvents: 'none'
        }}
      />

      {/* Canvas for dynamic twinkling stars & snowfall */}
      <canvas
        ref={canvasRef}
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          pointerEvents: 'none',
          zIndex: 1
        }}
      />

      {/* Layered Majestic Winter Mountain Ranges */}
      <div 
        style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          width: '100%',
          height: '52vh',
          minHeight: '380px',
          maxHeight: '620px',
          pointerEvents: 'none',
          zIndex: 2
        }}
      >
        <svg 
          viewBox="0 0 1440 450" 
          preserveAspectRatio="none"
          style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            width: '100%',
            height: '100%'
          }}
        >
          <defs>
            {/* Mountain Layer 1 Gradients (Far Peaks) */}
            <linearGradient id="farMountainGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#223250" />
              <stop offset="40%" stopColor="#172338" />
              <stop offset="100%" stopColor="#0c1322" />
            </linearGradient>

            <linearGradient id="snowCapFar" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#e0f2fe" stopOpacity="0.85" />
              <stop offset="100%" stopColor="#7dd3fc" stopOpacity="0.25" />
            </linearGradient>

            {/* Mountain Layer 2 Gradients (Mid Alpine Range) */}
            <linearGradient id="midMountainGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#142036" />
              <stop offset="45%" stopColor="#0e1728" />
              <stop offset="100%" stopColor="#080e1c" />
            </linearGradient>

            <linearGradient id="snowCapMid" x1="0%" y1="0%" x2="70%" y2="100%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.92" />
              <stop offset="60%" stopColor="#bae6fd" stopOpacity="0.6" />
              <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.1" />
            </linearGradient>

            {/* Mountain Layer 3 Gradients (Foreground Misty Ridges & Pines) */}
            <linearGradient id="foreRidgeGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#0c1424" />
              <stop offset="60%" stopColor="#070b14" />
              <stop offset="100%" stopColor="#05080f" />
            </linearGradient>

            {/* Valley Frost Mist Gradient */}
            <linearGradient id="valleyMistGrad" x1="0%" y1="100%" x2="0%" y2="0%">
              <stop offset="0%" stopColor="#060913" stopOpacity="0.98" />
              <stop offset="35%" stopColor="#0b1325" stopOpacity="0.82" />
              <stop offset="70%" stopColor="#172848" stopOpacity="0.25" />
              <stop offset="100%" stopColor="#1e3a5f" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* LAYER 1: Far Distant Jagged Snowy Summits */}
          <path 
            d="M0,260 L90,210 L190,245 L290,175 L420,250 L530,155 L650,225 L780,135 L910,210 L1030,165 L1160,230 L1280,180 L1370,225 L1440,195 L1440,450 L0,450 Z" 
            fill="url(#farMountainGrad)"
            opacity="0.75"
          />
          {/* Layer 1 Snowcaps */}
          <polygon points="290,175 260,205 285,200 310,212 320,198" fill="url(#snowCapFar)" />
          <polygon points="530,155 495,190 525,183 550,195 565,180" fill="url(#snowCapFar)" />
          <polygon points="780,135 745,170 775,162 805,174 815,160" fill="url(#snowCapFar)" />
          <polygon points="1030,165 1000,195 1025,188 1055,202 1065,185" fill="url(#snowCapFar)" />
          <polygon points="1280,180 1250,210 1275,204 1300,215 1310,200" fill="url(#snowCapFar)" />

          {/* LAYER 2: Midground Alpine Mountains with Crisp Snow Valleys */}
          <path 
            d="M0,320 L120,235 L240,285 L360,205 L480,270 L610,180 L720,260 L850,190 L970,275 L1100,215 L1220,280 L1340,220 L1440,260 L1440,450 L0,450 Z" 
            fill="url(#midMountainGrad)"
            opacity="0.92"
          />
          {/* Layer 2 Snowcaps & Shaded Crevasses */}
          <polygon points="120,235 90,265 115,258 135,272 150,255" fill="url(#snowCapMid)" />
          <polygon points="360,205 320,245 350,235 375,250 400,230" fill="url(#snowCapMid)" />
          <polygon points="610,180 565,225 600,215 625,232 650,210" fill="url(#snowCapMid)" />
          <polygon points="850,190 805,235 840,225 870,242 895,220" fill="url(#snowCapMid)" />
          <polygon points="1100,215 1060,252 1090,242 1120,260 1140,240" fill="url(#snowCapMid)" />
          <polygon points="1340,220 1305,255 1330,246 1355,262 1375,245" fill="url(#snowCapMid)" />

          {/* LAYER 3: Dark Foreground Alpine Ridges with Pine Silhouettes */}
          <path 
            d="M0,370 Q80,330 160,355 T340,330 T520,360 T700,325 T890,365 T1070,320 T1260,355 T1440,340 L1440,450 L0,450 Z" 
            fill="url(#foreRidgeGrad)"
          />

          {/* Valley Frost Fog & Ambient Ground Mist */}
          <rect x="0" y="240" width="1440" height="210" fill="url(#valleyMistGrad)" />
        </svg>
      </div>

      {/* Subtle Icy Architectural Grid Texture */}
      <div 
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          backgroundImage: 'radial-gradient(rgba(186, 230, 253, 0.06) 1px, transparent 1px)',
          backgroundSize: '40px 40px',
          opacity: 0.65,
          maskImage: 'linear-gradient(to bottom, black 25%, transparent 85%)',
          WebkitMaskImage: 'linear-gradient(to bottom, black 25%, transparent 85%)',
          pointerEvents: 'none',
          zIndex: 2
        }}
      />
    </div>
  );
}
