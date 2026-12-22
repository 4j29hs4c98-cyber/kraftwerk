import { customKey, getExercise, isCustomKey, type MuscleGroup } from '../plan/exercises'
import { pickCustom, pickLibrary, type ExercisePick } from '../workout/session'

/** Gerät im Gym mit den Übungen, die daran möglich sind, die üblichste zuerst. */
export interface Device {
  readonly key: string
  readonly name: string
  readonly muscles: readonly MuscleGroup[]
  readonly exercises: readonly ExercisePick[]
}

/** Startgewichte der Geräteübungen, die nicht in der Bibliothek stehen; bewusst leicht. */
const START_KG = new Map<string, number>()

/** Eigene Übung außerhalb der Bibliothek. EXERCISES bleibt unberührt, weil dessen Reihenfolge den Plangenerator steuert. */
function own(name: string, startKg: number | null = 10): ExercisePick {
  const pick = pickCustom(name)
  if (startKg !== null) START_KG.set(pick.key, startKg)
  return pick
}

function device(key: string, name: string, muscles: readonly MuscleGroup[], exercises: readonly (string | ExercisePick)[]): Device {
  return { key, name, muscles, exercises: exercises.map((e) => (typeof e === 'string' ? pickLibrary(e) : e)) }
}

export const DEVICES: readonly Device[] = [
  device('chest_press_machine', 'Brustpresse', ['brust'], ['brustpresse']),
  device('incline_press_machine', 'Schrägbrustpresse', ['brust'], [own('Schrägbrustpresse (Maschine)')]),
  device('pec_deck', 'Butterfly', ['brust', 'schultern'], [own('Butterfly (Maschine)'), own('Butterfly Reverse (Maschine)')]),
  device('flat_bench', 'Flachbank', ['brust', 'beinrueckseite'], ['bankdruecken_lh', 'bankdruecken_kh', 'fliegende_kh', 'hip_thrust']),
  device('incline_bench', 'Schrägbank', ['brust'], ['schraegbank_kh', own('Schrägbankdrücken (Langhantel)', 20)]),
  device('decline_bench', 'Negativbank', ['brust', 'bauch'], [own('Negativbankdrücken (Langhantel)', 20), 'crunches']),
  device('lat_pulldown', 'Latzug', ['ruecken'], ['latzug', 'pullover_kabel']),
  device('seated_cable_row', 'Rudern am Kabel', ['ruecken'], ['rudern_kabel']),
  device('machine_row', 'Rudermaschine mit Gewichten', ['ruecken'], ['rudermaschine']),
  device('t_bar_row', 'T-Bar-Rudern', ['ruecken'], [own('T-Bar-Rudern')]),
  device('assisted_pullup_dip', 'Klimmzug- und Dipmaschine', ['ruecken', 'trizeps'], [own('Klimmzüge mit Unterstützung', null), own('Dips mit Unterstützung', null)]),
  device('pullup_bar', 'Klimmzugstange', ['ruecken', 'bauch'], ['klimmzuege', 'beinheben_haengend']),
  device('back_extension', 'Rückenstrecker', ['ruecken'], [own('Rückenstrecker (Hyperextensions)', 0)]),
  device('shoulder_press_machine', 'Schulterpresse', ['schultern'], ['schulterpresse']),
  device('lateral_raise_machine', 'Seithebemaschine', ['schultern'], [own('Seitheben (Maschine)', 5)]),
  device('reverse_fly_machine', 'Butterfly Reverse', ['schultern'], [own('Butterfly Reverse (Maschine)')]),
  device('leg_press', 'Beinpresse', ['quadrizeps', 'waden'], ['beinpresse', own('Wadenheben an der Beinpresse', 20)]),
  device('hack_squat', 'Hackenschmidt', ['quadrizeps'], [own('Hackenschmidt-Kniebeuge')]),
  device('leg_extension', 'Beinstrecker', ['quadrizeps'], ['beinstrecker']),
  device('smith_machine', 'Multipresse', ['quadrizeps', 'brust', 'schultern'], [
    own('Kniebeuge (Multipresse)', 20),
    own('Bankdrücken (Multipresse)', 20),
    own('Schulterdrücken (Multipresse)', 20),
  ]),
  device('power_rack', 'Kniebeugenständer', ['quadrizeps', 'beinrueckseite', 'brust', 'schultern'], ['kniebeuge_lh', 'kreuzheben_lh', 'bankdruecken_lh', 'schulterdruecken_lh']),
  device('hip_abductor_adductor', 'Abduktor und Adduktor', ['beinrueckseite'], [own('Abduktoren (Maschine)'), own('Adduktoren (Maschine)')]),
  device('seated_leg_curl', 'Beinbeuger sitzend', ['beinrueckseite'], ['beinbeuger']),
  device('lying_leg_curl', 'Beinbeuger liegend', ['beinrueckseite'], [own('Beinbeuger liegend (Maschine)')]),
  device('glute_kickback', 'Gesäßmaschine', ['beinrueckseite'], [own('Glute Kickback (Maschine)')]),
  device('hip_thrust_machine', 'Hip-Thrust-Maschine', ['beinrueckseite'], [own('Hip Thrust (Maschine)')]),
  device('standing_calf_raise', 'Wadenmaschine stehend', ['waden'], ['wadenheben_maschine']),
  device('seated_calf_raise', 'Wadenmaschine sitzend', ['waden'], [own('Wadenheben sitzend (Maschine)')]),
  device('biceps_curl_machine', 'Bizepsmaschine', ['bizeps'], [own('Bizepscurls (Maschine)')]),
  device('preacher_bench', 'Scottbank', ['bizeps'], [own('Scottcurls')]),
  device('ez_bar', 'SZ-Stange', ['bizeps', 'trizeps'], [own('Bizepscurls (SZ-Stange)'), own('Stirndrücken (SZ-Stange)')]),
  device('triceps_machine', 'Trizepsmaschine', ['trizeps'], [own('Trizepsdrücken (Maschine)')]),
  device('dip_station', 'Dipstation', ['trizeps', 'brust'], [own('Dips', 0)]),
  device('ab_crunch_machine', 'Bauchmaschine', ['bauch'], [own('Bauchpresse (Maschine)')]),
  device('rotary_torso', 'Rumpfrotation', ['bauch'], [own('Rumpfdrehen (Maschine)')]),
  device('captains_chair', 'Beinhebe-Station', ['bauch'], [own('Beinheben im Stütz', 0)]),
  device('cable_crossover', 'Kabelzug', ['trizeps', 'bizeps', 'brust', 'schultern', 'ruecken', 'bauch'], [
    'trizepsdruecken_kabel',
    'curls_kabel',
    'kabelzug_crossover',
    own('Seitheben am Kabel', 5),
    'face_pulls',
    'rudern_kabel',
    'pullover_kabel',
    'kabel_crunch',
  ]),
  device('dumbbell_rack', 'Kurzhanteln', ['bizeps', 'schultern', 'brust', 'ruecken', 'trizeps', 'quadrizeps', 'beinrueckseite', 'waden'], [
    'curls_kh',
    'hammercurls',
    'seitheben_kh',
    'schulterdruecken_kh',
    'reverse_flys_kh',
    'bankdruecken_kh',
    'schraegbank_kh',
    'fliegende_kh',
    'rudern_kh',
    'ueberkopf_trizeps_kh',
    'goblet_squat',
    'rumaenisches_kh',
    'wadenheben_kh',
  ]),
  device('barbell', 'Langhantel', ['quadrizeps', 'beinrueckseite', 'ruecken', 'schultern', 'bizeps'], [
    'kniebeuge_lh',
    'kreuzheben_lh',
    'rudern_lh',
    'schulterdruecken_lh',
    'hip_thrust',
    'curls_lh',
  ]),
  device('kettlebells', 'Kettlebells', ['beinrueckseite', 'quadrizeps'], [own('Kettlebell Swing', 12), own('Goblet Squat (Kettlebell)', 12)]),
]

const BY_KEY: ReadonlyMap<string, Device> = new Map(DEVICES.map((d) => [d.key, d]))

/** Selbst angelegtes Gerät: Schlüssel und Übung ergeben sich aus dem Namen. */
export function ownDevice(name: string): Device {
  return { key: customKey(name), name: name.trim(), muscles: [], exercises: [pickCustom(name)] }
}

export function findDevice(key: string, name: string | null): Device | undefined {
  return BY_KEY.get(key) ?? (isCustomKey(key) && name ? ownDevice(name) : undefined)
}

export function deviceStartWeight(exerciseKey: string): number | null {
  return START_KG.get(exerciseKey) ?? null
}

/** Übungen der gewählten Muskelgruppe zuerst, sonst in der üblichen Reihenfolge. */
export function exercisesFor(device: Device, muscle: MuscleGroup | null): readonly ExercisePick[] {
  if (!muscle) return device.exercises
  const fits = (e: ExercisePick) => getExercise(e.key)?.muscle === muscle
  return [...device.exercises.filter(fits), ...device.exercises.filter((e) => !fits(e))]
}

