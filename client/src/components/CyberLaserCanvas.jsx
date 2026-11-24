import React, { useEffect, useRef } from 'react';

/**
 * WinterMountainsCanvas
 * High-fidelity, cinematic Winter 2K27 landscape:
 * - Natural alpine massifs with realistic 1:2 slope angles (no needles)
 * - preserveAspectRatio="xMidYMax slice" to ensure organic proportions on mobile and desktop
 * - 3D faceted light and shadow modeling with snow couloirs and saddles
 * - Realistic tiered conifer pine groves across foreground foothills
 * - Atmospheric valley mist and 60fps drifting canvas snowfall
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
    const particleCount = Math.min(75, Math.floor(window.innerWidth / 18));
    const flakes = [];

    for (let i = 0; i < particleCount; i++) {
      flakes.push({
        x: Math.random() * width,
        y: Math.random() * height,
        r: Math.random() * 2.2 + 0.6,
        speedY: Math.random() * 0.75 + 0.35,
        speedX: Math.random() * 0.4 - 0.2,
        opacity: Math.random() * 0.6 + 0.25,
        swing: Math.random() * 2.2 + 0.8,
        swingSpeed: Math.random() * 0.014 + 0.006,
        phase: Math.random() * Math.PI * 2
      });
    }

    // Twinkling winter night sky stars
    const starCount = 65;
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

      // Subtle twinkling winter stars
      angle += 0.012;
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        const a = Math.max(0.1, s.alpha + Math.sin(angle * 2 + i) * 0.28);
        ctx.fillStyle = `rgba(224, 242, 254, ${a})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Gently drifting snowflakes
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
        background: 'linear-gradient(180deg, #040711 0%, #070e1e 35%, #0a1429 65%, #060a16 100%)',
        pointerEvents: 'none',
        zIndex: 0,
        overflow: 'hidden'
      }} 
    >
      {/* Soft Ethereal Aurora and Moonlight Radiance */}
      <div 
        style={{
          position: 'absolute',
          top: '-10%',
          left: '50%',
          transform: 'translateX(-50%)',
          width: '130vw',
          maxWidth: '1700px',
          height: '65vh',
          background: 'radial-gradient(ellipse at 50% 12%, rgba(56, 189, 248, 0.16) 0%, rgba(14, 165, 233, 0.08) 35%, rgba(244, 63, 94, 0.06) 65%, transparent 80%)',
          filter: 'blur(70px)',
          pointerEvents: 'none'
        }}
      />

      {/* Canvas for dynamic stars and snowfall */}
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
          minHeight: '380px',
          maxHeight: '660px',
          pointerEvents: 'none',
          zIndex: 2,
          overflow: 'hidden'
        }}
      >
        <svg 
          viewBox="0 0 1440 600" 
          preserveAspectRatio="xMidYMax slice"
          style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            width: '100%',
            height: '100%'
          }}
        >
          <defs>
            {/* Distant Ridge Gradient */}
            <linearGradient id="farHazeGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#192842" stopOpacity="0.7" />
              <stop offset="50%" stopColor="#101a2d" stopOpacity="0.88" />
              <stop offset="100%" stopColor="#09101d" />
            </linearGradient>

            {/* Lit Face Gradient (Moonlit Snow on Western slopes) */}
            <linearGradient id="snowLitGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#f8fafc" stopOpacity="0.95" />
              <stop offset="25%" stopColor="#bae6fd" stopOpacity="0.82" />
              <stop offset="65%" stopColor="#7dd3fc" stopOpacity="0.5" />
              <stop offset="100%" stopColor="#1e3a5f" stopOpacity="0.2" />
            </linearGradient>

            {/* Shadow Face Gradient (Deep Alpine Shadow on Eastern slopes) */}
            <linearGradient id="mountainShadowGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#121d33" />
              <stop offset="45%" stopColor="#0a1222" />
              <stop offset="100%" stopColor="#060a13" />
            </linearGradient>

            {/* Midground Lit Rock and Snow Gradient */}
            <linearGradient id="midLitSlope" x1="0%" y1="0%" x2="80%" y2="100%">
              <stop offset="0%" stopColor="#e0f2fe" stopOpacity="0.88" />
              <stop offset="40%" stopColor="#7dd3fc" stopOpacity="0.5" />
              <stop offset="100%" stopColor="#1e293b" stopOpacity="0.1" />
            </linearGradient>

            {/* Foreground Forest Ridge Gradient */}
            <linearGradient id="forestRidgeGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#091222" />
              <stop offset="40%" stopColor="#060b16" />
              <stop offset="100%" stopColor="#03060c" />
            </linearGradient>

            {/* Valley Frost Fog Gradient */}
            <linearGradient id="valleyFogGrad" x1="0%" y1="100%" x2="0%" y2="0%">
              <stop offset="0%" stopColor="#040711" stopOpacity="0.98" />
              <stop offset="30%" stopColor="#070e1e" stopOpacity="0.85" />
              <stop offset="65%" stopColor="#111e36" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#1b3252" stopOpacity="0" />
            </linearGradient>

            <filter id="crestGlow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="4" result="blur" />
              <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>
          </defs>

          {/* LAYER 1: Distant Grand Himalayan Range (Broad Majestic Massifs) */}
          <path 
            d="M0,330 Q120,290 240,250 T520,220 T720,185 T980,215 T1220,245 T1440,300 L1440,600 L0,600 Z" 
            fill="url(#farHazeGrad)"
          />

          {/* Distant Snow Saddles and Crests */}
          <path 
            d="M200,260 Q260,230 340,255 L320,280 Q250,260 200,260 Z" 
            fill="url(#snowLitGrad)" 
            opacity="0.55"
          />
          <path 
            d="M660,195 Q720,170 800,205 L780,225 Q710,195 660,195 Z" 
            fill="url(#snowLitGrad)" 
            opacity="0.6"
          />
          <path 
            d="M1140,250 Q1210,230 1280,250 L1265,270 Q1200,250 1140,250 Z" 
            fill="url(#snowLitGrad)" 
            opacity="0.55"
          />

          {/* LAYER 2: Main Alpine Massifs with 3D Faceted Realism */}

          {/* WESTERN MASSIF (Summit at x=310, y=190, broad 620px base) */}
          <path 
            d="M310,190 Q220,240 140,300 T0,400 L0,520 L315,520 L310,310 Z" 
            fill="#15243e" 
          />
          <path 
            d="M310,190 Q390,235 460,290 T540,380 L540,520 L315,520 L310,310 Z" 
            fill="url(#mountainShadowGrad)" 
          />
          <polygon points="310,190 220,265 270,250 295,290 310,240" fill="url(#snowLitGrad)" />
          <polygon points="310,190 310,310 295,290 270,320 310,260" fill="url(#snowLitGrad)" opacity="0.85" />
          <polygon points="310,190 360,245 340,260 375,300 310,310" fill="url(#midLitSlope)" opacity="0.5" />

          {/* CENTRAL HERO MOUNTAIN (Summit at x=725, y=155) - Broad 690px base */}
          <path 
            d="M725,155 Q630,210 540,270 T380,390 L380,520 L730,520 L728,340 L725,155 Z" 
            fill="#14243d" 
          />
          <path 
            d="M725,155 Q820,205 910,265 T1070,385 L1070,520 L730,520 L728,340 L725,155 Z" 
            fill="#091120" 
          />

          {/* Central Summit Snow Slopes, Cirque and Couloirs */}
          <polygon points="725,155 640,245 680,235 710,270 725,210" fill="url(#snowLitGrad)" />
          <polygon points="725,155 728,340 705,300 685,325 720,250" fill="url(#snowLitGrad)" opacity="0.9" />
          <polygon points="640,245 560,330 610,315 645,355 675,290" fill="url(#snowLitGrad)" opacity="0.8" />
          <polygon points="725,155 775,225 750,240 790,285 728,340" fill="url(#midLitSlope)" opacity="0.55" />
          <polygon points="775,225 845,305 815,320 855,365 790,285" fill="url(#midLitSlope)" opacity="0.45" />

          {/* EASTERN MASSIF (Summit at x=1130, y=185, broad 620px base) */}
          <path 
            d="M1130,185 Q1040,235 960,290 T850,390 L850,520 L1135,520 L1130,310 Z" 
            fill="#13223a" 
          />
          <path 
            d="M1130,185 Q1220,235 1300,290 T1440,380 L1440,520 L1135,520 L1130,310 Z" 
            fill="url(#mountainShadowGrad)" 
          />
          <polygon points="1130,185 1040,260 1085,245 1115,285 1130,230" fill="url(#snowLitGrad)" />
          <polygon points="1130,185 1130,310 1110,285 1085,315 1125,255" fill="url(#snowLitGrad)" opacity="0.85" />
          <polygon points="1130,185 1175,245 1155,260 1190,295 1130,310" fill="url(#midLitSlope)" opacity="0.5" />

          {/* Midground Interlocking Foothill Ridges with Snow Outcrops */}
          <path 
            d="M0,380 Q180,330 360,365 T720,340 T1080,355 T1440,360 L1440,600 L0,600 Z" 
            fill="#0c1527" 
            opacity="0.95"
          />

          {/* Sweeping Snow Crest Outcrops on Foothills */}
          <path d="M220,345 Q280,335 360,365" stroke="#7dd3fc" strokeWidth="2.5" fill="none" opacity="0.5" />
          <path d="M600,345 Q660,330 720,340" stroke="#7dd3fc" strokeWidth="3" fill="none" opacity="0.6" />
          <path d="M980,350 Q1030,338 1080,355" stroke="#7dd3fc" strokeWidth="2.5" fill="none" opacity="0.5" />

          {/* LAYER 3: Foreground Evergreen Pine Forest Ridge */}
          <path 
            d="M 0,600 L 0,460 L 0,457 L 1,447 L 0,447 L 3,437 L 2,437 L 9,427 L 16,437 L 15,437 L 18,447 L 17,447 L 19,457 L 18,458 L 20,446 L 19,446 L 22,434 L 21,434 L 28,421 L 35,434 L 34,434 L 37,446 L 36,446 L 39,458 L 34,459 L 35,444 L 34,444 L 37,429 L 36,429 L 43,412 L 50,429 L 49,429 L 52,444 L 51,444 L 53,459 L 49,459 L 51,449 L 50,449 L 53,439 L 52,439 L 61,428 L 69,439 L 68,439 L 71,449 L 70,449 L 73,459 L 63,459 L 64,447 L 63,447 L 66,435 L 65,435 L 72,423 L 79,435 L 78,435 L 81,447 L 80,447 L 82,459 L 80,459 L 82,449 L 81,449 L 85,439 L 83,439 L 93,429 L 102,439 L 100,439 L 104,449 L 103,449 L 106,459 L 102,458 L 104,443 L 103,443 L 106,428 L 105,428 L 112,411 L 119,428 L 118,428 L 121,443 L 120,443 L 123,458 L 122,458 L 124,444 L 123,444 L 126,430 L 125,430 L 132,414 L 139,430 L 138,430 L 141,444 L 140,444 L 143,458 L 140,456 L 141,445 L 140,445 L 143,434 L 142,434 L 149,421 L 155,434 L 154,434 L 157,445 L 156,445 L 158,456 L 160,455 L 162,443 L 161,443 L 164,431 L 163,431 L 171,417 L 179,431 L 178,431 L 181,443 L 180,443 L 183,455 L 176,454 L 178,441 L 177,441 L 180,428 L 179,428 L 186,414 L 193,428 L 192,428 L 195,441 L 194,441 L 197,454 L 191,453 L 192,439 L 191,439 L 194,425 L 193,425 L 200,411 L 207,425 L 206,425 L 209,439 L 208,439 L 210,453 L 206,452 L 208,439 L 207,439 L 210,426 L 209,426 L 217,411 L 225,426 L 224,426 L 227,439 L 226,439 L 229,452 L 224,451 L 250,450 L 289,450 L 331,452 L 332,438 L 331,438 L 334,424 L 333,424 L 340,410 L 347,424 L 346,424 L 349,438 L 348,438 L 350,452 L 346,453 L 348,440 L 347,440 L 351,427 L 349,427 L 359,414 L 368,427 L 366,427 L 370,440 L 369,440 L 372,453 L 365,454 L 367,444 L 366,444 L 369,434 L 368,434 L 375,422 L 382,434 L 381,434 L 384,444 L 383,444 L 386,454 L 379,455 L 381,442 L 380,442 L 383,429 L 382,429 L 389,416 L 396,429 L 395,429 L 398,442 L 397,442 L 400,455 L 394,457 L 396,446 L 395,446 L 398,435 L 397,435 L 404,424 L 411,435 L 410,435 L 413,446 L 412,446 L 415,457 L 414,458 L 416,444 L 415,444 L 418,430 L 417,430 L 425,414 L 432,430 L 431,430 L 434,444 L 433,444 L 436,458 L 433,460 L 435,447 L 434,447 L 437,434 L 436,434 L 443,419 L 450,434 L 449,434 L 452,447 L 451,447 L 453,460 L 452,461 L 454,449 L 453,449 L 456,437 L 455,437 L 462,423 L 469,437 L 468,437 L 471,449 L 470,449 L 473,461 L 467,462 L 469,447 L 468,447 L 471,432 L 470,432 L 477,415 L 484,432 L 483,432 L 486,447 L 485,447 L 487,462 L 484,463 L 486,449 L 485,449 L 488,435 L 487,435 L 494,419 L 501,435 L 500,435 L 503,449 L 502,449 L 504,463 L 504,464 L 506,449 L 505,449 L 508,434 L 507,434 L 515,417 L 522,434 L 521,434 L 524,449 L 523,449 L 526,464 L 521,464 L 523,454 L 522,454 L 525,444 L 524,444 L 532,433 L 540,444 L 539,444 L 542,454 L 541,454 L 544,464 L 538,464 L 539,451 L 538,451 L 541,438 L 540,438 L 547,424 L 553,438 L 552,438 L 555,451 L 554,451 L 556,464 L 558,463 L 591,460 L 618,456 L 649,451 L 651,439 L 650,439 L 653,427 L 652,427 L 660,415 L 668,427 L 667,427 L 670,439 L 669,439 L 672,451 L 670,446 L 672,432 L 671,432 L 674,418 L 673,418 L 682,402 L 690,418 L 689,418 L 692,432 L 691,432 L 694,446 L 686,443 L 688,432 L 687,432 L 690,421 L 689,421 L 697,409 L 704,421 L 703,421 L 706,432 L 705,432 L 708,443 L 703,439 L 705,424 L 704,424 L 708,409 L 706,409 L 716,392 L 725,409 L 723,409 L 727,424 L 726,424 L 729,439 L 721,436 L 723,420 L 722,420 L 725,404 L 724,404 L 733,388 L 741,404 L 740,404 L 743,420 L 742,420 L 745,436 L 741,431 L 743,419 L 742,419 L 745,407 L 744,407 L 752,394 L 760,407 L 759,407 L 762,419 L 761,419 L 764,431 L 757,428 L 759,413 L 758,413 L 762,398 L 760,398 L 770,383 L 779,398 L 777,398 L 781,413 L 780,413 L 783,428 L 772,426 L 773,415 L 772,415 L 775,404 L 774,404 L 781,393 L 787,404 L 786,404 L 789,415 L 788,415 L 790,426 L 788,423 L 790,409 L 789,409 L 792,395 L 791,395 L 798,380 L 805,395 L 804,395 L 807,409 L 806,409 L 808,423 L 803,421 L 805,407 L 804,407 L 807,393 L 806,393 L 815,379 L 823,393 L 822,393 L 825,407 L 824,407 L 827,421 L 824,418 L 826,406 L 825,406 L 829,394 L 827,394 L 837,380 L 846,394 L 844,394 L 848,406 L 847,406 L 850,418 L 846,417 L 847,406 L 846,406 L 849,395 L 848,395 L 855,384 L 861,395 L 860,395 L 863,406 L 862,406 L 864,417 L 868,416 L 901,416 L 946,420 L 981,424 L 982,411 L 981,411 L 984,398 L 983,398 L 990,385 L 997,398 L 996,398 L 999,411 L 998,411 L 1000,424 L 1001,427 L 1003,413 L 1002,413 L 1005,399 L 1004,399 L 1011,383 L 1018,399 L 1017,399 L 1020,413 L 1019,413 L 1021,427 L 1015,430 L 1017,415 L 1016,415 L 1019,400 L 1018,400 L 1026,384 L 1033,400 L 1032,400 L 1035,415 L 1034,415 L 1037,430 L 1031,432 L 1033,421 L 1032,421 L 1036,410 L 1034,410 L 1044,399 L 1053,410 L 1051,410 L 1055,421 L 1054,421 L 1057,432 L 1049,435 L 1051,423 L 1050,423 L 1054,411 L 1052,411 L 1062,399 L 1071,411 L 1069,411 L 1073,423 L 1072,423 L 1075,435 L 1065,438 L 1067,427 L 1066,427 L 1069,416 L 1068,416 L 1076,403 L 1084,416 L 1083,416 L 1086,427 L 1085,427 L 1088,438 L 1087,441 L 1089,431 L 1088,431 L 1092,421 L 1090,421 L 1100,411 L 1109,421 L 1107,421 L 1111,431 L 1110,431 L 1113,441 L 1106,443 L 1108,433 L 1107,433 L 1111,423 L 1109,423 L 1118,413 L 1127,423 L 1126,423 L 1129,433 L 1128,433 L 1131,443 L 1121,445 L 1123,432 L 1122,432 L 1125,419 L 1124,419 L 1132,406 L 1140,419 L 1139,419 L 1142,432 L 1141,432 L 1144,445 L 1138,446 L 1139,434 L 1138,434 L 1141,422 L 1140,422 L 1147,409 L 1153,422 L 1152,422 L 1155,434 L 1154,434 L 1156,446 L 1153,448 L 1154,433 L 1153,433 L 1156,418 L 1155,418 L 1162,403 L 1169,418 L 1168,418 L 1171,433 L 1170,433 L 1172,448 L 1168,448 L 1170,437 L 1169,437 L 1173,426 L 1171,426 L 1181,414 L 1190,426 L 1188,426 L 1192,437 L 1191,437 L 1194,448 L 1184,449 L 1224,449 L 1266,448 L 1296,447 L 1298,432 L 1297,432 L 1300,417 L 1299,417 L 1307,401 L 1314,417 L 1313,417 L 1316,432 L 1315,432 L 1318,447 L 1316,446 L 1318,431 L 1317,431 L 1320,416 L 1319,416 L 1326,399 L 1333,416 L 1332,416 L 1335,431 L 1334,431 L 1337,446 L 1333,445 L 1335,431 L 1334,431 L 1337,417 L 1336,417 L 1344,403 L 1351,417 L 1350,417 L 1353,431 L 1352,431 L 1355,445 L 1352,445 L 1354,430 L 1353,430 L 1357,415 L 1355,415 L 1364,399 L 1373,415 L 1372,415 L 1375,430 L 1374,430 L 1377,445 L 1373,445 L 1374,433 L 1373,433 L 1376,421 L 1375,421 L 1382,408 L 1389,421 L 1388,421 L 1391,433 L 1390,433 L 1392,445 L 1390,445 L 1391,432 L 1390,432 L 1393,419 L 1392,419 L 1399,405 L 1406,419 L 1405,419 L 1408,432 L 1407,432 L 1409,445 L 1404,445 L 1406,433 L 1405,433 L 1409,421 L 1407,421 L 1417,408 L 1426,421 L 1424,421 L 1428,433 L 1427,433 L 1430,445 L 1421,446 L 1422,436 L 1421,436 L 1424,426 L 1423,426 L 1430,414 L 1436,426 L 1435,426 L 1438,436 L 1437,436 L 1439,446 L 1435,447 L 1437,437 L 1436,437 L 1439,427 L 1438,427 L 1445,415 L 1452,427 L 1451,427 L 1454,437 L 1453,437 L 1456,447 L 1440,460 L 1440,600 Z" 
            fill="url(#forestRidgeGrad)"
          />

          {/* LAYER 4: Valley Frost Mist and Atmospheric Fog */}
          <rect x="0" y="330" width="1440" height="270" fill="url(#valleyFogGrad)" />

          {/* Atmospheric Mist Drift Ribbons */}
          <ellipse cx="720" cy="470" rx="650" ry="70" fill="#0b162c" opacity="0.45" filter="url(#crestGlow)" />
          <ellipse cx="420" cy="500" rx="500" ry="55" fill="#070f20" opacity="0.55" filter="url(#crestGlow)" />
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
