export type TimeOfDay = 'dawn' | 'noon' | 'dusk' | 'night';
export type Season = 'spring' | 'summer' | 'autumn' | 'winter';
export type Weather = 'clear' | 'rain' | 'snow' | 'windy';

/**
 * 48-color (plus 3 lantern/snow accent steps) hue-shifted pixel-art palette.
 * Shadows lean cool blue/purple; highlights lean warm yellow/peach.
 * Never pure #000000.
 */
export const RAMPS = {
  grass: ['#1E3A3C', '#2D5944', '#4B8249', '#77A950', '#AFC95F'],
  sakura: ['#64314E', '#A85075', '#DC7E9A', '#F4B4C6', '#FDE2E8'],
  maple: ['#5A2229', '#8E332C', '#C4532D', '#E6833A', '#F5B55B'],
  pine: ['#152B36', '#214541', '#34664B', '#578E53', '#84B059'],
  bark: ['#362026', '#5E342D', '#8C4E3C'],
  wood: ['#3B2622', '#613E30', '#8E5F42', '#B98A5C'],
  thatch: ['#523420', '#7D532B', '#AE7D3B', '#D5A756', '#ECCB79'],
  plaster: ['#888498', '#C8C2C6', '#F0EAE2'],
  roof: ['#23283F', '#384162', '#526087', '#7A8BB3'],
  stone: ['#3F3D4F', '#6B6779', '#9E97A1', '#CFC3C2'],
  sand: ['#9C744E', '#C89B67', '#E8C593'],
  water: ['#164454', '#1F6A78', '#33969F', '#62C0BA', '#D8F2EC'],
  earth: ['#3D2627', '#673A2E', '#9C5639'],
  lacquer: ['#561620', '#9E2328', '#DC3E32'],
  paper: ['#F0CF8E', '#FFE6A3', '#FFF7D6'],
  snow: ['#9AA8C4', '#C6D2E4', '#EEF3F9'],
} as const;

export type RampName = keyof typeof RAMPS;

/** 4x4 Bayer threshold matrix normalized to 0..15 */
export const BAYER_4X4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

export function bayerThreshold(x: number, y: number): number {
  return BAYER_4X4[((y % 4) + 4) % 4][((x % 4) + 4) % 4] / 16;
}

export function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function getGrassRamp(season: Season): readonly string[] {
  if (season === 'spring') return RAMPS.grass;
  if (season === 'summer') return ['#1E4036', '#2C5C3F', '#437C46', '#679B4C', '#93BE60'];
  if (season === 'autumn') return ['#423B2B', '#675835', '#967A3F', '#C19D4D', '#DFBF6B'];
  return ['#6D7C91', '#95A6BC', '#BAC9D9', '#DAE4EE', '#F0F5FA'];
}

export function getSakuraRamp(season: Season): readonly string[] {
  if (season === 'spring') return RAMPS.sakura;
  if (season === 'summer') return ['#23483A', '#346848', '#508E50', '#79B15E', '#A7D275'];
  if (season === 'autumn') return ['#5A2E2B', '#8C4931', '#C16E35', '#E29E46', '#F5C86B'];
  return ['#534654', '#796B7B', '#A59CB0', '#D0D6E4', '#EEF3F9'];
}

export function getMapleRamp(season: Season): readonly string[] {
  if (season === 'autumn') return RAMPS.maple;
  if (season === 'spring') return ['#3C593A', '#567E44', '#7BA54E', '#A6C862', '#CBE084'];
  if (season === 'summer') return ['#214536', '#336744', '#4B8B4B', '#70AF58', '#98CE72'];
  return ['#554652', '#7D6E7D', '#A7A0B4', '#CFD6E4', '#EEF3F9'];
}

export function getPaddyColor(season: Season, step: number): string {
  if (season === 'spring') return ['#2B5D5A', '#417F66', '#6AA562'][step] ?? '#6AA562';
  if (season === 'summer') return ['#28563E', '#3F7D46', '#6FA94E'][step] ?? '#6FA94E';
  if (season === 'autumn') return ['#6B532B', '#A88235', '#DFB84A'][step] ?? '#DFB84A';
  return ['#4F5D6E', '#75889E', '#B4C6D8'][step] ?? '#B4C6D8';
}

