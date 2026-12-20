import React, { useRef, useState } from 'react';

/**
 * Interactive cursor-tracking SpotlightCard (ui-layouts.com Spotlight pattern).
 * Tracks pointer coordinates for a subtle radial border & surface highlight on desktop,
 * and renders cleanly as a frosted glass card on touch devices.
 */
export default function SpotlightCard({ children, className = '', style = {}, spotlightColor = 'rgba(125, 211, 252, 0.14)' }) {
  const cardRef = useRef(null);
  const [coords, setCoords] = useState({ x: 0, y: 0, active: false });

  const handleMouseMove = (e) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    setCoords({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      active: true
    });
  };

  const handleMouseLeave = () => {
    setCoords((prev) => ({ ...prev, active: false }));
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={`spotlight-card claude-card ${className}`.trim()}
      style={style}
    >
      <div
        aria-hidden="true"
        className="spotlight-card-glow"
        style={{
          opacity: coords.active ? 1 : 0,
          background: `radial-gradient(380px circle at ${coords.x}px ${coords.y}px, ${spotlightColor}, transparent 75%)`
        }}
      />
      <div className="spotlight-card-inner">{children}</div>
    </div>
  );
}
