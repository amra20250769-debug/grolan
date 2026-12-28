import React from 'react';

export type PlantShape =
  | 'oak'
  | 'pine'
  | 'sakura'
  | 'willow'
  | 'palm'
  | 'maple'
  | 'cypress'
  | 'fruit'
  | 'cactus'
  | 'bamboo'
  | 'flower'
  | 'bonsai';

export interface PlantVariety {
  id: string;
  name: string;
  family: string;
  shape: PlantShape;
  trunk: string;
  leafPrimary: string;
  leafSecondary: string;
  accent: string;
}

interface FamilySpec {
  family: string;
  shape: PlantShape;
  trunk: string;
  accentDefault: string;
  items: [string, string, string, string?][]; // [name, primary, secondary, accent?]
}

const FAMILY_SPECS: FamilySpec[] = [
  {
    family: 'Broadleaf',
    shape: 'oak',
    trunk: '#7c5338',
    accentDefault: '#b4e070',
    items: [
      ['White Oak', '#3d8b4f', '#5ea86b'],
      ['Silver Birch', '#66aa68', '#90cc8a'],
      ['English Beech', '#4d8a45', '#76b26a'],
      ['Linden Lime', '#4fa05a', '#82c87e'],
      ['Sweet Chestnut', '#387643', '#5f9e64'],
      ['Golden Elm', '#689e3c', '#98c456'],
      ['Green Ash', '#3f8a5b', '#6ab284'],
      ['Hornbeam', '#4a9455', '#7ac07d'],
      ['Alder Creek', '#357e58', '#5fa682'],
      ['Hazelwood', '#5a9b4c', '#88c574'],
    ],
  },
  {
    family: 'Blossom',
    shape: 'sakura',
    trunk: '#6e4a3d',
    accentDefault: '#fff0f5',
    items: [
      ['Yoshino Sakura', '#f9a8c4', '#ffd1e1', '#fff5f8'],
      ['Weeping Cherry', '#f47ca9', '#fbbad3', '#ffe4ee'],
      ['White Magnolia', '#e9d8f4', '#f8f0fc', '#f7b2c4'],
      ['Peach Blossom', '#fb9d8e', '#fdc7be', '#ffe9e4'],
      ['Spring Plum', '#e377b5', '#f3b2d8', '#ffd8ee'],
      ['Crabapple', '#f28fa2', '#f9c2cd', '#fff1f4'],
      ['Lavender Jacaranda', '#a48be8', '#ccbbf5', '#efeaff'],
      ['Dogwood Pearl', '#f0a6ca', '#f8d2e5', '#fff8fb'],
      ['Wisteria Mist', '#9b82d6', '#c5b4f0', '#e9e2ff'],
      ['Coral Camellia', '#ef6e7c', '#f8a5ae', '#fde0e4'],
    ],
  },
  {
    family: 'Conifer',
    shape: 'pine',
    trunk: '#6a442d',
    accentDefault: '#d9f0dc',
    items: [
      ['Scots Pine', '#2a6f4e', '#46926c'],
      ['Blue Spruce', '#3b7c85', '#64a3ab'],
      ['Norway Fir', '#245f45', '#3e8463'],
      ['Atlas Cedar', '#357168', '#57988d'],
      ['Coast Redwood', '#2d6342', '#4c8961'],
      ['Alpine Larch', '#4c8856', '#83b87d'],
      ['Juniper Mist', '#3b7970', '#63a198'],
      ['Silver Fir', '#41766e', '#74a8a0'],
      ['Hemlock Shade', '#295b42', '#448263'],
      ['Bristlecone', '#45764e', '#6f9f74'],
    ],
  },
  {
    family: 'Orchard',
    shape: 'fruit',
    trunk: '#784c30',
    accentDefault: '#ef4444',
    items: [
      ['Honeycrisp Apple', '#3f964e', '#6bc072', '#ef4444'],
      ['Sunburst Orange', '#368a4d', '#5fb371', '#f97316'],
      ['Amalfi Lemon', '#419449', '#70bf72', '#facc15'],
      ['Bartlett Pear', '#4f9946', '#7ec16e', '#d9f04e'],
      ['Velvet Peach', '#46944f', '#72bb74', '#fb923c'],
      ['Bing Cherry', '#39864d', '#62b073', '#dc2626'],
      ['Purple Fig', '#3a7e4a', '#5da36a', '#7e22ce'],
      ['Sweet Apricot', '#4d9b53', '#7bc47b', '#f59e0b'],
      ['Ruby Pomegranate', '#3f8a48', '#68b26f', '#e11d48'],
      ['Plum Orchard', '#438850', '#6cae76', '#9333ea'],
    ],
  },
  {
    family: 'Maple',
    shape: 'maple',
    trunk: '#6e4532',
    accentDefault: '#fde047',
    items: [
      ['Japanese Maple', '#d9483b', '#f07c5a', '#fca5a5'],
      ['Sugar Maple', '#e67e22', '#f5b041', '#fde68a'],
      ['Amber Autumn', '#d35400', '#f39c12', '#fef08a'],
      ['Crimson Leaf', '#b83244', '#e05868', '#fda4af'],
      ['Copper Beech', '#b4532f', '#d97a54', '#fdba74'],
      ['Honey Birch', '#d99b26', '#f2c94c', '#fef9c3'],
      ['Saffron Glow', '#e88b25', '#f7b955', '#ffedd5'],
      ['Rosewood Maple', '#c44569', '#e67391', '#fbcfe8'],
      ['Emerald Maple', '#2e9e5b', '#5cc782', '#bbf7d0'],
      ['Sunset Sweetgum', '#d45d4a', '#ee9153', '#fde047'],
    ],
  },
  {
    family: 'Palm & Tropical',
    shape: 'palm',
    trunk: '#a67c52',
    accentDefault: '#a16207',
    items: [
      ['Coconut Palm', '#2f9e53', '#5ec477', '#8b5a2b'],
      ['Island Date', '#3c9648', '#72c26b', '#b45309'],
      ['Fan Palm', '#319066', '#5eb890', '#d9f99d'],
      ['Royal Palm', '#2a8c50', '#54b578', '#fef08a'],
      ['Banana Grove', '#56ab45', '#87d16c', '#facc15'],
      ['Kentia Oasis', '#2f825b', '#56aa81', '#a7f3d0'],
      ['Queen Palm', '#3b9c5e', '#6bc486', '#fbbf24'],
      ['Traveler Fan', '#2e8d6e', '#58b796', '#99f6e4'],
      ['Areca Breeze', '#47a65c', '#79cf86', '#fde68a'],
      ['Monstera Tree', '#257d4b', '#4ca670', '#bbf7d0'],
    ],
  },
  {
    family: 'Bamboo & Willow',
    shape: 'bamboo',
    trunk: '#4c9a57',
    accentDefault: '#d9f99d',
    items: [
      ['Kyoto Bamboo', '#3d9956', '#72c47e'],
      ['Golden Bamboo', '#9ab03c', '#cddb68'],
      ['Jade Cane', '#2c8a66', '#58b891'],
      ['Mist Reed', '#4b9e78', '#80c9a4'],
      ['Emerald Stalk', '#2a7f46', '#55ad6f'],
      ['Black Bamboo', '#3b6f5c', '#639b86'],
      ['Lucky Stalk', '#53a852', '#89d47e'],
      ['Tea Grove', '#448d4d', '#73ba77'],
      ['Soft Papyrus', '#5ca668', '#90d192'],
      ['Sage Bamboo', '#659970', '#96c29d'],
    ],
  },
  {
    family: 'Desert',
    shape: 'cactus',
    trunk: '#3b8c58',
    accentDefault: '#f472b6',
    items: [
      ['Saguaro Classic', '#3b8c58', '#62b37d', '#f9a8d4'],
      ['Prickly Pear', '#4a9955', '#76c27c', '#f43f5e'],
      ['Barrel Sun', '#3e8e49', '#6ab872', '#facc15'],
      ['Blue Agave', '#3b8c8e', '#6ab5b8', '#fde68a'],
      ['Aloe Vera', '#4d9b6f', '#7ec49b', '#fb923c'],
      ['Moon Cactus', '#3a8453', '#60ad77', '#ec4899'],
      ['Golden Torch', '#4e9649', '#82c46c', '#fbbf24'],
      ['Jade Plant', '#38855c', '#61b083', '#fda4af'],
      ['Desert Rose', '#468a5c', '#74b587', '#fb7185'],
      ['Star Haworthia', '#2f7c66', '#59a68f', '#f0abfc'],
    ],
  },
  {
    family: 'Wildflower',
    shape: 'flower',
    trunk: '#3f8f4d',
    accentDefault: '#fde047',
    items: [
      ['Sun Daisy', '#fbbf24', '#fef08a', '#92400e'],
      ['Sky Bluebell', '#3b82f6', '#93c5fd', '#fef08a'],
      ['Rose Tulip', '#f43f5e', '#fda4af', '#fde047'],
      ['Lavender Spike', '#8b5cf6', '#c4b5fd', '#f5f3ff'],
      ['Peach Poppy', '#fb923c', '#fed7aa', '#7c2d12'],
      ['Mint Clover', '#10b981', '#6ee7b7', '#ffffff'],
      ['Coral Dahlia', '#f472b6', '#fbcfe8', '#facc15'],
      ['Marigold Joy', '#f59e0b', '#fcd34d', '#b45309'],
      ['Periwinkle', '#6366f1', '#a5b4fc', '#fef9c3'],
      ['Snowdrop', '#e2e8f0', '#ffffff', '#6ee7b7'],
    ],
  },
  {
    family: 'Zen & Willow',
    shape: 'willow',
    trunk: '#6e523e',
    accentDefault: '#a7f3d0',
    items: [
      ['Weeping Willow', '#5ba36d', '#93cfa0'],
      ['River Willow', '#4c966f', '#82c4a1'],
      ['Golden Willow', '#84aa4a', '#b6d475'],
      ['Cloud Bonsai', '#388557', '#67b082'],
      ['Jade Cypress', '#2c7758', '#529f7e'],
      ['Moonlight Elm', '#4f7ea6', '#85b1d4'],
      ['Crystal Lotus', '#6aa9b8', '#a3d5df'],
      ['Aurora Pine', '#3e7c85', '#76bcc2'],
      ['Lantern Tree', '#639b61', '#facc15'],
      ['Starlight Grove', '#5571b5', '#93a8e6'],
    ],
  },
];

