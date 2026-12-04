import React, { useEffect, useRef, useState } from 'react';

export type RoomMood = 'morning' | 'golden' | 'evening';

export function getLocalTimeMood(): RoomMood {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 15) return 'morning';
  if (hour >= 15 && hour < 19) return 'golden';
  return 'evening';
}

export const MOOD_LABELS: Record<RoomMood, string> = {
  morning: 'Bình minh hoa đào',
  golden: 'Chiều thu lá phong',
  evening: 'Đêm đèn & đom đóm',
};

const NIGHT_STARS = [
  [4, 8, 2.4, 0],
  [9, 18, 2.0, 0.5],
  [14, 11, 3.0, 1.1],
  [19, 26, 1.8, 1.8],
  [26, 9, 2.6, 0.3],
  [33, 19, 2.0, 2.1],
  [42, 7, 2.4, 0.9],
  [52, 11, 1.9, 1.4],
  [61, 8, 2.8, 0.2],
  [69, 16, 2.1, 1.9],
  [76, 9, 2.7, 0.7],
  [82, 22, 2.0, 2.4],
  [88, 11, 3.0, 0.4],
  [94, 19, 2.3, 1.3],
  [96, 33, 1.8, 2.2],
  [6, 36, 2.2, 1.6],
  [12, 54, 1.9, 0.8],
  [91, 48, 2.4, 1.5],
  [85, 38, 1.8, 0.6],
  [3, 62, 2.2, 2.0],
];

interface AmbientRoomEffectsProps {
  mood: RoomMood;
}

