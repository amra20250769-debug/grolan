import { useMemo } from 'react';
import { SkyThemeConfig } from '../lib/skyTheme';

interface SkyBackdropProps {
  theme: SkyThemeConfig;
  hour: number;
}

export function SkyBackdrop({ theme, hour }: SkyBackdropProps) {
  const stars = useMemo(
    () =>
      Array.from({ length: 48 }, (_, i) => ({
        id: i,
        left: `${((i * 37.3 + 11) % 96) + 2}%`,
        top: `${((i * 23.7 + 7) % 64) + 3}%`,
        size: (i % 3) + 1.5,
        delay: `${(i * 0.37) % 3.5}s`,
      })),
    []
  );

  const fireflies = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => ({
        id: i,
        left: `${((i * 29.1 + 8) % 90) + 5}%`,
        top: `${42 + ((i * 19.3 + 11) % 52)}%`,
        delay: `${(i * 0.72) % 6}s`,
        duration: `${5.5 + (i % 4) * 1.1}s`,
      })),
    []
  );

  // Subtle ambient orb position tracking the hour across the upper sky
  const normalized = ((hour - 6 + 24) % 24) / 24;
  const orbX = 12 + normalized * 76;
  const orbY = 12 + Math.sin(normalized * Math.PI * 2 + Math.PI / 2) * 14 + 14;

  return (
    <div
      className="fixed inset-0 -z-10 overflow-hidden transition-colors duration-700 pointer-events-none select-none"
      style={{ background: theme.bgGradient }}
      aria-hidden="true"
    >
      {/* Rich multi-stop aurora gradient mesh behind frosted matte-glass UI */}
      {!theme.isDark ? (
        <>
          <div
            className="absolute -top-[14%] -left-[8%] w-[58vw] max-w-[780px] aspect-square rounded-full blur-[110px] opacity-80 animate-aurora"
            style={{ background: 'radial-gradient(circle, #c8e6ff 0%, #dceeff 45%, rgba(220,238,255,0) 75%)' }}
          />
          <div
            className="absolute top-[18%] -right-[10%] w-[54vw] max-w-[740px] aspect-square rounded-full blur-[115px] opacity-75 animate-aurora-slow"
            style={{ background: 'radial-gradient(circle, #ffc6db 0%, #ffdce9 46%, rgba(255,220,233,0) 75%)' }}
          />
          <div
            className="absolute -bottom-[16%] left-[12%] w-[52vw] max-w-[700px] aspect-square rounded-full blur-[120px] opacity-70 animate-aurora-slow"
            style={{ background: 'radial-gradient(circle, #d6c8ff 0%, #e7e0ff 48%, rgba(231,224,255,0) 76%)' }}
          />
          <div
            className="absolute bottom-[4%] right-[16%] w-[46vw] max-w-[620px] aspect-square rounded-full blur-[110px] opacity-68 animate-aurora"
            style={{ background: 'radial-gradient(circle, #ffe4b3 0%, #fff0cf 46%, rgba(255,240,207,0) 75%)' }}
          />
        </>
      ) : (
        <>
          <div
            className="absolute -top-[16%] -left-[8%] w-[58vw] max-w-[780px] aspect-square rounded-full blur-[120px] opacity-55 animate-aurora"
            style={{ background: 'radial-gradient(circle, #3948a8 0%, #263175 48%, rgba(38,49,117,0) 76%)' }}
          />
          <div
            className="absolute top-[20%] -right-[12%] w-[54vw] max-w-[740px] aspect-square rounded-full blur-[125px] opacity-50 animate-aurora-slow"
            style={{ background: 'radial-gradient(circle, #7e3e8a 0%, #4f2b63 48%, rgba(79,43,99,0) 76%)' }}
          />
          <div
            className="absolute -bottom-[14%] left-[18%] w-[50vw] max-w-[680px] aspect-square rounded-full blur-[120px] opacity-48 animate-aurora"
            style={{ background: 'radial-gradient(circle, #1f6b84 0%, #17495e 48%, rgba(23,73,94,0) 76%)' }}
          />
        </>
      )}

      {/* Ambient horizon glow following the active hour */}
      <div
        className="absolute w-[620px] h-[620px] rounded-full blur-[110px] transition-all duration-700"
        style={{
          left: `${orbX}%`,
          top: `${orbY}%`,
          transform: 'translate(-50%, -50%)',
          background: theme.orbGlow,
        }}
      />

      {/* Slowly spinning soft sunlit rays during daylight & golden hour */}
      {!theme.isDark && (
        <div
          className="absolute w-[760px] h-[760px] opacity-25 transition-opacity duration-700"
          style={{
            left: `${orbX}%`,
            top: `${orbY}%`,
            transform: 'translate(-50%, -50%)',
          }}
        >
          <svg viewBox="0 0 400 400" className="w-full h-full animate-spin-rays">
            {Array.from({ length: 12 }, (_, i) => (
              <path
                key={i}
                d="M200 200 L186 0 L214 0 Z"
                fill="#fff9db"
                opacity={i % 2 === 0 ? 0.5 : 0.25}
                transform={`rotate(${i * 30} 200 200)`}
              />
            ))}
          </svg>
        </div>
      )}

      {/* Twinkling stars & shooting stars visible during twilight & night */}
      <div
        className="absolute inset-0 transition-opacity duration-700"
        style={{ opacity: theme.starOpacity }}
      >
        {stars.map((s) => (
          <span
            key={s.id}
            className="absolute rounded-full bg-white animate-twinkle"
            style={{
              left: s.left,
              top: s.top,
              width: `${s.size}px`,
              height: `${s.size}px`,
              animationDelay: s.delay,
            }}
          />
        ))}

        {/* Shooting stars streaking gracefully */}
        <span
          className="absolute top-[14%] left-[12%] w-24 h-0.5 rounded-full animate-shooting-star"
          style={{ background: 'linear-gradient(90deg, rgba(255,255,255,0) 0%, #fff8d6 80%, #ffffff 100%)' }}
        />
        <span
          className="absolute top-[8%] left-[54%] w-20 h-0.5 rounded-full animate-shooting-star-late"
          style={{ background: 'linear-gradient(90deg, rgba(255,255,255,0) 0%, #cde7ff 80%, #ffffff 100%)' }}
        />
      </div>

      {/* Warm glowing fireflies in twilight & starry night */}
      {theme.isDark && (
        <div className="absolute inset-0 transition-opacity duration-700">
          {fireflies.map((f) => (
            <span
              key={f.id}
              className="absolute w-2 h-2 rounded-full animate-firefly"
              style={{
                left: f.left,
                top: f.top,
                animationDelay: f.delay,
                animationDuration: f.duration,
                background: 'radial-gradient(circle, #fff3a8 0%, rgba(255,220,100,0.4) 55%, transparent 100%)',
                boxShadow: '0 0 10px 2px rgba(255,225,120,0.55)',
              }}
            />
          ))}
        </div>
      )}

      {/* Whimsical floating hot air balloons in daylight / dawn / golden hour */}
      {!theme.isDark && (
        <>
          <svg
            viewBox="0 0 70 96"
            className="absolute top-[18%] right-[7%] w-12 h-16 sm:w-14 sm:h-20 animate-balloon opacity-80 hidden sm:block"
          >
            <line x1="27" y1="62" x2="29" y2="74" stroke="#7d5c45" strokeWidth="1.4" />
            <line x1="43" y1="62" x2="41" y2="74" stroke="#7d5c45" strokeWidth="1.4" />
            <rect x="27" y="74" width="16" height="11" rx="3" fill="#b87c52" />
            <path d="M35 6 C14 6 8 24 14 40 C18 51 24 58 27 62 L43 62 C46 58 52 51 56 40 C62 24 56 6 35 6 Z" fill="#f38b7d" />
            <path d="M35 6 C25 14 23 36 30 62 L40 62 C47 36 45 14 35 6 Z" fill="#ffe194" />
            <path d="M35 6 C31 18 31 38 35 62 C39 38 39 18 35 6 Z" fill="#fff7e2" opacity={0.75} />
          </svg>

          <svg
            viewBox="0 0 60 84"
            className="absolute top-[42%] left-[4%] w-9 h-12 sm:w-11 sm:h-16 animate-balloon-slow opacity-70 hidden md:block"
          >
            <line x1="23" y1="54" x2="25" y2="64" stroke="#6c584c" strokeWidth="1.2" />
            <line x1="37" y1="54" x2="35" y2="64" stroke="#6c584c" strokeWidth="1.2" />
            <rect x="23" y="64" width="14" height="9" rx="2.5" fill="#9c785c" />
            <path d="M30 6 C12 6 8 22 12 35 C15 44 21 50 23 54 L37 54 C39 50 45 44 48 35 C52 22 48 6 30 6 Z" fill="#73b8d9" />
            <path d="M30 6 C22 15 21 32 26 54 L34 54 C39 32 38 15 30 6 Z" fill="#d8f0fa" />
          </svg>

          {/* Soaring miniature birds gliding across the sky */}
          <div className="absolute top-[15%] left-0 animate-bird-glide hidden sm:flex items-center gap-5 opacity-75">
            {[0, 1, 2].map((b) => (
              <svg
                key={b}
                viewBox="0 0 28 14"
                className={`w-6 h-3 animate-wing ${b === 1 ? 'mt-3' : ''}`}
                style={{ animationDelay: `${b * 0.25}s` }}
              >
                <path
                  d="M2 10 Q8 2 14 9 Q20 2 26 10"
                  fill="none"
                  stroke="#3b526b"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            ))}
          </div>

          {/* Paper airplane gliding gently */}
          <div className="absolute top-[31%] left-0 animate-bird-glide-late opacity-70 hidden md:block">
            <svg viewBox="0 0 36 22" className="w-8 h-5 rotate-[-6deg]">
              <path d="M2 11 L34 3 L24 20 L17 13 Z" fill="#ffffff" stroke="rgba(45,75,110,0.28)" strokeWidth="1" />
              <path d="M17 13 L34 3 L12 12 Z" fill="#e6f2fa" />
            </svg>
          </div>
        </>
      )}

      {/* Soft drifting clouds */}
      <svg
        className="absolute top-[11%] left-[-6%] w-[340px] h-[110px] animate-cloud-slow transition-opacity duration-700"
        viewBox="0 0 340 110"
        fill="none"
        style={{ opacity: theme.cloudOpacity }}
      >
        <path
          d="M65 86h215c26 0 42-15 42-34 0-18-14-31-32-32-7-22-28-36-52-36-21 0-40 11-49 28-6-3-13-5-21-5-20 0-37 14-42 32-23 2-41 16-41 33 0 10 8 14 20 14z"
          fill={theme.cloudColor}
        />
      </svg>

      <svg
        className="absolute top-[22%] right-[-5%] w-[300px] h-[95px] animate-cloud-drift transition-opacity duration-700"
        viewBox="0 0 300 95"
        fill="none"
        style={{ opacity: theme.cloudOpacity * 0.85 }}
      >
        <path
          d="M44 78h206c22 0 36-13 36-29 0-15-12-27-28-28-7-17-24-28-44-28-18 0-34 9-42 23-6-2-12-4-18-4-16 0-30 11-34 25-21 1-38 14-38 28 0 8 7 13 18 13z"
          fill={theme.cloudColor}
        />
      </svg>

      <svg
        className="absolute bottom-[10%] left-[8%] w-[260px] h-[84px] animate-cloud-drift transition-opacity duration-700 hidden lg:block"
        viewBox="0 0 260 84"
        fill="none"
        style={{ opacity: theme.cloudOpacity * 0.6 }}
      >
        <path
          d="M36 68h184c18 0 30-11 30-25 0-13-11-23-24-24-6-15-21-25-39-25-16 0-30 8-37 20-18-4-36 7-40 23-18 1-32 11-32 23 0 5 6 8 18 8z"
          fill={theme.cloudColor}
        />
      </svg>
    </div>
  );
}
