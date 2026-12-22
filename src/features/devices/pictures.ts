import legpress from './fotos/leg_press.webp'
import smithmachine from './fotos/smith_machine.webp'
import powerrack from './fotos/power_rack.webp'
import bicepscurlmachine from './fotos/biceps_curl_machine.webp'
import assistedpullupdip from './fotos/assisted_pullup_dip.webp'
import hipabductoradductor from './fotos/hip_abductor_adductor.webp'
import cablecrossover from './fotos/cable_crossover.webp'
import backextension from './fotos/back_extension.webp'
import flatbench from './fotos/flat_bench.webp'
import inclinebench from './fotos/incline_bench.webp'
import declinebench from './fotos/decline_bench.webp'
import dumbbellrack from './fotos/dumbbell_rack.webp'
import barbell from './fotos/barbell.webp'
import ezbar from './fotos/ez_bar.webp'
import kettlebells from './fotos/kettlebells.webp'

/** Freie Beispielfotos der Galerie. Die Lizenzen verlangen die Nennung; angezeigt unter "Meine Geräte". */
export interface DevicePicture {
  readonly src: string
  readonly author: string
  readonly licence: string
  readonly licenceUrl: string
  readonly source: string
}

export const DEVICE_PICTURES: Readonly<Record<string, DevicePicture>> = {
  leg_press: { src: legpress, author: 'Teemeah', licence: 'CC BY-SA 4.0', licenceUrl: 'https://creativecommons.org/licenses/by-sa/4.0', source: 'https://commons.wikimedia.org/wiki/File:Leg_press_machine.jpg' },
  smith_machine: { src: smithmachine, author: 'deb roby', licence: 'CC BY 2.0', licenceUrl: 'https://creativecommons.org/licenses/by/2.0/', source: 'https://www.flickr.com/photos/45802332@N00/6051189558' },
  power_rack: { src: powerrack, author: 'Wissembourg', licence: 'CC BY-SA 3.0', licenceUrl: 'https://creativecommons.org/licenses/by-sa/3.0', source: 'https://commons.wikimedia.org/wiki/File:Power_Rack.JPG' },
  biceps_curl_machine: { src: bicepscurlmachine, author: 'DakilAuctioneers', licence: 'CC BY 2.0', licenceUrl: 'https://creativecommons.org/licenses/by/2.0/', source: 'https://www.flickr.com/photos/29694550@N06/19669751386' },
  assisted_pullup_dip: { src: assistedpullupdip, author: 'Teemeah', licence: 'CC BY-SA 4.0', licenceUrl: 'https://creativecommons.org/licenses/by-sa/4.0', source: 'https://commons.wikimedia.org/wiki/File:Dip_and_pull-up_machine.jpg' },
  hip_abductor_adductor: { src: hipabductoradductor, author: 'Teemeah', licence: 'CC BY-SA 4.0', licenceUrl: 'https://creativecommons.org/licenses/by-sa/4.0', source: 'https://commons.wikimedia.org/wiki/File:Hip_abductor_machine.jpg' },
  cable_crossover: { src: cablecrossover, author: 'LANENWM Meso Amermbalin', licence: 'CC0', licenceUrl: 'https://creativecommons.org/publicdomain/zero/1.0/deed.en', source: 'https://commons.wikimedia.org/wiki/File:GD_%E5%BB%A3%E6%9D%B1_Guangdong_%E6%B2%B3%E6%BA%90%E5%B8%82_HeYuan_%E8%B6%8A%E7%8E%8B%E5%A4%A7%E9%81%93_YueWang_Avenue_Double_Tree_by_Hilton_Hotel_fittness_gym_room_center_n_machines_April_2026_N13P_04.jpg' },
  back_extension: { src: backextension, author: 'Teemeah', licence: 'CC BY-SA 4.0', licenceUrl: 'https://creativecommons.org/licenses/by-sa/4.0', source: 'https://commons.wikimedia.org/wiki/File:Hyper_bench.jpg' },
  flat_bench: { src: flatbench, author: 'Wikideas1', licence: 'CC0', licenceUrl: 'https://creativecommons.org/publicdomain/zero/1.0/deed.en', source: 'https://commons.wikimedia.org/wiki/File:Bench_press.webp' },
  incline_bench: { src: inclinebench, author: 'Teemeah', licence: 'CC BY-SA 4.0', licenceUrl: 'https://creativecommons.org/licenses/by-sa/4.0', source: 'https://commons.wikimedia.org/wiki/File:Incline_bench_for_bench_pressing.jpg' },
  decline_bench: { src: declinebench, author: 'Wikideas1', licence: 'CC0', licenceUrl: 'https://creativecommons.org/publicdomain/zero/1.0/deed.en', source: 'https://commons.wikimedia.org/wiki/File:Decline_bench_press.webp' },
  dumbbell_rack: { src: dumbbellrack, author: 'Clocen', licence: 'CC BY-SA 3.0', licenceUrl: 'https://creativecommons.org/licenses/by-sa/3.0', source: 'https://commons.wikimedia.org/wiki/File:Barbells_Used_in_Fitness_Center,_Feb_2013.jpg' },
  barbell: { src: barbell, author: 'Simonowitz', licence: 'CC BY-SA 3.0', licenceUrl: 'https://creativecommons.org/licenses/by-sa/3.0', source: 'https://commons.wikimedia.org/wiki/File:Langhantel.jpg' },
  ez_bar: { src: ezbar, author: 'ch ivk', licence: 'CC BY 3.0', licenceUrl: 'https://creativecommons.org/licenses/by/3.0', source: 'https://commons.wikimedia.org/wiki/File:Curl-Hantel_-_SZ-Hantel.jpg' },
  kettlebells: { src: kettlebells, author: 'Ser Amantio di Nicolao', licence: 'CC BY-SA 4.0', licenceUrl: 'https://creativecommons.org/licenses/by-sa/4.0', source: 'https://commons.wikimedia.org/wiki/File:12_KG_kettlebell_at_Results_Gym.jpg' },
}
