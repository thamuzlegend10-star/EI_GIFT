import { RAMPS, bayerThreshold } from './palette';
import { PixelBuf, type SpriteCanvas, compositeOver } from './flora';

/**
 * Architectural Shape Grammar Engine for 2:1 isometric Japanese buildings.
 * Compositional production rules:
 *   Building -> Plinth + Steps + Veranda? + WallBays + Openings + Roof + Trim + Ornaments
 * All roofs use exact halfU/halfV vertex mapping so eaves, ridges & gable walls align flush.
 */
export interface BuildingGrammar {
  kind: 'shrine' | 'house' | 'kura' | 'watermill';
  hw: number;
  hd: number;
  wallH: number;
  roofH: number;
  ohU: number;
  ohV: number;
  roofStyle: 'tile' | 'thatch';
  wallL: string;
  wallR: string;
  pillarCol: string;
  wainscot?: 'namako' | 'timber';
  hasVeranda?: boolean;
  hasSteps?: boolean;
  hasChimney?: boolean;
  hasChigi?: boolean;
  hasLanterns?: boolean;
  hasWheel?: boolean;
}

export const BUILDING_RULES: Record<BuildingGrammar['kind'], BuildingGrammar> = {
  shrine: {
    kind: 'shrine',
    hw: 22,
    hd: 11,
    wallH: 18,
    roofH: 14,
    ohU: 3,
    ohV: 3,
    roofStyle: 'tile',
    wallL: RAMPS.lacquer[2],
    wallR: RAMPS.lacquer[1],
    pillarCol: RAMPS.lacquer[0],
    hasVeranda: true,
    hasSteps: true,
    hasChigi: true,
    hasLanterns: true,
  },
  house: {
    kind: 'house',
    hw: 22,
    hd: 11,
    wallH: 16,
    roofH: 13,
    ohU: 3,
    ohV: 3,
    roofStyle: 'tile',
    wallL: RAMPS.plaster[2],
    wallR: RAMPS.plaster[1],
    pillarCol: RAMPS.wood[1],
    wainscot: 'timber',
    hasSteps: true,
    hasChimney: true,
    hasLanterns: true,
  },
  kura: {
    kind: 'kura',
    hw: 18,
    hd: 9,
    wallH: 23,
    roofH: 14,
    ohU: 3,
    ohV: 3,
    roofStyle: 'tile',
    wallL: RAMPS.plaster[2],
    wallR: RAMPS.plaster[1],
    pillarCol: RAMPS.wood[1],
    wainscot: 'namako',
  },
  watermill: {
    kind: 'watermill',
    hw: 22,
    hd: 11,
    wallH: 16,
    roofH: 15,
    ohU: 3,
    ohV: 3,
    roofStyle: 'thatch',
    wallL: RAMPS.wood[2],
    wallR: RAMPS.wood[1],
    pillarCol: RAMPS.wood[0],
    wainscot: 'timber',
    hasWheel: true,
  },
};

export function drawIsoBox(
  b: PixelBuf,
  cx: number,
  cy: number,
  hw: number,
  hd: number,
  h: number,
  top: string,
  left: string,
  right: string
) {
  for (let x = -hw; x <= 0; x++) {
    const yBot = cy + Math.floor(((x + hw) * hd) / hw);
    for (let y = yBot - h; y <= yBot; y++) {
      b.color(left);
      b.px(cx + x, y);
    }
  }
  for (let x = 0; x <= hw; x++) {
    const yBot = cy + hd - Math.floor((x * hd) / hw);
    for (let y = yBot - h; y <= yBot; y++) {
      b.color(right);
      b.px(cx + x, y);
    }
  }
  for (let x = -hw; x <= hw; x++) {
    const maxY = hd - Math.floor((Math.abs(x) * hd) / hw);
    for (let y = -maxY; y <= maxY; y++) {
      b.color(top);
      b.px(cx + x, cy - h + y);
    }
  }
}