// Export 100 distinct plant/tree varieties (10 families × 10 varieties)
export const PLANT_CATALOG: PlantVariety[] = FAMILY_SPECS.flatMap((spec, fIdx) =>
  spec.items.map(([name, leafPrimary, leafSecondary, accent], iIdx) => ({
    id: `p-${fIdx}-${iIdx}`,
    name,
    family: spec.family,
    shape:
      name === 'Cloud Bonsai'
        ? 'bonsai'
        : name === 'Jade Cypress'
          ? 'cypress'
          : spec.shape,
    trunk: spec.trunk,
    leafPrimary,
    leafSecondary,
    accent: accent || spec.accentDefault,
  }))
);

export const PLANT_FAMILIES: string[] = ['All', ...FAMILY_SPECS.map((s) => s.family)];

export function getGrowthStage(hours: number): 0 | 1 | 2 | 3 | 4 | 5 {
  if (hours <= 0) return 0; // 0h — Soil mound & seed
  if (hours < 2) return 1; // 1h — Dewdrop sprout
  if (hours < 3) return 2; // 2h — Leafy young sapling
  if (hours < 4) return 3; // 3h — Budding mid plant
  if (hours < 5) return 4; // 4h — Lush full bloom
  return 5; // 5h+ — Radiant sanctuary
}

