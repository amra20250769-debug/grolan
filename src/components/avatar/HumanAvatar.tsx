import { AvatarReaction, HumanAvatarConfig } from '../../types/avatar';

interface HumanAvatarProps {
  config: HumanAvatarConfig;
  reaction?: AvatarReaction;
  size?: number;
  fullBody?: boolean;
  className?: string;
}

export function HumanAvatar({
  config,
  reaction = 'idle',
  size = 120,
  fullBody = true,
  className = '',
}: HumanAvatarProps) {
  const has = (id: string) => config.accessories.includes(id as never);
  const lookAway = reaction === 'lookAway';

  const facePath = (() => {
    switch (config.faceShape) {
      case 'round':
        return 'M 32 48 C 32 28, 68 28, 68 48 C 68 68, 59 75, 50 75 C 41 75, 32 68, 32 48 Z';
      case 'heart':
        return 'M 32 45 C 32 28, 68 28, 68 45 C 68 61, 56 76, 50 76 C 44 76, 32 61, 32 45 Z';
      case 'square':
        return 'M 33 44 C 33 29, 67 29, 67 44 L 66 64 C 66 72, 58 75, 50 75 C 42 75, 34 72, 34 64 Z';
      case 'soft':
        return 'M 33 47 C 33 29, 67 29, 67 47 C 67 65, 58 76, 50 76 C 42 76, 33 65, 33 47 Z';
      default:
        return 'M 33 46 C 33 28, 67 28, 67 46 C 67 65, 58 75, 50 75 C 42 75, 33 65, 33 46 Z';
    }
  })();

  const viewBox = fullBody ? '0 0 100 156' : '12 10 76 86';
  const height = fullBody ? Math.round(size * 1.48) : size;

  const animClass =
    reaction === 'coin'
      ? 'animate-avatar-jump'
      : reaction === 'cheer' || reaction === 'celebrate'
        ? 'animate-avatar-cheer'
        : reaction === 'sip'
          ? 'animate-avatar-sip'
          : '';

  return (
    <svg
      width={size}
      height={height}
      viewBox={viewBox}
      className={`select-none overflow-visible ${animClass} ${className}`}
      aria-label={`${config.name} avatar`}
    >
      <defs>
        <radialGradient id="av-soft-glow" cx="50%" cy="35%" r="55%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Aura Sparkles */}
      {has('sparkles') && (
        <g opacity="0.92">
          <path d="M 16 26 L 18 32 L 24 34 L 18 36 L 16 42 L 14 36 L 8 34 L 14 32 Z" fill="#facc15" />
          <path d="M 85 20 L 86.5 24.5 L 91 26 L 86.5 27.5 L 85 32 L 83.5 27.5 L 79 26 L 83.5 24.5 Z" fill="#f472b6" />
          <circle cx="80" cy="48" r="2.2" fill="#38bdf8" />
        </g>
      )}

      {/* BACK HAIR LAYER */}
      {config.hairStyle === 'long' && (
        <path d="M 27 46 C 24 62, 22 86, 26 98 L 74 98 C 78 86, 76 62, 73 46 C 72 22, 28 22, 27 46 Z" fill={config.hairColor} />
      )}
      {config.hairStyle === 'wavy' && (
        <path d="M 28 45 C 24 56, 28 65, 24 76 C 23 84, 30 90, 35 88 L 65 88 C 70 90, 77 84, 76 76 C 72 65, 76 56, 72 45 C 70 22, 30 22, 28 45 Z" fill={config.hairColor} />
      )}
      {config.hairStyle === 'bob' && (
        <path d="M 28 45 C 26 60, 27 72, 31 76 L 69 76 C 73 72, 74 60, 72 45 C 70 22, 30 22, 28 45 Z" fill={config.hairColor} />
      )}
      {config.hairStyle === 'curly' && (
        <g fill={config.hairColor}>
          <circle cx="31" cy="39" r="10" />
          <circle cx="69" cy="39" r="10" />
          <circle cx="28" cy="52" r="9.5" />
          <circle cx="72" cy="52" r="9.5" />
          <circle cx="30" cy="64" r="8.5" />
          <circle cx="70" cy="64" r="8.5" />
          <circle cx="50" cy="27" r="13" />
        </g>
      )}
      {config.hairStyle === 'afro' && (
        <g fill={config.hairColor}>
          <circle cx="50" cy="34" r="21" />
          <circle cx="31" cy="40" r="14" />
          <circle cx="69" cy="40" r="14" />
          <circle cx="29" cy="53" r="11" />
          <circle cx="71" cy="53" r="11" />
        </g>
      )}
      {config.hairStyle === 'bun' && (
        <g fill={config.hairColor}>
          <circle cx="50" cy="18" r="10.5" />
          <path d="M 30 44 C 30 24, 70 24, 70 44 Z" />
        </g>
      )}
      {config.hairStyle === 'ponytail' && (
        <g fill={config.hairColor}>
          <path d="M 65 28 C 79 26, 86 44, 78 66 C 74 74, 70 72, 70 62 C 72 48, 69 38, 63 34 Z" />
          <path d="M 30 44 C 30 24, 70 24, 70 44 Z" />
        </g>
      )}
      {config.hairStyle === 'braids' && (
        <g fill={config.hairColor}>
          <path d="M 30 44 C 30 24, 70 24, 70 44 Z" />
          <rect x="26" y="54" width="7" height="34" rx="3.5" />
          <rect x="67" y="54" width="7" height="34" rx="3.5" />
          <circle cx="29.5" cy="88" r="3" fill="#f472b6" />
          <circle cx="70.5" cy="88" r="3" fill="#f472b6" />
        </g>
      )}
      {config.hairStyle === 'wolfcut' && (
        <g fill={config.hairColor}>
          <path d="M 27 42 L 22 68 L 30 62 L 26 80 L 38 72 L 62 72 L 74 80 L 70 62 L 78 68 L 73 42 C 72 22, 28 22, 27 42 Z" />
        </g>
      )}

      {/* FULL BODY: LEGS, BOTTOMS & SHOES */}
      {fullBody && (
        <g>
          {/* Legs skin (visible for shorts/skirt/sandals) */}
          <rect x="38" y="114" width="9" height="28" rx="4.5" fill={config.skinTone} />
          <rect x="53" y="114" width="9" height="28" rx="4.5" fill={config.skinTone} />

          {/* Bottoms */}
          {(config.bottomStyle === 'jeans' || config.bottomStyle === 'joggers' || config.bottomStyle === 'wideLeg') && (
            <g fill={config.bottomColor}>
              <path
                d={
                  config.bottomStyle === 'wideLeg'
                    ? 'M 33 108 L 67 108 L 70 140 L 52 140 L 50 119 L 48 140 L 30 140 Z'
                    : 'M 35 108 L 65 108 L 64 139 L 52 139 L 50 120 L 48 139 L 36 139 Z'
                }
              />
              {config.bottomStyle === 'joggers' && (
                <>
                  <rect x="36" y="135" width="12" height="4" rx="2" fill="rgba(0,0,0,0.18)" />
                  <rect x="52" y="135" width="12" height="4" rx="2" fill="rgba(0,0,0,0.18)" />
                </>
              )}
            </g>
          )}
          {config.bottomStyle === 'shorts' && (
            <path d="M 35 108 L 65 108 L 66 123 L 52 123 L 50 116 L 48 123 L 34 123 Z" fill={config.bottomColor} />
          )}
          {(config.bottomStyle === 'skirt' || config.bottomStyle === 'pleated') && (
            <g>
              <path d="M 35 106 L 65 106 L 72 128 L 28 128 Z" fill={config.bottomColor} />
              {config.bottomStyle === 'pleated' && (
                <g stroke="rgba(0,0,0,0.16)" strokeWidth="1.2">
                  <line x1="42" y1="107" x2="38" y2="127" />
                  <line x1="50" y1="107" x2="50" y2="127" />
                  <line x1="58" y1="107" x2="62" y2="127" />
                </g>
              )}
            </g>
          )}

          {/* Shoes */}
          {config.shoeStyle === 'sneakers' || config.shoeStyle === 'highTops' ? (
            <g>
              <rect x="31" y={config.shoeStyle === 'highTops' ? 137 : 140} width="16" height={config.shoeStyle === 'highTops' ? 11 : 8} rx="4" fill={config.shoeColor} stroke="rgba(0,0,0,0.15)" strokeWidth="0.8" />
              <rect x="53" y={config.shoeStyle === 'highTops' ? 137 : 140} width="16" height={config.shoeStyle === 'highTops' ? 11 : 8} rx="4" fill={config.shoeColor} stroke="rgba(0,0,0,0.15)" strokeWidth="0.8" />
              <rect x="31" y="145" width="16" height="3" rx="1.5" fill="rgba(0,0,0,0.22)" />
              <rect x="53" y="145" width="16" height="3" rx="1.5" fill="rgba(0,0,0,0.22)" />
            </g>
          ) : config.shoeStyle === 'boots' ? (
            <g fill={config.shoeColor}>
              <rect x="32" y="132" width="15" height="16" rx="3.5" />
              <rect x="53" y="132" width="15" height="16" rx="3.5" />
            </g>
          ) : config.shoeStyle === 'sandals' ? (
            <g>
              <rect x="32" y="144" width="15" height="4" rx="2" fill={config.shoeColor} />
              <rect x="53" y="144" width="15" height="4" rx="2" fill={config.shoeColor} />
              <line x1="34" y1="142" x2="45" y2="142" stroke={config.shoeColor} strokeWidth="2" />
              <line x1="55" y1="142" x2="66" y2="142" stroke={config.shoeColor} strokeWidth="2" />
            </g>
          ) : (
            <g fill={config.shoeColor}>
              <ellipse cx="39" cy="145" rx="8" ry="4.2" />
              <ellipse cx="61" cy="145" rx="8" ry="4.2" />
            </g>
          )}
        </g>
      )}

      {/* NECK */}
      <rect x="44" y="69" width="12" height="14" rx="5" fill={config.skinTone} />
      <rect x="44" y="70" width="12" height="4" rx="2" fill="rgba(0,0,0,0.12)" />

      {/* ARMS (animated by reaction) */}
      <g>
        {reaction === 'cheer' || reaction === 'celebrate' ? (
          <g stroke={config.skinTone} strokeWidth="7.5" strokeLinecap="round" fill="none">
            <path d="M 33 84 L 18 62" />
            <path d="M 67 84 L 82 62" />
          </g>
        ) : reaction === 'flex' ? (
          <g stroke={config.skinTone} strokeWidth="8" strokeLinecap="round" fill="none">
            <path d="M 33 84 L 22 80 L 24 68" />
            <path d="M 67 84 L 78 80 L 76 68" />
          </g>
        ) : reaction === 'wave' ? (
          <g stroke={config.skinTone} strokeWidth="7.5" strokeLinecap="round" fill="none">
            <path d="M 33 84 L 25 104" />
            <path d="M 67 84 L 82 68" />
          </g>
        ) : lookAway ? (
          <g stroke={config.skinTone} strokeWidth="7.5" strokeLinecap="round" fill="none">
            <path d="M 33 86 L 26 105" />
            <path d="M 67 86 L 74 105" />
          </g>
        ) : (
          <g stroke={config.skinTone} strokeWidth="7.5" strokeLinecap="round" fill="none">
            <path d="M 33 85 L 25 107" />
            <path d="M 67 85 L 75 107" />
          </g>
        )}
      </g>

      {/* TORSO / TOP / DRESS */}
      <g>
        {config.topStyle === 'dress' || config.topStyle === 'sundress' ? (
          <path d="M 34 80 C 38 77, 62 77, 66 80 L 72 124 L 28 124 Z" fill={config.topColor} />
        ) : (
          <path d="M 33 80 C 38 77, 62 77, 67 80 L 66 112 L 34 112 Z" fill={config.topColor} />
        )}
        {/* Top sleeves */}
        {config.topStyle !== 'tank' && config.topStyle !== 'sundress' && (
          <g stroke={config.topColor} strokeWidth="9" strokeLinecap="round">
            <line x1="34" y1="83" x2={reaction === 'cheer' ? 24 : 29} y2={reaction === 'cheer' ? 70 : 94} />
            <line x1="66" y1="83" x2={reaction === 'cheer' || reaction === 'wave' ? 76 : 71} y2={reaction === 'cheer' || reaction === 'wave' ? 72 : 94} />
          </g>
        )}
        {config.topStyle === 'hoodie' && (
          <g opacity="0.88">
            <path d="M 41 79 Q 50 88 59 79" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="2.5" strokeLinecap="round" />
            <line x1="46" y1="84" x2="46" y2="96" stroke="#ffffff" strokeWidth="1.5" strokeLinecap="round" />
            <line x1="54" y1="84" x2="54" y2="96" stroke="#ffffff" strokeWidth="1.5" strokeLinecap="round" />
          </g>
        )}
        {config.topStyle === 'blazer' && (
          <g>
            <path d="M 46 78 L 50 96 L 54 78 Z" fill="#ffffff" />
            <line x1="50" y1="96" x2="50" y2="112" stroke="rgba(0,0,0,0.22)" strokeWidth="1.4" />
          </g>
        )}
        {config.topStyle === 'cardigan' && (
          <g>
            <rect x="46" y="79" width="8" height="33" fill="#ffffff" opacity="0.92" />
            <circle cx="44" cy="90" r="1.3" fill="rgba(0,0,0,0.3)" />
            <circle cx="44" cy="99" r="1.3" fill="rgba(0,0,0,0.3)" />
          </g>
        )}
      </g>

      {/* Cozy Scarf */}
      {has('scarf') && (
        <g>
          <path d="M 38 75 Q 50 83 62 75 L 61 83 Q 50 90 39 83 Z" fill="#ef4444" />
          <rect x="53" y="81" width="7" height="17" rx="2.5" fill="#dc2626" />
        </g>
      )}

      {/* Pearl Necklace */}
      {has('necklace') && (
        <g fill="#fff8f0">
          {[40, 44, 48, 52, 56, 60].map((cx, i) => (
            <circle key={cx} cx={cx} cy={80 + Math.sin((i / 5) * Math.PI) * 5} r="1.9" />
          ))}
        </g>
      )}

      {/* HEAD GROUP (turns slightly away when lookAway is active!) */}
      <g
        style={{
          transform: lookAway ? 'translateX(6px) rotate(12deg)' : 'translateX(0) rotate(0deg)',
          transformOrigin: '50px 56px',
          transition: 'transform 340ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        {/* Ears */}
        <circle cx="32" cy="52" r="4.5" fill={config.skinTone} />
        <circle cx="68" cy="52" r="4.5" fill={config.skinTone} />

        {/* Earrings */}
        {has('earrings') && (
          <g fill="none" stroke="#facc15" strokeWidth="1.8">
            <circle cx="30" cy="58" r="2.8" />
            <circle cx="70" cy="58" r="2.8" />
          </g>
        )}

        {/* Face Base */}
        <path d={facePath} fill={config.skinTone} />
        <path d={facePath} fill="url(#av-soft-glow)" />

        {/* Blush & Makeup */}
        {config.blushStyle === 'rosy' && (
          <g fill={config.blushColor} opacity="0.45">
            <ellipse cx="40" cy="58" rx="4.5" ry="2.6" />
            <ellipse cx="60" cy="58" rx="4.5" ry="2.6" />
          </g>
        )}
        {config.blushStyle === 'sunkissed' && (
          <g fill={config.blushColor} opacity="0.34">
            <ellipse cx="50" cy="56" rx="14" ry="3.2" />
          </g>
        )}
        {config.blushStyle === 'glam' && (
          <g>
            <ellipse cx="39" cy="58" rx="5" ry="2.8" fill={config.blushColor} opacity="0.5" />
            <ellipse cx="61" cy="58" rx="5" ry="2.8" fill={config.blushColor} opacity="0.5" />
            <path d="M 38 48 Q 43 46 47 49" fill="none" stroke={config.blushColor} strokeWidth="2.2" opacity="0.6" strokeLinecap="round" />
            <path d="M 53 49 Q 57 46 62 48" fill="none" stroke={config.blushColor} strokeWidth="2.2" opacity="0.6" strokeLinecap="round" />
          </g>
        )}
        {config.blushStyle === 'freckles' && (
          <g fill="#7c4a2d" opacity="0.55">
            <circle cx="39" cy="57" r="0.9" /><circle cx="42" cy="59" r="0.8" /><circle cx="37" cy="59" r="0.7" />
            <circle cx="61" cy="57" r="0.9" /><circle cx="58" cy="59" r="0.8" /><circle cx="63" cy="59" r="0.7" />
          </g>
        )}
        {config.blushStyle === 'heart' && (
          <g fill={config.blushColor} opacity="0.7">
            <circle cx="39.5" cy="57.5" r="2.2" />
            <circle cx="60.5" cy="57.5" r="2.2" />
          </g>
        )}

        {/* Cute Patch */}
        {has('bandaid') && (
          <rect x="57" y="55" width="7" height="3.2" rx="1.2" fill="#fde68a" stroke="#eab308" strokeWidth="0.6" transform="rotate(-14 60 56)" />
        )}

        {/* Eyebrows */}
        <g
          fill="none"
          stroke={config.hairColor}
          strokeWidth={config.eyebrowStyle === 'bold' ? '2.5' : '1.7'}
          strokeLinecap="round"
        >
          <path d={config.eyebrowStyle === 'arched' ? 'M 38 44 Q 42.5 40.5 46.5 44' : config.eyebrowStyle === 'straight' ? 'M 38 44 L 46.5 44' : 'M 38 44.5 Q 42 42 46.5 44'} />
          <path d={config.eyebrowStyle === 'arched' ? 'M 53.5 44 Q 57.5 40.5 62 44' : config.eyebrowStyle === 'straight' ? 'M 53.5 44 L 62 44' : 'M 53.5 44 Q 58 42 62 44.5'} />
        </g>

        {/* Eyes (closed when looking away in Journal privacy mode!) */}
        {lookAway ? (
          <g stroke="#1e293b" strokeWidth="2.1" fill="none" strokeLinecap="round">
            <path d="M 39 51 Q 42.5 54 46 51" />
            <path d="M 54 51 Q 57.5 54 61 51" />
          </g>
        ) : config.eyeStyle === 'happy' || reaction === 'cheer' || reaction === 'celebrate' ? (
          <g stroke="#1e293b" strokeWidth="2.1" fill="none" strokeLinecap="round">
            <path d="M 39 51.5 Q 42.5 47.5 46 51.5" />
            <path d="M 54 51.5 Q 57.5 47.5 61 51.5" />
          </g>
        ) : config.eyeStyle === 'wink' ? (
          <g>
            <circle cx="42.5" cy="51" r="3" fill={config.eyeColor} />
            <circle cx="41.5" cy="49.8" r="1" fill="#ffffff" />
            <path d="M 54 51 Q 57.5 47.8 61 51" stroke="#1e293b" strokeWidth="2" fill="none" strokeLinecap="round" />
          </g>
        ) : (
          <g>
            <ellipse cx="42.5" cy="51" rx={config.eyeStyle === 'almond' ? 3.2 : 2.9} ry={config.eyeStyle === 'calm' ? 2.2 : 3.2} fill={config.eyeColor} />
            <ellipse cx="57.5" cy="51" rx={config.eyeStyle === 'almond' ? 3.2 : 2.9} ry={config.eyeStyle === 'calm' ? 2.2 : 3.2} fill={config.eyeColor} />
            <circle cx="42.5" cy="51" r="1.4" fill="#0f172a" />
            <circle cx="57.5" cy="51" r="1.4" fill="#0f172a" />
            {config.eyeStyle === 'sparkle' && (
              <>
                <circle cx="41.4" cy="49.5" r="1.1" fill="#ffffff" />
                <circle cx="56.4" cy="49.5" r="1.1" fill="#ffffff" />
              </>
            )}
          </g>
        )}

        {/* Nose */}
        <path d="M 50 53 Q 48.8 57.5 50.8 58" fill="none" stroke="rgba(0,0,0,0.2)" strokeWidth="1.3" strokeLinecap="round" />

        {/* Lips / Smile */}
        {reaction === 'cheer' || reaction === 'celebrate' || reaction === 'coin' ? (
          <path d="M 44 63 Q 50 70 56 63 Z" fill={config.lipColor} />
        ) : reaction === 'sip' ? (
          <ellipse cx="50" cy="64" rx="2.6" ry="2.2" fill={config.lipColor} />
        ) : (
          <path d="M 44.5 63.5 Q 50 67.5 55.5 63.5" fill="none" stroke={config.lipColor} strokeWidth="2.4" strokeLinecap="round" />
        )}

        {/* Hands playfully covering eyes in Journal privacy mode! */}
        {lookAway && (
          <g fill={config.skinTone} stroke="rgba(0,0,0,0.12)" strokeWidth="0.7">
            <ellipse cx="42" cy="51.5" rx="6.2" ry="5" transform="rotate(-12 42 51.5)" />
            <ellipse cx="58" cy="51.5" rx="6.2" ry="5" transform="rotate(12 58 51.5)" />
          </g>
        )}

        {/* Glasses / Sunglasses */}
        {has('glasses') && !lookAway && (
          <g fill="rgba(255,255,255,0.22)" stroke="#1e293b" strokeWidth="1.6">
            <rect x="36" y="46.5" width="12.5" height="9" rx="3.2" />
            <rect x="51.5" y="46.5" width="12.5" height="9" rx="3.2" />
            <line x1="48.5" y1="50.5" x2="51.5" y2="50.5" />
          </g>
        )}
        {has('sunglasses') && !lookAway && (
          <g fill="#0f172a" stroke="#0f172a" strokeWidth="1.4">
            <rect x="35.5" y="47" width="13" height="8.5" rx="2.8" />
            <rect x="51.5" y="47" width="13" height="8.5" rx="2.8" />
            <line x1="48.5" y1="50" x2="51.5" y2="50" />
            <line x1="37.5" y1="49" x2="41.5" y2="53" stroke="rgba(255,255,255,0.35)" strokeWidth="1.2" />
          </g>
        )}

        {/* FRONT HAIR BANGS / TOP */}
        {config.hairStyle === 'spiky' ? (
          <path d="M 31 44 L 33 27 L 41 33 L 48 22 L 54 31 L 63 23 L 68 33 L 71 44 C 66 36, 36 36, 31 44 Z" fill={config.hairColor} />
        ) : config.hairStyle === 'fade' ? (
          <path d="M 32 42 C 32 25, 68 25, 68 42 C 63 36, 37 36, 32 42 Z" fill={config.hairColor} />
        ) : config.hairStyle === 'short' ? (
          <path d="M 31 46 C 30 24, 70 24, 69 46 C 64 35, 39 36, 31 46 Z" fill={config.hairColor} />
        ) : (
          <path d="M 31 45 C 31 24, 69 24, 69 45 C 62 35, 48 34, 31 45 Z" fill={config.hairColor} />
        )}

        {/* Headphones */}
        {has('headphones') && (
          <g>
            <path d="M 29 50 C 29 22, 71 22, 71 50" fill="none" stroke="#18181b" strokeWidth="4.2" strokeLinecap="round" />
            <rect x="26" y="45" width="7" height="14" rx="3.5" fill="#facc15" stroke="#18181b" strokeWidth="1.2" />
            <rect x="67" y="45" width="7" height="14" rx="3.5" fill="#facc15" stroke="#18181b" strokeWidth="1.2" />
          </g>
        )}

        {/* Hats & Crowns */}
        {has('beanie') && (
          <g>
            <path d="M 29 40 C 29 19, 71 19, 71 40 Z" fill="#e11d48" />
            <rect x="27" y="36" width="46" height="8" rx="4" fill="#be123c" />
            <circle cx="50" cy="18" r="5" fill="#e11d48" />
          </g>
        )}
        {has('cap') && (
          <g>
            <path d="M 30 39 C 30 21, 70 21, 70 39 Z" fill="#2563eb" />
            <path d="M 28 38 L 76 38 C 78 41, 74 44, 64 42 L 28 40 Z" fill="#1d4ed8" />
          </g>
        )}
        {has('bow') && (
          <g transform="translate(64, 29) rotate(14)" fill="#f472b6">
            <ellipse cx="-6" cy="0" rx="6" ry="3.8" />
            <ellipse cx="6" cy="0" rx="6" ry="3.8" />
            <circle cx="0" cy="0" r="2.6" fill="#ec4899" />
          </g>
        )}
        {has('crown') && (
          <path d="M 39 27 L 41 16 L 47 22 L 50 13 L 53 22 L 59 16 L 61 27 Z" fill="#facc15" stroke="#ca8a04" strokeWidth="1.2" strokeLinejoin="round" />
        )}
      </g>

      {/* UNIQUE REACTION PROPS */}
      {reaction === 'coin' && (
        <g className="animate-bounce">
          <circle cx="80" cy="56" r="10" fill="#facc15" stroke="#ca8a04" strokeWidth="2" />
          <text x="80" y="60" textAnchor="middle" fontSize="11" fontWeight="700" fill="#713f12">$</text>
        </g>
      )}
      {reaction === 'sip' && (
        <g transform="translate(62, 62)">
          <rect x="0" y="2" width="12" height="16" rx="2.5" fill="#7dd3fc" stroke="#0284c7" strokeWidth="1.2" />
          <line x1="7" y1="-5" x2="5" y2="6" stroke="#f43f5e" strokeWidth="1.8" strokeLinecap="round" />
        </g>
      )}
      {reaction === 'read' && (
        <g transform="translate(33, 88)">
          <rect x="0" y="0" width="34" height="22" rx="3" fill="#fef3c7" stroke="#b45309" strokeWidth="1.4" />
          <line x1="17" y1="0" x2="17" y2="22" stroke="#b45309" strokeWidth="1.2" />
        </g>
      )}
      {reaction === 'rest' && (
        <g transform="translate(68, 52)">
          <path d="M 0 10 L 14 10 C 14 19, 0 19, 0 10 Z" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.2" />
          <path d="M 4 6 Q 6 2 4 -1" stroke="#cbd5e1" strokeWidth="1.4" fill="none" strokeLinecap="round" />
          <path d="M 9 6 Q 11 2 9 -1" stroke="#cbd5e1" strokeWidth="1.4" fill="none" strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
}