export function generateBuildingFromGrammar(
  rule: BuildingGrammar,
  snowy: boolean,
  lightsOn: boolean,
  wetRain: boolean,
  variant: number,
  frame: number
): SpriteCanvas {
  const b = new PixelBuf(82, 86);
  const cx = 41;
  const baseY = 71;
  const { hw, hd, wallH, roofH, ohU, ohV } = rule;
  const isThatch = rule.roofStyle === 'thatch';

  const roofRamp = snowy ? RAMPS.snow : isThatch ? RAMPS.thatch : RAMPS.roof;
  const roofLit = roofRamp[roofRamp.length - 1];
  const roofMid = roofRamp[Math.min(2, roofRamp.length - 1)];
  const roofShade = roofRamp[1];
  const roofDark = roofRamp[0];

  // Ground Ambient Occlusion ring tight against masonry plinth
  b.ditherEllipse(cx, baseY + 1, hw + 5, hd + 3, '#11192A', 120);

  // Rule 1: Cut-stone PBR ashlar plinth with mortar joints & top bevel
  drawIsoBox(b, cx, baseY, hw + 3, hd + 2, 5, RAMPS.stone[3], RAMPS.stone[2], RAMPS.stone[1]);
  b.color(RAMPS.stone[0]);
  for (let mx = -hw; mx < 0; mx += 6) {
    const sy = baseY + Math.floor(((mx + hw + 3) * (hd + 2)) / (hw + 3));
    b.rect(cx + mx, sy - 4, 1, 4);
  }
  for (let mx = 4; mx < hw + 1; mx += 6) {
    const sy = baseY + hd + 2 - Math.floor((mx * (hd + 2)) / (hw + 3));
    b.rect(cx + mx, sy - 4, 1, 4);
  }
  // Rain wetness specular glint along plinth top edge
  if (wetRain && !snowy) {
    b.color('#C8E8F0', 140);
    for (let x = -hw; x < 0; x += 4) {
      const sy = baseY - 5 + Math.floor(((x + hw + 3) * (hd + 2)) / (hw + 3));
      b.px(cx + x, sy);
    }
  }

  // Rule 2: Entry steps
  if (rule.hasSteps) {
    drawIsoBox(b, cx - 10, baseY + 7, 5, 2, 2, RAMPS.stone[3], RAMPS.stone[2], RAMPS.stone[1]);
  }

  // Rule 3: Main wall mass with vertical texture bias
  drawIsoBox(b, cx, baseY - 5, hw, hd, wallH, RAMPS.plaster[2], rule.wallL, rule.wallR);

  // Wainscoting production rule (Namako-kabe or weathered vertical timber planks)
  if (rule.wainscot === 'namako') {
    for (let x = -hw + 1; x < 0; x++) {
      const yBot = baseY - 5 + Math.floor(((x + hw) * hd) / hw);
      for (let h = 0; h < 8; h++) {
        b.color((x + h) % 4 === 0 || (x - h) % 4 === 0 ? RAMPS.plaster[2] : RAMPS.roof[0]);
        b.px(cx + x, yBot - h);
      }
    }
    for (let x = 0; x < hw; x++) {
      const yBot = baseY - 5 + hd - Math.floor((x * hd) / hw);
      for (let h = 0; h < 8; h++) {
        b.color((x + h) % 4 === 0 || (x - h) % 4 === 0 ? RAMPS.plaster[1] : RAMPS.roof[0]);
        b.px(cx + x, yBot - h);
      }
    }
  } else if (rule.wainscot === 'timber') {
    b.color(RAMPS.wood[1]);
    for (let x = -hw + 1; x < 0; x += 2) {
      const yBot = baseY - 5 + Math.floor(((x + hw) * hd) / hw);
      b.rect(cx + x, yBot - 6, 1, 6);
    }
    b.color(RAMPS.wood[0]);
    for (let x = 1; x < hw; x += 2) {
      const yBot = baseY - 5 + hd - Math.floor((x * hd) / hw);
      b.rect(cx + x, yBot - 6, 1, 6);
    }
  }

  // Structural corner & bay pillars
  b.color(rule.pillarCol);
  for (const bx of [-hw, -Math.round(hw / 2), 0, Math.round(hw / 2), hw - 1]) {
    const yBot =
      bx <= 0
        ? baseY - 5 + Math.floor(((bx + hw) * hd) / hw)
        : baseY - 5 + hd - Math.floor((bx * hd) / hw);
    b.rect(cx + bx, yBot - wallH, 1, wallH + 1);
  }

  // Rule 4: Translucent glowing shoji lattice doors & windows
  const winCore = lightsOn ? RAMPS.paper[2] : rule.kind === 'shrine' ? RAMPS.paper[0] : RAMPS.wood[0];
  const winMid = lightsOn ? RAMPS.paper[1] : RAMPS.wood[1];
  const winEdge = lightsOn ? RAMPS.paper[0] : RAMPS.wood[0];

  for (let dx = 0; dx < 9; dx++) {
    const drop = Math.floor(dx / 2);
    const isFrame = dx === 0 || dx === 4 || dx === 8;
    b.color(isFrame ? RAMPS.wood[0] : winEdge);
    b.rect(cx - 14 + dx, baseY - 13 + drop, 1, 10);
    if (!isFrame) {
      for (let ly = 0; ly < 8; ly++) {
        // Warm interior translucency gradient (brightest near center)
        const c = ly >= 2 && ly <= 5 ? winCore : winMid;
        b.color(c);
        b.px(cx - 14 + dx, baseY - 12 + drop + ly);
      }
      if (rule.kind === 'shrine') {
        b.color(RAMPS.lacquer[1]);
        b.px(cx - 14 + dx, baseY - 9 + drop);
        b.px(cx - 14 + dx, baseY - 6 + drop);
      }
    }
  }

  if (rule.kind === 'kura' || variant === 0) {
    const wyOff = rule.kind === 'kura' ? 14 : 9;
    for (let dx = 0; dx < 7; dx++) {
      const rise = Math.floor(dx / 2);
      b.color(dx === 0 || dx === 6 ? RAMPS.wood[1] : winMid);
      b.rect(cx + 5 + dx, baseY - wyOff - rise, 1, 5);
      if (dx >= 1 && dx <= 5) {
        b.color(dx === 3 ? RAMPS.wood[1] : winCore);
        b.rect(cx + 5 + dx, baseY - wyOff + 1 - rise, 1, 3);
      }
    }
  }

  // Veranda balustrade, offering box & bell rope
  if (rule.hasVeranda) {
    b.color(RAMPS.lacquer[2]);
    for (let x = -hw; x <= 0; x++) {
      const ry = baseY - 4 + Math.floor(((x + hw) * hd) / hw);
      b.px(cx + x, ry - 4);
      if (x % 4 === 0) b.rect(cx + x, ry - 4, 1, 4);
    }
    b.color(RAMPS.wood[2]);
    b.rect(cx - 13, baseY - 3, 6, 3);
    b.color(RAMPS.paper[1]);
    b.px(cx - 10, baseY - 14);
    b.color(RAMPS.plaster[2]);
    b.line(cx - 10, baseY - 13, cx - 10, baseY - 6);
  }

  // Stone chimney for cozy farmhouse smoke
  if (rule.hasChimney) {
    b.color(RAMPS.stone[1]);
    b.rect(cx + 12, baseY - 41, 5, 13);
    b.color(RAMPS.stone[2]);
    b.rect(cx + 12, baseY - 41, 2, 13);
    b.color(RAMPS.stone[3]);
    b.rect(cx + 11, baseY - 42, 7, 2);
    if (snowy) {
      b.color(RAMPS.snow[2]);
      b.rect(cx + 11, baseY - 43, 6, 1);
    }
  }

  // Rule 5: Exact 2:1 isometric gabled roof (kirizuma / kayabuki)
  const eaveBaseY = baseY - 5 - wallH;
  const halfU = hw / 2;
  const halfV = hw / 2;
  const roofLayer = new PixelBuf(82, 86);

  const roofPt = (du: number, dv: number): [number, number] => {
    const absV = Math.abs(dv);
    const t = absV / halfV;
    const z = isThatch
      ? roofH * (1 - t * 0.96)
      : roofH * (1 - t + 0.14 * t * (1 - t));
    return [
      Math.round(cx + du - dv),
      Math.round(eaveBaseY + (du + dv) * 0.5 - z),
    ];
  };

  // Back slope
  for (let du = -(halfU + ohU); du <= halfU + ohU; du += 0.5) {
    const rib = !isThatch && !snowy && Math.round(du + 40) % 3 === 0;
    for (let dv = -(halfV + ohV); dv <= 0; dv += 0.5) {
      const [px, py] = roofPt(du, dv);
      const isEave = dv <= -(halfV + ohV - 0.8);
      roofLayer.color(
        snowy
          ? isEave ? RAMPS.snow[0] : RAMPS.snow[1]
          : isThatch
          ? Math.floor(-dv) % 4 === 3 ? RAMPS.thatch[0] : RAMPS.thatch[1]
          : isEave ? roofDark : rib ? roofDark : roofShade
      );
      roofLayer.px(px, py);
    }
  }

  // Triangular gable wall end
  for (let dv = -halfV; dv <= halfV; dv += 0.5) {
    const [gx, gyTop] = roofPt(halfU, dv);
    const gyBase = Math.round(eaveBaseY + (halfU + dv) * 0.5);
    roofLayer.color(
      rule.kind === 'shrine'
        ? RAMPS.lacquer[1]
        : rule.kind === 'watermill'
        ? RAMPS.wood[1]
        : RAMPS.plaster[1]
    );
    for (let y = gyTop; y <= gyBase; y++) roofLayer.px(gx, y);
    if (Math.abs(dv) < 2 && rule.kind === 'kura') {
      roofLayer.color(RAMPS.roof[0]);
      roofLayer.px(gx, gyBase - 4);
      roofLayer.px(gx, gyBase - 5);
    }
  }

  // Broad viewer-facing sunlit slope with PBR rain specular sheen
  for (let du = -(halfU + ohU); du <= halfU + ohU; du += 0.5) {
    const rib = Math.round(du + 40) % 3 === 0;
    const isGableEdge = du >= halfU + ohU - 0.8 || du <= -(halfU + ohU - 0.8);
    for (let dv = 0; dv <= halfV + ohV; dv += 0.5) {
      const [px, py] = roofPt(du, dv);
      const isEave = dv >= halfV + ohV - 0.8;
      let col: string;
      if (snowy) {
        col = isEave ? RAMPS.snow[0] : dv < halfV * 0.45 ? RAMPS.snow[2] : RAMPS.snow[1];
      } else if (isThatch) {
        col = isEave
          ? RAMPS.thatch[0]
          : isGableEdge
          ? RAMPS.thatch[1]
          : Math.floor(dv) % 4 === 3
          ? RAMPS.thatch[1]
          : rib
          ? RAMPS.thatch[2]
          : dv < 5
          ? RAMPS.thatch[4]
          : RAMPS.thatch[3];
      } else {
        const wetGlint = wetRain && !rib && dv > 1 && dv < 6 && bayerThreshold(px, py) > 0.72;
        col = wetGlint
          ? '#9CC6DA'
          : isEave
          ? roofDark
          : isGableEdge
          ? rule.kind === 'shrine' ? RAMPS.lacquer[2] : RAMPS.roof[3]
          : rib
          ? roofShade
          : dv < 3.5
          ? roofLit
          : roofMid;
      }
      roofLayer.color(col);
      roofLayer.px(px, py);
    }
  }

  // Crisp bargeboard trim & heavy ridge cap
  const trimCol = snowy
    ? RAMPS.snow[2]
    : rule.kind === 'shrine'
    ? RAMPS.lacquer[2]
    : isThatch
    ? RAMPS.thatch[0]
    : RAMPS.roof[3];
  for (let dv = -(halfV + ohV); dv <= halfV + ohV; dv += 0.5) {
    const [bx, by] = roofPt(halfU + ohU, dv);
    roofLayer.color(trimCol);
    roofLayer.px(bx, by);
    roofLayer.color(roofDark);
    roofLayer.px(bx, by + 1);
  }
  for (let du = -(halfU + ohU); du <= halfU + ohU; du += 0.5) {
    const [rx, ry] = roofPt(du, 0);
    roofLayer.color(
      snowy
        ? RAMPS.snow[2]
        : rule.kind === 'shrine'
        ? RAMPS.lacquer[2]
        : isThatch
        ? RAMPS.thatch[1]
        : RAMPS.roof[0]
    );
    roofLayer.rect(rx, ry - 2, 1, 3);
    roofLayer.color(
      snowy ? RAMPS.snow[2] : rule.kind === 'shrine' ? RAMPS.paper[1] : isThatch ? RAMPS.thatch[4] : RAMPS.roof[3]
    );
    roofLayer.px(rx, ry - 2);
  }

  if (!snowy && !isThatch && rule.kind !== 'shrine') {
    for (const endU of [-(halfU + ohU), halfU + ohU]) {
      const [ox, oy] = roofPt(endU, 0);
      roofLayer.color(RAMPS.plaster[2]);
      roofLayer.rect(ox - 1, oy - 3, 2, 2);
    }
  }
  if (snowy) {
    roofLayer.color(RAMPS.water[4]);
    for (let du = -halfU; du <= halfU; du += 5) {
      const [ix, iy] = roofPt(du, halfV + ohV);
      roofLayer.rect(ix, iy + 1, 1, du % 2 === 0 ? 2 : 1);
    }
  }

  roofLayer.cleanOrphans();
  roofLayer.selOut(roofDark, roofLit);

  // Soft AO shadow cast from overhanging eaves onto facade
  b.color('#141E34', 120);
  for (let x = -hw; x <= 0; x++) {
    const yOff = Math.floor(((x + hw) * hd) / hw);
    b.px(cx + x, eaveBaseY + yOff + 1);
    b.px(cx + x, eaveBaseY + yOff + 2);
  }
  compositeOver(b, roofLayer);

  // Rule 6: Shrine ornaments (chigi finials & katsuogi logs)
  if (rule.hasChigi) {
    for (const rEnd of [-(halfU + ohU - 2), halfU + ohU - 2]) {
      const [fx, fy] = roofPt(rEnd, 0);
      b.color(RAMPS.lacquer[2]);
      b.line(fx - 3, fy - 7, fx + 3, fy + 1);
      b.line(fx + 3, fy - 7, fx - 3, fy + 1);
      b.color(RAMPS.paper[1]);
      b.px(fx - 3, fy - 7);
      b.px(fx + 3, fy - 7);
    }
    for (const ku of [-6, 0, 6]) {
      const [kx, ky] = roofPt(ku, 0);
      b.color(RAMPS.paper[1]);
      b.rect(kx - 1, ky - 4, 4, 2);
    }
  }

  // Hanging vermilion lanterns under front eave
  if (rule.hasLanterns) {
    for (const lu of [-6, 4]) {
      const [lx, ly] = roofPt(lu, halfV + 1.5);
      b.color(lightsOn ? RAMPS.paper[2] : RAMPS.lacquer[2]);
      b.rect(lx - 1, ly + 1, 3, 4);
      b.color(RAMPS.wood[0]);
      b.px(lx, ly);
      b.px(lx, ly + 5);
    }
  }

  // Turning 8-frame waterwheel dipped into the adjacent stream
  if (rule.hasWheel) {
    const wx = cx + 19;
    const wy = baseY - 2;
    const rx = 5;
    const ry = 9;
    b.color(RAMPS.wood[0]);
    b.rect(cx + 12, wy - 1, 7, 3);
    b.color(RAMPS.wood[2]);
    b.rect(cx + 12, wy - 1, 7, 1);

    const rot = (frame / 8) * Math.PI * 2;
    b.color(RAMPS.wood[1]);
    for (let k = 0; k < 6; k++) {
      const ang = rot + (k * Math.PI * 2) / 6;
      b.line(wx, wy, wx + Math.round(Math.cos(ang) * rx), wy + Math.round(Math.sin(ang) * ry));
    }
    b.color(RAMPS.wood[0]);
    for (let a = 0; a < 28; a++) {
      const ang = (a / 28) * Math.PI * 2;
      b.px(wx + Math.round(Math.cos(ang) * rx), wy + Math.round(Math.sin(ang) * ry));
      b.px(wx + Math.round(Math.cos(ang) * (rx - 1)), wy + Math.round(Math.sin(ang) * (ry - 1)));
    }
    for (let k = 0; k < 6; k++) {
      const ang = rot + (k * Math.PI * 2) / 6;
      const px = wx + Math.round(Math.cos(ang) * rx);
      const py = wy + Math.round(Math.sin(ang) * ry);
      b.color(RAMPS.wood[3]);
      b.rect(px - 1, py, 2, 1);
      if (Math.sin(ang) > -0.25 && Math.cos(ang) > -0.2) {
        b.color(RAMPS.water[4]);
        b.px(px + 1, py + 1);
      }
    }
    b.color(RAMPS.wood[3]);
    b.rect(wx - 1, wy - 1, 3, 3);
    const splash = frame % 2;
    b.color(RAMPS.water[2]);
    b.line(wx - 5, wy + ry + 1, wx + 4, wy + ry - 3);
    b.line(wx - 4, wy + ry + 2, wx + 5, wy + ry - 2);
    b.color(RAMPS.water[4]);
    b.line(wx - 3 + splash, wy + ry + 1, wx + 3 + splash, wy + ry - 2);
    b.px(wx + 4, wy + ry - 3 + splash);
    b.px(wx - 4, wy + ry + splash);
  }

  return b.toCanvas(cx, baseY);
}
