export type AvatarReaction =
  | 'idle'
  | 'coin'
  | 'sip'
  | 'flex'
  | 'wave'
  | 'cheer'
  | 'read'
  | 'celebrate'
  | 'rest'
  | 'lookAway';

export type FaceShape = 'oval' | 'round' | 'heart' | 'square' | 'soft';
export type HairStyle =
  | 'short'
  | 'wavy'
  | 'bun'
  | 'ponytail'
  | 'bob'
  | 'curly'
  | 'long'
  | 'spiky'
  | 'braids'
  | 'afro'
  | 'wolfcut'
  | 'fade';
export type EyeStyle = 'sparkle' | 'happy' | 'calm' | 'almond' | 'wink' | 'glassesEyes';
export type EyebrowStyle = 'natural' | 'arched' | 'soft' | 'bold' | 'straight';
export type BlushStyle = 'none' | 'rosy' | 'sunkissed' | 'glam' | 'freckles' | 'heart';
export type TopStyle =
  | 'tee'
  | 'hoodie'
  | 'sweater'
  | 'blazer'
  | 'dress'
  | 'cardigan'
  | 'tank'
  | 'sundress';
export type BottomStyle = 'jeans' | 'joggers' | 'skirt' | 'shorts' | 'wideLeg' | 'pleated';
export type ShoeStyle = 'sneakers' | 'boots' | 'loafers' | 'sandals' | 'heels' | 'highTops';
export type AccessoryId =
  | 'glasses'
  | 'sunglasses'
  | 'earrings'
  | 'necklace'
  | 'headphones'
  | 'beanie'
  | 'cap'
  | 'bow'
  | 'crown'
  | 'scarf'
  | 'sparkles'
  | 'bandaid';

export interface HumanAvatarConfig {
  name: string;
  skinTone: string;
  faceShape: FaceShape;
  hairStyle: HairStyle;
  hairColor: string;
  eyeStyle: EyeStyle;
  eyeColor: string;
  eyebrowStyle: EyebrowStyle;
  blushStyle: BlushStyle;
  blushColor: string;
  lipColor: string;
  topStyle: TopStyle;
  topColor: string;
  bottomStyle: BottomStyle;
  bottomColor: string;
  shoeStyle: ShoeStyle;
  shoeColor: string;
  accessories: AccessoryId[];
  bgColor: string;
  voiceEnabled: boolean;
  voiceName: string;
  voicePitch: number;
  voiceRate: number;
}

export const SKIN_TONES = [
  '#FDE7DC', '#F8D5C2', '#F1C2A5', '#E6AD87', '#D6966C',
  '#C27E54', '#A66640', '#8A5130', '#6B3D24', '#4F2B19',
];

export const HAIR_COLORS = [
  '#1C1917', '#3B2820', '#5C3A24', '#855331', '#B57B45',
  '#DEC08A', '#9A3412', '#C2410C', '#6B21A8', '#BE185D',
  '#0E7490', '#94A3B8', '#F472B6', '#38BDF8', '#E2E8F0',
];

export const EYE_COLORS = [
  '#1E293B', '#451A03', '#713F12', '#166534', '#0369A1',
  '#6D28D9', '#0F766E', '#475569', '#A16207', '#BE123C',
];

export const BLUSH_COLORS = [
  '#FB7185', '#F472B6', '#F9A8D4', '#FDA4AF', '#FB923C',
  '#E879F9', '#F59E0B', '#EF4444',
];

export const LIP_COLORS = [
  '#C26D6B', '#E11D48', '#DB2777', '#F43F5E', '#B45353',
  '#9D174D', '#D97706', '#A16207', '#7F1D1D', '#F472B6',
];

export const GARMENT_COLORS = [
  '#18181B', '#FFFFFF', '#2563EB', '#3B82F6', '#0EA5E9',
  '#10B981', '#16A34A', '#F59E0B', '#FACC15', '#F97316',
  '#EF4444', '#F43F5E', '#EC4899', '#A855F7', '#7C3AED',
  '#64748B', '#D6D3D1', '#78350F', '#14B8A6', '#FCA5A5',
];

