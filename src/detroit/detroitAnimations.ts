import * as THREE from 'three';
import {
  BuiltDetroitAsset,
  computeDetroitAssetMetrics,
  disposeBuiltAsset,
  ExplodablePartSpec,
  HingedPartSpec,
} from './assetBuildHelpers';

const EPS = 1e-6;

/**
 * Normalizes and builds a GLTF-2.0-compliant VectorKeyframeTrack for `<NodeName>.position`.
 */
export function makePositionTrack(
  nodeName: string,
  times: number[],
  positions: Array<[number, number, number]>,
): THREE.VectorKeyframeTrack {
  const flat: number[] = [];
  for (const p of positions) {
    flat.push(p[0], p[1], p[2]);
  }
  return new THREE.VectorKeyframeTrack(`${nodeName}.position`, times, flat);
}

/**
 * Builds a GLTF-2.0-compliant VectorKeyframeTrack for `<NodeName>.scale`.
 */
export function makeScaleTrack(
  nodeName: string,
  times: number[],
  scales: Array<[number, number, number]>,
): THREE.VectorKeyframeTrack {
  const flat: number[] = [];
  for (const s of scales) {
    flat.push(s[0], s[1], s[2]);
  }
  return new THREE.VectorKeyframeTrack(`${nodeName}.scale`, times, flat);
}

/**
 * Builds a GLTF-2.0-compliant QuaternionKeyframeTrack for `<NodeName>.quaternion`,
 * enforcing hemisphere sign continuity (q.dot(prev) >= 0) so Three.js & Unity slerp
 * never flip along the negative arc.
 */
export function makeQuaternionTrack(
  nodeName: string,
  times: number[],
  eulers: Array<[number, number, number]>,
  order: THREE.EulerOrder = 'XYZ',
): THREE.QuaternionKeyframeTrack {
  const flat: number[] = [];
  const prev = new THREE.Quaternion();
  const curr = new THREE.Quaternion();
  const euler = new THREE.Euler();

  for (let i = 0; i < eulers.length; i++) {
    const [rx, ry, rz] = eulers[i];
    euler.set(rx, ry, rz, order);
    curr.setFromEuler(euler);
    if (i > 0 && curr.dot(prev) < 0) {
      curr.set(-curr.x, -curr.y, -curr.z, -curr.w);
    }
    flat.push(curr.x, curr.y, curr.z, curr.w);
    prev.copy(curr);
  }
  return new THREE.QuaternionKeyframeTrack(`${nodeName}.quaternion`, times, flat);
}

/**
 * Samples >= 8 intermediate quaternion keys per full 360° turn around a local axis
 * (`qBase * qAxis(theta)`), guaranteeing zero 0 -> 2*PI slerp collapse in GLTF / Unity.
 */
export function makeLocalAxisSpinTrack(
  nodeName: string,
  baseEuler: [number, number, number],
  localAxis: 'x' | 'y' | 'z',
  durationSec: number,
  turns = 1,
  stepsPerTurn = 8,
  order: THREE.EulerOrder = 'XYZ',
): THREE.QuaternionKeyframeTrack {
  const totalSteps = Math.max(4, Math.round(Math.abs(turns) * stepsPerTurn));
  const axisVec =
    localAxis === 'x'
      ? new THREE.Vector3(1, 0, 0)
      : localAxis === 'y'
        ? new THREE.Vector3(0, 1, 0)
        : new THREE.Vector3(0, 0, 1);
  const qBase = new THREE.Quaternion().setFromEuler(
    new THREE.Euler(baseEuler[0], baseEuler[1], baseEuler[2], order),
  );
  const qDelta = new THREE.Quaternion();
  const qOut = new THREE.Quaternion();
  const prev = new THREE.Quaternion();

  const times: number[] = [];
  const flat: number[] = [];

  for (let i = 0; i <= totalSteps; i++) {
    const u = i / totalSteps;
    times.push(Number((u * durationSec).toFixed(4)));
    const angle = u * turns * Math.PI * 2;
    qDelta.setFromAxisAngle(axisVec, angle);
    qOut.copy(qBase).multiply(qDelta).normalize();
    if (i > 0 && qOut.dot(prev) < 0) {
      qOut.set(-qOut.x, -qOut.y, -qOut.z, -qOut.w);
    }
    flat.push(qOut.x, qOut.y, qOut.z, qOut.w);
    prev.copy(qOut);
  }

  return new THREE.QuaternionKeyframeTrack(`${nodeName}.quaternion`, times, flat);
}

function getEulerTuple(obj: THREE.Object3D): [number, number, number] {
  return [obj.rotation.x, obj.rotation.y, obj.rotation.z];
}

function getPosTuple(obj: THREE.Object3D): [number, number, number] {
  return [obj.position.x, obj.position.y, obj.position.z];
}

function addHingeTrackAtWindow(
  tracks: THREE.KeyframeTrack[],
  spec: HingedPartSpec,
  t0: number,
  t1: number,
  tTotal: number,
  openFirst: boolean,
): void {
  const name = spec.group.name;
  if (!name) return;

  const hasRot = Math.abs(spec.openRad - spec.closedRad) > EPS;
  const hasSlide = Boolean(spec.openSlideOffset && spec.openSlideOffset.lengthSq() > EPS);

  const times: number[] = [0];
  if (t0 > EPS) times.push(t0);
  if (t1 > t0 + EPS && t1 < tTotal - EPS) times.push(t1);
  if (tTotal > EPS) times.push(tTotal);

  const progress = times.map((t) => {
    const p = t <= t0 ? 0 : t >= t1 ? 1 : (t - t0) / Math.max(EPS, t1 - t0);
    return openFirst ? p : 1 - p;
  });

  if (hasRot) {
    const base = getEulerTuple(spec.group);
    const axisIdx = spec.axis === 'x' ? 0 : spec.axis === 'y' ? 1 : 2;
    const eulers: Array<[number, number, number]> = progress.map((p) => {
      const next: [number, number, number] = [base[0], base[1], base[2]];
      next[axisIdx] = spec.closedRad + (spec.openRad - spec.closedRad) * p;
      return next;
    });
    tracks.push(makeQuaternionTrack(name, times, eulers, spec.group.rotation.order));
  }

  if (hasSlide && spec.openSlideOffset) {
    const cp = spec.closedPos;
    const off = spec.openSlideOffset;
    const positions: Array<[number, number, number]> = progress.map((p) => [
      cp.x + off.x * p,
      cp.y + off.y * p,
      cp.z + off.z * p,
    ]);
    tracks.push(makePositionTrack(name, times, positions));
  }
}

/**
 * Generates standard paired Open / Close GLTF AnimationClips from articulated HingedPartSpecs.
 */
export function buildHingedOpenCloseClips(
  hingedParts: HingedPartSpec[],
  durationSec = 1.1,
  openName = 'Open',
  closeName = 'Close',
): THREE.AnimationClip[] {
  if (hingedParts.length === 0) return [];

  const openTracks: THREE.KeyframeTrack[] = [];
  const closeTracks: THREE.KeyframeTrack[] = [];

  for (const spec of hingedParts) {
    addHingeTrackAtWindow(openTracks, spec, 0, durationSec, durationSec, true);
    addHingeTrackAtWindow(closeTracks, spec, 0, durationSec, durationSec, false);
  }

  const clips: THREE.AnimationClip[] = [];
  if (openTracks.length > 0) {
    clips.push(new THREE.AnimationClip(openName, durationSec, openTracks));
  }
  if (closeTracks.length > 0) {
    clips.push(new THREE.AnimationClip(closeName, durationSec, closeTracks));
  }
  return clips;
}

function indexNamedNodes(root: THREE.Object3D): Map<string, THREE.Object3D> {
  const map = new Map<string, THREE.Object3D>();
  root.traverse((obj) => {
    if (obj !== root && obj.name && !map.has(obj.name)) {
      map.set(obj.name, obj);
    }
  });
  return map;
}

function makeInspectSwayClip(
  root: THREE.Group,
  nodes: Map<string, THREE.Object3D>,
  explodableParts: ExplodablePartSpec[],
  clipName = 'Showcase_Inspect_Loop',
): THREE.AnimationClip | null {
  const tracks: THREE.KeyframeTrack[] = [];

  // Prefer gentle hover-inspect motion on top explodable subassemblies or primary non-floor child
  if (explodableParts.length > 0) {
    const times = [0, 0.7, 1.4, 2.1, 2.8];
    const picked = explodableParts.slice(0, 4);
    for (const part of picked) {
      if (!part.object.name || !nodes.has(part.object.name)) continue;
      const rp = part.restPos;
      const off = part.explodeOffset;
      const mag = 0.25;
      tracks.push(
        makePositionTrack(part.object.name, times, [
          [rp.x, rp.y, rp.z],
          [rp.x + off.x * mag * 0.5, rp.y + off.y * mag * 0.5, rp.z + off.z * mag * 0.5],
          [rp.x + off.x * mag, rp.y + off.y * mag, rp.z + off.z * mag],
          [rp.x + off.x * mag * 0.5, rp.y + off.y * mag * 0.5, rp.z + off.z * mag * 0.5],
          [rp.x, rp.y, rp.z],
        ]),
      );
    }
    if (tracks.length > 0) {
      return new THREE.AnimationClip(clipName, 2.8, tracks);
    }
  }

  // Fallback for single-hierarchy static props: gentle 360° turntable on first group or primary mesh
  const target = root.children.find((c) => c instanceof THREE.Group) ?? root.children[0];
  if (target && target.name) {
    tracks.push(
      makeLocalAxisSpinTrack(target.name, getEulerTuple(target), 'y', 3.6, 1, 8, target.rotation.order),
    );
    return new THREE.AnimationClip('Display_Turntable_Loop', 3.6, tracks);
  }
  return null;
}

function buildExplodeAssembleClips(explodableParts: ExplodablePartSpec[]): THREE.AnimationClip[] {
  if (explodableParts.length === 0) return [];
  const sepTracks: THREE.KeyframeTrack[] = [];
  const asmTracks: THREE.KeyframeTrack[] = [];
  const dur = 1.2;

  for (const part of explodableParts) {
    const name = part.object.name;
    if (!name) continue;
    const rp = part.restPos;
    const ep = rp.clone().add(part.explodeOffset);
    sepTracks.push(
      makePositionTrack(name, [0, dur], [
        [rp.x, rp.y, rp.z],
        [ep.x, ep.y, ep.z],
      ]),
    );
    asmTracks.push(
      makePositionTrack(name, [0, dur], [
        [ep.x, ep.y, ep.z],
        [rp.x, rp.y, rp.z],
      ]),
    );
  }

  const out: THREE.AnimationClip[] = [];
  if (sepTracks.length > 0) {
    out.push(new THREE.AnimationClip('Disassemble_Inspect', dur, sepTracks));
    out.push(new THREE.AnimationClip('Assemble_Rest', dur, asmTracks));
  }
  return out;
}

/**
 * Builds rich, Unity-safe GLTF 2.0 TRS AnimationClips tailored for each Detroit kit asset & standalone prop.
 */