/** Background sky, sun/moon, clouds, stars, shooting stars, and blinking fairy string lights */
export const AmbientRoomEffects: React.FC<AmbientRoomEffectsProps> = React.memo(({
  mood,
}) => {
  const isMorning = mood === 'morning';
  const isGolden = mood === 'golden';
  const isEvening = mood === 'evening';

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" style={{ contain: 'strict' }}>
      {/* 1. Rich, Unmistakable Sky & Room Backdrop (compositor-friendly opacity crossfade) */}
      <div
        className="absolute inset-0 transition-opacity duration-500"
        style={{
          opacity: isMorning ? 1 : 0,
          background:
            'radial-gradient(ellipse 68% 52% at 14% 12%, rgba(255, 240, 188, 0.72) 0%, transparent 56%), radial-gradient(ellipse 66% 54% at 86% 20%, rgba(124, 206, 224, 0.55) 0%, transparent 65%), linear-gradient(180deg, #7bc4e6 0%, #a9dcf0 42%, #d8eef4 74%, #f4dbe6 100%)',
        }}
      />
      <div
        className="absolute inset-0 transition-opacity duration-500"
        style={{
          opacity: isGolden ? 1 : 0,
          background:
            'radial-gradient(ellipse 78% 58% at 16% 24%, rgba(255, 214, 126, 0.88) 0%, transparent 58%), radial-gradient(ellipse 72% 58% at 86% 18%, rgba(226, 118, 134, 0.65) 0%, transparent 66%), linear-gradient(180deg, #6b4f87 0%, #d9795b 42%, #f4b678 78%, #c97352 100%)',
        }}
      />
      <div
        className="absolute inset-0 transition-opacity duration-500"
        style={{
          opacity: isEvening ? 1 : 0,
          background:
            'radial-gradient(ellipse 80% 58% at 80% 14%, rgba(124, 96, 214, 0.36) 0%, transparent 62%), radial-gradient(ellipse 75% 55% at 18% 75%, rgba(56, 82, 168, 0.28) 0%, transparent 68%), linear-gradient(180deg, #070b1a 0%, #111530 48%, #1a1430 100%)',
        }}
      />

      {/* 2. Celestial Bodies (zero mousemove listener -> zero lag on cursor movement!) */}
      <div className="absolute inset-0">
        {/* Morning Sun */}
        {isMorning && (
          <div className="absolute top-8 left-12 sm:left-16">
            <div className="celestial-pulse h-24 w-24 sm:h-28 sm:w-28 rounded-full bg-gradient-to-br from-[#FFFDF0] via-[#FFE999] to-[#FFC857] shadow-[0_0_64px_22px_rgba(255,232,146,0.75)]" />
          </div>
        )}

        {/* Golden Hour Sun */}
        {isGolden && (
          <div className="absolute top-24 left-8 sm:left-14">
            <div className="celestial-pulse h-28 w-28 sm:h-36 sm:w-36 rounded-full bg-gradient-to-b from-[#FFF2B2] via-[#FFA748] to-[#E35736] shadow-[0_0_95px_36px_rgba(255,168,84,0.82)]" />
          </div>
        )}

        {/* Night Glowing Crescent Moon */}
        {isEvening && (
          <div className="absolute top-10 right-10 sm:right-20">
            <svg
              viewBox="0 0 110 110"
              className="celestial-pulse h-24 w-24 sm:h-28 sm:w-28"
              aria-hidden="true"
            >
              <path
                d="M68 14 A38 38 0 1 0 94 76 A30 30 0 1 1 68 14 Z"
                fill="#FFF4C2"
              />
            </svg>
          </div>
        )}
      </div>

      {/* 3. Crisp Drifting Clouds (Morning & Sunset only) */}
      {!isEvening && (
        <div className="absolute inset-0 opacity-90">
          <div
            className="cloud-drift absolute top-12 -left-24 h-24 w-72 rounded-full"
            style={{
              background: isGolden
                ? 'radial-gradient(ellipse 50% 50% at 50% 50%, rgba(255, 192, 134, 0.72) 0%, rgba(255, 192, 134, 0.28) 48%, transparent 74%)'
                : 'radial-gradient(ellipse 50% 50% at 50% 50%, rgba(255, 255, 255, 0.88) 0%, rgba(255, 255, 255, 0.38) 48%, transparent 74%)',
              animationDuration: '32s',
            }}
          />
          <div
            className="cloud-drift absolute top-24 -left-32 h-28 w-96 rounded-full"
            style={{
              background: isGolden
                ? 'radial-gradient(ellipse 50% 50% at 50% 50%, rgba(242, 142, 126, 0.58) 0%, rgba(242, 142, 126, 0.22) 50%, transparent 75%)'
                : 'radial-gradient(ellipse 50% 50% at 50% 50%, rgba(255, 248, 252, 0.82) 0%, rgba(255, 248, 252, 0.34) 50%, transparent 75%)',
              animationDuration: '44s',
              animationDelay: '-14s',
            }}
          />
        </div>
      )}

      {/* 4. Night Starfield + Shooting Stars */}
      {isEvening && (
        <div className="absolute inset-0">
          {NIGHT_STARS.map(([left, top, size, delay], i) => (
            <span
              key={i}
              className="sparkle-blink absolute rounded-full"
              style={{
                left: `${left}%`,
                top: `${top}%`,
                width: `${size * 5}px`,
                height: `${size * 5}px`,
                background:
                  'radial-gradient(circle, #FFFDF0 0%, rgba(255, 240, 178, 0.55) 42%, transparent 72%)',
                animationDelay: `${delay}s`,
              }}
            />
          ))}
          <span
            className="shooting-star absolute top-[12%] left-[74%]"
            style={{ animationDelay: '1.2s', animationDuration: '6.2s' }}
          />
          <span
            className="shooting-star absolute top-[24%] left-[30%]"
            style={{ animationDelay: '4.4s', animationDuration: '7.8s' }}
          />
        </div>
      )}

      {/* 5. Soft Diagonal Sunbeams (static gradient, zero mousemove thrash) */}
      <div
        className="absolute inset-0"
        style={{
          background: isEvening
            ? 'radial-gradient(circle 520px at 50% 14%, rgba(255, 206, 118, 0.2) 0%, transparent 72%)'
            : isGolden
              ? 'linear-gradient(112deg, rgba(255, 224, 134, 0.5) 0%, rgba(255, 162, 82, 0.22) 22%, transparent 36%, rgba(255, 208, 122, 0.34) 52%, transparent 68%)'
              : 'linear-gradient(118deg, rgba(255, 254, 232, 0.48) 0%, rgba(255, 250, 214, 0.18) 20%, transparent 34%, rgba(255, 255, 246, 0.3) 48%, transparent 64%)',
        }}
      />

      {/* 6. Night Blink-Blink Fairy String Lights across top ceiling */}
      {isEvening && (
        <svg
          viewBox="0 0 1440 96"
          preserveAspectRatio="none"
          className="absolute top-0 inset-x-0 h-20 w-full"
          aria-hidden="true"
        >
          <path
            d="M0 10 Q240 72 480 18 T960 22 T1440 12"
            fill="none"
            stroke="#8B7BB5"
            strokeWidth="1.5"
            opacity="0.65"
          />
          {[60, 150, 240, 330, 420, 520, 620, 720, 820, 920, 1020, 1120, 1220, 1320, 1400].map(
            (x, i) => {
              const y = 22 + Math.sin(i * 0.95) * 24;
              const bulbColor = i % 3 === 0 ? '#FFE680' : i % 3 === 1 ? '#FFD199' : '#FFF7D6';
              return (
                <g
                  key={x}
                  className="fairy-bulb-blink"
                  style={{
                    animationDelay: `${(i % 5) * 0.38}s`,
                    animationDuration: `${1.4 + (i % 3) * 0.45}s`,
                  }}
                >
                  <circle cx={x} cy={y} r="14" fill={bulbColor} opacity="0.38" />
                  <circle cx={x} cy={y} r="6.5" fill={bulbColor} opacity="0.72" />
                  <circle cx={x} cy={y} r="3.2" fill="#FFFFFF" />
                </g>
              );
            }
          )}
        </svg>
      )}
    </div>
  );
});

