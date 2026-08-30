import React, { useEffect, useRef } from 'react';

export default function CyberLaserCanvas() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    let hBeams = [];
    let vBeams = [];
    let pulses = [];
    const mouse = { x: -1000, y: -1000, active: false };

    const resize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };

    const handleMouseMove = (e) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      mouse.active = true;
    };

    const triggerLaserSweep = (x, y) => {
      pulses.push({ x, y, size: 0, alpha: 1.0 });
    };

    const handleClick = (e) => {
      triggerLaserSweep(e.clientX, e.clientY);
    };

    const handleMouseLeave = () => {
      mouse.active = false;
      mouse.x = -1000;
      mouse.y = -1000;
    };

    window.addEventListener('resize', resize);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('click', handleClick);
    window.addEventListener('mouseleave', handleMouseLeave);

    const hCount = window.innerWidth < 768 ? 14 : 24;
    hBeams = [];
    for (let i = 0; i < hCount; i++) {
      const isCrimson = Math.random() > 0.4;
      hBeams.push({
        y: Math.random() * height,
        vy: (Math.random() - 0.5) * 0.5,
        width: isCrimson ? 1.5 : 1.0,
        color: isCrimson ? '#ff2026' : '#00e5ff',
        alpha: isCrimson ? 0.35 : 0.2,
        pulsePos: Math.random() * width,
        pulseSpeed: (Math.random() * 4 + 3) * (Math.random() > 0.5 ? 1 : -1),
        pulseLength: 120
      });
    }

    const vCount = window.innerWidth < 768 ? 10 : 20;
    vBeams = [];
    for (let i = 0; i < vCount; i++) {
      const isCrimson = Math.random() > 0.45;
      vBeams.push({
        x: Math.random() * width,
        vx: (Math.random() - 0.5) * 0.5,
        width: isCrimson ? 1.5 : 1.0,
        color: isCrimson ? '#ff2026' : '#00e5ff',
        alpha: isCrimson ? 0.35 : 0.2,
        pulsePos: Math.random() * height,
        pulseSpeed: (Math.random() * 4 + 3) * (Math.random() > 0.5 ? 1 : -1),
        pulseLength: 120
      });
    }

    const animate = () => {
      ctx.clearRect(0, 0, width, height);

      // Pulse Waves
      for (let p = pulses.length - 1; p >= 0; p--) {
        const pulse = pulses[p];
        pulse.size += 14;
        pulse.alpha *= 0.93;

        ctx.strokeStyle = `rgba(255, 32, 38, ${pulse.alpha})`;
        ctx.lineWidth = 2.0;

        ctx.beginPath();
        ctx.moveTo(0, pulse.y);
        ctx.lineTo(width, pulse.y);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(pulse.x, 0);
        ctx.lineTo(pulse.x, height);
        ctx.stroke();

        ctx.strokeRect(pulse.x - pulse.size, pulse.y - pulse.size, pulse.size * 2, pulse.size * 2);

        if (pulse.alpha < 0.02 || pulse.size > width) {
          pulses.splice(p, 1);
        }
      }

      // Horizontal Beams
      for (let i = 0; i < hBeams.length; i++) {
        const beam = hBeams[i];
        beam.y += beam.vy;
        if (beam.y < 0) beam.y = height;
        if (beam.y > height) beam.y = 0;

        ctx.save();
        ctx.globalAlpha = beam.alpha;
        ctx.strokeStyle = beam.color;
        ctx.lineWidth = beam.width;
        ctx.beginPath();
        ctx.moveTo(0, beam.y);
        ctx.lineTo(width, beam.y);
        ctx.stroke();

        beam.pulsePos += beam.pulseSpeed;
        if (beam.pulsePos > width + beam.pulseLength) beam.pulsePos = -beam.pulseLength;
        if (beam.pulsePos < -beam.pulseLength) beam.pulsePos = width + beam.pulseLength;

        const pX1 = beam.pulsePos;
        const pX2 = beam.pulsePos - (beam.pulseSpeed > 0 ? beam.pulseLength : -beam.pulseLength);

        const grad = ctx.createLinearGradient(pX2, beam.y, pX1, beam.y);
        grad.addColorStop(0, 'rgba(255,255,255,0)');
        grad.addColorStop(0.5, beam.color);
        grad.addColorStop(1, '#ffffff');

        ctx.strokeStyle = grad;
        ctx.lineWidth = beam.width * 2.2;
        ctx.beginPath();
        ctx.moveTo(pX2, beam.y);
        ctx.lineTo(pX1, beam.y);
        ctx.stroke();

        ctx.restore();
      }

      // Vertical Beams
      for (let i = 0; i < vBeams.length; i++) {
        const beam = vBeams[i];
        beam.x += beam.vx;
        if (beam.x < 0) beam.x = width;
        if (beam.x > width) beam.x = 0;

        ctx.save();
        ctx.globalAlpha = beam.alpha;
        ctx.strokeStyle = beam.color;
        ctx.lineWidth = beam.width;
        ctx.beginPath();
        ctx.moveTo(beam.x, 0);
        ctx.lineTo(beam.x, height);
        ctx.stroke();

        beam.pulsePos += beam.pulseSpeed;
        if (beam.pulsePos > height + beam.pulseLength) beam.pulsePos = -beam.pulseLength;
        if (beam.pulsePos < -beam.pulseLength) beam.pulsePos = height + beam.pulseLength;

        const pY1 = beam.pulsePos;
        const pY2 = beam.pulsePos - (beam.pulseSpeed > 0 ? beam.pulseLength : -beam.pulseLength);

        const grad = ctx.createLinearGradient(beam.x, pY2, beam.x, pY1);
        grad.addColorStop(0, 'rgba(255,255,255,0)');
        grad.addColorStop(0.5, beam.color);
        grad.addColorStop(1, '#ffffff');

        ctx.strokeStyle = grad;
        ctx.lineWidth = beam.width * 2.2;
        ctx.beginPath();
        ctx.moveTo(beam.x, pY2);
        ctx.lineTo(beam.x, pY1);
        ctx.stroke();

        ctx.restore();
      }

      // Mouse Reticle
      if (mouse.active) {
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 32, 38, 0.45)';
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.moveTo(mouse.x - 20, mouse.y);
        ctx.lineTo(mouse.x + 20, mouse.y);
        ctx.moveTo(mouse.x, mouse.y - 20);
        ctx.lineTo(mouse.x, mouse.y + 20);
        ctx.stroke();
        ctx.strokeRect(mouse.x - 10, mouse.y - 10, 20, 20);
        ctx.restore();
      }

      animId = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('click', handleClick);
      window.removeEventListener('mouseleave', handleMouseLeave);
    };
  }, []);

  return <canvas ref={canvasRef} id="hypnotic-canvas" />;
}