export const AVATAR_BG_SWATCHES = [
  'linear-gradient(135deg, #fde68a 0%, #fca5a5 100%)',
  'linear-gradient(135deg, #bae6fd 0%, #c4b5fd 100%)',
  'linear-gradient(135deg, #bbf7d0 0%, #99f6e4 100%)',
  'linear-gradient(135deg, #fbcfe8 0%, #fde68a 100%)',
  'linear-gradient(135deg, #e0e7ff 0%, #f5d0fe 100%)',
  'linear-gradient(135deg, #fed7aa 0%, #fbcfe8 100%)',
  'linear-gradient(135deg, #312e81 0%, #6d28d9 100%)',
  'linear-gradient(135deg, #0f172a 0%, #1e3a8a 100%)',
];

export const ACCESSORY_OPTIONS: { id: AccessoryId; label: string }[] = [
  { id: 'glasses', label: 'Glasses' },
  { id: 'sunglasses', label: 'Shades' },
  { id: 'earrings', label: 'Hoops' },
  { id: 'necklace', label: 'Pearl Chain' },
  { id: 'headphones', label: 'Headphones' },
  { id: 'beanie', label: 'Beanie' },
  { id: 'cap', label: 'Cap' },
  { id: 'bow', label: 'Ribbon Bow' },
  { id: 'crown', label: 'Mini Crown' },
  { id: 'scarf', label: 'Cozy Scarf' },
  { id: 'sparkles', label: 'Aura Sparkle' },
  { id: 'bandaid', label: 'Cute Patch' },
];

export const DEFAULT_AVATAR_CONFIG: HumanAvatarConfig = {
  name: 'You',
  skinTone: '#E6AD87',
  faceShape: 'oval',
  hairStyle: 'wavy',
  hairColor: '#3B2820',
  eyeStyle: 'sparkle',
  eyeColor: '#451A03',
  eyebrowStyle: 'soft',
  blushStyle: 'rosy',
  blushColor: '#FB7185',
  lipColor: '#C26D6B',
  topStyle: 'hoodie',
  topColor: '#7C3AED',
  bottomStyle: 'jeans',
  bottomColor: '#2563EB',
  shoeStyle: 'sneakers',
  shoeColor: '#FFFFFF',
  accessories: ['earrings', 'sparkles'],
  bgColor: AVATAR_BG_SWATCHES[1],
  voiceEnabled: false,
  voiceName: '',
  voicePitch: 1.05,
  voiceRate: 1.02,
};

export const AVATAR_PRESETS: { name: string; config: Partial<HumanAvatarConfig> }[] = [
  {
    name: 'Cozy Scholar',
    config: {
      hairStyle: 'bun',
      hairColor: '#3B2820',
      topStyle: 'cardigan',
      topColor: '#16A34A',
      bottomStyle: 'pleated',
      bottomColor: '#64748B',
      shoeStyle: 'loafers',
      shoeColor: '#78350F',
      accessories: ['glasses', 'scarf'],
      blushStyle: 'sunkissed',
      bgColor: AVATAR_BG_SWATCHES[2],
    },
  },
  {
    name: 'Pop Star',
    config: {
      hairStyle: 'wolfcut',
      hairColor: '#BE185D',
      topStyle: 'dress',
      topColor: '#EC4899',
      bottomStyle: 'skirt',
      bottomColor: '#18181B',
      shoeStyle: 'boots',
      shoeColor: '#18181B',
      accessories: ['earrings', 'necklace', 'sparkles'],
      blushStyle: 'glam',
      lipColor: '#E11D48',
      bgColor: AVATAR_BG_SWATCHES[4],
    },
  },
  {
    name: 'Streetwear',
    config: {
      hairStyle: 'fade',
      hairColor: '#1C1917',
      topStyle: 'hoodie',
      topColor: '#18181B',
      bottomStyle: 'joggers',
      bottomColor: '#64748B',
      shoeStyle: 'highTops',
      shoeColor: '#EF4444',
      accessories: ['cap', 'headphones'],
      blushStyle: 'none',
      bgColor: AVATAR_BG_SWATCHES[0],
    },
  },
  {
    name: 'Sunny Artist',
    config: {
      hairStyle: 'curly',
      hairColor: '#9A3412',
      topStyle: 'sundress',
      topColor: '#FACC15',
      bottomStyle: 'wideLeg',
      bottomColor: '#FFFFFF',
      shoeStyle: 'sandals',
      shoeColor: '#D97706',
      accessories: ['bow'],
      blushStyle: 'freckles',
      bgColor: AVATAR_BG_SWATCHES[5],
    },
  },
];