/**
 * Ultra-lightweight Single-Canvas Foreground Particle Layer (z-20, pointer-events-none):
 * Renders 100% of Sakura petals (morning), Maple leaves (golden), and Fireflies (evening)
 * on ONE single 2D canvas layer instead of 18+ overlapping DOM/SVG compositor layers -> zero hover/mouse lag!
 */
export const AmbientForegroundParticles: React.FC<{ mood: RoomMood }> = React.memo(({
  mood,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    let resizeTimer = 0;
    const onResize = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(resize, 160);
    };
    window.addEventListener('resize', onResize);

    const sakuraColors = ['#F47EA1', '#FA9CB8', '#EA628C', '#F78FAE', '#FDB4C9'];
    const mapleColors = ['#D9381E', '#F06C1F', '#C42323', '#F59326', '#E04D1C'];

    const count = mood === 'evening' ? 16 : 14;
    const particles = Array.from({ length: count }, (_, i) => ({
      x: (i / count + Math.random() * 0.08) * width,
      y: Math.random() * height,
      size:
        mood === 'golden'
          ? 11 + Math.random() * 6
          : mood === 'morning'
            ? 7 + Math.random() * 4.5
            : 4 + Math.random() * 3,
      vy: mood === 'evening' ? -0.18 - Math.random() * 0.25 : 0.45 + Math.random() * 0.55,
      vx: (Math.random() - 0.5) * 0.45,
      phase: Math.random() * Math.PI * 2,
      phaseSpeed: 0.012 + Math.random() * 0.018,
      rot: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 0.025,
      color:
        mood === 'morning'
          ? sakuraColors[i % sakuraColors.length]
          : mood === 'golden'
            ? mapleColors[i % mapleColors.length]
            : i % 2 === 0
              ? '#FFE97F'
              : '#D4FF73',
    }));

    let rafId = 0;
    let lastTime = performance.now();

    const drawSakura = (size: number, color: string) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, size);
      ctx.bezierCurveTo(-size * 0.7, size * 0.4, -size * 0.85, -size * 0.4, -size * 0.35, -size * 0.85);
      ctx.lineTo(0, -size * 0.4);
      ctx.lineTo(size * 0.35, -size * 0.85);
      ctx.bezierCurveTo(size * 0.85, -size * 0.4, size * 0.7, size * 0.4, 0, size);
      ctx.closePath();
      ctx.fill();
    };

    const drawMaple = (size: number, color: string) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, -size);
      ctx.lineTo(size * 0.22, -size * 0.35);
      ctx.lineTo(size * 0.85, -size * 0.52);
      ctx.lineTo(size * 0.46, -size * 0.05);
      ctx.lineTo(size * 0.95, size * 0.18);
      ctx.lineTo(size * 0.38, size * 0.42);
      ctx.lineTo(size * 0.52, size * 0.82);
      ctx.lineTo(0, size * 0.52);
      ctx.lineTo(-size * 0.52, size * 0.82);
      ctx.lineTo(-size * 0.38, size * 0.42);
      ctx.lineTo(-size * 0.95, size * 0.18);
      ctx.lineTo(-size * 0.46, -size * 0.05);
      ctx.lineTo(-size * 0.85, -size * 0.52);
      ctx.lineTo(-size * 0.22, -size * 0.35);
      ctx.closePath();
      ctx.fill();
    };

    const tick = (now: number) => {
      rafId = window.requestAnimationFrame(tick);
      if (document.hidden) {
        lastTime = now;
        return;
      }
      const dt = Math.min(34, now - lastTime) / 16.67;
      lastTime = now;

      ctx.clearRect(0, 0, width, height);

      for (const p of particles) {
        p.phase += p.phaseSpeed * dt;

        if (mood === 'evening') {
          p.x += (Math.cos(p.phase) * 0.55 + p.vx) * dt;
          p.y += (Math.sin(p.phase * 0.8) * 0.4 + p.vy) * dt;
          if (p.y < -20) p.y = height + 20;
          if (p.x < -20) p.x = width + 20;
          if (p.x > width + 20) p.x = -20;

          const glow = 0.22 + 0.78 * (0.5 + 0.5 * Math.sin(p.phase * 1.6));
          const r = p.size * 3.2;
          const grad = ctx.createRadialGradient(p.x, p.y, 0.5, p.x, p.y, r);
          grad.addColorStop(0, `rgba(255, 252, 224, ${glow})`);
          grad.addColorStop(0.32, p.color === '#FFE97F' ? `rgba(255, 228, 122, ${glow * 0.78})` : `rgba(210, 255, 112, ${glow * 0.75})`);
          grad.addColorStop(1, 'rgba(255, 220, 90, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
          ctx.fill();
        } else {
          p.x += (Math.sin(p.phase) * 0.65 + p.vx) * dt;
          p.y += p.vy * dt;
          p.rot += p.rotSpeed * dt;
          if (p.y > height + 24) {
            p.y = -24;
            p.x = Math.random() * width;
          }
          if (p.x < -30) p.x = width + 30;
          if (p.x > width + 30) p.x = -30;

          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.globalAlpha = 0.88;
          if (mood === 'morning') {
            drawSakura(p.size, p.color);
          } else {
            drawMaple(p.size, p.color);
          }
          ctx.restore();
        }
      }
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      window.clearTimeout(resizeTimer);
    };
  }, [mood]);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-20 h-full w-full"
      aria-hidden="true"
    />
  );
});