export const STAGE_LABELS = ['Seed Mound', 'Sprout', 'Sapling', 'Budding', 'Full Bloom', 'Sanctuary'];
export const STAGE_HOURS_HINTS = [0, 1, 2, 3, 4, 5];

interface CatalogPlantProps {
  variety: PlantVariety;
  hours: number;
  className?: string;
}

/** Tiny woodland base accents appearing at richer growth stages */
function GroundAccents({ stage, accent, leafSecondary }: { stage: number; accent: string; leafSecondary: string }) {
  return (
    <g>
      {stage >= 2 && (
        <>
          <path d="M 30 96 Q 27 89 24 91" fill="none" stroke="#469655" strokeWidth="2.1" strokeLinecap="round" />
          <path d="M 31 96 Q 34 88 37 90" fill="none" stroke="#5eb36c" strokeWidth="2" strokeLinecap="round" />
        </>
      )}
      {stage >= 3 && (
        <>
          <path d="M 69 96 Q 67 88 64 90" fill="none" stroke="#469655" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M 70 96 Q 74 87 78 90" fill="none" stroke="#6cc279" strokeWidth="2" strokeLinecap="round" />
          <circle cx="24" cy="94" r="2.2" fill={leafSecondary} />
        </>
      )}
      {stage >= 4 && (
        <>
          <circle cx="75" cy="94" r="2.4" fill={accent} />
          <circle cx="75" cy="94" r="1" fill="#fffef0" />
          <circle cx="29" cy="92" r="2.2" fill={accent} />
          <circle cx="29" cy="92" r="0.9" fill="#fffef0" />
        </>
      )}
      {stage >= 5 && (
        <>
          {/* Cute miniature woodland mushroom at base */}
          <rect x="65" y="90.5" width="3.5" height="6" rx="1.4" fill="#fef3e2" />
          <path d="M 61 91 Q 66.75 84 72.5 91 Z" fill="#f06e6e" />
          <circle cx="65" cy="88.5" r="0.9" fill="#fff" />
          <circle cx="68.5" cy="89" r="0.8" fill="#fff" />
          {/* Tiny pebbles */}
          <ellipse cx="38" cy="97.5" rx="3" ry="1.6" fill="#9ca3af" opacity="0.7" />
        </>
      )}
    </g>
  );
}

/** Floating radiant aura & sparkles unlocked at Stage 5 (5h+) */
function SanctuaryAura({ accent }: { accent: string }) {
  return (
    <g>
      <circle cx="50" cy="48" r="42" fill={accent} opacity="0.14" />
      <circle cx="50" cy="48" r="32" fill="#fff9c4" opacity="0.18" />
      {/* 4-point sparkles */}
      {[
        [17, 26, 4.2],
        [84, 24, 4.6],
        [14, 58, 3.2],
        [86, 62, 3.4],
      ].map(([sx, sy, sr], idx) => (
        <path
          key={idx}
          d={`M ${sx} ${sy - sr} Q ${sx} ${sy} ${sx + sr} ${sy} Q ${sx} ${sy} ${sx} ${sy + sr} Q ${sx} ${sy} ${sx - sr} ${sy} Q ${sx} ${sy} ${sx} ${sy - sr} Z`}
          fill={idx % 2 === 0 ? '#fde047' : '#ffffff'}
          opacity="0.95"
        />
      ))}
      <circle cx="26" cy="18" r="1.8" fill="#fef08a" opacity="0.85" />
      <circle cx="76" cy="16" r="1.6" fill="#fff" opacity="0.9" />
    </g>
  );
}