export function buildDomainClipsForAsset(
  assetIdOrPropId: string,
  root: THREE.Group,
  hingedParts: HingedPartSpec[],
  explodableParts: ExplodablePartSpec[],
): THREE.AnimationClip[] {
  const nodes = indexNamedNodes(root);
  const clips: THREE.AnimationClip[] = [];
  const addClip = (clip: THREE.AnimationClip | null) => {
    if (clip && clip.tracks.length > 0) clips.push(clip);
  };

  // --- Shared helper: find nodes matching prefix ---
  const findNodesByPrefix = (prefix: string): THREE.Object3D[] => {
    const list: THREE.Object3D[] = [];
    for (const [name, obj] of nodes.entries()) {
      if (name.startsWith(prefix)) list.push(obj);
    }
    return list;
  };

  const addPivotSpinTracks = (
    tracks: THREE.KeyframeTrack[],
    names: string[],
    axis: 'x' | 'y' | 'z',
    durationSec: number,
    turns = 1,
    stepsPerTurn = 8,
  ) => {
    for (const n of names) {
      const obj = nodes.get(n);
      if (!obj) continue;
      tracks.push(makeLocalAxisSpinTrack(n, getEulerTuple(obj), axis, durationSec, turns, stepsPerTurn, obj.rotation.order));
    }
  };

  // ================= KIT 1: Display Cases =================
  if (assetIdOrPropId.startsWith('kit1_')) {
    if (hingedParts.length > 0) {
      clips.push(...buildHingedOpenCloseClips(hingedParts, 1.0, 'Case_Open', 'Case_Close'));
    }
    if (assetIdOrPropId === 'kit1_01_dispensary_counter_case') {
      const tray = nodes.get('Removable_Display_Tray');
      const lidHinge = hingedParts[0];
      if (tray && lidHinge) {
        const tracks: THREE.KeyframeTrack[] = [];
        addHingeTrackAtWindow(tracks, lidHinge, 0, 0.85, 2.2, true);
        const tp = getPosTuple(tray);
        tracks.push(
          makePositionTrack(tray.name, [0, 0.75, 1.45, 2.2], [
            tp,
            tp,
            [tp[0], tp[1] + 0.14, tp[2]],
            [tp[0], tp[1] + 0.14, tp[2] + 0.16],
          ]),
        );
        addClip(new THREE.AnimationClip('Loot_Tray_Grab', 2.2, tracks));
      }
    }
    if (assetIdOrPropId === 'kit1_03_display_inserts') {
      const tray = nodes.get('Insert_Tray_Assembly');
      if (tray) {
        addClip(
          new THREE.AnimationClip('Display_Carousel_Loop', 4.0, [
            makeLocalAxisSpinTrack(tray.name, getEulerTuple(tray), 'y', 4.0, 1, 10, tray.rotation.order),
          ]),
        );
      }
    }
    // Check if any chrono watch second hand exists inside jewelry tray
    const secondHands = [...nodes.keys()].filter((n) => n.endsWith('ChronoSecondHand_Pivot'));
    if (secondHands.length > 0) {
      const tracks: THREE.KeyframeTrack[] = [];
      addPivotSpinTracks(tracks, secondHands, 'y', 2.0, -1, 8);
      addClip(new THREE.AnimationClip('Watch_SecondHand_Sweep_Loop', 2.0, tracks));
    }
  }

  // ================= KIT 2: Security & Intrusion Hardware =================
  else if (assetIdOrPropId === 'kit2_05_breaker_panel') {
    clips.push(...buildHingedOpenCloseClips(hingedParts, 0.9, 'Panel_Open', 'Panel_Close'));
    const door = hingedParts[0];
    const mainSw = nodes.get('Main_Breaker_100A');
    const secSw = nodes.get('Branch_Breaker_0') ?? nodes.get('Branch_Breaker_1');
    if (door) {
      const tracks: THREE.KeyframeTrack[] = [];
      addHingeTrackAtWindow(tracks, door, 0, 0.75, 1.8, true);
      if (mainSw) {
        const sp = getPosTuple(mainSw);
        tracks.push(
          makePositionTrack(mainSw.name, [0, 0.85, 1.2, 1.8], [
            sp,
            sp,
            [sp[0] - 0.012, sp[1], sp[2]],
            [sp[0] - 0.012, sp[1], sp[2]],
          ]),
        );
      }
      if (secSw) {
        const bp = getPosTuple(secSw);
        tracks.push(
          makePositionTrack(secSw.name, [0, 1.15, 1.5, 1.8], [
            bp,
            bp,
            [bp[0] + 0.008, bp[1], bp[2]],
            [bp[0] + 0.008, bp[1], bp[2]],
          ]),
        );
      }
      addClip(new THREE.AnimationClip('Breaker_Cut_Power', 1.8, tracks));
    }
  } else if (assetIdOrPropId === 'kit2_06_biometric_reader') {
    const pad = nodes.get('Keypad_Matrix');
    const finger = nodes.get('Optical_Fingerprint_Scanner');
    const tracks: THREE.KeyframeTrack[] = [];
    if (finger) {
      const fs = [1, 1, 1] as [number, number, number];
      tracks.push(
        makeScaleTrack(finger.name, [0, 0.35, 0.7, 1.05, 1.4], [
          fs,
          [1.04, 1.04, 1.04],
          fs,
          [1.04, 1.04, 1.04],
          fs,
        ]),
      );
    }
    if (pad) {
      const pp = getPosTuple(pad);
      tracks.push(
        makePositionTrack(pad.name, [0, 0.2, 0.35, 0.5, 0.8, 1.4], [
          pp,
          [pp[0], pp[1], pp[2] - 0.0025],
          pp,
          [pp[0], pp[1], pp[2] - 0.0025],
          pp,
          pp,
        ]),
      );
    }
    addClip(new THREE.AnimationClip('Biometric_Scan_Pulse_Loop', 1.4, tracks));
  } else if (assetIdOrPropId === 'kit2_07_shutter_control_box') {
    const face = nodes.get('Front_Faceplate_Door');
    if (face) {
      const r = getEulerTuple(face);
      addClip(
        new THREE.AnimationClip('Open', 0.9, [
          makeQuaternionTrack(face.name, [0, 0.9], [r, [r[0], r[1] - 1.45, r[2]]], face.rotation.order),
        ]),
      );
      addClip(
        new THREE.AnimationClip('Close', 0.9, [
          makeQuaternionTrack(face.name, [0, 0.9], [[r[0], r[1] - 1.45, r[2]], r], face.rotation.order),
        ]),
      );
    }
    const pushKeys = findNodesByPrefix('Button_');
    const tracks: THREE.KeyframeTrack[] = [];
    for (const k of pushKeys.slice(0, 3)) {
      const p = getPosTuple(k);
      tracks.push(
        makePositionTrack(k.name, [0, 0.25, 0.5, 1.0], [p, [p[0], p[1], p[2] - 0.004], p, p]),
      );
    }
    addClip(new THREE.AnimationClip('Shutter_Switch_Press', 1.0, tracks));
  } else if (assetIdOrPropId === 'kit2_08_motion_sensor') {
    const housing = nodes.get('Sensor_Body_Shell');
    if (housing) {
      const r = getEulerTuple(housing);
      addClip(
        new THREE.AnimationClip('Sensor_Scan_Patrol_Loop', 3.2, [
          makeQuaternionTrack(
            housing.name,
            [0, 0.8, 1.6, 2.4, 3.2],
            [r, [r[0], r[1] + 0.38, r[2]], r, [r[0], r[1] - 0.38, r[2]], r],
            housing.rotation.order,
          ),
        ]),
      );
    }
  } else if (assetIdOrPropId === 'kit2_53_dome_security_camera') {
    const gimbal = nodes.get('Gimbal_Camera_Eye');
    const eye = nodes.get('Tilted_Optics_Module');
    const tracks: THREE.KeyframeTrack[] = [];
    if (gimbal) {
      const r = getEulerTuple(gimbal);
      tracks.push(
        makeQuaternionTrack(
          gimbal.name,
          [0, 0.9, 1.8, 2.7, 3.6],
          [r, [r[0], r[1] + 0.72, r[2]], r, [r[0], r[1] - 0.72, r[2]], r],
          gimbal.rotation.order,
        ),
      );
    }
    if (eye) {
      const er = getEulerTuple(eye);
      tracks.push(
        makeQuaternionTrack(
          eye.name,
          [0, 0.9, 1.8, 2.7, 3.6],
          [er, [er[0] - 0.14, er[1], er[2]], er, [er[0] + 0.14, er[1], er[2]], er],
          eye.rotation.order,
        ),
      );
    }
    addClip(new THREE.AnimationClip('CCTV_Patrol_Loop', 3.6, tracks));
  } else if (assetIdOrPropId === 'kit2_54_bullet_security_camera') {
    const pivot = nodes.get('BulletCam_PanPivot');
    if (pivot) {
      const r = getEulerTuple(pivot);
      addClip(
        new THREE.AnimationClip('CCTV_Patrol_Loop', 3.6, [
          makeQuaternionTrack(
            pivot.name,
            [0, 0.9, 1.8, 2.7, 3.6],
            [r, [r[0] + 0.08, r[1] + 0.56, r[2]], r, [r[0] - 0.08, r[1] - 0.56, r[2]], r],
            pivot.rotation.order,
          ),
        ]),
      );
    }
  } else if (assetIdOrPropId === 'kit2_55_alarm_keypad') {
    clips.push(...buildHingedOpenCloseClips(hingedParts, 0.75, 'Cover_Open', 'Cover_Close'));
    const cover = hingedParts[0];
    const tracks: THREE.KeyframeTrack[] = [];
    if (cover) addHingeTrackAtWindow(tracks, cover, 0, 0.55, 2.0, true);
    const kNodes = ['DialKey_0_0', 'DialKey_1_1', 'DialKey_2_2', 'Key_Away']
      .map((n) => nodes.get(n))
      .filter((o): o is THREE.Object3D => Boolean(o));
    kNodes.forEach((kn, i) => {
      const tPress = 0.65 + i * 0.26;
      const p = getPosTuple(kn);
      tracks.push(
        makePositionTrack(kn.name, [0, tPress, tPress + 0.08, tPress + 0.18, 2.0], [
          p,
          p,
          [p[0], p[1], p[2] - 0.0035],
          p,
          p,
        ]),
      );
    });
    addClip(new THREE.AnimationClip('PIN_Entry_Sequence', 2.0, tracks));
  }

  // ================= KIT 5: Pawn & Gun Store =================
  else if (
    assetIdOrPropId === 'kit5_21_long_gun_rack' ||
    assetIdOrPropId === 'kit5_49_pistol_wall_rack' ||
    assetIdOrPropId === 'kit5_50_rifle_shotgun_rack' ||
    assetIdOrPropId === 'kit5_51_sniper_wall_rack'
  ) {
    clips.push(...buildHingedOpenCloseClips(hingedParts, 1.0, 'Lockbar_Unlock_Open', 'Lockbar_Lock_Close'));
    const gunTarget =
      nodes.get('LongGun_Slot_1') ??
      nodes.get('Rifle_Slot_1') ??
      nodes.get('Wall_Pistol_1') ??
      nodes.get('Precision_Sniper_Rifle_1');
    const bar = hingedParts[0];
    if (gunTarget && bar) {
      const tracks: THREE.KeyframeTrack[] = [];
      addHingeTrackAtWindow(tracks, bar, 0, 0.8, 1.9, true);
      const gp = getPosTuple(gunTarget);
      tracks.push(
        makePositionTrack(gunTarget.name, [0, 0.85, 1.5, 1.9], [
          gp,
          gp,
          [gp[0], gp[1] + 0.04, gp[2] + 0.18],
          [gp[0], gp[1] + 0.04, gp[2] + 0.18],
        ]),
      );
      addClip(new THREE.AnimationClip('Loot_Firearm_Extract', 1.9, tracks));
    }
  } else if (assetIdOrPropId === 'kit5_24_firearm_hard_case') {
    clips.push(...buildHingedOpenCloseClips(hingedParts, 0.95, 'Case_Open', 'Case_Close'));
    const pistol = nodes.get('Removable_Pistol_Prop');
    const lid = hingedParts[0];
    if (pistol && lid) {
      const tracks: THREE.KeyframeTrack[] = [];
      addHingeTrackAtWindow(tracks, lid, 0, 0.75, 1.7, true);
      const pp = getPosTuple(pistol);
      tracks.push(
        makePositionTrack(pistol.name, [0, 0.8, 1.5, 1.7], [
          pp,
          pp,
          [pp[0], pp[1] + 0.11, pp[2] + 0.06],
          [pp[0], pp[1] + 0.11, pp[2] + 0.06],
        ]),
      );
      addClip(new THREE.AnimationClip('Case_Open_Pistol_Grab', 1.7, tracks));
    }
  } else if (assetIdOrPropId === 'kit5_25_gold_ring') {
    const ring = nodes.get('Hero_Gold_Ring');
    if (ring) {
      addClip(
        new THREE.AnimationClip('Showcase_Carousel_Loop', 3.2, [
          makeLocalAxisSpinTrack(ring.name, getEulerTuple(ring), 'y', 3.2, 1, 8, ring.rotation.order),
        ]),
      );
    }
  } else if (assetIdOrPropId === 'kit5_26_wristwatch') {
    const secPivot = nodes.get('Hero_Chronograph_Watch_ChronoSecondHand_Pivot');
    if (secPivot) {
      addClip(
        new THREE.AnimationClip('Chrono_SecondHand_Sweep_Loop', 2.0, [
          makeLocalAxisSpinTrack(secPivot.name, getEulerTuple(secPivot), 'y', 2.0, -1, 8, secPivot.rotation.order),
        ]),
      );
    }
    const watch = nodes.get('Hero_Chronograph_Watch');
    if (watch) {
      addClip(
        new THREE.AnimationClip('Showcase_Carousel_Loop', 4.0, [
          makeLocalAxisSpinTrack(watch.name, getEulerTuple(watch), 'y', 4.0, 1, 8, watch.rotation.order),
        ]),
      );
    }
  } else if (assetIdOrPropId === 'kit5_52_body_armor_mannequin') {
    const helmet = nodes.get('Ballistic_Helmet_FAST');
    const armor = nodes.get('Removable_Body_Armor_Rig');
    const tracks: THREE.KeyframeTrack[] = [];
    if (helmet) {
      const hp = getPosTuple(helmet);
      tracks.push(makePositionTrack(helmet.name, [0, 0.9], [hp, [hp[0], hp[1] + 0.18, hp[2]]]));
    }
    if (armor) {
      const ap = getPosTuple(armor);
      tracks.push(makePositionTrack(armor.name, [0, 0.9], [ap, [ap[0], ap[1] + 0.06, ap[2] + 0.16]]));
    }
    addClip(new THREE.AnimationClip('Gear_Remove_Open', 0.9, tracks));
  } else if (assetIdOrPropId === 'kit5_57_gaming_pc_tower') {
    const fanTracks: THREE.KeyframeTrack[] = [];
    addPivotSpinTracks(fanTracks, ['Front_Fan_Spinner_1', 'Front_Fan_Spinner_2', 'Front_Fan_Spinner_3'], 'z', 0.8, 1, 8);
    addClip(new THREE.AnimationClip('RGB_Fans_Spin_Loop', 0.8, fanTracks));

    clips.push(...buildHingedOpenCloseClips(hingedParts, 0.9, 'SideGlass_Open', 'SideGlass_Close'));

    const glassHinge = hingedParts[0];
    const gpu = nodes.get('Lootable_GPU_Card');
    if (glassHinge && gpu) {
      const tracks: THREE.KeyframeTrack[] = [];
      addHingeTrackAtWindow(tracks, glassHinge, 0, 0.85, 2.0, true);
      const gp = getPosTuple(gpu);
      tracks.push(
        makePositionTrack(gpu.name, [0, 0.9, 1.75, 2.0], [
          gp,
          gp,
          [gp[0] + 0.24, gp[1], gp[2]],
          [gp[0] + 0.24, gp[1], gp[2]],
        ]),
      );
      addClip(new THREE.AnimationClip('Panel_Open_GPU_Extract', 2.0, tracks));
    }
  } else if (assetIdOrPropId === 'kit5_60_pawn_laptop_station') {
    clips.push(...buildHingedOpenCloseClips(hingedParts, 0.95, 'Lid_Open', 'Lid_Close'));
  } else if (assetIdOrPropId === 'kit5_62_tools_pawn_shelf') {
    const spinTracks: THREE.KeyframeTrack[] = [];
    addPivotSpinTracks(spinTracks, ['Lootable_Cordless_Drill_Chuck_Pivot'], 'z', 0.5, 1, 8);
    addPivotSpinTracks(spinTracks, ['Lootable_Angle_Grinder_Disc_Pivot'], 'y', 0.5, 1, 8);
    addPivotSpinTracks(spinTracks, ['Lootable_Circular_Saw_Blade_Pivot'], 'x', 0.5, 1, 8);
    addClip(new THREE.AnimationClip('PowerTools_Spin_Loop', 0.5, spinTracks));

    const lid = nodes.get('Lootable_Mechanic_Toolbox_Lid_Hinge');
    if (lid) {
      const lr = getEulerTuple(lid);
      addClip(
        new THREE.AnimationClip('Toolbox_Lid_Open', 0.85, [
          makeQuaternionTrack(lid.name, [0, 0.85], [lr, [lr[0] - 1.45, lr[1], lr[2]]], lid.rotation.order),
        ]),
      );
      addClip(
        new THREE.AnimationClip('Toolbox_Lid_Close', 0.85, [
          makeQuaternionTrack(lid.name, [0, 0.85], [[lr[0] - 1.45, lr[1], lr[2]], lr], lid.rotation.order),
        ]),
      );
    }
  } else if (assetIdOrPropId === 'kit5_63_music_street_pawn_shelf') {
    const tracks: THREE.KeyframeTrack[] = [];
    addPivotSpinTracks(tracks, ['Lootable_DJ_Turntable_Platter_Pivot'], 'y', 1.8, 1, 8);
    addPivotSpinTracks(tracks, ['Lootable_MPC_Beat_Sampler_DataJog_Pivot'], 'y', 1.8, -1, 8);
    const arm = nodes.get('Lootable_DJ_Turntable_Tonearm_Pivot');
    if (arm) {
      const ar = getEulerTuple(arm);
      tracks.push(
        makeQuaternionTrack(
          arm.name,
          [0, 0.45, 1.35, 1.8],
          [ar, [ar[0], ar[1] + 0.18, ar[2]], [ar[0], ar[1] + 0.16, ar[2]], ar],
          arm.rotation.order,
        ),
      );
    }
    addClip(new THREE.AnimationClip('Turntable_Spin_Loop', 1.8, tracks));
  } else if (assetIdOrPropId === 'kit5_144_brown_pawn_shelf') {
    const tracks: THREE.KeyframeTrack[] = [];
    const pendulum = nodes.get('Lootable_Mantle_Clock_Pendulum_Pivot');
    if (pendulum) {
      const pr = getEulerTuple(pendulum);
      tracks.push(
        makeQuaternionTrack(
          pendulum.name,
          [0, 0.5, 1.0, 1.5, 2.0],
          [
            [pr[0], pr[1], pr[2] + 0.16],
            [pr[0], pr[1], pr[2]],
            [pr[0], pr[1], pr[2] - 0.16],
            [pr[0], pr[1], pr[2]],
            [pr[0], pr[1], pr[2] + 0.16],
          ],
          pendulum.rotation.order,
        ),
      );
    }
    const watchSec = [...nodes.keys()].filter((n) => n.endsWith('ChronoSecondHand_Pivot'));
    addPivotSpinTracks(tracks, watchSec, 'y', 2.0, -1, 8);
    if (tracks.length > 0) {
      addClip(new THREE.AnimationClip('Clock_And_Watches_Loop', 2.0, tracks));
    }
  }

  // ================= KIT 6: Pharmacy =================
  else if (assetIdOrPropId === 'kit6_43_narcotics_time_lock_safe') {
    const wheel = nodes.get('Spoked_Vault_Wheel');
    const bolts = nodes.get('Locking_Deadbolts');
    const door = hingedParts[0];

    if (wheel && bolts && door) {
      const wr = getEulerTuple(wheel);
      const bp = getPosTuple(bolts);
      const openTracks: THREE.KeyframeTrack[] = [
        makeLocalAxisSpinTrack(wheel.name, wr, 'z', 1.2, 2, 8, wheel.rotation.order),
        makePositionTrack(bolts.name, [0, 1.0, 1.45, 2.7], [bp, bp, [bp[0] - 0.032, bp[1], bp[2]], [bp[0] - 0.032, bp[1], bp[2]]]),
      ];
      addHingeTrackAtWindow(openTracks, door, 1.35, 2.7, 2.7, true);
      addClip(new THREE.AnimationClip('Safe_Unlock_Open', 2.7, openTracks));

      const closeTracks: THREE.KeyframeTrack[] = [];
      addHingeTrackAtWindow(closeTracks, door, 0, 1.25, 2.2, false);
      closeTracks.push(
        makePositionTrack(bolts.name, [0, 1.15, 1.6, 2.2], [
          [bp[0] - 0.032, bp[1], bp[2]],
          [bp[0] - 0.032, bp[1], bp[2]],
          bp,
          bp,
        ]),
        makeLocalAxisSpinTrack(wheel.name, wr, 'z', 2.2, -1, 8, wheel.rotation.order),
      );
      addClip(new THREE.AnimationClip('Safe_Close_Lock', 2.2, closeTracks));

      addClip(
        new THREE.AnimationClip('Wheel_Spin_Loop', 1.4, [
          makeLocalAxisSpinTrack(wheel.name, wr, 'z', 1.4, 1, 8, wheel.rotation.order),
        ]),
      );
    } else if (hingedParts.length > 0) {
      clips.push(...buildHingedOpenCloseClips(hingedParts, 1.1, 'Safe_Open', 'Safe_Close'));
    }
  } else if (assetIdOrPropId === 'kit6_46_pharmacy_security_gate') {
    const upTracks: THREE.KeyframeTrack[] = [];
    const downTracks: THREE.KeyframeTrack[] = [];
    for (const h of hingedParts) {
      addHingeTrackAtWindow(upTracks, h, 0, 1.8, 1.8, true);
      addHingeTrackAtWindow(downTracks, h, 0, 1.8, 1.8, false);
    }
    const axle = nodes.get('Coil_Drum_Axle');
    if (axle) {
      upTracks.push(makeLocalAxisSpinTrack(axle.name, getEulerTuple(axle), 'z', 1.8, 3, 8, axle.rotation.order));
      downTracks.push(makeLocalAxisSpinTrack(axle.name, getEulerTuple(axle), 'z', 1.8, -3, 8, axle.rotation.order));
    }
    addClip(new THREE.AnimationClip('Gate_Roll_Up', 1.8, upTracks));
    addClip(new THREE.AnimationClip('Gate_Roll_Down', 1.8, downTracks));
  } else if (assetIdOrPropId.startsWith('kit6_') && hingedParts.length > 0) {
    clips.push(...buildHingedOpenCloseClips(hingedParts, 1.0, 'Open', 'Close'));
  }

  // ================= KIT 7: Trap House Stash =================
  else if (assetIdOrPropId === 'kit7_39_digital_scale') {
    clips.push(...buildHingedOpenCloseClips(hingedParts, 0.8, 'Lid_Open', 'Lid_Close'));
    const platter = nodes.get('Stainless_Weigh_Platter');
    const lid = hingedParts[0];
    if (platter && lid) {
      const tracks: THREE.KeyframeTrack[] = [];
      addHingeTrackAtWindow(tracks, lid, 0, 0.65, 1.8, true);
      const pp = getPosTuple(platter);
      tracks.push(
        makePositionTrack(platter.name, [0, 0.85, 1.15, 1.45, 1.8], [
          pp,
          pp,
          [pp[0], pp[1] - 0.0022, pp[2]],
          pp,
          pp,
        ]),
      );
      addClip(new THREE.AnimationClip('Scale_Weigh_Pulse', 1.8, tracks));
    }
  }

  // ================= KIT 9: Back Office & Backroom (42 Assets) =================
  else if (assetIdOrPropId === 'kit9_66_ergonomic_mesh_chair') {
    const swivel = nodes.get('Chair_Swivel_Pivot');
    if (swivel) {
      addClip(
        new THREE.AnimationClip('Chair_Swivel_Loop', 3.2, [
          makeLocalAxisSpinTrack(swivel.name, getEulerTuple(swivel), 'y', 3.2, 1, 8, swivel.rotation.order),
        ]),
      );
    }
    clips.push(...buildHingedOpenCloseClips(hingedParts, 0.7, 'Recline_Back', 'Recline_Upright'));
  } else if (assetIdOrPropId === 'kit9_69_cash_drop_depository_safe') {
    const wheel = nodes.get('Safe_Wheel_Pivot');
    const bolts = nodes.get('Safe_Deadbolts_Group');
    const door = hingedParts[0];
    if (wheel && bolts && door) {
      const wr = getEulerTuple(wheel);
      const bp = getPosTuple(bolts);
      const openTracks: THREE.KeyframeTrack[] = [
        makeLocalAxisSpinTrack(wheel.name, wr, 'z', 1.1, 2, 8, wheel.rotation.order),
        makePositionTrack(bolts.name, [0, 0.9, 1.35, 2.5], [bp, bp, [bp[0] - 0.032, bp[1], bp[2]], [bp[0] - 0.032, bp[1], bp[2]]]),
      ];
      addHingeTrackAtWindow(openTracks, door, 1.25, 2.5, 2.5, true);
      addClip(new THREE.AnimationClip('Safe_Unlock_Open', 2.5, openTracks));

      const closeTracks: THREE.KeyframeTrack[] = [];
      addHingeTrackAtWindow(closeTracks, door, 0, 1.15, 2.1, false);
      closeTracks.push(
        makePositionTrack(bolts.name, [0, 1.05, 1.5, 2.1], [[bp[0] - 0.032, bp[1], bp[2]], [bp[0] - 0.032, bp[1], bp[2]], bp, bp]),
        makeLocalAxisSpinTrack(wheel.name, wr, 'z', 2.1, -1, 8, wheel.rotation.order),
      );
      addClip(new THREE.AnimationClip('Safe_Close_Lock', 2.1, closeTracks));
      addClip(new THREE.AnimationClip('Wheel_Spin_Loop', 1.3, [makeLocalAxisSpinTrack(wheel.name, wr, 'z', 1.3, 1, 8, wheel.rotation.order)]));
    }
  } else if (assetIdOrPropId === 'kit9_78_standing_desk_converter') {
    const topTargets = ['Walnut_Desktop_Slab', 'Height_Keypad_Controller', 'Monitor_Riser_Shelf', 'StandingDesk_Work_Props']
      .map((n) => nodes.get(n))
      .filter((o): o is THREE.Object3D => Boolean(o));
    if (topTargets.length > 0) {
      const raiseTracks: THREE.KeyframeTrack[] = [];
      const lowerTracks: THREE.KeyframeTrack[] = [];
      for (const obj of topTargets) {
        const p = getPosTuple(obj);
        raiseTracks.push(makePositionTrack(obj.name, [0, 1.6], [p, [p[0], p[1] + 0.36, p[2]]]));
        lowerTracks.push(makePositionTrack(obj.name, [0, 1.6], [[p[0], p[1] + 0.36, p[2]], p]));
      }
      addClip(new THREE.AnimationClip('Desk_Raise_Stand', 1.6, raiseTracks));
      addClip(new THREE.AnimationClip('Desk_Lower_Sit', 1.6, lowerTracks));
    }
  } else if (assetIdOrPropId === 'kit9_81_bill_counter_station') {
    const rollerNames = [...nodes.keys()].filter((n) => n.startsWith('Counter_Roller_'));
    const tracks: THREE.KeyframeTrack[] = [];
    addPivotSpinTracks(tracks, rollerNames, 'x', 0.45, 1, 8);
    const stack = nodes.get('Counted_Cash_Stack');
    if (stack) {
      const sp = getPosTuple(stack);
      tracks.push(
        makePositionTrack(stack.name, [0, 0.15, 0.3, 0.45], [
          sp,
          [sp[0], sp[1] + 0.008, sp[2]],
          [sp[0], sp[1] - 0.003, sp[2]],
          sp,
        ]),
      );
    }
    addClip(new THREE.AnimationClip('BillCounter_Feed_Loop', 0.45, tracks));
  } else if (assetIdOrPropId === 'kit9_82_armored_wall_safe') {
    const lever = nodes.get('WallSafe_Handle_Pivot');
    const bolts = nodes.get('WallSafe_Deadbolts_Group');
    const door = hingedParts[0];
    if (lever && bolts && door) {
      const lr = getEulerTuple(lever);
      const bp = getPosTuple(bolts);
      const openTracks: THREE.KeyframeTrack[] = [
        makeQuaternionTrack(lever.name, [0, 0.55, 2.0], [lr, [lr[0], lr[1], lr[2] - 0.85], [lr[0], lr[1], lr[2] - 0.85]], lever.rotation.order),
        makePositionTrack(bolts.name, [0, 0.45, 0.85, 2.0], [bp, bp, [bp[0] - 0.024, bp[1], bp[2]], [bp[0] - 0.024, bp[1], bp[2]]]),
      ];
      addHingeTrackAtWindow(openTracks, door, 0.8, 2.0, 2.0, true);
      addClip(new THREE.AnimationClip('Safe_Unlock_Open', 2.0, openTracks));

      const closeTracks: THREE.KeyframeTrack[] = [];
      addHingeTrackAtWindow(closeTracks, door, 0, 1.1, 1.9, false);
      closeTracks.push(
        makePositionTrack(bolts.name, [0, 1.0, 1.4, 1.9], [[bp[0] - 0.024, bp[1], bp[2]], [bp[0] - 0.024, bp[1], bp[2]], bp, bp]),
        makeQuaternionTrack(lever.name, [0, 1.4, 1.9], [[lr[0], lr[1], lr[2] - 0.85], [lr[0], lr[1], lr[2] - 0.85], lr], lever.rotation.order),
      );
      addClip(new THREE.AnimationClip('Safe_Close_Lock', 1.9, closeTracks));
    } else {
      clips.push(...buildHingedOpenCloseClips(hingedParts, 1.0, 'Safe_Open', 'Safe_Close'));
    }
  } else if (assetIdOrPropId === 'kit9_95_breakroom_microwave_counter') {
    clips.push(...buildHingedOpenCloseClips(hingedParts, 0.9, 'Cabinets_Open', 'Cabinets_Close'));
    const platter = nodes.get('Microwave_Turntable_Pivot');
    if (platter) {
      addClip(
        new THREE.AnimationClip('Microwave_Cook_Spin_Loop', 2.4, [
          makeLocalAxisSpinTrack(platter.name, getEulerTuple(platter), 'y', 2.4, 1, 8, platter.rotation.order),
        ]),
      );
    }
  } else if (assetIdOrPropId === 'kit9_99_snack_beverage_vending') {
    clips.push(...buildHingedOpenCloseClips(hingedParts, 0.85, 'DeliveryFlap_Open', 'DeliveryFlap_Close'));
    const coilNames = [...nodes.keys()].filter((n) => n.startsWith('Snack_Coil_3_2_') || n.startsWith('Snack_Coil_2_1_'));
    if (coilNames.length > 0) {
      const tracks: THREE.KeyframeTrack[] = [];
      addPivotSpinTracks(tracks, coilNames, 'y', 1.2, 1, 8);
      addClip(new THREE.AnimationClip('Vend_Spiral_Loop', 1.2, tracks));
    }
  } else if (assetIdOrPropId === 'kit9_102_rolling_warehouse_handtruck') {
    const axle = nodes.get('HandTruck_Axle_SpinPivot');
    if (axle) {
      addClip(
        new THREE.AnimationClip('Wheel_Roll_Loop', 1.2, [
          makeLocalAxisSpinTrack(axle.name, getEulerTuple(axle), 'x', 1.2, 1, 8, axle.rotation.order),
        ]),
      );
    }
  } else if (assetIdOrPropId.startsWith('kit9_') && hingedParts.length > 0) {
    clips.push(...buildHingedOpenCloseClips(hingedParts, 1.0, 'Open', 'Close'));
  }

  // ================= KIT 10: Modern Chase Bank + Standalone Alarm Props =================
  else if (assetIdOrPropId === 'kit10_111_bank_vault_main_door') {
    const wheel = nodes.get('Vault_CapstanWheel_Pivot');
    const centerGear = nodes.get('VaultDoor_CenterGear');
    const dialTop = nodes.get('Vault_ComboDial_Pivot_Top');
    const dialBot = nodes.get('Vault_ComboDial_Pivot_Bot');
    const boltsR = nodes.get('Vault_Deadbolts_Right');
    const boltsL = nodes.get('Vault_Deadbolts_Left');
    const door = hingedParts[0];

    if (wheel && boltsR && boltsL && door) {
      const wr = getEulerTuple(wheel);
      const rpR = getPosTuple(boltsR);
      const rpL = getPosTuple(boltsL);
      const openTracks: THREE.KeyframeTrack[] = [];

      if (dialTop) {
        openTracks.push(makeLocalAxisSpinTrack(dialTop.name, getEulerTuple(dialTop), 'z', 0.9, 1, 8, dialTop.rotation.order));
      }
      if (dialBot) {
        openTracks.push(makeLocalAxisSpinTrack(dialBot.name, getEulerTuple(dialBot), 'z', 0.9, -1, 8, dialBot.rotation.order));
      }
      openTracks.push(makeLocalAxisSpinTrack(wheel.name, wr, 'z', 1.8, 2, 8, wheel.rotation.order));
      if (centerGear) {
        openTracks.push(makeLocalAxisSpinTrack(centerGear.name, getEulerTuple(centerGear), 'y', 1.8, 2, 8, centerGear.rotation.order));
      }
      openTracks.push(
        makePositionTrack(boltsR.name, [0, 1.25, 1.85, 3.8], [rpR, rpR, [rpR[0] - 0.085, rpR[1], rpR[2]], [rpR[0] - 0.085, rpR[1], rpR[2]]]),
        makePositionTrack(boltsL.name, [0, 1.25, 1.85, 3.8], [rpL, rpL, [rpL[0] + 0.065, rpL[1], rpL[2]], [rpL[0] + 0.065, rpL[1], rpL[2]]]),
      );
      addHingeTrackAtWindow(openTracks, door, 1.8, 3.8, 3.8, true);
      addClip(new THREE.AnimationClip('Vault_Unlock_Open', 3.8, openTracks));

      const closeTracks: THREE.KeyframeTrack[] = [];
      addHingeTrackAtWindow(closeTracks, door, 0, 1.65, 2.8, false);
      closeTracks.push(
        makePositionTrack(boltsR.name, [0, 1.6, 2.15, 2.8], [[rpR[0] - 0.085, rpR[1], rpR[2]], [rpR[0] - 0.085, rpR[1], rpR[2]], rpR, rpR]),
        makePositionTrack(boltsL.name, [0, 1.6, 2.15, 2.8], [[rpL[0] + 0.065, rpL[1], rpL[2]], [rpL[0] + 0.065, rpL[1], rpL[2]], rpL, rpL]),
        makeLocalAxisSpinTrack(wheel.name, wr, 'z', 2.8, -1, 8, wheel.rotation.order),
      );
      addClip(new THREE.AnimationClip('Vault_Close_Lock', 2.8, closeTracks));

      const loopTracks: THREE.KeyframeTrack[] = [
        makeLocalAxisSpinTrack(wheel.name, wr, 'z', 1.6, 1, 8, wheel.rotation.order),
      ];
      if (centerGear) {
        loopTracks.push(makeLocalAxisSpinTrack(centerGear.name, getEulerTuple(centerGear), 'y', 1.6, 1, 8, centerGear.rotation.order));
      }
      addClip(new THREE.AnimationClip('CapstanWheel_Spin_Loop', 1.6, loopTracks));
    }
  } else if (assetIdOrPropId === 'kit10_114_teller_cash_recycler_tcr') {
    clips.push(...buildHingedOpenCloseClips(hingedParts, 1.0, 'Cassette_Open', 'Cassette_Close'));
    const rollerNames = [...nodes.keys()].filter((n) => n.startsWith('TCR_FeedRoller_'));
    if (rollerNames.length > 0) {
      const tracks: THREE.KeyframeTrack[] = [];
      addPivotSpinTracks(tracks, rollerNames, 'x', 0.5, 1, 8);
      addClip(new THREE.AnimationClip('FeedRollers_Spin_Loop', 0.5, tracks));
    }
  } else if (assetIdOrPropId === 'kit10_116_private_banker_desk_pod') {
    const chair = nodes.get('Banker_Guest_SwivelChair');
    if (chair) {
      addClip(
        new THREE.AnimationClip('GuestChair_Swivel_Loop', 3.4, [
          makeLocalAxisSpinTrack(chair.name, getEulerTuple(chair), 'y', 3.4, 1, 8, chair.rotation.order),
        ]),
      );
    }
  } else if (assetIdOrPropId === 'kit10_117_vault_bullion_cash_cart') {
    clips.push(...buildHingedOpenCloseClips(hingedParts, 1.0, 'CageDoors_Open', 'CageDoors_Close'));
    const wheelPivots = [...nodes.keys()].filter((n) => n.startsWith('Cart_Wheel_Pivot_'));
    if (wheelPivots.length > 0) {
      const tracks: THREE.KeyframeTrack[] = [];
      addPivotSpinTracks(tracks, wheelPivots, 'x', 1.1, 1, 8);
      addClip(new THREE.AnimationClip('Cart_Wheels_Roll_Loop', 1.1, tracks));
    }
  } else if (assetIdOrPropId === 'kit10_119_retractable_queue_stanchions') {
    const r1 = nodes.get('QueueBelt_ReelAnchor_1');
    const r2 = nodes.get('QueueBelt_ReelAnchor_2');
    const r3 = nodes.get('QueueBelt_ReelAnchor_3');
    const openTracks: THREE.KeyframeTrack[] = [];
    const closeTracks: THREE.KeyframeTrack[] = [];
    if (r1) {
      openTracks.push(makeScaleTrack(r1.name, [0, 0.85], [[1, 1, 1], [0.04, 1, 1]]));
      closeTracks.push(makeScaleTrack(r1.name, [0, 0.85], [[0.04, 1, 1], [1, 1, 1]]));
    }
    if (r2) {
      openTracks.push(makeScaleTrack(r2.name, [0, 0.85], [[1, 1, 1], [0.04, 1, 1]]));
      closeTracks.push(makeScaleTrack(r2.name, [0, 0.85], [[0.04, 1, 1], [1, 1, 1]]));
    }
    if (r3) {
      openTracks.push(makeScaleTrack(r3.name, [0, 0.85], [[1, 1, 1], [1, 1, 0.04]]));
      closeTracks.push(makeScaleTrack(r3.name, [0, 0.85], [[1, 1, 0.04], [1, 1, 1]]));
    }
    addClip(new THREE.AnimationClip('Belts_Retract_Open', 0.85, openTracks));
    addClip(new THREE.AnimationClip('Belts_Extend_Close', 0.85, closeTracks));
  } else if (assetIdOrPropId === 'kit10_122_walkin_safe_deposit_vault') {
    const totalDur = 3.8;
    const openTracks: THREE.KeyframeTrack[] = [];
    const closeTracks: THREE.KeyframeTrack[] = [];
    for (let i = 1; i <= 5; i++) {
      const doorSpec = hingedParts.find((h) => h.group.name === `VaultBoxDoor_${i}_Hinge`);
      const traySpec = hingedParts.find((h) => h.group.name === `VaultBoxTray_${i}_Loot`);
      const dStart = (i - 1) * 0.45;
      const dEnd = dStart + 0.85;
      const tStart = dStart + 0.55;
      const tEnd = tStart + 0.85;
      if (doorSpec) {
        addHingeTrackAtWindow(openTracks, doorSpec, dStart, dEnd, totalDur, true);
        addHingeTrackAtWindow(closeTracks, doorSpec, Math.max(0, totalDur - dEnd), Math.max(0.2, totalDur - dStart), totalDur, false);
      }
      if (traySpec) {
        addHingeTrackAtWindow(openTracks, traySpec, tStart, tEnd, totalDur, true);
        addHingeTrackAtWindow(closeTracks, traySpec, Math.max(0, totalDur - tEnd), Math.max(0.2, totalDur - tStart), totalDur, false);
      }
    }
    addClip(new THREE.AnimationClip('Vault_AllBoxes_Sequential_Open', totalDur, openTracks));
    addClip(new THREE.AnimationClip('Vault_AllBoxes_Close', totalDur, closeTracks));
  } else if (
    assetIdOrPropId === 'kit10_123_bank_alarm_system' ||
    assetIdOrPropId.startsWith('Prop_') ||
    assetIdOrPropId.startsWith('alarm_') ||
    assetIdOrPropId.startsWith('deli_jar_') ||
    assetIdOrPropId === 'pistol_tactical' ||
    assetIdOrPropId === 'body_armor' ||
    assetIdOrPropId === 'frag_grenade' ||
    assetIdOrPropId === 'flashbang_grenade'
  ) {
    // Alarm beacons spinner + flash/horn pulse loop + tamper covers
    const beaconPivots = [...nodes.keys()].filter((n) => n.endsWith('_BeaconSpinner_Pivot'));
    const strobeCores = [...nodes.keys()].filter(
      (n) =>
        n.endsWith('_XenonFlashTube') ||
        n.endsWith('_XenonFlashArc') ||
        n.endsWith('_RubyBeaconCore') ||
        n.endsWith('_CobaltEmitterCore') ||
        n.endsWith('_CenterStrobeArc') ||
        n.endsWith('_TopStrobeLED') ||
        n.endsWith('_ArmedLED') ||
        n.endsWith('_AlarmLED') ||
        n.endsWith('_StrobeStatusLED') ||
        n.endsWith('_ArmedJewelLED') ||
        n.includes('_PilotLamp_'),
    );
    const pulseTracks: THREE.KeyframeTrack[] = [];
    addPivotSpinTracks(pulseTracks, beaconPivots, 'y', 0.8, 2, 8);
    for (const coreName of strobeCores) {
      pulseTracks.push(
        makeScaleTrack(coreName, [0, 0.2, 0.4, 0.6, 0.8], [
          [1, 1, 1],
          [1.22, 1.22, 1.22],
          [1, 1, 1],
          [1.22, 1.22, 1.22],
          [1, 1, 1],
        ]),
      );
    }
    const hornDrivers = [...nodes.keys()].filter(
      (n) =>
        n.endsWith('_AcousticHorn') ||
        n.endsWith('_PiezoHornFlare') ||
        n.endsWith('_AcousticHornGrid') ||
        n.endsWith('_InternalHornCone') ||
        n.endsWith('_PiezoTransducerDisc') ||
        n.includes('_PiezoThroat_'),
    );
    for (const hd of hornDrivers) {
      pulseTracks.push(
        makeScaleTrack(hd, [0, 0.2, 0.4, 0.6, 0.8], [
          [1, 1, 1],
          [1.04, 1.04, 1.06],
          [1, 1, 1],
          [1.04, 1.04, 1.06],
          [1, 1, 1],
        ]),
      );
    }
    if (pulseTracks.length > 0) {
      addClip(new THREE.AnimationClip('Alarm_Strobe_Pulse_Loop', 0.8, pulseTracks));
    }

    if (hingedParts.length > 0) {
      clips.push(...buildHingedOpenCloseClips(hingedParts, 0.9, 'TamperCovers_Open', 'TamperCovers_Close'));
    }

    // Individual lootable standalone props (watches, deli jars, weapons)
    const watchSec = [...nodes.keys()].filter((n) => n.endsWith('ChronoSecondHand_Pivot'));
    if (watchSec.length > 0) {
      const tracks: THREE.KeyframeTrack[] = [];
      addPivotSpinTracks(tracks, watchSec, 'y', 2.0, -1, 8);
      addClip(new THREE.AnimationClip('Chrono_SecondHand_Sweep_Loop', 2.0, tracks));
    }

    const jarLid = nodes.get('Deli_Weed_Jar_Lid');
    if (jarLid) {
      const lp = getPosTuple(jarLid);
      addClip(
        new THREE.AnimationClip('Jar_Lid_Open', 0.85, [
          makePositionTrack(jarLid.name, [0, 0.85], [lp, [lp[0], lp[1] + 0.06, lp[2]]]),
          makeLocalAxisSpinTrack(jarLid.name, getEulerTuple(jarLid), 'y', 0.85, 1, 8, jarLid.rotation.order),
        ]),
      );
      addClip(
        new THREE.AnimationClip('Jar_Lid_Close', 0.85, [
          makePositionTrack(jarLid.name, [0, 0.85], [[lp[0], lp[1] + 0.06, lp[2]], lp]),
          makeLocalAxisSpinTrack(jarLid.name, getEulerTuple(jarLid), 'y', 0.85, -1, 8, jarLid.rotation.order),
        ]),
      );
    }
  } else if (assetIdOrPropId === 'kit11_126_lobby_coin_counter_kiosk') {
    clips.push(...buildHingedOpenCloseClips(hingedParts, 1.0, 'CoinVault_Open', 'CoinVault_Close'));
    const drum = nodes.get('Coin_SorterDrum_Pivot');
    if (drum) {
      addClip(
        new THREE.AnimationClip('CoinSorter_Drum_Spin_Loop', 0.9, [
          makeLocalAxisSpinTrack(drum.name, getEulerTuple(drum), 'z', 0.9, 1, 8, drum.rotation.order),
        ]),
      );
    }
  } else if (assetIdOrPropId === 'kit11_127_pneumatic_drive_thru_terminal') {
    clips.push(...buildHingedOpenCloseClips(hingedParts, 0.9, 'BlowerHatch_Open', 'BlowerHatch_Close'));
    const pod1 = nodes.get('Pneumatic_Pod_Lane1');
    const pod2 = nodes.get('Pneumatic_Pod_Lane2');
    const podTracks: THREE.KeyframeTrack[] = [];
    if (pod1) {
      const p1 = getPosTuple(pod1);
      podTracks.push(
        makePositionTrack(pod1.name, [0, 0.8, 1.4, 2.2, 2.8], [
          p1,
          [p1[0], 1.66, p1[2]],
          [p1[0], 1.66, p1[2]],
          p1,
          p1,
        ]),
      );
    }
    if (pod2) {
      const p2 = getPosTuple(pod2);
      podTracks.push(
        makePositionTrack(pod2.name, [0, 0.8, 1.4, 2.2, 2.8], [
          [p2[0], 1.66, p2[2]],
          [p2[0], 1.14, p2[2]],
          [p2[0], 1.14, p2[2]],
          [p2[0], 1.66, p2[2]],
          [p2[0], 1.66, p2[2]],
        ]),
      );
    }
    if (podTracks.length > 0) {
      addClip(new THREE.AnimationClip('PneumaticPods_SendReceive_Loop', 2.8, podTracks));
    }
  } else if (assetIdOrPropId === 'kit11_128_armored_mantrap_security_door') {
    clips.push(...buildHingedOpenCloseClips(hingedParts, 1.25, 'Mantrap_Unlock_Open', 'Mantrap_Close_Lock'));
    const beacon = nodes.get('Mantrap_BeaconDome');
    if (beacon) {
      addClip(
        new THREE.AnimationClip('Mantrap_Beacon_Pulse_Loop', 0.9, [
          makeScaleTrack(beacon.name, [0, 0.25, 0.5, 0.9], [
            [1, 1, 1],
            [1.18, 1.18, 1.18],
            [1, 1, 1],
            [1, 1, 1],
          ]),
        ]),
      );
    }
  } else if (assetIdOrPropId === 'kit11_129_brass_vault_day_gate') {
    const gate = hingedParts[0];
    const deadbolt = nodes.get('DayGate_SlidingDeadbolt');
    if (gate && deadbolt) {
      const dp = getPosTuple(deadbolt);
      const openTracks: THREE.KeyframeTrack[] = [
        makePositionTrack(deadbolt.name, [0, 0.45, 1.6], [dp, [dp[0] - 0.085, dp[1], dp[2]], [dp[0] - 0.085, dp[1], dp[2]]]),
      ];
      addHingeTrackAtWindow(openTracks, gate, 0.4, 1.6, 1.6, true);
      addClip(new THREE.AnimationClip('DayGate_Unbolt_Open', 1.6, openTracks));

      const closeTracks: THREE.KeyframeTrack[] = [
        makePositionTrack(deadbolt.name, [0, 1.15, 1.6], [[dp[0] - 0.085, dp[1], dp[2]], [dp[0] - 0.085, dp[1], dp[2]], dp]),
      ];
      addHingeTrackAtWindow(closeTracks, gate, 0, 1.15, 1.6, false);
      addClip(new THREE.AnimationClip('DayGate_Close_Bolt', 1.6, closeTracks));
    } else if (hingedParts.length > 0) {
      clips.push(...buildHingedOpenCloseClips(hingedParts, 1.2, 'DayGate_Open', 'DayGate_Close'));
    }
  } else if (assetIdOrPropId === 'kit11_130_loan_manager_cherry_desk') {
    clips.push(...buildHingedOpenCloseClips(hingedParts, 0.95, 'EscrowDrawer_Open', 'EscrowDrawer_Close'));
    const c1 = nodes.get('GuestChair_1_Pivot');
    const c2 = nodes.get('GuestChair_2_Pivot');
    const chairTracks: THREE.KeyframeTrack[] = [];
    for (const ch of [c1, c2]) {
      if (ch) {
        const er = getEulerTuple(ch);
        chairTracks.push(
          makeQuaternionTrack(ch.name, [0, 0.9, 1.8, 2.7, 3.6], [
            er,
            [er[0], er[1] + 0.35, er[2]],
            er,
            [er[0], er[1] - 0.35, er[2]],
            er,
          ], ch.rotation.order),
        );
      }
    }
    if (chairTracks.length > 0) {
      addClip(new THREE.AnimationClip('ClubChairs_Swivel_Loop', 3.6, chairTracks));
    }
  } else if (assetIdOrPropId === 'kit11_132_coin_bag_cash_handtruck') {
    clips.push(...buildHingedOpenCloseClips(hingedParts, 0.9, 'FrontRail_Fold_Open', 'FrontRail_Close'));
    const wheelPivots = [...nodes.keys()].filter((n) => n.startsWith('Dolly_Wheel_Pivot_'));
    if (wheelPivots.length > 0) {
      const tracks: THREE.KeyframeTrack[] = [];
      addPivotSpinTracks(tracks, wheelPivots, 'x', 1.1, 1, 8);
      addClip(new THREE.AnimationClip('Dolly_Wheels_Roll_Loop', 1.1, tracks));
    }
  } else if (assetIdOrPropId === 'kit11_133_cit_armored_courier_locker') {
    const h1 = nodes.get('CIT_Handle_1_Pivot');
    const h2 = nodes.get('CIT_Handle_2_Pivot');
    const d1 = hingedParts[0];
    const d2 = hingedParts[1];
    if (h1 && h2 && d1 && d2) {
      const openTracks: THREE.KeyframeTrack[] = [
        makeQuaternionTrack(h1.name, [0, 0.4, 1.5], [getEulerTuple(h1), [0, 0, -1.55], [0, 0, -1.55]]),
        makeQuaternionTrack(h2.name, [0, 0.4, 1.5], [getEulerTuple(h2), [0, 0, -1.55], [0, 0, -1.55]]),
      ];
      addHingeTrackAtWindow(openTracks, d1, 0.35, 1.5, 1.5, true);
      addHingeTrackAtWindow(openTracks, d2, 0.35, 1.5, 1.5, true);
      addClip(new THREE.AnimationClip('CourierAirlock_Unlock_Open', 1.5, openTracks));

      const closeTracks: THREE.KeyframeTrack[] = [
        makeQuaternionTrack(h1.name, [0, 1.1, 1.5], [[0, 0, -1.55], [0, 0, -1.55], getEulerTuple(h1)]),
        makeQuaternionTrack(h2.name, [0, 1.1, 1.5], [[0, 0, -1.55], [0, 0, -1.55], getEulerTuple(h2)]),
      ];
      addHingeTrackAtWindow(closeTracks, d1, 0, 1.15, 1.5, false);
      addHingeTrackAtWindow(closeTracks, d2, 0, 1.15, 1.5, false);
      addClip(new THREE.AnimationClip('CourierAirlock_Close_Lock', 1.5, closeTracks));
    } else if (hingedParts.length > 0) {
      clips.push(...buildHingedOpenCloseClips(hingedParts, 1.1, 'CourierDoors_Open', 'CourierDoors_Close'));
    }
  } else if (assetIdOrPropId === 'kit12_134_metro_main_teller_desk') {
    clips.push(...buildHingedOpenCloseClips(hingedParts, 0.95, 'TellerDrawers_Open', 'TellerDrawers_Close'));
  } else if (assetIdOrPropId === 'kit12_135_metro_security_gate') {
    clips.push(...buildHingedOpenCloseClips(hingedParts, 1.05, 'SecurityGate_Open', 'SecurityGate_Close'));
    const beaconNames = ['MT_GateBeaconDome_L', 'MT_GateBeaconDome_R', 'MT_Pedestal_StatusLED', 'MT_SecurityGate_ThresholdStripLED'].filter((n) => nodes.has(n));
    if (beaconNames.length > 0) {
      const tracks: THREE.KeyframeTrack[] = beaconNames.map((bn) =>
        makeScaleTrack(bn, [0, 0.35, 0.7, 1.05, 1.4], [
          [1, 1, 1],
          [1.16, 1.16, 1.16],
          [1, 1, 1],
          [1.16, 1.16, 1.16],
          [1, 1, 1],
        ]),
      );
      addClip(new THREE.AnimationClip('SecurityGate_Beacon_Pulse_Loop', 1.4, tracks));
    }
  } else if (assetIdOrPropId === 'kit12_136_metro_lobby_queue_barrier') {
    const s1 = nodes.get('MT_Barrier_Span_1');
    const s2 = nodes.get('MT_Barrier_Span_2');
    const s3 = nodes.get('MT_Barrier_Span_3');
    const openTracks: THREE.KeyframeTrack[] = [];
    const closeTracks: THREE.KeyframeTrack[] = [];
    if (s1) {
      openTracks.push(makeScaleTrack(s1.name, [0, 0.85], [[1, 1, 1], [0.06, 1, 1]]));
      closeTracks.push(makeScaleTrack(s1.name, [0, 0.85], [[0.06, 1, 1], [1, 1, 1]]));
    }
    if (s2) {
      openTracks.push(makeScaleTrack(s2.name, [0, 0.85], [[1, 1, 1], [1, 1, 0.06]]));
      closeTracks.push(makeScaleTrack(s2.name, [0, 0.85], [[1, 1, 0.06], [1, 1, 1]]));
    }
    if (s3) {
      openTracks.push(makeScaleTrack(s3.name, [0, 0.85], [[1, 1, 1], [1, 1, 0.06]]));
      closeTracks.push(makeScaleTrack(s3.name, [0, 0.85], [[1, 1, 0.06], [1, 1, 1]]));
    }
    if (openTracks.length > 0) {
      addClip(new THREE.AnimationClip('QueueBarriers_Open', 0.85, openTracks));
      addClip(new THREE.AnimationClip('QueueBarriers_Close', 0.85, closeTracks));
    }
    const ringNames = [1, 2, 3, 4].map((i) => `MT_PostGlowRing_${i}`).filter((n) => nodes.has(n));
    if (ringNames.length > 0) {
      addClip(
        new THREE.AnimationClip(
          'QueuePosts_Beacon_Pulse_Loop',
          1.8,
          ringNames.map((rn) =>
            makeScaleTrack(rn, [0, 0.45, 0.9, 1.35, 1.8], [
              [1, 1, 1],
              [1.12, 1.0, 1.12],
              [1, 1, 1],
              [1.12, 1.0, 1.12],
              [1, 1, 1],
            ]),
          ),
        ),
      );
    }
  } else if (assetIdOrPropId === 'kit12_137_metro_brand_concierge_wall') {
    const halo = nodes.get('MT_Monument_HaloGlow');
    if (halo) {
      addClip(
        new THREE.AnimationClip('MonumentWall_Halo_Pulse_Loop', 2.0, [
          makeScaleTrack(halo.name, [0, 0.5, 1.0, 1.5, 2.0], [
            [1, 1, 1],
            [1.025, 1.025, 1.05],
            [1, 1, 1],
            [1.025, 1.025, 1.05],
            [1, 1, 1],
          ]),
        ]),
      );
    }
  } else if (assetIdOrPropId === 'kit12_138_metro_marble_atm_alcove') {
    clips.push(...buildHingedOpenCloseClips(hingedParts, 1.0, 'ATMSafe_Open', 'ATMSafe_Close'));
  } else if (assetIdOrPropId === 'kit12_139_metro_check_writing_lectern') {
    clips.push(...buildHingedOpenCloseClips(hingedParts, 0.9, 'LecternCabinet_Open', 'LecternCabinet_Close'));
  } else if (assetIdOrPropId === 'kit12_140_metro_private_wealth_desk') {
    clips.push(...buildHingedOpenCloseClips(hingedParts, 0.95, 'DossierDrawer_Open', 'DossierDrawer_Close'));
    const chair = nodes.get('MT_WealthChair_Swivel_Pivot');
    if (chair) {
      const er = getEulerTuple(chair);
      addClip(
        new THREE.AnimationClip('WealthChair_Swivel_Loop', 3.6, [
          makeQuaternionTrack(
            chair.name,
            [0, 0.9, 1.8, 2.7, 3.6],
            [er, [er[0], er[1] + 0.38, er[2]], er, [er[0], er[1] - 0.38, er[2]], er],
            chair.rotation.order,
          ),
        ]),
      );
    }
  } else if (assetIdOrPropId === 'kit12_141_metro_armored_vault_cage_gate') {
    const gate = hingedParts[0];
    const wheel = nodes.get('MT_VaultGate_Wheel_Pivot');
    const bolt = nodes.get('MT_VaultGate_Deadbolt');
    if (gate && wheel && bolt) {
      const bp = getPosTuple(bolt);
      const wr = getEulerTuple(wheel);
      const openTracks: THREE.KeyframeTrack[] = [
        makeLocalAxisSpinTrack(wheel.name, wr, 'z', 2.0, 1, 8, wheel.rotation.order),
        makePositionTrack(bolt.name, [0, 0.55, 0.9, 2.0], [bp, bp, [bp[0] - 0.088, bp[1], bp[2]], [bp[0] - 0.088, bp[1], bp[2]]]),
      ];
      addHingeTrackAtWindow(openTracks, gate, 0.85, 2.0, 2.0, true);
      addClip(new THREE.AnimationClip('VaultGate_Unbolt_Open', 2.0, openTracks));

      const closeTracks: THREE.KeyframeTrack[] = [
        makePositionTrack(bolt.name, [0, 1.15, 1.55, 2.0], [[bp[0] - 0.088, bp[1], bp[2]], [bp[0] - 0.088, bp[1], bp[2]], bp, bp]),
        makeLocalAxisSpinTrack(wheel.name, wr, 'z', 2.0, -1, 8, wheel.rotation.order),
      ];
      addHingeTrackAtWindow(closeTracks, gate, 0, 1.15, 2.0, false);
      addClip(new THREE.AnimationClip('VaultGate_Close_Bolt', 2.0, closeTracks));

      addClip(
        new THREE.AnimationClip('VaultGate_Wheel_Spin_Loop', 1.4, [
          makeLocalAxisSpinTrack(wheel.name, wr, 'z', 1.4, 1, 8, wheel.rotation.order),
        ]),
      );
    } else if (hingedParts.length > 0) {
      clips.push(...buildHingedOpenCloseClips(hingedParts, 1.2, 'VaultGate_Open', 'VaultGate_Close'));
    }
  } else if (assetIdOrPropId === 'kit12_142_metro_security_camera') {
    const pan = nodes.get('MT_Camera_PanYaw_Pivot');
    const tilt = nodes.get('MT_Camera_TiltOptics_Pivot');
    if (pan && tilt) {
      const pr = getEulerTuple(pan);
      const tr = getEulerTuple(tilt);
      addClip(
        new THREE.AnimationClip('MetroCam_Patrol_Loop', 4.0, [
          makeQuaternionTrack(
            pan.name,
            [0, 1.0, 2.0, 3.0, 4.0],
            [pr, [pr[0], pr[1] + 0.82, pr[2]], pr, [pr[0], pr[1] - 0.82, pr[2]], pr],
            pan.rotation.order,
          ),
          makeQuaternionTrack(
            tilt.name,
            [0, 1.0, 2.0, 3.0, 4.0],
            [tr, [tr[0] - 0.10, tr[1], tr[2]], tr, [tr[0] + 0.10, tr[1], tr[2]], tr],
            tilt.rotation.order,
          ),
        ]),
      );
      addClip(
        new THREE.AnimationClip('MetroCam_360_Spin_Loop', 3.2, [
          makeLocalAxisSpinTrack(pan.name, pr, 'y', 3.2, 1, 10, pan.rotation.order),
        ]),
      );
      addClip(
        new THREE.AnimationClip('MetroCam_Disable_Park', 0.8, [
          makeQuaternionTrack(pan.name, [0, 0.8], [pr, [pr[0], 0, pr[2]]], pan.rotation.order),
          makeQuaternionTrack(tilt.name, [0, 0.8], [tr, [1.35, tr[1], tr[2]]], tilt.rotation.order),
        ]),
      );
      addClip(
        new THREE.AnimationClip('MetroCam_PowerUp_Ready', 0.8, [
          makeQuaternionTrack(pan.name, [0, 0.8], [pr, [pr[0], 0, pr[2]]], pan.rotation.order),
          makeQuaternionTrack(tilt.name, [0, 0.8], [[1.35, tr[1], tr[2]], [0.42, tr[1], tr[2]]], tilt.rotation.order),
        ]),
      );
    }
  }

  // ================= KIT 13: Microcenter PC Hardware & DDR5 RAM Heist =================
  else if (assetIdOrPropId === 'kit13_145_microcenter_ram_aisle_case') {
    clips.push(...buildHingedOpenCloseClips(hingedParts, 1.05, 'RAMCase_Doors_Open', 'RAMCase_Doors_Close'));
    const doorL = hingedParts.find((h) => h.group.name === 'MC_RAM_Door_L_Hinge');
    const doorR = hingedParts.find((h) => h.group.name === 'MC_RAM_Door_R_Hinge');
    const traySpec = hingedParts.find((h) => h.group.name === 'Lootable_RAM_ESDTray_Hinge');
    if (doorL && doorR && traySpec) {
      const tracks: THREE.KeyframeTrack[] = [];
      addHingeTrackAtWindow(tracks, doorL, 0, 0.95, 2.2, true);
      addHingeTrackAtWindow(tracks, doorR, 0, 0.95, 2.2, true);
      addHingeTrackAtWindow(tracks, traySpec, 0.85, 2.0, 2.2, true);
      addClip(new THREE.AnimationClip('Loot_RAM_Tray_Extract', 2.2, tracks));
    }
    const rgbBars = [...nodes.keys()].filter((n) => n.endsWith('_RGB_DiffuserBar')).slice(0, 10);
    if (rgbBars.length > 0) {
      addClip(
        new THREE.AnimationClip(
          'RGB_RAM_Pulse_Loop',
          1.6,
          rgbBars.map((bn) =>
            makeScaleTrack(bn, [0, 0.4, 0.8, 1.2, 1.6], [
              [1, 1, 1],
              [1.02, 1.16, 1.06],
              [1, 1, 1],
              [1.02, 1.16, 1.06],
              [1, 1, 1],
            ]),
          ),
        ),
      );
    }
  } else if (assetIdOrPropId === 'kit13_146_microcenter_ram_loot_tray') {
    clips.push(...buildHingedOpenCloseClips(hingedParts, 0.95, 'RAMCarton_Lid_Open', 'RAMCarton_Lid_Close'));
    const sticks = nodes.get('Lootable_DDR5_Sticks_Array');
    const packs = nodes.get('Lootable_Retail_RAM_Packs');
    const lootTracks: THREE.KeyframeTrack[] = [];
    if (sticks) {
      const sp = getPosTuple(sticks);
      lootTracks.push(makePositionTrack(sticks.name, [0, 0.85, 1.3], [sp, [sp[0], sp[1] + 0.14, sp[2] + 0.04], [sp[0], sp[1] + 0.14, sp[2] + 0.04]]));
    }
    if (packs) {
      const pp = getPosTuple(packs);
      lootTracks.push(makePositionTrack(packs.name, [0, 0.85, 1.3], [pp, [pp[0], pp[1] + 0.16, pp[2]], [pp[0], pp[1] + 0.16, pp[2]]]));
    }
    if (lootTracks.length > 0) {
      addClip(new THREE.AnimationClip('RAM_Loot_Extract', 1.3, lootTracks));
    }
    const rgbBars = [...nodes.keys()].filter((n) => n.endsWith('_RGB_DiffuserBar'));
    if (rgbBars.length > 0) {
      addClip(
        new THREE.AnimationClip(
          'RGB_RAM_Pulse_Loop',
          1.4,
          rgbBars.map((bn) =>
            makeScaleTrack(bn, [0, 0.35, 0.7, 1.05, 1.4], [
              [1, 1, 1],
              [1.02, 1.18, 1.08],
              [1, 1, 1],
              [1.02, 1.18, 1.08],
              [1, 1, 1],
            ]),
          ),
        ),
      );
    }
  } else if (assetIdOrPropId === 'kit13_147_microcenter_byo_desk') {
    clips.push(...buildHingedOpenCloseClips(hingedParts, 0.9, 'CashDrawer_Open', 'CashDrawer_Close'));
  } else if (assetIdOrPropId === 'kit13_148_microcenter_rolling_restock_cage') {
    clips.push(...buildHingedOpenCloseClips(hingedParts, 1.0, 'CageDoors_Open', 'CageDoors_Close'));
    const wheelPivots = [...nodes.keys()].filter((n) => n.startsWith('MC_Cart_Wheel_Pivot_'));
    if (wheelPivots.length > 0) {
      const tracks: THREE.KeyframeTrack[] = [];
      addPivotSpinTracks(tracks, wheelPivots, 'x', 1.1, 1, 8);
      addClip(new THREE.AnimationClip('Cart_Wheels_Roll_Loop', 1.1, tracks));
    }
  } else if (assetIdOrPropId === 'kit13_149_microcenter_locked_gpu_vitrine') {
    clips.push(...buildHingedOpenCloseClips(hingedParts, 1.05, 'VitrineDoors_Open', 'VitrineDoors_Close'));
    const rgbBars = [...nodes.keys()].filter((n) => n.endsWith('_RGB_DiffuserBar'));
    if (rgbBars.length > 0) {
      addClip(
        new THREE.AnimationClip(
          'Vitrine_RGB_Pulse_Loop',
          1.6,
          rgbBars.map((bn) =>
            makeScaleTrack(bn, [0, 0.4, 0.8, 1.2, 1.6], [
              [1, 1, 1],
              [1.02, 1.15, 1.06],
              [1, 1, 1],
              [1.02, 1.15, 1.06],
              [1, 1, 1],
            ]),
          ),
        ),
      );
    }
  } else if (assetIdOrPropId === 'kit13_150_microcenter_hardware_gondola') {
    clips.push(...buildHingedOpenCloseClips(hingedParts, 0.95, 'SecurityLockBar_Open', 'SecurityLockBar_Close'));
  } else if (assetIdOrPropId === 'kit13_151_microcenter_test_bench') {
    clips.push(...buildHingedOpenCloseClips(hingedParts, 0.9, 'TestGuard_Open', 'TestGuard_Close'));
    const fanTracks: THREE.KeyframeTrack[] = [];
    addPivotSpinTracks(fanTracks, ['MC_Fan_Spinner_1', 'MC_Fan_Spinner_2', 'MC_Fan_Spinner_3'], 'z', 0.8, 1, 8);
    addClip(new THREE.AnimationClip('TestBench_Fans_Spin_Loop', 0.8, fanTracks));

    const guard = hingedParts[0];
    const ramGrp = nodes.get('MC_Slotted_DDR5_RAM_Group');
    if (guard && ramGrp) {
      const tracks: THREE.KeyframeTrack[] = [];
      addHingeTrackAtWindow(tracks, guard, 0, 0.75, 1.8, true);
      const rp = getPosTuple(ramGrp);
      tracks.push(
        makePositionTrack(ramGrp.name, [0, 0.8, 1.5, 1.8], [
          rp,
          rp,
          [rp[0], rp[1] + 0.14, rp[2]],
          [rp[0], rp[1] + 0.14, rp[2]],
        ]),
      );
      addClip(new THREE.AnimationClip('TestBench_RAM_Extract', 1.8, tracks));
    }
  } else if (assetIdOrPropId === 'kit13_152_microcenter_eas_security_gate') {
    clips.push(...buildHingedOpenCloseClips(hingedParts, 0.9, 'ExitArm_Open', 'ExitArm_Close'));
    const beacons = ['MC_EAS_BeaconCore_L', 'MC_EAS_BeaconCore_R', 'MC_EAS_BeaconDome_L', 'MC_EAS_BeaconDome_R'].filter((n) => nodes.has(n));
    if (beacons.length > 0) {
      addClip(
        new THREE.AnimationClip(
          'EAS_Strobe_Alarm_Loop',
          0.9,
          beacons.map((bn) =>
            makeScaleTrack(bn, [0, 0.225, 0.45, 0.675, 0.9], [
              [1, 1, 1],
              [1.18, 1.18, 1.18],
              [1, 1, 1],
              [1.18, 1.18, 1.18],
              [1, 1, 1],
            ]),
          ),
        ),
      );
    }
  } else if (assetIdOrPropId === 'kit13_153_microcenter_cpu_bundle_display') {
    clips.push(...buildHingedOpenCloseClips(hingedParts, 0.95, 'BundleLocker_Open', 'BundleLocker_Close'));
    const rgbBars = [...nodes.keys()].filter((n) => n.endsWith('_RGB_DiffuserBar'));
    if (rgbBars.length > 0) {
      addClip(
        new THREE.AnimationClip(
          'Bundle_RGB_Pulse_Loop',
          1.6,
          rgbBars.map((bn) =>
            makeScaleTrack(bn, [0, 0.4, 0.8, 1.2, 1.6], [
              [1, 1, 1],
              [1.02, 1.15, 1.06],
              [1, 1, 1],
              [1.02, 1.15, 1.06],
              [1, 1, 1],
            ]),
          ),
        ),
      );
    }
  } else if (assetIdOrPropId === 'kit13_154_microcenter_pc_case_podium') {
    clips.push(...buildHingedOpenCloseClips(hingedParts, 0.95, 'ShowcaseGlass_Open', 'ShowcaseGlass_Close'));
    const fanTracks: THREE.KeyframeTrack[] = [];
    addPivotSpinTracks(fanTracks, ['MC_PCCase_Fan_1', 'MC_PCCase_Fan_2', 'MC_PCCase_Fan_3'], 'z', 0.8, 1, 8);
    addClip(new THREE.AnimationClip('PC_RGB_Fans_Spin_Loop', 0.8, fanTracks));

    const glassDoor = hingedParts[0];
    const dimmSticks = ['Lootable_PC_DDR5_1', 'Lootable_PC_DDR5_2', 'Lootable_PC_DDR5_3', 'Lootable_PC_DDR5_4']
      .map((n) => nodes.get(n))
      .filter((o): o is THREE.Object3D => Boolean(o));
    if (glassDoor && dimmSticks.length > 0) {
      const tracks: THREE.KeyframeTrack[] = [];
      addHingeTrackAtWindow(tracks, glassDoor, 0, 0.75, 1.8, true);
      for (const stick of dimmSticks) {
        const sp = getPosTuple(stick);
        tracks.push(
          makePositionTrack(stick.name, [0, 0.8, 1.5, 1.8], [
            sp,
            sp,
            [sp[0] + 0.12, sp[1], sp[2]],
            [sp[0] + 0.12, sp[1], sp[2]],
          ]),
        );
      }
      addClip(new THREE.AnimationClip('ShowcasePC_RAM_Extract', 1.8, tracks));
    }
  } else if (assetIdOrPropId === 'kit13_155_microcenter_monitor_arcade_bay') {
    clips.push(...buildHingedOpenCloseClips(hingedParts, 0.95, 'CabinetDoors_Open', 'CabinetDoors_Close'));
    const rgbBars = [...nodes.keys()].filter((n) => n.endsWith('_RGB_DiffuserBar'));
    if (rgbBars.length > 0) {
      addClip(
        new THREE.AnimationClip(
          'MonBay_RGB_Pulse_Loop',
          1.6,
          rgbBars.map((bn) =>
            makeScaleTrack(bn, [0, 0.4, 0.8, 1.2, 1.6], [
              [1, 1, 1],
              [1.02, 1.15, 1.06],
              [1, 1, 1],
              [1.02, 1.15, 1.06],
              [1, 1, 1],
            ]),
          ),
        ),
      );
    }
  } else if (assetIdOrPropId === 'kit13_156_microcenter_backroom_cage_pallet') {
    clips.push(...buildHingedOpenCloseClips(hingedParts, 0.9, 'SecurityTote_Open', 'SecurityTote_Close'));
    const toteLid = hingedParts[0];
    const toteLoot = nodes.get('Lootable_Pallet_HighValue_Loot');
    if (toteLid && toteLoot) {
      const tracks: THREE.KeyframeTrack[] = [];
      addHingeTrackAtWindow(tracks, toteLid, 0, 0.75, 1.8, true);
      const lp = getPosTuple(toteLoot);
      tracks.push(
        makePositionTrack(toteLoot.name, [0, 0.8, 1.5, 1.8], [
          lp,
          lp,
          [lp[0], lp[1] + 0.24, lp[2]],
          [lp[0], lp[1] + 0.24, lp[2]],
        ]),
      );
      addClip(new THREE.AnimationClip('Pallet_Tote_Loot_Extract', 1.8, tracks));
    }
    const rgbBars = [...nodes.keys()].filter((n) => n.endsWith('_RGB_DiffuserBar'));
    if (rgbBars.length > 0) {
      addClip(
        new THREE.AnimationClip(
          'Pallet_RGB_Pulse_Loop',
          1.6,
          rgbBars.map((bn) =>
            makeScaleTrack(bn, [0, 0.4, 0.8, 1.2, 1.6], [
              [1, 1, 1],
              [1.02, 1.15, 1.06],
              [1, 1, 1],
              [1.02, 1.15, 1.06],
              [1, 1, 1],
            ]),
          ),
        ),
      );
    }
  } else if (assetIdOrPropId === 'ram_ddr5_stick' || assetIdOrPropId === 'ram_ddr5_box') {
    const target = root.children.find((c) => c instanceof THREE.Group) ?? root.children[0];
    if (target && target.name) {
      addClip(
        new THREE.AnimationClip('RAM_Showcase_Carousel_Loop', 3.4, [
          makeLocalAxisSpinTrack(target.name, getEulerTuple(target), 'y', 3.4, 1, 8, target.rotation.order),
        ]),
      );
    }
  } else if (hingedParts.length > 0) {
    clips.push(...buildHingedOpenCloseClips(hingedParts, 1.0, 'Open', 'Close'));
  }

  // Always offer Disassemble/Assemble for multi-part assemblies without redundant explosion clutter when optional
  if (explodableParts.length >= 2) {
    clips.push(...buildExplodeAssembleClips(explodableParts));
  }

  // Fallback / Showcase Loop so EVERY SINGLE asset and standalone prop has >= 1 loop/inspect clip!
  const hasLoopClip = clips.some((c) => /(_Loop|_Spin|_Patrol|_Fan|_Sweep|_Pulse|_Carousel)/i.test(c.name));
  if (!hasLoopClip || clips.length === 0) {
    addClip(makeInspectSwayClip(root, nodes, explodableParts, 'Showcase_Inspect_Loop'));
  }

  // Deduplicate clip names cleanly
  const usedNames = new Set<string>();
  const finalClips: THREE.AnimationClip[] = [];

  for (const clip of clips) {
    const validTracks = clip.tracks.filter((track) => {
      const dotIdx = track.name.lastIndexOf('.');
      if (dotIdx <= 0) return false;
      const targetName = track.name.slice(0, dotIdx);
      if (!nodes.has(targetName)) return false;
      const vals = track.values;
      for (let i = 0; i < vals.length; i++) {
        if (!Number.isFinite(vals[i])) return false;
      }
      return track.times.length >= 2;
    });
    if (validTracks.length === 0) continue;

    let clipName = clip.name;
    let suffix = 2;
    while (usedNames.has(clipName)) {
      clipName = `${clip.name}_${suffix++}`;
    }
    usedNames.add(clipName);
    finalClips.push(new THREE.AnimationClip(clipName, clip.duration, validTracks));
  }

  // Ultimate guarantee: never return 0 clips even under restrictive studio options
  if (finalClips.length === 0 && root.children.length > 0) {
    let target = root.children[0];
    if (!target.name) target.name = 'Primary_Assembly';
    const fallbackTrack = makeLocalAxisSpinTrack(target.name, getEulerTuple(target), 'y', 3.6, 1, 8, target.rotation.order);
    finalClips.push(new THREE.AnimationClip('Display_Turntable_Loop', 3.6, [fallbackTrack]));
  }

  return finalClips;
}

/**
 * Single choke point called by all 8 kit builders & standalone prop export builders
 * to compute domain animations, populate metrics.animationClips, and return a complete BuiltDetroitAsset.
 */
export function finalizeBuiltDetroitAsset(
  assetIdOrPropId: string,
  root: THREE.Group,
  hingedParts: HingedPartSpec[],
  explodableParts: ExplodablePartSpec[],
  hingedSet?: Set<THREE.Object3D>,
): BuiltDetroitAsset {
  const resolvedHingedSet = hingedSet ?? new Set<THREE.Object3D>(hingedParts.map((h) => h.group));
  const animations = buildDomainClipsForAsset(assetIdOrPropId, root, hingedParts, explodableParts);
  const metrics = computeDetroitAssetMetrics(root, resolvedHingedSet, animations);

  return {
    root,
    hingedParts,
    explodableParts,
    animations,
    metrics,
    dispose: () => disposeBuiltAsset(root),
  };
}
