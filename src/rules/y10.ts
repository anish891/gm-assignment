// Every number the engine uses, as data. Sources and confidence: research.md, DECISIONS.md.
// Confidence: V = verified in a primary or translated legal text, S = single secondary source,
// C = corroborated by two or more secondary sources, A = our working assumption (no legal source).

export type Confidence = 'V' | 'S' | 'C' | 'A'
export type BuildingType = 'condo' | 'lowrise'

export interface Rule {
  id: string
  title: string
  value: number
  unit: string
  clause: string
  source: string
  confidence: Confidence
  appliesTo: BuildingType[]
  note?: string
}

const GAZ = '2013 Bangkok Comprehensive Plan, Royal Gazette 130/41ก (16 May 2556)'
const BMA = 'BMA Building Control Ordinance B.E. 2544'
const MR33 = 'Ministerial Regulation 33 (Building Control Act)'
const MR55 = 'Ministerial Regulation 55 (Building Control Act)'
const BOTH: BuildingType[] = ['condo', 'lowrise']

export const RULES = {
  far: { id: 'far', title: 'Floor area ratio (ย.10)', value: 8, unit: ':1', clause: 'Cl.17(1)', source: GAZ, confidence: 'V', appliesTo: BOTH },
  osr: { id: 'osr', title: 'Open space ratio, % of total floor area', value: 0.04, unit: '× GFA', clause: 'Cl.17(2)', source: GAZ, confidence: 'V', appliesTo: BOTH },
  permeable: { id: 'permeable', title: 'Permeable, planted share of the OSR area', value: 0.5, unit: '× OSR', clause: 'Cl.17(2)', source: GAZ, confidence: 'V', appliesTo: BOTH },
  bonusCap: { id: 'bonusCap', title: 'All FAR bonuses combined', value: 0.2, unit: '× FAR', clause: 'Cl.57', source: GAZ, confidence: 'V', appliesTo: BOTH },
  bonusAffordable: { id: 'bonusAffordable', title: 'Bonus: affordable housing', value: 0.2, unit: 'max × FAR', clause: 'Cl.52', source: GAZ, confidence: 'V', appliesTo: BOTH },
  bonusRainwater: { id: 'bonusRainwater', title: 'Bonus: rainwater retention (≥1 m³ per 50 m² plot)', value: 0.2, unit: 'max × FAR', clause: 'Cl.55', source: GAZ, confidence: 'V', appliesTo: BOTH, note: 'From +5%, proportional to volume.' },
  bonusEnergy: { id: 'bonusEnergy', title: 'Bonus: certified energy efficiency, per level 1–4', value: 0.05, unit: '× FAR per level', clause: 'Cl.56', source: GAZ, confidence: 'V', appliesTo: BOTH },
  mr33Far: { id: 'mr33Far', title: 'MR 33 FAR ceiling', value: 10, unit: ':1', clause: 'MR 33 Cl.5', source: MR33, confidence: 'V', appliesTo: ['condo'] },
  mr33Setback: { id: 'mr33Setback', title: 'Distance to neighbours and public road', value: 6, unit: 'm', clause: 'MR 33 Cl.4', source: MR33, confidence: 'V', appliesTo: ['condo'] },
  mr33FireLane: { id: 'mr33FireLane', title: 'Fire-engine road all round the building', value: 6, unit: 'm', clause: 'MR 33 Cl.3', source: MR33, confidence: 'V', appliesTo: ['condo'] },
  mr33RoadWidth: { id: 'mr33RoadWidth', title: 'Public road the plot abuts', value: 10, unit: 'm', clause: 'MR 33 Cl.2', source: MR33, confidence: 'V', appliesTo: ['condo'] },
  mr33RoadWidthLarge: { id: 'mr33RoadWidthLarge', title: 'Road when total floor area > 30,000 m²', value: 18, unit: 'm', clause: 'MR 33 Cl.2', source: MR33, confidence: 'V', appliesTo: ['condo'] },
  mr33LargeGfa: { id: 'mr33LargeGfa', title: 'Floor area above which an 18 m road is needed', value: 30000, unit: 'm²', clause: 'MR 33 Cl.2', source: MR33, confidence: 'V', appliesTo: ['condo'] },
  mr33Frontage: { id: 'mr33Frontage', title: 'Plot side on the road (kept vacant for fire engines)', value: 12, unit: 'm', clause: 'MR 33 Cl.2', source: MR33, confidence: 'V', appliesTo: ['condo'] },
  mr33PlotOpen: { id: 'mr33PlotOpen', title: 'Vacant land, % of plot (residential)', value: 0.3, unit: '× plot', clause: 'MR 33 Cl.6 / BMA Cl.52(1)', source: `${MR33}; ${BMA}`, confidence: 'V', appliesTo: BOTH },
  highRise: { id: 'highRise', title: 'High-rise threshold', value: 23, unit: 'm', clause: 'Building Control Act s.4', source: MR33, confidence: 'V', appliesTo: BOTH },
  extraLarge: { id: 'extraLarge', title: 'Extra-large building threshold', value: 10000, unit: 'm²', clause: 'Building Control Act s.4', source: MR33, confidence: 'V', appliesTo: BOTH },
  heightPlane: { id: 'heightPlane', title: 'Height ≤ 2 × distance to the far side of the road', value: 2, unit: '× distance', clause: 'BMA Cl.49 (= MR 55 Cl.44)', source: `${BMA}; ${MR55}`, confidence: 'V', appliesTo: BOTH },
  roadSetback: { id: 'roadSetback', title: 'Road setback bands (<6 m: 3 m from centre; <10 m: 6 m from centre; 10–20 m: W/10; >20 m: 2 m)', value: 0, unit: 'm', note: 'Band values live in ROAD_BANDS.', clause: 'BMA Cl.50 (= MR 55 Cl.41)', source: `${BMA}; ${MR55}`, confidence: 'V', appliesTo: BOTH },
  openings: { id: 'openings', title: 'Openings to a private boundary, above 9 m', value: 3, unit: 'm', clause: 'BMA Cl.54', source: BMA, confidence: 'V', appliesTo: ['lowrise'] },
  clearance: { id: 'clearance', title: 'Clear space all round, above 15 m', value: 2, unit: 'm', clause: 'BMA Cl.55', source: BMA, confidence: 'V', appliesTo: ['lowrise'] },
  frontOpen: { id: 'frontOpen', title: 'Front open space, over 3 storeys (6 m if 3 storeys)', value: 12, unit: 'm', clause: 'BMA Cl.52(6)', source: BMA, confidence: 'V', appliesTo: BOTH },
  frontOpenLow: { id: 'frontOpenLow', title: 'Front open space, 3 storeys', value: 6, unit: 'm', clause: 'BMA Cl.52(6)', source: BMA, confidence: 'V', appliesTo: BOTH },
  frontOpenRun: { id: 'frontOpenRun', title: 'Front open space runs along ≥ 1/6 of building perimeter', value: 1 / 6, unit: '× perimeter', clause: 'BMA Cl.52(6)', source: BMA, confidence: 'V', appliesTo: BOTH },
  frontOpenLink: { id: 'frontOpenLink', title: 'Front open space links to an internal road at least', value: 6, unit: 'm', clause: 'BMA Cl.52(6)', source: BMA, confidence: 'V', appliesTo: BOTH },
  cl53Face: { id: 'cl53Face', title: 'Road face longer than 1/8 of perimeter', value: 1 / 8, unit: '× perimeter', clause: 'BMA Cl.53', source: BMA, confidence: 'V', appliesTo: BOTH },
  cl53Dist: { id: 'cl53Dist', title: 'Road face within this distance of the road', value: 20, unit: 'm', clause: 'BMA Cl.53', source: BMA, confidence: 'V', appliesTo: BOTH },
  parkingRatio: { id: 'parkingRatio', title: 'Car parking: one space per this much floor area (Bangkok condo)', value: 120, unit: 'm² per space', clause: 'MR 7 (B.E. 2517)', source: 'JLL Research, "Bangkok\'s parking reform faces market reality" (MR 7 text itself not checked)', confidence: 'S', appliesTo: BOTH },
  parkingBay: { id: 'parkingBay', title: 'Floor area per parking space, with aisles and ramps', value: 30, unit: 'm² per space', clause: 'benchmark: gazette Cl.54 (≤ 30 m² per bonus space)', source: GAZ, confidence: 'A', appliesTo: BOTH },
  efficiency: { id: 'efficiency', title: 'Saleable share of residential floor area (cores, corridors, lobby excluded)', value: 0.75, unit: '×', clause: 'assumption (D-009)', source: 'Typical Bangkok condo 75–80%', confidence: 'A', appliesTo: BOTH },
} satisfies Record<string, Rule>

export type RuleId = keyof typeof RULES

/** Low-rise type is capped below the high-rise and extra-large thresholds (D-003). */
// "Low-rise" here means under both MR 33 thresholds, so it reuses them rather than repeating the numbers.
export const LOWRISE_MAX_HEIGHT = RULES.highRise.value
export const LOWRISE_MAX_GFA = RULES.extraLarge.value

/**
 * BMA Cl.50 (= MR 55 Cl.41) road setback bands, by road width W (boundary to boundary).
 * `centre`: setback measured from the road centre line; `fraction`: W × fraction from the boundary;
 * `fixed`: metres from the boundary. Bands are checked in order; `below` is exclusive except the last.
 */
export const ROAD_BANDS: { below: number; centre?: number; fraction?: number; fixed?: number }[] = [
  { below: 6, centre: 3 },
  { below: 10, centre: 6 },
  { below: 20.000001, fraction: 1 / 10 },
  { below: Infinity, fixed: 2 },
]

export const ZONE = { code: 'ย.10', name: 'High-density residential (Y.10)', assumed: true }