/** Multi-stage vector plant/tree renderer: 100 varieties × 6 genuinely distinct growth stages (0h–5h+) */
export const CatalogPlant: React.FC<CatalogPlantProps> = ({ variety, hours, className = 'w-20 h-24' }) => {
  const stage = getGrowthStage(hours);
  const { trunk, leafPrimary, leafSecondary, accent, shape } = variety;

  // STAGE 0 (0h): Rich tilled soil mound with gleaming planted seed
  if (stage === 0) {
    return (
      <svg viewBox="0 0 100 110" className={className} aria-label={`${variety.name} seed mound`}>
        <ellipse cx="50" cy="98" rx="30" ry="7" fill="rgba(26, 54, 34, 0.14)" />
        <ellipse cx="50" cy="95" rx="27" ry="8.5" fill="#7d543a" />
        <ellipse cx="50" cy="92.5" rx="21" ry="6" fill="#9e6d4b" />
        <ellipse cx="44" cy="92" rx="4" ry="1.8" fill="#6b452d" opacity="0.55" />
        <ellipse cx="58" cy="93.5" rx="3.5" ry="1.6" fill="#6b452d" opacity="0.45" />
        {/* Plump seed */}
        <path d="M 50 84 Q 55 89 50 93 Q 45 89 50 84 Z" fill="#e5b368" stroke="#9e6b2b" strokeWidth="1" />
        <circle cx="48.5" cy="88.5" r="1.1" fill="#fff8dc" opacity="0.9" />
      </svg>
    );
  }

  // STAGE 1 (1h): Fresh sprout pushing out with two tender leaves & a dewdrop
  if (stage === 1) {
    return (
      <svg viewBox="0 0 100 110" className={className} aria-label={`${variety.name} sprout`}>
        <ellipse cx="50" cy="98" rx="26" ry="6.5" fill="rgba(26, 54, 34, 0.16)" />
        <ellipse cx="50" cy="95.5" rx="24" ry="7.2" fill="#82583d" />
        <path d="M 50 93 Q 47 78 50 64" fill="none" stroke="#48a359" strokeWidth="3.8" strokeLinecap="round" />
        <ellipse cx="40" cy="70" rx="10.5" ry="5.5" fill={leafSecondary} transform="rotate(-28 40 70)" />
        <ellipse cx="60" cy="67" rx="10.5" ry="5.5" fill={leafPrimary} transform="rotate(26 60 67)" />
        {/* Midrib highlights */}
        <line x1="48" y1="73" x2="36" y2="68" stroke="#ffffff" strokeWidth="1" opacity="0.45" strokeLinecap="round" />
        <line x1="52" y1="70" x2="64" y2="65" stroke="#ffffff" strokeWidth="1" opacity="0.45" strokeLinecap="round" />
        {/* Morning dewdrop */}
        <circle cx="66" cy="63" r="2.6" fill="#e0f2fe" stroke="#7dd3fc" strokeWidth="0.7" />
        <circle cx="65.2" cy="62.2" r="0.9" fill="#ffffff" />
      </svg>
    );
  }

  // STAGES 2, 3, 4, 5: Distinct structural drawings per plant family
  return (
    <svg viewBox="0 0 100 110" className={className} aria-label={`${variety.name} ${STAGE_LABELS[stage]}`}>
      {stage >= 5 && <SanctuaryAura accent={accent} />}

      {/* Ground shadow grows naturally with maturity */}
      <ellipse
        cx="50"
        cy="97.5"
        rx={stage === 2 ? 16 : stage === 3 ? 22 : stage === 4 ? 27 : 31}
        ry="5.5"
        fill="rgba(26, 54, 34, 0.2)"
      />

      {/* FLOWER FAMILY */}
      {shape === 'flower' && (
        <g>
          {stage === 2 && (
            <>
              <path d="M 50 96 Q 48 76 50 56" fill="none" stroke="#3f944f" strokeWidth="4" strokeLinecap="round" />
              <ellipse cx="39" cy="79" rx="11" ry="5" fill="#52ad63" transform="rotate(-28 39 79)" />
              <ellipse cx="61" cy="74" rx="11" ry="5" fill="#3f944f" transform="rotate(24 61 74)" />
              {/* Closed green flower bud */}
              <path d="M 50 46 Q 57 52 50 60 Q 43 52 50 46 Z" fill={leafPrimary} stroke="#2f753c" strokeWidth="1" />
            </>
          )}
          {stage === 3 && (
            <>
              <path d="M 50 96 Q 46 72 50 46" fill="none" stroke="#3f8f4d" strokeWidth="4.4" strokeLinecap="round" />
              <path d="M 50 88 Q 34 78 30 62" fill="none" stroke="#48a359" strokeWidth="3" strokeLinecap="round" />
              <ellipse cx="37" cy="80" rx="12" ry="5.5" fill="#4ea45c" transform="rotate(-26 37 80)" />
              <ellipse cx="63" cy="72" rx="12" ry="5.5" fill="#3f8f4d" transform="rotate(24 63 72)" />
              {/* Side bud */}
              <circle cx="30" cy="60" r="6" fill={leafSecondary} />
              {/* Half-open 4-petal bloom */}
              <g transform="translate(50, 44)">
                {[0, 90, 180, 270].map((deg) => (
                  <circle key={deg} cx={Math.cos((deg * Math.PI) / 180) * 10} cy={Math.sin((deg * Math.PI) / 180) * 10} r="8" fill={leafPrimary} />
                ))}
                <circle cx="0" cy="0" r="6" fill={accent} />
              </g>
            </>
          )}
          {stage === 4 && (
            <>
              <path d="M 50 96 Q 46 68 50 38" fill="none" stroke="#3f8f4d" strokeWidth="4.6" strokeLinecap="round" />
              <path d="M 50 92 Q 30 76 28 54" fill="none" stroke="#48a359" strokeWidth="3.2" strokeLinecap="round" />
              <path d="M 50 88 Q 68 74 72 58" fill="none" stroke="#48a359" strokeWidth="3" strokeLinecap="round" />
              <ellipse cx="37" cy="78" rx="13" ry="6" fill="#52ad63" transform="rotate(-28 37 78)" />
              <ellipse cx="64" cy="72" rx="13" ry="6" fill="#3f8f4d" transform="rotate(22 64 72)" />
              {/* Side mini blooms */}
              <circle cx="28" cy="52" r="8.5" fill={leafSecondary} />
              <circle cx="28" cy="52" r="3.6" fill={accent} />
              <circle cx="72" cy="56" r="7.5" fill={leafPrimary} />
              <circle cx="72" cy="56" r="3.2" fill={accent} />
              {/* Full 6-petal flower */}
              <g transform="translate(50, 36)">
                {[0, 60, 120, 180, 240, 300].map((deg) => (
                  <circle
                    key={deg}
                    cx={Math.cos((deg * Math.PI) / 180) * 13.5}
                    cy={Math.sin((deg * Math.PI) / 180) * 13.5}
                    r="10"
                    fill={deg % 120 === 0 ? leafPrimary : leafSecondary}
                  />
                ))}
                <circle cx="0" cy="0" r="7.5" fill={accent} />
              </g>
            </>
          )}
          {stage >= 5 && (
            <>
              <path d="M 50 96 Q 48 66 50 32" fill="none" stroke="#357d42" strokeWidth="5" strokeLinecap="round" />
              <path d="M 50 92 Q 26 74 24 48" fill="none" stroke="#429652" strokeWidth="3.6" strokeLinecap="round" />
              <path d="M 50 90 Q 74 72 76 48" fill="none" stroke="#429652" strokeWidth="3.6" strokeLinecap="round" />
              <ellipse cx="36" cy="80" rx="14" ry="6.2" fill="#52ad63" transform="rotate(-26 36 80)" />
              <ellipse cx="64" cy="76" rx="14" ry="6.2" fill="#3f8f4d" transform="rotate(24 64 76)" />
              {/* Twin full side flowers */}
              {[24, 76].map((fx) => (
                <g key={fx} transform={`translate(${fx}, 48)`}>
                  {[0, 72, 144, 216, 288].map((deg) => (
                    <circle key={deg} cx={Math.cos((deg * Math.PI) / 180) * 7} cy={Math.sin((deg * Math.PI) / 180) * 7} r="5.5" fill={leafSecondary} />
                  ))}
                  <circle cx="0" cy="0" r="3.8" fill={accent} />
                </g>
              ))}
              {/* Crown 8-petal bloom */}
              <g transform="translate(50, 30)">
                {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
                  <circle
                    key={deg}
                    cx={Math.cos((deg * Math.PI) / 180) * 15}
                    cy={Math.sin((deg * Math.PI) / 180) * 15}
                    r="9.5"
                    fill={deg % 90 === 0 ? leafPrimary : leafSecondary}
                  />
                ))}
                <circle cx="0" cy="0" r="8.5" fill={accent} />
                <circle cx="-2.5" cy="-2" r="2.2" fill="#ffffff" opacity="0.7" />
              </g>
            </>
          )}
        </g>
      )}

      {/* CACTUS FAMILY */}
      {shape === 'cactus' && (
        <g>
          {stage === 2 && (
            <>
              <rect x="43" y="64" width="14" height="32" rx="7" fill={leafPrimary} />
              <line x1="47" y1="68" x2="47" y2="91" stroke={leafSecondary} strokeWidth="2.2" strokeLinecap="round" opacity="0.65" />
            </>
          )}
          {stage === 3 && (
            <>
              <rect x="41" y="48" width="18" height="48" rx="9" fill={leafPrimary} />
              <rect x="45" y="52" width="4.5" height="38" rx="2.2" fill={leafSecondary} opacity="0.5" />
              <path d="M 41 70 L 29 70 L 29 56" fill="none" stroke={leafPrimary} strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
            </>
          )}
          {stage === 4 && (
            <>
              <rect x="40" y="34" width="20" height="62" rx="10" fill={leafPrimary} />
              <rect x="44" y="39" width="4.8" height="50" rx="2.4" fill={leafSecondary} opacity="0.55" />
              <path d="M 40 62 L 26 62 L 26 42" fill="none" stroke={leafPrimary} strokeWidth="11.5" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M 60 56 L 74 56 L 74 38" fill="none" stroke={leafPrimary} strokeWidth="10.5" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx="50" cy="30" r="6" fill={accent} />
            </>
          )}
          {stage >= 5 && (
            <>
              <rect x="39" y="28" width="22" height="68" rx="11" fill={leafPrimary} />
              <rect x="43.5" y="33" width="5" height="56" rx="2.5" fill={leafSecondary} opacity="0.6" />
              <path d="M 39 58 L 24 58 L 24 34" fill="none" stroke={leafPrimary} strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M 61 52 L 76 52 L 76 30" fill="none" stroke={leafPrimary} strokeWidth="11.5" strokeLinecap="round" strokeLinejoin="round" />
              {/* Triple desert crown blossoms */}
              {[
                [50, 23, 7],
                [24, 28, 5.2],
                [76, 25, 5.2],
              ].map(([bx, by, br], i) => (
                <g key={i}>
                  <circle cx={bx} cy={by} r={br} fill={accent} />
                  <circle cx={bx} cy={by} r={br * 0.42} fill="#fef08a" />
                </g>
              ))}
            </>
          )}
        </g>
      )}

      {/* BAMBOO FAMILY */}
      {shape === 'bamboo' && (
        <g>
          {stage === 2 && (
            <>
              <line x1="50" y1="96" x2="50" y2="54" stroke={leafPrimary} strokeWidth="6" strokeLinecap="round" />
              <line x1="46" y1="78" x2="54" y2="78" stroke="#fff" strokeWidth="1.4" opacity="0.65" />
              <ellipse cx="38" cy="58" rx="11" ry="4.2" fill={leafSecondary} transform="rotate(-24 38 58)" />
              <ellipse cx="62" cy="52" rx="11" ry="4.2" fill={leafPrimary} transform="rotate(20 62 52)" />
            </>
          )}
          {stage === 3 && (
            <>
              {[42, 56].map((x, idx) => (
                <g key={x}>
                  <line x1={x} y1="96" x2={x + (idx === 0 ? -2 : 2)} y2={38 + idx * 10} stroke={idx === 0 ? trunk : leafPrimary} strokeWidth="6.2" strokeLinecap="round" />
                  {[80, 62].map((ny) => (
                    <line key={ny} x1={x - 4} y1={ny} x2={x + 4} y2={ny} stroke="#fff" strokeWidth="1.3" opacity="0.55" />
                  ))}
                </g>
              ))}
              <ellipse cx="31" cy="48" rx="13" ry="4.6" fill={leafSecondary} transform="rotate(-22 31 48)" />
              <ellipse cx="69" cy="48" rx="13" ry="4.6" fill={leafPrimary} transform="rotate(22 69 48)" />
              <ellipse cx="44" cy="33" rx="12" ry="4.5" fill={leafSecondary} transform="rotate(-10 44 33)" />
            </>
          )}
          {stage === 4 && (
            <>
              {[36, 50, 64].map((x, idx) => (
                <g key={x}>
                  <line x1={x} y1="96" x2={x + (idx - 1) * 2} y2={24 + (idx % 2) * 12} stroke={idx === 1 ? leafPrimary : trunk} strokeWidth="6.5" strokeLinecap="round" />
                  {[78, 62, 46].map((ny) => (
                    <line key={ny} x1={x - 4} y1={ny} x2={x + 4} y2={ny} stroke="#fff" strokeWidth="1.4" opacity="0.58" />
                  ))}
                </g>
              ))}
              <ellipse cx="26" cy="42" rx="14" ry="5" fill={leafSecondary} transform="rotate(-22 26 42)" />
              <ellipse cx="74" cy="36" rx="14" ry="5" fill={leafPrimary} transform="rotate(20 74 36)" />
              <ellipse cx="50" cy="20" rx="15" ry="5.5" fill={leafSecondary} transform="rotate(-8 50 20)" />
              <ellipse cx="62" cy="52" rx="11" ry="4" fill={leafPrimary} transform="rotate(26 62 52)" />
            </>
          )}
          {stage >= 5 && (
            <>
              {[28, 41, 52, 64, 74].map((x, idx) => (
                <g key={x}>
                  <line
                    x1={x}
                    y1="96"
                    x2={x + (idx - 2) * 1.8}
                    y2={idx === 2 ? 16 : 26 + Math.abs(idx - 2) * 10}
                    stroke={idx % 2 === 0 ? leafPrimary : trunk}
                    strokeWidth={idx === 2 ? 7 : 5.8}
                    strokeLinecap="round"
                  />
                  {[80, 64, 48].map((ny) => (
                    <line key={ny} x1={x - 3.6} y1={ny} x2={x + 3.6} y2={ny} stroke="#fff" strokeWidth="1.3" opacity="0.6" />
                  ))}
                </g>
              ))}
              <ellipse cx="22" cy="44" rx="14" ry="5" fill={leafSecondary} transform="rotate(-24 22 44)" />
              <ellipse cx="78" cy="42" rx="14" ry="5" fill={leafPrimary} transform="rotate(24 78 42)" />
              <ellipse cx="38" cy="24" rx="14" ry="5" fill={leafPrimary} transform="rotate(-14 38 24)" />
              <ellipse cx="64" cy="22" rx="14" ry="5" fill={leafSecondary} transform="rotate(14 64 22)" />
              <ellipse cx="52" cy="14" rx="16" ry="5.5" fill={accent} transform="rotate(-6 52 14)" />
            </>
          )}
        </g>
      )}

      {/* PINE & CYPRESS FAMILY */}
      {(shape === 'pine' || shape === 'cypress') && (
        <g>
          {stage === 2 && (
            <>
              <rect x="46.5" y="76" width="7" height="20" rx="3" fill={trunk} />
              <polygon points="50,44 31,80 69,80" fill={leafPrimary} />
              <polygon points="50,44 36,64 64,64" fill={leafSecondary} />
            </>
          )}
          {stage === 3 && (
            <>
              <rect x="45" y="72" width="10" height="24" rx="3.5" fill={trunk} />
              <polygon points="50,40 25,78 75,78" fill={leafPrimary} />
              <polygon points="50,24 31,58 69,58" fill={leafSecondary} />
            </>
          )}
          {stage === 4 && (
            <>
              <rect x="44" y="68" width="12" height="28" rx="4" fill={trunk} />
              <polygon points="50,36 21,76 79,76" fill={leafPrimary} />
              <polygon points="50,20 26,56 74,56" fill={leafSecondary} />
              <polygon points="50,8 32,36 68,36" fill={leafPrimary} />
              <circle cx="42" cy="48" r="2.6" fill={accent} />
              <circle cx="59" cy="65" r="2.8" fill={accent} />
            </>
          )}
          {stage >= 5 && (
            <>
              <rect x="43" y="68" width="14" height="29" rx="4" fill={trunk} />
              <polygon points="50,42 16,80 84,80" fill={leafPrimary} />
              <polygon points="50,26 22,62 78,62" fill={leafSecondary} />
              <polygon points="50,14 27,44 73,44" fill={leafPrimary} />
              <polygon points="50,4 34,26 66,26" fill={leafSecondary} />
              {/* Glowing ornaments + golden star */}
              <circle cx="38" cy="68" r="3" fill={accent} />
              <circle cx="62" cy="54" r="2.8" fill="#fde047" />
              <circle cx="43" cy="36" r="2.6" fill={accent} />
              <circle cx="58" cy="70" r="2.6" fill="#fef08a" />
              <polygon points="50,1 52.5,6 58,6.5 53.8,10 55,15.5 50,12.5 45,15.5 46.2,10 42,6.5 47.5,6" fill="#fde047" />
            </>
          )}
        </g>
      )}

      {/* PALM FAMILY */}
      {shape === 'palm' && (
        <g>
          {stage === 2 && (
            <>
              <path d="M 49 96 Q 47 78 50 62" fill="none" stroke={trunk} strokeWidth="6.5" strokeLinecap="round" />
              <g transform="translate(50, 62)">
                {[-120, -60, 0, 60].map((deg, idx) => (
                  <path
                    key={deg}
                    d={`M 0 0 Q ${Math.cos((deg * Math.PI) / 180) * 11} ${Math.sin((deg * Math.PI) / 180) * 11 - 6} ${Math.cos((deg * Math.PI) / 180) * 20} ${Math.sin((deg * Math.PI) / 180) * 20 + 4}`}
                    fill="none"
                    stroke={idx % 2 === 0 ? leafPrimary : leafSecondary}
                    strokeWidth="6"
                    strokeLinecap="round"
                  />
                ))}
              </g>
            </>
          )}
          {stage === 3 && (
            <>
              <path d="M 48 96 Q 44 72 51 46" fill="none" stroke={trunk} strokeWidth="8" strokeLinecap="round" />
              <g transform="translate(51, 46)">
                {[-140, -95, -45, 0, 45].map((deg, idx) => (
                  <path
                    key={deg}
                    d={`M 0 0 Q ${Math.cos((deg * Math.PI) / 180) * 15} ${Math.sin((deg * Math.PI) / 180) * 15 - 9} ${Math.cos((deg * Math.PI) / 180) * 28} ${Math.sin((deg * Math.PI) / 180) * 28 + 6}`}
                    fill="none"
                    stroke={idx % 2 === 0 ? leafPrimary : leafSecondary}
                    strokeWidth="7.5"
                    strokeLinecap="round"
                  />
                ))}
              </g>
            </>
          )}
          {stage === 4 && (
            <>
              <path d="M 48 96 Q 42 66 52 34" fill="none" stroke={trunk} strokeWidth="9" strokeLinecap="round" />
              <g transform="translate(52, 34)">
                {[-145, -100, -50, -5, 40, 85].map((deg, idx) => (
                  <path
                    key={deg}
                    d={`M 0 0 Q ${Math.cos((deg * Math.PI) / 180) * 18} ${Math.sin((deg * Math.PI) / 180) * 18 - 10} ${Math.cos((deg * Math.PI) / 180) * 34} ${Math.sin((deg * Math.PI) / 180) * 34 + 6}`}
                    fill="none"
                    stroke={idx % 2 === 0 ? leafPrimary : leafSecondary}
                    strokeWidth="8.5"
                    strokeLinecap="round"
                  />
                ))}
                <circle cx="-4" cy="6" r="4" fill={accent} />
                <circle cx="4" cy="7" r="4" fill={accent} />
              </g>
            </>
          )}
          {stage >= 5 && (
            <>
              <path d="M 46 96 Q 40 62 52 28" fill="none" stroke={trunk} strokeWidth="10" strokeLinecap="round" />
              <path d="M 52 96 Q 58 76 68 58" fill="none" stroke={trunk} strokeWidth="5.5" strokeLinecap="round" />
              <g transform="translate(52, 28)">
                {[-165, -125, -85, -45, -5, 35, 75, 115].map((deg, idx) => (
                  <path
                    key={deg}
                    d={`M 0 0 Q ${Math.cos((deg * Math.PI) / 180) * 20} ${Math.sin((deg * Math.PI) / 180) * 20 - 11} ${Math.cos((deg * Math.PI) / 180) * 37} ${Math.sin((deg * Math.PI) / 180) * 37 + 8}`}
                    fill="none"
                    stroke={idx % 2 === 0 ? leafPrimary : leafSecondary}
                    strokeWidth="8.5"
                    strokeLinecap="round"
                  />
                ))}
                <circle cx="-5" cy="7" r="4.4" fill={accent} />
                <circle cx="5" cy="8" r="4.4" fill={accent} />
                <circle cx="0" cy="11" r="4" fill={accent} />
              </g>
              <g transform="translate(68, 58)">
                {[-120, -60, 0, 60].map((deg) => (
                  <path
                    key={deg}
                    d={`M 0 0 L ${Math.cos((deg * Math.PI) / 180) * 14} ${Math.sin((deg * Math.PI) / 180) * 14}`}
                    stroke={leafSecondary}
                    strokeWidth="4.8"
                    strokeLinecap="round"
                  />
                ))}
              </g>
            </>
          )}
        </g>
      )}

      {/* WILLOW FAMILY */}
      {shape === 'willow' && (
        <g>
          {stage === 2 && (
            <>
              <path d="M 49 96 Q 50 78 50 60" fill="none" stroke={trunk} strokeWidth="6.8" strokeLinecap="round" />
              <ellipse cx="50" cy="54" rx="18" ry="11" fill={leafPrimary} />
              {[36, 50, 64].map((vx) => (
                <path key={vx} d={`M ${vx} 58 Q ${vx - 2} 69 ${vx} 76`} fill="none" stroke={leafSecondary} strokeWidth="2.8" strokeLinecap="round" />
              ))}
            </>
          )}
          {stage === 3 && (
            <>
              <path d="M 47 96 Q 49 74 50 52" fill="none" stroke={trunk} strokeWidth="8.5" strokeLinecap="round" />
              <ellipse cx="50" cy="42" rx="25" ry="16" fill={leafPrimary} />
              <ellipse cx="50" cy="39" rx="18" ry="10" fill={leafSecondary} opacity="0.85" />
              {[30, 40, 50, 60, 70].map((vx, i) => (
                <path key={vx} d={`M ${vx} 46 Q ${vx + (i % 2 === 0 ? -3 : 3)} 64 ${vx} ${74 + (i % 2) * 6}`} fill="none" stroke={i % 2 === 0 ? leafPrimary : leafSecondary} strokeWidth="3.1" strokeLinecap="round" />
              ))}
            </>
          )}
          {stage === 4 && (
            <>
              <path d="M 46 96 Q 48 70 50 48" fill="none" stroke={trunk} strokeWidth="10" strokeLinecap="round" />
              <ellipse cx="50" cy="36" rx="30" ry="20" fill={leafPrimary} />
              <ellipse cx="50" cy="32" rx="22" ry="13" fill={leafSecondary} opacity="0.85" />
              {[24, 34, 46, 58, 68, 76].map((vx, i) => (
                <path
                  key={vx}
                  d={`M ${vx} 42 Q ${vx + (i % 2 === 0 ? -3 : 3)} 64 ${vx} ${76 + (i % 3) * 5}`}
                  fill="none"
                  stroke={i % 2 === 0 ? leafPrimary : leafSecondary}
                  strokeWidth="3.5"
                  strokeLinecap="round"
                />
              ))}
            </>
          )}
          {stage >= 5 && (
            <>
              <path d="M 44 96 Q 48 68 50 44" fill="none" stroke={trunk} strokeWidth="11.5" strokeLinecap="round" />
              <path d="M 49 62 Q 36 52 28 46" fill="none" stroke={trunk} strokeWidth="4.2" strokeLinecap="round" />
              <path d="M 51 60 Q 64 50 72 44" fill="none" stroke={trunk} strokeWidth="4.2" strokeLinecap="round" />
              <ellipse cx="50" cy="32" rx="35" ry="22" fill={leafPrimary} />
              <ellipse cx="50" cy="28" rx="25" ry="14" fill={leafSecondary} opacity="0.9" />
              {[18, 28, 38, 49, 60, 70, 82].map((vx, i) => (
                <g key={vx}>
                  <path
                    d={`M ${vx} 38 Q ${vx + (i % 2 === 0 ? -4 : 4)} 64 ${vx} ${80 + (i % 3) * 4}`}
                    fill="none"
                    stroke={i % 2 === 0 ? leafPrimary : leafSecondary}
                    strokeWidth="3.6"
                    strokeLinecap="round"
                  />
                  {i % 2 === 1 && <circle cx={vx} cy={80 + (i % 3) * 4} r="2.6" fill={accent} />}
                </g>
              ))}
            </>
          )}
        </g>
      )}

      {/* BROADLEAF, SAKURA, MAPLE, FRUIT, BONSAI */}
      {['oak', 'sakura', 'maple', 'fruit', 'bonsai'].includes(shape) && (
        <g>
          {stage === 2 && (
            <>
              <path
                d={shape === 'bonsai' ? 'M 48 96 Q 55 82 47 68' : 'M 50 96 L 50 64'}
                fill="none"
                stroke={trunk}
                strokeWidth="6.5"
                strokeLinecap="round"
              />
              <circle cx="42" cy="60" r="11" fill={leafPrimary} />
              <circle cx="58" cy="58" r="11" fill={leafSecondary} />
              <circle cx="50" cy="50" r="12" fill={leafPrimary} />
            </>
          )}
          {stage === 3 && (
            <>
              <path
                d={shape === 'bonsai' ? 'M 44 96 Q 56 80 46 62 Q 42 54 52 48' : 'M 50 96 L 50 54'}
                fill="none"
                stroke={trunk}
                strokeWidth="9.5"
                strokeLinecap="round"
              />
              <path d="M 50 70 L 36 58" stroke={trunk} strokeWidth="4" strokeLinecap="round" />
              <path d="M 50 66 L 64 56" stroke={trunk} strokeWidth="4" strokeLinecap="round" />
              <circle cx="34" cy="53" r="15" fill={leafPrimary} />
              <circle cx="66" cy="52" r="14.5" fill={leafPrimary} />
              <circle cx="50" cy="36" r="18" fill={leafSecondary} />
              {/* Early buds */}
              <circle cx="38" cy="46" r="2.6" fill={accent} />
              <circle cx="60" cy="44" r="2.6" fill={accent} />
            </>
          )}
          {stage === 4 && (
            <>
              <path
                d={shape === 'bonsai' ? 'M 42 96 Q 58 76 44 58 Q 38 48 52 44' : 'M 50 96 L 50 48'}
                fill="none"
                stroke={trunk}
                strokeWidth={shape === 'bonsai' ? 10 : 12}
                strokeLinecap="round"
              />
              <path d="M 50 68 L 32 52" stroke={trunk} strokeWidth="4.6" strokeLinecap="round" />
              <path d="M 50 64 L 68 50" stroke={trunk} strokeWidth="4.6" strokeLinecap="round" />
              <circle cx="30" cy="48" r="19" fill={leafPrimary} />
              <circle cx="70" cy="48" r="18.5" fill={leafPrimary} />
              <circle cx="50" cy="29" r="22" fill={leafSecondary} />
              <circle cx="48" cy="44" r="17" fill={leafSecondary} opacity="0.72" />
              <circle cx="34" cy="46" r={shape === 'fruit' ? 4.8 : 3.4} fill={accent} />
              <circle cx="54" cy="23" r={shape === 'fruit' ? 4.8 : 3.4} fill={accent} />
              <circle cx="67" cy="49" r={shape === 'fruit' ? 4.8 : 3.4} fill={accent} />
              <circle cx="46" cy="54" r={shape === 'fruit' ? 4.2 : 3} fill={accent} />
            </>
          )}
          {stage >= 5 && (
            <>
              {/* Majestic wide roots + trunk */}
              <path d="M 38 97 Q 45 92 48 82 L 48 44" fill="none" stroke={trunk} strokeWidth="10" strokeLinecap="round" />
              <path d="M 62 97 Q 55 92 52 82 L 52 44" fill="none" stroke={trunk} strokeWidth="10" strokeLinecap="round" />
              <path d="M 50 66 L 26 48" stroke={trunk} strokeWidth="5.4" strokeLinecap="round" />
              <path d="M 50 64 L 74 48" stroke={trunk} strokeWidth="5.4" strokeLinecap="round" />
              {/* Rich multi-tier sanctuary canopy */}
              <circle cx="24" cy="48" r="18" fill={leafPrimary} />
              <circle cx="76" cy="48" r="18" fill={leafPrimary} />
              <circle cx="36" cy="30" r="20" fill={leafSecondary} />
              <circle cx="64" cy="30" r="20" fill={leafSecondary} />
              <circle cx="50" cy="21" r="21" fill={leafPrimary} />
              <circle cx="50" cy="42" r="21" fill={leafSecondary} opacity="0.85" />
              {/* Abundant blossoms / fruits */}
              {[
                [25, 44],
                [38, 25],
                [53, 16],
                [67, 29],
                [77, 46],
                [46, 51],
                [61, 47],
              ].map(([fx, fy], idx) => (
                <circle key={idx} cx={fx} cy={fy} r={shape === 'fruit' ? 4.8 : 3.4} fill={accent} />
              ))}
              {/* Falling petals / leaves floating gracefully */}
              <ellipse cx="17" cy="70" rx="3.4" ry="1.8" fill={leafSecondary} transform="rotate(-30 17 70)" />
              <ellipse cx="83" cy="73" rx="3.4" ry="1.8" fill={accent} transform="rotate(28 83 73)" />
              <ellipse cx="22" cy="82" rx="2.6" ry="1.4" fill={accent} transform="rotate(18 22 82)" />
            </>
          )}
        </g>
      )}

      {/* Ground wildflowers, grass tufts & 5h+ woodland mushroom */}
      <GroundAccents stage={stage} accent={accent} leafSecondary={leafSecondary} />
    </svg>
  );
};