/**
 * Tactile Brass Pull-Chain Cord hanging from top-left corner.
 */
export const PullChainSwitch: React.FC<{
  mood: RoomMood;
  onPull: () => void;
}> = React.memo(({ mood, onPull }) => {
  const [pulling, setPulling] = useState(false);
  const [showWhisper, setShowWhisper] = useState(false);

  useEffect(() => {
    if (!showWhisper) return;
    const t = window.setTimeout(() => setShowWhisper(false), 1800);
    return () => window.clearTimeout(t);
  }, [showWhisper, mood]);

  const handleClick = () => {
    setPulling(true);
    setShowWhisper(true);
    onPull();
    window.setTimeout(() => setPulling(false), 380);
  };

  const isEvening = mood === 'evening';

  return (
    <div className="fixed top-0 left-4 sm:left-7 z-40 flex items-start gap-2.5">
      <button
        type="button"
        onClick={handleClick}
        className="group flex flex-col items-center focus:outline-none cursor-pointer"
        title={`Kéo dây đổi thời gian (${MOOD_LABELS[mood]})`}
        aria-label="Kéo dây đổi ánh sáng phòng đọc"
      >
        <div className="h-2.5 w-6 rounded-b-md bg-gradient-to-r from-[#8E6526] via-[#E5C16C] to-[#7C561E] shadow-md" />
        <div
          className="flex flex-col items-center transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)]"
          style={{
            transform: pulling ? 'translateY(18px)' : 'translateY(0)',
          }}
        >
          <div
            className="h-14 sm:h-16 w-[3px]"
            style={{
              backgroundImage:
                'repeating-linear-gradient(180deg, #E8C56E 0px, #E8C56E 3px, #8A6222 3px, #8A6222 5px)',
            }}
          />
          <div
            className={`relative flex h-8 w-5 flex-col items-center justify-center rounded-full border border-[#F5D680] shadow-lg transition-transform group-hover:scale-110 ${
              isEvening
                ? 'bg-gradient-to-b from-[#FFE699] to-[#C88A2E] shadow-[0_0_24px_7px_rgba(255,210,112,0.82)]'
                : mood === 'golden'
                  ? 'bg-gradient-to-b from-[#FFD28E] to-[#C46B34] shadow-[0_4px_14px_rgba(196,107,52,0.55)]'
                  : 'bg-gradient-to-b from-[#FFFDF2] to-[#C9AD6B] shadow-[0_4px_12px_rgba(72,96,82,0.32)]'
            }`}
          >
            <span className="h-2.5 w-2.5 rounded-full bg-white/85 blur-[0.5px]" />
          </div>
          <div className="h-3 w-1.5 rounded-b-full bg-gradient-to-b from-[#C89632] to-transparent opacity-80" />
        </div>
      </button>

      <div
        className={`pointer-events-none mt-12 rounded-full border px-3 py-1 font-serif text-xs italic shadow-lg backdrop-blur-md transition-all duration-500 ${
          showWhisper
            ? 'translate-x-0 opacity-100'
            : '-translate-x-3 opacity-0'
        } ${
          isEvening
            ? 'border-amber-200/35 bg-[#191630]/85 text-[#FCE8B2]'
            : mood === 'golden'
              ? 'border-amber-700/25 bg-[#FFF3E0]/88 text-[#6E3416]'
              : 'border-sky-700/20 bg-white/88 text-[#244D66]'
        }`}
      >
        {MOOD_LABELS[mood]}
      </div>
    </div>
  );
});
