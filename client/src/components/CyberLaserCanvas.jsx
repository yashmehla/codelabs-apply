import React, { useEffect, useRef } from 'react';

/**
 * CrimsonFrostWinterBackdrop (exported as CyberLaserCanvas)
 * Single GPU-friendly ambient snowfall canvas paired with pure CSS radial gradients (no filter: blur).
 * Guards against mobile URL-bar height bounce resizing and pauses via Page Visibility API.
 */
export default function CyberLaserCanvas() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const coarseQuery = window.matchMedia('(pointer: coarse)');
    let prefersReducedMotion = motionQuery.matches;
    let isTouchDevice = coarseQuery.matches;

    let animationFrameId = null;
    let viewW = 0;
    let viewH = 0;
    let flakes = [];
    let pointer = { x: -9999, y: -9999, active: false };
    let cursorAura = null;

    const buildFlakes = (w, h) => {
      const mobile = w < 640 || isTouchDevice;
      const total = mobile ? 26 : w < 1024 ? 54 : 76;

      flakes = Array.from({ length: total }, (_, i) => {
        const isFront = i % 2 === 0;
        return {
          x: Math.random() * w,
          y: Math.random() * h,
          vx: 0,
          vy: 0,
          radius: isFront ? 1.35 + Math.random() * 1.25 : 0.8 + (i % 3) * 0.38,
          speedY: isFront ? 0.58 + Math.random() * 0.6 : 0.26 + Math.random() * 0.36,
          swayAmp: isFront ? 0.28 + Math.random() * 0.35 : 0.18 + Math.random() * 0.25,
          swayFreq: 0.008 + Math.random() * 0.01,
          phase: Math.random() * Math.PI * 2,
          alpha: isFront ? 0.42 + Math.random() * 0.3 : 0.18 + Math.random() * 0.18,
          isCrimsonTint: i % 19 === 0,
          isFront
        };
      });
    };

    const syncSize = (force = false) => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const dpr = vw < 768 || isTouchDevice ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);

      const widthChanged = Math.abs(vw - viewW) > 2;
      const heightJumped = Math.abs(vh - viewH) > 150;
      if (!force && viewW > 0 && !widthChanged && !heightJumped) {
        return;
      }

      viewW = vw;
      viewH = vh;
      canvas.width = Math.round(vw * dpr);
      canvas.height = Math.round(vh * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      buildFlakes(vw, vh);
    };

    let tick = 0;
    const renderFrame = () => {
      if (document.hidden) {
        animationFrameId = null;
        return;
      }

      tick += 1;
      ctx.clearRect(0, 0, viewW, viewH);

      if (!isTouchDevice && pointer.active && !prefersReducedMotion) {
        if (!cursorAura) {
          cursorAura = ctx.createRadialGradient(0, 0, 0, 0, 0, 155);
          cursorAura.addColorStop(0, 'rgba(188, 54, 62, 0.055)');
          cursorAura.addColorStop(0.45, 'rgba(186, 230, 253, 0.03)');
          cursorAura.addColorStop(1, 'rgba(10, 13, 19, 0)');
        }
        ctx.save();
        ctx.translate(pointer.x, pointer.y);
        ctx.fillStyle = cursorAura;
        ctx.fillRect(-155, -155, 310, 310);
        ctx.restore();
      }

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        if (!prefersReducedMotion) {
          if (!isTouchDevice && pointer.active && f.isFront) {
            const dx = f.x - pointer.x;
            const dy = f.y - pointer.y;
            const distSq = dx * dx + dy * dy;
            if (distSq < 8100 && distSq > 1) {
              const dist = Math.sqrt(distSq);
              const force = (1 - dist / 90) * 0.48;
              f.vx += (dx / dist) * force;
              f.vy += (dy / dist) * force * 0.35;
            }
          }

          f.vx *= 0.94;
          f.vy *= 0.94;
          f.y += f.speedY + f.vy;
          f.x += Math.sin(tick * f.swayFreq + f.phase) * f.swayAmp + 0.14 + f.vx;

          if (f.y > viewH + 8) {
            f.y = -8;
            f.x = Math.random() * viewW;
            f.vx = 0;
            f.vy = 0;
          }
          if (f.x > viewW + 8) f.x = -8;
          if (f.x < -8) f.x = viewW + 8;
        }

        ctx.beginPath();
        ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
        ctx.fillStyle = f.isCrimsonTint
          ? `rgba(244, 178, 182, ${f.alpha})`
          : `rgba(235, 244, 255, ${f.alpha})`;
        ctx.fill();
      }

      if (!prefersReducedMotion) {
        animationFrameId = window.requestAnimationFrame(renderFrame);
      } else {
        animationFrameId = null;
      }
    };

    const startLoop = () => {
      if (!animationFrameId && !document.hidden) {
        animationFrameId = window.requestAnimationFrame(renderFrame);
      }
    };

    const handleVisibility = () => {
      if (document.hidden && animationFrameId) {
        window.cancelAnimationFrame(animationFrameId);
        animationFrameId = null;
      } else if (!document.hidden) {
        startLoop();
      }
    };

    const handlePointerMove = (e) => {
      if (isTouchDevice) return;
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
    };

    const handlePointerLeave = () => {
      pointer.active = false;
    };

    const handleResize = () => syncSize(false);

    const handleMotionChange = (e) => {
      prefersReducedMotion = e.matches;
      if (prefersReducedMotion && animationFrameId) {
        window.cancelAnimationFrame(animationFrameId);
        animationFrameId = null;
        renderFrame();
      } else if (!prefersReducedMotion) {
        startLoop();
      }
    };

    const handleCoarseChange = (e) => {
      isTouchDevice = e.matches;
      syncSize(true);
    };

    syncSize(true);
    startLoop();

    window.addEventListener('resize', handleResize, { passive: true });
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerleave', handlePointerLeave);
    document.addEventListener('visibilitychange', handleVisibility);
    if (motionQuery.addEventListener) motionQuery.addEventListener('change', handleMotionChange);
    if (coarseQuery.addEventListener) coarseQuery.addEventListener('change', handleCoarseChange);

    return () => {
      if (animationFrameId) window.cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerleave', handlePointerLeave);
      document.removeEventListener('visibilitychange', handleVisibility);
      if (motionQuery.removeEventListener) motionQuery.removeEventListener('change', handleMotionChange);
      if (coarseQuery.removeEventListener) coarseQuery.removeEventListener('change', handleCoarseChange);
    };
  }, []);

  return (
    <div
      id="hypnotic-canvas"
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        width: '100%',
        height: '100lvh',
        background:
          'radial-gradient(ellipse 90% 55% at 50% -5%, rgba(188, 54, 62, 0.13) 0%, rgba(186, 230, 253, 0.05) 38%, rgba(10, 13, 19, 0) 70%), radial-gradient(circle 48vw at 92% 48%, rgba(186, 230, 253, 0.05) 0%, rgba(10, 13, 19, 0) 68%), linear-gradient(180deg, #0a0d13 0%, #0d121c 58%, #070a0f 100%)',
        pointerEvents: 'none',
        zIndex: 0,
        overflow: 'hidden',
        transform: 'translateZ(0)'
      }}
    >
      <canvas
        ref={canvasRef}
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100lvh',
          pointerEvents: 'none',
          transform: 'translateZ(0)'
        }}
      />
    </div>
  );
}
