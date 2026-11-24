import React, { useEffect, useRef } from 'react';

/**
 * WinterMountainsCanvas
 * High-fidelity, cinematic Winter 2K27 landscape:
 * - Alpine Massif with realistic 3D faceted light/shadow relief
 * - Distant Himalayan summits catching cool moonlight
 * - Foreground evergreen pine forest ridge
 * - Soft valley frost mist and ethereal aurora backdrop
 * - 60fps lightweight drifting canvas snowfall & twinkling stars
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

    // Winter snowflake particle system
    const particleCount = Math.min(80, Math.floor(window.innerWidth / 18));
    const flakes = [];

    for (let i = 0; i < particleCount; i++) {
      flakes.push({
        x: Math.random() * width,
        y: Math.random() * height,
        r: Math.random() * 2.2 + 0.6,
        speedY: Math.random() * 0.8 + 0.35,
        speedX: Math.random() * 0.4 - 0.2,
        opacity: Math.random() * 0.6 + 0.25,
        swing: Math.random() * 2.2 + 0.8,
        swingSpeed: Math.random() * 0.014 + 0.006,
        phase: Math.random() * Math.PI * 2
      });
    }

    // Winter night sky stars
    const starCount = 70;
    const stars = [];
    for (let i = 0; i < starCount; i++) {
      stars.push({
        x: Math.random() * width,
        y: Math.random() * (height * 0.52),
        r: Math.random() * 1.2 + 0.3,
        alpha: Math.random() * 0.65 + 0.25,
        twinkleSpeed: Math.random() * 0.02 + 0.006
      });
    }

    let angle = 0;

    const render = () => {
      ctx.clearRect(0, 0, width, height);

      // Draw subtle twinkling winter stars
      angle += 0.012;
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        const a = Math.max(0.1, s.alpha + Math.sin(angle * 2 + i) * 0.28);
        ctx.fillStyle = `rgba(224, 242, 254, ${a})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Draw gently drifting snowflakes
      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        ctx.fillStyle = `rgba(240, 249, 255, ${f.opacity})`;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();

        f.y += f.speedY;
        f.x += Math.sin(angle * f.swingSpeed + f.phase) * f.swing * 0.4 + f.speedX;

        if (f.y > height + 5) {
          f.y = -5;
          f.x = Math.random() * width;
        }
        if (f.x > width + 5) f.x = -5;
        else if (f.x < -5) f.x = width + 5;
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
        background: 'linear-gradient(180deg, #040711 0%, #081022 35%, #0b152d 65%, #070c1a 100%)',
        pointerEvents: 'none',
        zIndex: 0,
        overflow: 'hidden'
      }} 
    >
      {/* Soft Ethereal Aurora & Moonlight Radiance */}
      <div 
        style={{
          position: 'absolute',
          top: '-12%',
          left: '50%',
          transform: 'translateX(-50%)',
          width: '130vw',
          maxWidth: '1700px',
          height: '65vh',
          background: 'radial-gradient(ellipse at 50% 10%, rgba(56, 189, 248, 0.15) 0%, rgba(14, 165, 233, 0.08) 35%, rgba(244, 63, 94, 0.06) 65%, transparent 80%)',
          filter: 'blur(70px)',
          pointerEvents: 'none'
        }}
      />

      {/* Canvas for dynamic stars & snowfall */}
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

      {/* Cinematic Layered Winter Mountain SVG */}
      <div 
        style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          width: '100%',
          height: '56vh',
          minHeight: '400px',
          maxHeight: '660px',
          pointerEvents: 'none',
          zIndex: 2
        }}
      >
        <svg 
          viewBox="0 0 1440 540" 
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
            <linearGradient id="farHazeGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#1a2b48" stopOpacity="0.65" />
              <stop offset="50%" stopColor="#111d33" stopOpacity="0.85" />
              <stop offset="100%" stopColor="#0b1322" />
            </linearGradient>

            <linearGradient id="snowLitGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#f0f9ff" stopOpacity="0.95" />
              <stop offset="30%" stopColor="#bae6fd" stopOpacity="0.8" />
              <stop offset="70%" stopColor="#7dd3fc" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#1e3a5f" stopOpacity="0.2" />
            </linearGradient>

            <linearGradient id="mountainShadowGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#111c30" />
              <stop offset="45%" stopColor="#0b1322" />
              <stop offset="100%" stopColor="#060a13" />
            </linearGradient>

            <linearGradient id="midLitSlope" x1="0%" y1="0%" x2="80%" y2="100%">
              <stop offset="0%" stopColor="#e0f2fe" stopOpacity="0.88" />
              <stop offset="40%" stopColor="#7dd3fc" stopOpacity="0.5" />
              <stop offset="100%" stopColor="#1e293b" stopOpacity="0.1" />
            </linearGradient>

            <linearGradient id="forestRidgeGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#091120" />
              <stop offset="40%" stopColor="#060a14" />
              <stop offset="100%" stopColor="#03050a" />
            </linearGradient>

            <linearGradient id="valleyFogGrad" x1="0%" y1="100%" x2="0%" y2="0%">
              <stop offset="0%" stopColor="#040711" stopOpacity="0.98" />
              <stop offset="30%" stopColor="#081022" stopOpacity="0.85" />
              <stop offset="65%" stopColor="#13233f" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#1e3a5f" stopOpacity="0" />
            </linearGradient>

            <filter id="crestGlow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="4" result="blur" />
              <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>
          </defs>

          {/* LAYER 1: Distant Grand Himalayan Horns & Massifs */}
          <path 
            d="M0,290 L80,240 L160,265 L260,185 L370,250 L480,160 L600,230 L730,135 L860,215 L980,150 L1100,230 L1230,170 L1350,235 L1440,195 L1440,540 L0,540 Z" 
            fill="url(#farHazeGrad)"
          />

          {/* Distant Snowy Crests & Aretes */}
          <path 
            d="M260,185 L230,225 L255,215 L285,230 L295,210 Z" 
            fill="url(#snowLitGrad)" 
            opacity="0.6"
          />
          <path 
            d="M480,160 L445,205 L475,195 L505,212 L518,190 Z" 
            fill="url(#snowLitGrad)" 
            opacity="0.65"
          />
          <path 
            d="M730,135 L690,185 L725,172 L755,190 L770,168 Z" 
            fill="url(#snowLitGrad)" 
            opacity="0.7"
          />
          <path 
            d="M980,150 L945,195 L975,185 L1005,202 L1020,180 Z" 
            fill="url(#snowLitGrad)" 
            opacity="0.65"
          />
          <path 
            d="M1230,170 L1195,212 L1225,200 L1255,218 L1268,195 Z" 
            fill="url(#snowLitGrad)" 
            opacity="0.6"
          />

          {/* LAYER 2: Midground Alpine Massif with 3D Faceted Geometry */}
          
          {/* Peak A (x ~ 160) */}
          <path d="M160,170 L280,330 L160,420 L160,170 Z" fill="url(#mountainShadowGrad)" />
          <path d="M160,170 L40,330 L160,420 L160,170 Z" fill="#16253d" />
          <polygon points="160,170 80,290 120,280 145,310 160,260" fill="url(#snowLitGrad)" />

          {/* Peak B (Hero Apex at x = 440) */}
          <path d="M440,115 L620,330 L450,440 L445,300 L440,115 Z" fill="url(#mountainShadowGrad)" />
          <path d="M440,115 L260,330 L450,440 L445,300 L440,115 Z" fill="#15253f" />
          <polygon points="440,115 350,240 395,230 425,265 440,210" fill="url(#snowLitGrad)" />
          <polygon points="440,115 445,300 425,265 410,290 440,240" fill="url(#snowLitGrad)" opacity="0.85" />
          <polygon points="440,115 480,210 460,225 490,260 445,300" fill="url(#midLitSlope)" opacity="0.5" />

          {/* Peak C (Grand Central Massif at x = 760, y = 90) */}
          <path d="M760,90 L950,320 L770,440 L765,270 L760,90 Z" fill="#0a1222" />
          <path d="M760,90 L560,320 L770,440 L765,270 L760,90 Z" fill="#162744" />
          <polygon points="760,90 660,220 710,208 740,245 760,185" fill="url(#snowLitGrad)" />
          <polygon points="760,90 765,270 740,245 720,270 755,220" fill="url(#snowLitGrad)" opacity="0.9" />
          <polygon points="760,90 810,195 785,210 820,250 765,270" fill="url(#midLitSlope)" opacity="0.55" />

          {/* Peak D (Apex at x = 1060) */}
          <path d="M1060,125 L1240,330 L1070,430 L1065,280 L1060,125 Z" fill="url(#mountainShadowGrad)" />
          <path d="M1060,125 L880,330 L1070,430 L1065,280 L1060,125 Z" fill="#14243e" />
          <polygon points="1060,125 970,245 1015,232 1045,270 1060,210" fill="url(#snowLitGrad)" />
          <polygon points="1060,125 1065,280 1045,270 1030,295 1060,245" fill="url(#snowLitGrad)" opacity="0.85" />
          <polygon points="1060,125 1105,205 1085,220 1115,255 1065,280" fill="url(#midLitSlope)" opacity="0.45" />

          {/* Peak E (Apex at x = 1320) */}
          <path d="M1320,155 L1440,310 L1330,420 L1320,155 Z" fill="url(#mountainShadowGrad)" />
          <path d="M1320,155 L1190,320 L1330,420 L1320,155 Z" fill="#15243d" />
          <polygon points="1320,155 1240,270 1280,258 1305,290 1320,240" fill="url(#snowLitGrad)" />

          {/* Secondary Alpine Interlocking Foothill Ridges */}
          <path 
            d="M0,350 Q110,300 230,335 T460,310 T690,335 T920,295 T1160,330 T1380,310 T1440,325 L1440,540 L0,540 Z" 
            fill="#0c1527" 
            opacity="0.9"
          />

          {/* Interlocking Ridge Snow highlights */}
          <path d="M180,320 L230,335 L280,325 L320,345" stroke="#7dd3fc" strokeWidth="2" fill="none" opacity="0.4" />
          <path d="M640,320 L690,335 L740,325 L790,345" stroke="#7dd3fc" strokeWidth="2" fill="none" opacity="0.4" />
          <path d="M880,300 L920,295 L970,315 L1020,305" stroke="#7dd3fc" strokeWidth="2" fill="none" opacity="0.4" />

          {/* LAYER 3: Foreground Evergreen Pine Forest Silhouette */}
          <path 
            d="M 0,540 L 0,410 L 0,400 L 6,379 L 12,400 L 7,400 L 14,382 L 21,400 L 16,401 L 23,371 L 30,401 L 29,401 L 35,378 L 41,401 L 37,401 L 43,372 L 50,401 L 45,401 L 50,375 L 56,401 L 57,401 L 61,364 L 66,401 L 69,401 L 74,373 L 80,401 L 76,401 L 83,375 L 91,401 L 89,401 L 96,363 L 104,401 L 98,400 L 104,369 L 111,400 L 106,400 L 113,377 L 120,400 L 115,400 L 120,371 L 125,400 L 125,399 L 131,367 L 137,399 L 133,399 L 138,367 L 144,399 L 145,398 L 151,370 L 158,398 L 158,397 L 165,376 L 173,397 L 171,396 L 178,372 L 186,396 L 184,395 L 189,376 L 195,395 L 194,395 L 200,369 L 207,395 L 201,395 L 208,369 L 216,395 L 211,394 L 217,364 L 224,394 L 218,394 L 223,371 L 229,394 L 229,394 L 233,374 L 238,394 L 242,394 L 248,356 L 255,394 L 253,394 L 259,360 L 265,394 L 260,394 L 265,361 L 270,394 L 268,394 L 272,375 L 277,394 L 277,394 L 284,358 L 291,394 L 290,395 L 297,361 L 304,395 L 297,395 L 301,360 L 306,395 L 308,396 L 312,358 L 317,396 L 319,397 L 324,375 L 330,397 L 329,398 L 334,380 L 339,398 L 336,398 L 343,380 L 350,398 L 345,399 L 350,361 L 356,399 L 356,400 L 362,373 L 369,400 L 366,401 L 372,368 L 378,401 L 374,402 L 380,372 L 386,402 L 382,402 L 387,369 L 393,402 L 390,403 L 394,366 L 399,403 L 400,404 L 407,378 L 414,404 L 412,405 L 418,369 L 425,405 L 420,406 L 425,382 L 431,406 L 432,407 L 436,382 L 441,407 L 445,407 L 450,387 L 456,407 L 455,408 L 460,377 L 465,408 L 467,408 L 473,382 L 479,408 L 479,408 L 484,386 L 490,408 L 491,408 L 497,371 L 503,408 L 500,408 L 505,379 L 510,408 L 511,408 L 517,374 L 523,408 L 524,407 L 530,369 L 537,407 L 537,406 L 544,388 L 551,406 L 545,405 L 550,373 L 555,405 L 557,404 L 564,377 L 572,404 L 565,403 L 571,381 L 577,403 L 576,401 L 581,374 L 586,401 L 585,400 L 592,371 L 600,400 L 596,398 L 602,374 L 609,398 L 606,397 L 613,371 L 620,397 L 615,395 L 620,369 L 625,395 L 628,393 L 632,372 L 637,393 L 636,391 L 642,365 L 648,391 L 643,390 L 649,372 L 655,390 L 650,388 L 654,366 L 659,388 L 660,386 L 665,350 L 670,386 L 669,385 L 676,349 L 684,385 L 678,383 L 684,348 L 690,383 L 685,382 L 689,344 L 694,382 L 696,380 L 701,349 L 707,380 L 703,379 L 709,355 L 715,379 L 714,377 L 719,341 L 725,377 L 726,375 L 731,351 L 736,375 L 733,374 L 738,337 L 743,374 L 745,372 L 752,344 L 760,372 L 755,371 L 762,341 L 769,371 L 768,370 L 775,348 L 782,370 L 775,370 L 779,347 L 784,370 L 786,369 L 793,337 L 800,369 L 797,368 L 802,340 L 807,368 L 805,368 L 809,341 L 814,368 L 813,368 L 818,336 L 823,368 L 825,368 L 829,343 L 834,368 L 834,368 L 838,344 L 843,368 L 842,369 L 848,336 L 855,369 L 850,369 L 855,335 L 860,369 L 860,370 L 866,350 L 872,370 L 868,370 L 875,336 L 882,370 L 879,371 L 886,352 L 894,371 L 892,372 L 897,340 L 902,372 L 900,373 L 906,341 L 912,373 L 908,374 L 912,336 L 917,374 L 916,375 L 923,339 L 930,375 L 925,376 L 929,342 L 934,376 L 933,377 L 939,353 L 946,377 L 945,378 L 952,346 L 960,378 L 952,379 L 958,356 L 964,379 L 964,380 L 970,344 L 977,380 L 973,381 L 980,349 L 988,381 L 986,382 L 993,363 L 1000,382 L 994,383 L 1001,353 L 1008,383 L 1002,384 L 1008,348 L 1015,384 L 1010,384 L 1014,358 L 1019,384 L 1019,385 L 1025,366 L 1031,385 L 1027,386 L 1032,349 L 1038,386 L 1036,386 L 1043,355 L 1050,386 L 1046,386 L 1051,359 L 1056,386 L 1054,387 L 1061,365 L 1068,387 L 1066,387 L 1070,369 L 1075,387 L 1073,387 L 1080,364 L 1087,387 L 1085,387 L 1092,352 L 1100,387 L 1098,387 L 1105,353 L 1113,387 L 1110,387 L 1116,366 L 1123,387 L 1123,386 L 1128,364 L 1134,386 L 1133,386 L 1140,363 L 1147,386 L 1143,386 L 1150,357 L 1157,386 L 1154,385 L 1159,361 L 1165,385 L 1166,384 L 1173,361 L 1181,384 L 1175,384 L 1180,352 L 1186,384 L 1182,384 L 1187,364 L 1193,384 L 1191,383 L 1197,351 L 1203,383 L 1201,383 L 1206,364 L 1212,383 L 1213,382 L 1219,359 L 1225,382 L 1226,382 L 1231,348 L 1236,382 L 1237,382 L 1244,350 L 1251,382 L 1247,381 L 1253,352 L 1259,381 L 1257,381 L 1264,355 L 1271,381 L 1266,382 L 1272,354 L 1279,382 L 1273,382 L 1277,362 L 1282,382 L 1280,382 L 1286,361 L 1292,382 L 1293,382 L 1297,350 L 1302,382 L 1305,383 L 1310,349 L 1315,383 L 1315,384 L 1322,351 L 1329,384 L 1322,384 L 1328,364 L 1335,384 L 1330,385 L 1336,358 L 1343,385 L 1342,386 L 1348,360 L 1354,386 L 1355,388 L 1360,361 L 1366,388 L 1365,389 L 1370,369 L 1376,389 L 1376,391 L 1383,356 L 1391,391 L 1386,393 L 1392,364 L 1398,393 L 1399,395 L 1406,365 L 1413,395 L 1408,396 L 1413,377 L 1418,396 L 1418,398 L 1425,369 L 1432,398 L 1429,400 L 1434,380 L 1440,400 L 1440,410 L 1440,540 Z" 
            fill="url(#forestRidgeGrad)"
          />

          {/* LAYER 4: Valley Frost Mist & Low Fog */}
          <rect x="0" y="290" width="1440" height="250" fill="url(#valleyFogGrad)" />

          {/* Atmospheric Mist Drift Ribbons */}
          <ellipse cx="720" cy="430" rx="600" ry="65" fill="#0d1a33" opacity="0.4" filter="url(#crestGlow)" />
          <ellipse cx="400" cy="460" rx="450" ry="50" fill="#091326" opacity="0.5" filter="url(#crestGlow)" />
        </svg>
      </div>

      {/* Subtle Architectural Texture Overlay */}
      <div 
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          backgroundImage: 'radial-gradient(rgba(186, 230, 253, 0.05) 1px, transparent 1px)',
          backgroundSize: '40px 40px',
          opacity: 0.55,
          maskImage: 'linear-gradient(to bottom, black 20%, transparent 80%)',
          WebkitMaskImage: 'linear-gradient(to bottom, black 20%, transparent 80%)',
          pointerEvents: 'none',
          zIndex: 2
        }}
      />
    </div>
  );
}