export interface GradeProfile {
  skyTop: string;
  skyMid: string;
  skyBottom: string;
  horizonBand: string;
  oceanDeep: string;
  horizonMountain: string;
  sunColor: string;
  sunHalo: string;
  sunFracX: number;
  sunFracY: number;
  stars: boolean;
  crescent: boolean;
  /** Color multiply tint over the world for rich shadows */
  multiplyColor: string;
  multiplyAlpha: number;
  /** Diagonal top-left sunlit gradient wash */
  sunWash: string;
  sunWashAlpha: number;
  /** Diagonal bottom-right shadow gradient wash */
  shadowWash: string;
  shadowWashAlpha: number;
  cloudAlpha: number;
  lightsOn: boolean;
}

export function getTimeGrade(time: TimeOfDay): GradeProfile {
  switch (time) {
    case 'dawn':
      return {
        skyTop: '#2E3561',
        skyMid: '#7B5C85',
        skyBottom: '#E99B83',
        horizonBand: '#F7C998',
        oceanDeep: '#20455D',
        horizonMountain: '#4B456B',
        sunColor: '#FFF1CC',
        sunHalo: '#F5B98A',
        sunFracX: 0.22,
        sunFracY: 0.17,
        stars: true,
        crescent: false,
        multiplyColor: '#B896B5',
        multiplyAlpha: 0.18,
        sunWash: '#FFB885',
        sunWashAlpha: 0.16,
        shadowWash: '#2F2C5C',
        shadowWashAlpha: 0.14,
        cloudAlpha: 0.14,
        lightsOn: true,
      };
    case 'noon':
      return {
        skyTop: '#3674A3',
        skyMid: '#5DA6C6',
        skyBottom: '#A6DFE4',
        horizonBand: '#D8F0E8',
        oceanDeep: '#164454',
        horizonMountain: '#3E6E80',
        sunColor: '#FFFBE6',
        sunHalo: '#D4EFE6',
        sunFracX: 0.2,
        sunFracY: 0.1,
        stars: false,
        crescent: false,
        multiplyColor: '#FFFFFF',
        multiplyAlpha: 0,
        sunWash: '#FFEFA8',
        sunWashAlpha: 0.13,
        shadowWash: '#1A2D54',
        shadowWashAlpha: 0.11,
        cloudAlpha: 0.2,
        lightsOn: false,
      };
    case 'dusk':
      return {
        skyTop: '#232046',
        skyMid: '#6E3E66',
        skyBottom: '#D96D59',
        horizonBand: '#F5B06B',
        oceanDeep: '#19314A',
        horizonMountain: '#39284C',
        sunColor: '#FFE8AD',
        sunHalo: '#EE8C5E',
        sunFracX: 0.2,
        sunFracY: 0.19,
        stars: true,
        crescent: false,
        multiplyColor: '#7D4F72',
        multiplyAlpha: 0.28,
        sunWash: '#FF985C',
        sunWashAlpha: 0.2,
        shadowWash: '#1D183D',
        shadowWashAlpha: 0.24,
        cloudAlpha: 0.14,
        lightsOn: true,
      };
    case 'night':
      return {
        skyTop: '#0B1024',
        skyMid: '#131D3A',
        skyBottom: '#1C2B50',
        horizonBand: '#233459',
        oceanDeep: '#0D2032',
        horizonMountain: '#14213B',
        sunColor: '#F3F4FA',
        sunHalo: '#6C8AB8',
        sunFracX: 0.78,
        sunFracY: 0.11,
        stars: true,
        crescent: true,
        multiplyColor: '#2E4170',
        multiplyAlpha: 0.56,
        sunWash: '#7B9FD6',
        sunWashAlpha: 0.05,
        shadowWash: '#080C1C',
        shadowWashAlpha: 0.28,
        cloudAlpha: 0.08,
        lightsOn: true,
      };
  }
}
