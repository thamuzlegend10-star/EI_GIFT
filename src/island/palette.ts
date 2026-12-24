export type TimeOfDay = 'dawn' | 'noon' | 'dusk' | 'night';
export type Season = 'spring' | 'summer' | 'autumn' | 'winter';
export type Weather = 'clear' | 'rain' | 'snow' | 'windy';

/**
 * 48-color (plus 3 lantern/snow accent steps) hue-shifted pixel-art palette.
 * Shadows lean cool blue/purple; highlights lean warm yellow/peach.
 * Never pure #000000.
 */
export const RAMPS = {
  grass: ['#234438', '#336243', '#4E864A', '#75A852', '#A3C866'],
  sakura: ['#6F3D58', '#A55A7A', '#D9869E', '#F3BAC6', '#FCE2E6'],
  maple: ['#5A2229', '#8E332C', '#C4532D', '#E6833A', '#F5B55B'],
  pine: ['#1E3738', '#2A4E44', '#3E6E4E', '#5E8E5A'],
  bark: ['#38262B', '#583A35', '#7B5445'],
  wood: ['#3E2924', '#634133', '#8C6044', '#B58458'],
  plaster: ['#8B8898', '#C6C2C4', '#EAE4DA'],
  roof: ['#242738', '#373C52', '#505975', '#74809E'],
  stone: ['#413F4E', '#676473', '#949099', '#C0BCC0'],
  sand: ['#9C744E', '#C89E68', '#E9CB92'],
  water: ['#164454', '#1F6A78', '#33969F', '#62C0BA', '#D8F2EC'],
  earth: ['#3E2828', '#623D32', '#8B5941'],
  lacquer: ['#5C1822', '#9C262B', '#D44237'],
  paper: ['#F2D8A0', '#FFEBB8', '#FFF8DC'],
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
  mul: [number, number, number];
  add: [number, number, number];
  ambientDark: number;
  skyTop: string;
  skyBottom: string;
  cloudAlpha: number;
  lightsOn: boolean;
}

export function getTimeGrade(time: TimeOfDay): GradeProfile {
  switch (time) {
    case 'dawn':
      return {
        mul: [1.04, 0.9, 0.94],
        add: [14, 4, 14],
        ambientDark: 0.14,
        skyTop: '#2E335A',
        skyBottom: '#E09B88',
        cloudAlpha: 0.16,
        lightsOn: true,
      };
    case 'noon':
      return {
        mul: [1, 1, 1],
        add: [0, 0, 0],
        ambientDark: 0,
        skyTop: '#4A89A8',
        skyBottom: '#A6DCE2',
        cloudAlpha: 0.2,
        lightsOn: false,
      };
    case 'dusk':
      return {
        mul: [1.08, 0.78, 0.76],
        add: [18, -6, 12],
        ambientDark: 0.28,
        skyTop: '#2B2444',
        skyBottom: '#D46E5A',
        cloudAlpha: 0.18,
        lightsOn: true,
      };
    case 'night':
      return {
        mul: [0.5, 0.56, 0.82],
        add: [-8, -6, 12],
        ambientDark: 0.58,
        skyTop: '#0E1326',
        skyBottom: '#223254',
        cloudAlpha: 0.12,
        lightsOn: true,
      };
  }
}
