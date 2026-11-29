import * as THREE from 'three';
import { DoorId, DoorSpec } from './carDimensions';

export type VehicleCategory = 'car' | 'motorcycle' | 'atv';

export type VehicleId =
  | 'challenger'
  | 'charger'
  | 'chargerPolice'
  | 'durango'
  | 'mustang'
  | 'mustang06'
  | 'cherokee'
  | 'trackhawk'
  | 'wrangler'
  | 'fusion08'
  | 'malibu06'
  | 'malibu18'
  | 'detroitSwat'
  | 'brinksTruck'
  | 'kurokawaR1000'
  | 'harleyCruiser'
  | 'sportAtv';

export type ExportPartId =
  | 'bodyMain'
  | 'hood'
  | 'headlights'
  | 'taillights'
  | DoorId;

export interface LightAnchor {
  position: [number, number, number];
  target?: [number, number, number];
}

export interface VehicleMeta {
  id: VehicleId;
  category: VehicleCategory;
  title: string;
  subtitle: string;
  filePrefix: string;
  hasReferencePhoto: boolean;
}

export const VEHICLE_CATALOG: Record<VehicleId, VehicleMeta> = {
  challenger: {
    id: 'challenger',
    category: 'car',
    title: 'Apex Challenger Widebody',
    subtitle: '8-Part Exterior · 4 Doors · Hood · Lights',
    filePrefix: 'ApexChallenger',
    hasReferencePhoto: true,
  },
  charger: {
    id: 'charger',
    category: 'car',
    title: 'Apex Charger Widebody',
    subtitle: '8-Part 4-Door Sedan · Hood · Racetrack Lights',
    filePrefix: 'ApexCharger',
    hasReferencePhoto: false,
  },
  chargerPolice: {
    id: 'chargerPolice',
    category: 'car',
    title: 'Apex Detroit Police Charger',
    subtitle: '8-Part Pursuit Cruiser · DPD Livery · Push Bar · LED Lightbar',
    filePrefix: 'ApexDetroitPoliceCharger',
    hasReferencePhoto: false,
  },
  durango: {
    id: 'durango',
    category: 'car',
    title: 'Apex Durango SRT',
    subtitle: '8-Part Muscle SUV · 4 Doors · Hood · Racetrack Lights',
    filePrefix: 'ApexDurango',
    hasReferencePhoto: false,
  },
  mustang: {
    id: 'mustang',
    category: 'car',
    title: 'Apex Mustang Dark Horse',
    subtitle: '8-Part S650 Fastback · Hood · Tri-Bar LED Lights',
    filePrefix: 'ApexMustang',
    hasReferencePhoto: false,
  },
  mustang06: {
    id: 'mustang06',
    category: 'car',
    title: "Apex '06 Mustang GT Convertible",
    subtitle: '8-Part S197 Open-Top · Hood Scoop · Round GT Lights',
    filePrefix: 'ApexMustang06',
    hasReferencePhoto: false,
  },
  cherokee: {
    id: 'cherokee',
    category: 'car',
    title: 'Apex Grand Cherokee Summit',
    subtitle: '8-Part 4x4 SUV · 7-Slot Grille · Floating Roof · LED Lights',
    filePrefix: 'ApexGrandCherokee',
    hasReferencePhoto: false,
  },
  trackhawk: {
    id: 'trackhawk',
    category: 'car',
    title: 'Apex Grand Cherokee Trackhawk',
    subtitle: '8-Part Supercharged SRT · Hood Vents · Yellow Brembos · Quad Exhaust',
    filePrefix: 'ApexTrackhawk',
    hasReferencePhoto: false,
  },
  wrangler: {
    id: 'wrangler',
    category: 'car',
    title: 'Apex Wrangler Rubicon 4x4',
    subtitle: '8-Part Off-Road JL · 7-Slot Round LEDs · Hardtop · Rear Spare',
    filePrefix: 'ApexWranglerRubicon',
    hasReferencePhoto: false,
  },
  fusion08: {
    id: 'fusion08',
    category: 'car',
    title: "Apex '09 Ford Fusion SEL",
    subtitle: '8-Part Midsize Sedan · Sport Blue · 3-Bar Chrome Grille · 4 Doors',
    filePrefix: 'ApexFusion09',
    hasReferencePhoto: false,
  },
  malibu06: {
    id: 'malibu06',
    category: 'car',
    title: "Apex '09 Chevy Malibu LTZ",
    subtitle: '8-Part Midsize Sedan · Red Jewel · Dual-Port Grille · 4 Doors',
    filePrefix: 'ApexMalibu09',
    hasReferencePhoto: false,
  },
  malibu18: {
    id: 'malibu18',
    category: 'car',
    title: "Apex '18 Chevy Malibu Premier",
    subtitle: '8-Part Fastback Sedan · Silver Ice · Dual-Port LED · 4 Doors',
    filePrefix: 'ApexMalibu18',
    hasReferencePhoto: false,
  },
  detroitSwat: {
    id: 'detroitSwat',
    category: 'car',
    title: 'Apex Detroit Police SWAT',
    subtitle: '8-Part Armored Rescue · Ballistic Hull · Breaching Ram · Roof Turret',
    filePrefix: 'ApexDetroitSWAT',
    hasReferencePhoto: false,
  },
  brinksTruck: {
    id: 'brinksTruck',
    category: 'car',
    title: "Apex Brink's Armored Truck",
    subtitle: '8-Part Cash-in-Transit · Armored Vault · Chrome Grille · 4 Doors',
    filePrefix: 'ApexBrinksTruck',
    hasReferencePhoto: false,
  },
  kurokawaR1000: {
    id: 'kurokawaR1000',
    category: 'motorcycle',
    title: 'Kurokawa R1000RR',
    subtitle: 'Japanese 999cc Superbike · Aero Winglets · USD Gold Forks · Inline-4',
    filePrefix: 'KurokawaR1000RR',
    hasReferencePhoto: false,
  },
  harleyCruiser: {
    id: 'harleyCruiser',
    category: 'motorcycle',
    title: 'Harley-Davidson Softail 114',
    subtitle: 'American V-Twin Cruiser · 45° Air-Cooled 114 · Shotgun Chrome · 240mm Rear',
    filePrefix: 'HarleySoftail114',
    hasReferencePhoto: false,
  },
  sportAtv: {
    id: 'sportAtv',
    category: 'atv',
    title: 'TrailHawk 700 4x4 ATV',
    subtitle: 'Four-Wheeler 4x4 · Knobby Mud Tires · Double A-Arms · Winch & Cargo Racks',
    filePrefix: 'TrailHawk700ATV',
    hasReferencePhoto: false,
  },
};

export interface BuiltVehicleAssembly {
  id: VehicleId;
  meta: VehicleMeta;
  root: THREE.Group;
  bodyMain: THREE.Group;
  hoodAssembly: THREE.Group;
  headlightsAssembly: THREE.Group;
  taillightsAssembly: THREE.Group;
  doorsMap: Record<DoorId, THREE.Group>;
  doorsList: THREE.Group[];
  doorSpecs: ReadonlyArray<DoorSpec>;
  hoodHinge: [number, number, number];
  hoodMaxOpenRad: number;
  headlightBeamAnchors: LightAnchor[];
  headlightHaloPositions: [number, number, number][];
  taillightGlowAnchors: [number, number, number][];
  taillightHaloPositions: [number, number, number][];
  taillightHaloSize: [number, number];
  /** Motorcycle / ATV optional articulation nodes */
  steeringPivot?: THREE.Group;
  kickstandPivot?: THREE.Group;
  leanGroup?: THREE.Group;
  /** ATV-specific left/right front steering knuckle pivots so front knobby wheels steer with handlebars */
  atvFrontWheelPivots?: [THREE.Group, THREE.Group];
}
