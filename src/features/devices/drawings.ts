/** Schlichte Zeichnungen (64 × 64) für Geräte ohne frei lizenziertes Foto: Kopf, Körper und Gerät. */
export interface Drawing {
  readonly head: readonly [number, number]
  readonly body: string
  readonly machine: string
}

const SEAT = 'M16 18L18 42H34M26 42V56M14 56H36'
const SITTING = 'M22 19L24 38H38L40 54'

export const DRAWINGS: Readonly<Record<string, Drawing>> = {
  chest_press_machine: { head: [21, 13], body: `${SITTING}M22 24L32 28L44 25`, machine: `${SEAT}M44 18V34M44 26H54V56` },
  incline_press_machine: { head: [21, 13], body: `${SITTING}M22 24L32 22L43 14`, machine: `${SEAT}M40 10L47 17M44 14L54 22V56` },
  pec_deck: { head: [32, 13], body: 'M32 19V38M32 24H20V12M32 24H44V12M32 38L26 54M32 38L38 54', machine: 'M16 6V24M48 6V24M16 6H48M24 42H40M32 42V58M22 58H42' },
  lat_pulldown: { head: [28, 21], body: 'M28 27V42H42V56M28 30L36 24L34 12', machine: 'M18 12H46M32 12V4H54V58M22 46H34M28 46V58M36 37H48M20 58H56' },
  seated_cable_row: { head: [20, 19], body: 'M20 25L22 44L38 38L48 46M20 30L30 36L38 32', machine: 'M14 48H44M38 32H56M56 12V56M48 36V52M20 48V56' },
  machine_row: { head: [21, 13], body: 'M22 19V38H36L38 54M22 24L30 30L40 26', machine: 'M14 42H34M24 42V56M28 18V33M40 20V32M40 26L54 30V56M14 56H54' },
  t_bar_row: { head: [47, 19], body: 'M42 23L24 30L32 42L28 56M40 24L38 40', machine: 'M56 56L34 40M30 32V48M14 56H58' },
  pullup_bar: { head: [32, 19], body: 'M32 25V42M32 28L22 22V10M32 28L42 22V10M32 42L28 56M32 42L36 56', machine: 'M10 10H54M12 10V60M52 10V60' },
  shoulder_press_machine: { head: [21, 13], body: `${SITTING}M22 24L30 22V8`, machine: `${SEAT}M24 8H40L54 16V56` },
  lateral_raise_machine: { head: [32, 13], body: 'M32 19V38M32 24L16 22M32 24L48 22M32 38L26 54M32 38L38 54', machine: 'M12 16V28M52 16V28M24 42H40M32 42V58M22 58H42' },
  reverse_fly_machine: { head: [32, 13], body: 'M32 19V38M32 24L14 28M32 24L50 28M32 38L26 54M32 38L38 54', machine: 'M14 20V36M50 20V36M14 20L32 4L50 20M26 22V34H38V22M24 42H40M32 42V58' },
  hack_squat: { head: [20, 15], body: 'M22 20L30 36L42 34L44 50', machine: 'M12 12L34 46M16 24L26 18M38 52L54 46M8 58H56M34 46V58' },
  leg_extension: { head: [21, 13], body: 'M22 19L24 38H38L52 36M22 24L28 36', machine: `${SEAT}M38 42L52 31M49 31a3 3 0 1 0 6 0a3 3 0 1 0 -6 0` },
  seated_leg_curl: { head: [21, 13], body: 'M22 19L24 38H40L36 53M22 24L28 36', machine: `${SEAT}M34 34H44M40 42L46 54M42 54a3 3 0 1 0 6 0a3 3 0 1 0 -6 0` },
  lying_leg_curl: { head: [11, 29], body: 'M17 31H40L48 18M20 32L22 44', machine: 'M10 37H44M16 37V56M40 37V56M8 56H50M50 18a3 3 0 1 0 6 0a3 3 0 1 0 -6 0' },
  glute_kickback: { head: [22, 14], body: 'M24 20L28 36L26 56M28 36L46 44M24 24L14 28', machine: 'M12 14V56M12 28H18M46 36L50 52M8 56H56' },
  hip_thrust_machine: { head: [11, 27], body: 'M16 30H36L44 40V54', machine: 'M12 36H24M18 36V56M30 22H42M36 22V28M42 22L56 30V56M8 56H58' },
  standing_calf_raise: { head: [32, 15], body: 'M32 21V38V50M32 26L24 22', machine: 'M20 22H28M36 22H44M20 22V8H54V58M24 52H42M10 58H58' },
  seated_calf_raise: { head: [21, 13], body: 'M22 19L24 38H40V50M22 24L34 32', machine: 'M14 42H32M22 42V56M34 33H46L56 28M36 52H48V56M10 56H58' },
  preacher_bench: { head: [24, 13], body: 'M24 19L22 40H34V56M25 24L38 32L46 20', machine: 'M30 26L44 36M37 32V56M14 44H28M20 44V56M42 19H50' },
  triceps_machine: { head: [21, 13], body: `${SITTING}M22 24L18 32L32 34`, machine: `${SEAT}M32 30V38M32 34H54V56` },
  dip_station: { head: [32, 11], body: 'M32 17V36M32 22L22 26V34M32 22L42 26V34M32 36L28 50M32 36L38 48', machine: 'M14 36H26M38 36H50M16 36V60M48 36V60' },
  ab_crunch_machine: { head: [30, 15], body: 'M28 20L24 38H38L40 54M28 24L36 22', machine: `${SEAT}M37 14V30M37 14H54V56` },
  rotary_torso: { head: [32, 13], body: 'M32 19V38M32 24L18 28M32 24L46 28M32 38L24 44V56M32 38L40 44V56', machine: 'M22 42H42M16 12a18 6 0 0 0 32 0M45 6L48 12L42 15M14 58H50' },
  captains_chair: { head: [30, 9], body: 'M30 15V36H46V48M30 20V27H40', machine: 'M24 6V60M24 30H44M14 60H42' },
}
