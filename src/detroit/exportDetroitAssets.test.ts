import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { buildDetroitAsset } from './buildDetroitAsset';
import { createDefaultDetroitOptions } from './detroitTypes';
import type { DetroitMaterials } from './pbrMaterials';
import {
  buildKitManifestPayload,
  buildUnity6EditorScript,
  prepareObjectForUnityExport,
  sanitizeUnityNodeName,
  serializeObjectToGlbBuffer,
  validateGlbBuffer,
} from './exportDetroitAssets';

test('buildKitManifestPayload returns accurate Kit 1 metadata for Unity 6', () => {
  const manifest = buildKitManifestPayload('kit1');
  assert.equal(manifest.gameTitle, 'The Tales of a YN');
  assert.equal(manifest.targetEngine, 'Unity 6 (URP / HDRP)');
  assert.equal(manifest.kitCount, 1);
  assert.equal(manifest.assetCount, 5);
  assert.equal(manifest.assets[0].unityFileName, 'Kit1_01_Dispensary_CounterCase.glb');
  assert.ok(manifest.assets[2].unitySetup.variants.includes('cannabis'));
  assert.ok(manifest.assets[2].unitySetup.variants.includes('tactical'));
  assert.ok(manifest.assets[2].unitySetup.variants.includes('electronics'));
  assert.ok(manifest.assets[2].unitySetup.variants.includes('luxury'));
  assert.ok(manifest.assets[2].unitySetup.lootableSubObjects.includes('Deli_Weed_Jar_1..4'));
  assert.ok(manifest.assets[2].unitySetup.lootableSubObjects.includes('Body_Armor_Carrier'));
  assert.ok(manifest.assets[3].separateParts.includes('Glass_Fragments_Cluster'));
  assert.equal(manifest.assets[4].itemNumber, 143);
});

test('buildKitManifestPayload returns complete catalog across all 11 kits', () => {
  const full = buildKitManifestPayload();
  assert.equal(full.kitCount, 11);
  assert.equal(full.assetCount, 144);

  const kit2 = buildKitManifestPayload('kit2');
  assert.equal(kit2.assetCount, 7);
  const keypad = kit2.assets.find((a) => a.itemNumber === 55)!;
  assert.ok(keypad.unitySetup.hasPivotHinge);
  assert.ok(keypad.unitySetup.breakableSubObjects.includes('Keypad_Back_Housing'));
  const domeCam = kit2.assets.find((a) => a.itemNumber === 53)!;
  assert.ok(domeCam.unitySetup.breakableSubObjects.includes('Smoked_Poly_Dome'));

  const kit5 = buildKitManifestPayload('kit5');
  assert.equal(kit5.assetCount, 19);
  const sniperRack = kit5.assets.find((a) => a.itemNumber === 51)!;
  assert.ok(sniperRack.unitySetup.lootableSubObjects.includes('Precision_Sniper_Rifle_1..3'));
  assert.ok(sniperRack.unitySetup.hasPivotHinge);
  const mannequin = kit5.assets.find((a) => a.itemNumber === 52)!;
  assert.ok(mannequin.unitySetup.lootableSubObjects.includes('Ballistic_Helmet_FAST'));
  assert.ok(mannequin.unitySetup.lootableSubObjects.includes('Removable_Body_Armor_Rig'));
  const gamingPc = kit5.assets.find((a) => a.itemNumber === 57)!;
  assert.ok(gamingPc.unitySetup.hasPivotHinge);
  assert.ok(gamingPc.unitySetup.lootableSubObjects.includes('Lootable_GPU_Card'));
  const shelf = kit5.assets.find((a) => a.itemNumber === 61)!;
  assert.ok(shelf.unitySetup.lootableSubObjects.includes('Lootable_Top_Console_Bundle'));
  const toolsShelf = kit5.assets.find((a) => a.itemNumber === 62)!;
  assert.ok(toolsShelf.unitySetup.lootableSubObjects.includes('Lootable_Top_Power_Tools'));
  const musicShelf = kit5.assets.find((a) => a.itemNumber === 63)!;
  assert.ok(musicShelf.unitySetup.lootableSubObjects.includes('Lootable_Mid_Guitar_Turntable'));
  const brownShelf = kit5.assets.find((a) => a.itemNumber === 144)!;
  assert.ok(brownShelf.unitySetup.lootableSubObjects.includes('Lootable_Top_Optics_Bullion'));

  const kit6 = buildKitManifestPayload('kit6');
  assert.equal(kit6.assetCount, 19);
  const tote = kit6.assets.find((a) => a.itemNumber === 48)!;
  assert.ok(tote.unitySetup.lootableSubObjects.includes('Syrup_Pint_Bottle_1..8'));
  assert.ok(tote.unitySetup.hasPivotHinge);
  const driveThru = kit6.assets.find((a) => a.itemNumber === 106)!;
  assert.ok(driveThru.unitySetup.hasPivotHinge);
  assert.ok(driveThru.unitySetup.lootableSubObjects.includes('Pneumatic_Rx_Capsule'));

  const kit9 = buildKitManifestPayload('kit9');
  assert.equal(kit9.assetCount, 42);
  const desk = kit9.assets.find((a) => a.itemNumber === 64)!;
  assert.ok(desk.unitySetup.hasPivotHinge);
  assert.ok(desk.unitySetup.lootableSubObjects.includes('Drawer_Top_Cash_Slide'));
  const safe = kit9.assets.find((a) => a.itemNumber === 69)!;
  assert.ok(safe.unitySetup.hasPivotHinge);
  assert.ok(safe.unitySetup.lootableSubObjects.includes('Safe_Vault_Cavity'));

  const kit10 = buildKitManifestPayload('kit10');
  assert.equal(kit10.assetCount, 14);
  const vaultDoor = kit10.assets.find((a) => a.itemNumber === 111)!;
  assert.ok(vaultDoor.unitySetup.hasPivotHinge);
  assert.equal(vaultDoor.unitySetup.hingeLabel, 'Swing Vault Door');
  assert.ok(vaultDoor.separateParts.includes('Vault_DualCustody_Header'));
  const bullionCart = kit10.assets.find((a) => a.itemNumber === 117)!;
  assert.ok(bullionCart.unitySetup.hasPivotHinge);
  assert.ok(bullionCart.unitySetup.lootableSubObjects.includes('Vault_Cash_And_Gold_Load'));
  const walkInVault = kit10.assets.find((a) => a.itemNumber === 122)!;
  assert.ok(walkInVault.unitySetup.hasPivotHinge);
  assert.ok(walkInVault.unitySetup.lootableSubObjects.includes('VaultBoxTray_1..5_Loot'));
  const alarmSuite = kit10.assets.find((a) => a.itemNumber === 123)!;
  assert.ok(alarmSuite.unitySetup.hasPivotHinge);
  assert.ok(alarmSuite.separateParts.includes('Prop_Exterior_Armored_Siren'));
  assert.ok(alarmSuite.separateParts.includes('Prop_Red_Strobe_Beacon'));
  assert.ok(alarmSuite.unitySetup.breakableSubObjects.includes('Prop_Exterior_Armored_Siren'));
  assert.ok(alarmSuite.unitySetup.breakableSubObjects.includes('Prop_Cobalt_Strobe_Beacon'));

  const kit11 = buildKitManifestPayload('kit11');
  assert.equal(kit11.assetCount, 10);
  const coinSorter = kit11.assets.find((a) => a.itemNumber === 126)!;
  assert.ok(coinSorter.unitySetup.hasPivotHinge);
  assert.ok(coinSorter.unitySetup.lootableSubObjects.includes('CoinSorter_Bags_Loot'));
  const dayGate = kit11.assets.find((a) => a.itemNumber === 129)!;
  assert.ok(dayGate.unitySetup.hasPivotHinge);
  assert.ok(dayGate.unitySetup.breakableSubObjects.includes('Vault_DayGate_Hinge'));

  const kit12 = buildKitManifestPayload('kit12');
  assert.equal(kit12.assetCount, 9);
  const metroCam = kit12.assets.find((a) => a.itemNumber === 142)!;
  assert.ok(metroCam.unitySetup.breakableSubObjects.includes('MT_Camera_SmokedDome'));
  const metroTeller = kit12.assets.find((a) => a.itemNumber === 134)!;
  assert.ok(metroTeller.unitySetup.hasPivotHinge);
  assert.ok(metroTeller.unitySetup.lootableSubObjects.includes('MT_Teller_POS_And_DealLoot'));
  const secGate = kit12.assets.find((a) => a.itemNumber === 135)!;
  assert.ok(secGate.unitySetup.hasPivotHinge);
  assert.ok(secGate.unitySetup.breakableSubObjects.includes('MT_GateWing_L_Hinge'));
  const barrier = kit12.assets.find((a) => a.itemNumber === 136)!;
  assert.ok(barrier.unitySetup.hasPivotHinge);
  assert.ok(barrier.unitySetup.breakableSubObjects.includes('MT_Barrier_Span_1'));

  const kit13 = buildKitManifestPayload('kit13');
  assert.equal(kit13.assetCount, 12);
  const ramCase = kit13.assets.find((a) => a.itemNumber === 145)!;
  assert.ok(ramCase.unitySetup.hasPivotHinge);
  assert.ok(ramCase.unitySetup.lootableSubObjects.includes('Lootable_RAM_ESDTray_Hinge'));
  const ramLoot = kit13.assets.find((a) => a.itemNumber === 146)!;
  assert.ok(ramLoot.unitySetup.hasPivotHinge);
  assert.ok(ramLoot.unitySetup.lootableSubObjects.includes('Lootable_DDR5_Sticks_Array'));
  const restockCage = kit13.assets.find((a) => a.itemNumber === 148)!;
  assert.ok(restockCage.unitySetup.hasPivotHinge);
  assert.ok(restockCage.unitySetup.lootableSubObjects.includes('Lootable_Cart_RAM_GPU_Stock'));
  const testBench = kit13.assets.find((a) => a.itemNumber === 151)!;
  assert.ok(testBench.unitySetup.hasPivotHinge);
  assert.ok(testBench.unitySetup.lootableSubObjects.includes('MC_Slotted_DDR5_RAM_Group'));
  const easGate = kit13.assets.find((a) => a.itemNumber === 152)!;
  assert.ok(easGate.unitySetup.hasPivotHinge);
  assert.ok(easGate.unitySetup.breakableSubObjects.includes('MC_ExitGate_Arm_Hinge'));
  const cpuBundle = kit13.assets.find((a) => a.itemNumber === 153)!;
  assert.ok(cpuBundle.unitySetup.hasPivotHinge);
  assert.ok(cpuBundle.unitySetup.lootableSubObjects.includes('Lootable_Bundle_Stock'));
  const pcPodium = kit13.assets.find((a) => a.itemNumber === 154)!;
  assert.ok(pcPodium.unitySetup.hasPivotHinge);
  assert.ok(pcPodium.unitySetup.lootableSubObjects.includes('MC_PCShowcase_Internal_Loot'));
  const monBay = kit13.assets.find((a) => a.itemNumber === 155)!;
  assert.ok(monBay.unitySetup.hasPivotHinge);
  assert.ok(monBay.unitySetup.lootableSubObjects.includes('Lootable_MonBay_Peripherals'));
  const backPallet = kit13.assets.find((a) => a.itemNumber === 156)!;
  assert.ok(backPallet.unitySetup.hasPivotHinge);
  assert.ok(backPallet.unitySetup.lootableSubObjects.includes('Lootable_Pallet_HighValue_Loot'));
});

test('sanitizeUnityNodeName strips unsafe characters and spaces', () => {
  assert.equal(sanitizeUnityNodeName('Deli Weed Jar #1 / Lid'), 'Deli_Weed_Jar_1_Lid');
  assert.equal(sanitizeUnityNodeName('   '), 'Part');
});

test('prepareObjectForUnityExport enforces unique sibling names and URP-safe glass', () => {
  const root = new THREE.Group();
  root.name = 'Root Test';
  root.scale.set(2, 2, 2);

  const glassMat = new THREE.MeshPhysicalMaterial({
    name: 'Tempered Glass',
    transparent: true,
    opacity: 0.2,
    transmission: 0.8,
  });
  const geo = new THREE.BoxGeometry(0.1, 0.1, 0.1);
  const a = new THREE.Mesh(geo, glassMat);
  a.name = 'Panel';
  const b = new THREE.Mesh(geo, glassMat);
  b.name = 'Panel';
  root.add(a, b);

  const prepared = prepareObjectForUnityExport(root);
  assert.equal(prepared.root.scale.x, 1);
  assert.equal(prepared.root.children[0].name, 'Panel');
  assert.equal(prepared.root.children[1].name, 'Panel_2');

  const outMat = (prepared.root.children[0] as THREE.Mesh).material as THREE.MeshPhysicalMaterial;
  assert.equal(outMat.transmission, 0);
  assert.equal(outMat.transparent, true);
  assert.ok(outMat.opacity >= 0.24);
  assert.equal(outMat.name, 'Tempered_Glass');
});

test('prepareObjectForUnityExport rewrites animation tracks across sanitized names and resets hinged rest pose', () => {
  const root = new THREE.Group();
  root.name = 'Safe Box';
  const door = new THREE.Group();
  door.name = 'Door / Hinge';
  door.rotation.y = -1.6;
  root.add(door);

  const clip = new THREE.AnimationClip('Open', 1.0, [
    new THREE.QuaternionKeyframeTrack('Door / Hinge.quaternion', [0, 1], [0, 0, 0, 1, 0, -0.7, 0, 0.7]),
  ]);

  const prepared = prepareObjectForUnityExport(root, [clip], [
    { group: door, axis: 'y', closedRad: 0, openRad: -1.6, closedPos: new THREE.Vector3(0, 0, 0) },
  ]);

  assert.equal(prepared.root.children[0].name, 'Door_Hinge');
  assert.equal(prepared.root.children[0].rotation.y, 0, 'Hinged part reset to closed rest pose for export');
  assert.equal(prepared.animations.length, 1);
  assert.equal(prepared.animations[0].tracks[0].name, 'Door_Hinge.quaternion');
});

test('serializeObjectToGlbBuffer embeds valid glTF 2.0 TRS animations for Unity 6', async () => {
  // Minimal Blob->ArrayBuffer FileReader shim for GLTFExporter binary output under Node
  if (typeof globalThis.FileReader === 'undefined') {
    (globalThis as Record<string, unknown>).FileReader = class {
      result: ArrayBuffer | null = null;
      onloadend: (() => void) | null = null;
      readAsArrayBuffer(blob: Blob) {
        blob.arrayBuffer().then((buf) => {
          this.result = buf;
          this.onloadend?.();
        });
      }
    };
  }

  const sharedMat = new THREE.MeshStandardMaterial({ color: 0x8899aa });
  const mockMats = new Proxy(
    {},
    {
      get: (_target, prop) => {
        if (prop === 'setWireframe' || prop === 'dispose') return () => {};
        return sharedMat;
      },
    },
  ) as DetroitMaterials;

  const opts = createDefaultDetroitOptions();
  opts.showReferenceContext = true;
  opts.switchesActive = true;

  for (const id of [
    'kit1_143_black_display_counter',
    'kit5_144_brown_pawn_shelf',
    'kit10_111_bank_vault_main_door',
    'kit5_57_gaming_pc_tower',
    'kit2_53_dome_security_camera',
    'kit10_123_bank_alarm_system',
    'kit11_127_pneumatic_drive_thru_terminal',
    'kit11_129_brass_vault_day_gate',
    'kit12_134_metro_main_teller_desk',
    'kit12_135_metro_security_gate',
    'kit12_136_metro_lobby_queue_barrier',
    'kit12_141_metro_armored_vault_cage_gate',
    'kit12_142_metro_security_camera',
    'kit13_145_microcenter_ram_aisle_case',
    'kit13_146_microcenter_ram_loot_tray',
    'kit13_147_microcenter_byo_desk',
    'kit13_148_microcenter_rolling_restock_cage',
    'kit13_149_microcenter_locked_gpu_vitrine',
    'kit13_150_microcenter_hardware_gondola',
    'kit13_151_microcenter_test_bench',
    'kit13_152_microcenter_eas_security_gate',
    'kit13_153_microcenter_cpu_bundle_display',
    'kit13_154_microcenter_pc_case_podium',
    'kit13_155_microcenter_monitor_arcade_bay',
    'kit13_156_microcenter_backroom_cage_pallet',
  ] as const) {
    const built = buildDetroitAsset(id, mockMats, opts);
    try {
      const glb = await serializeObjectToGlbBuffer(built.root, built.animations, built.hingedParts);
      const view = new DataView(glb);
      const jsonByteLength = view.getUint32(12, true);
      const jsonText = new TextDecoder().decode(new Uint8Array(glb, 20, jsonByteLength));
      const gltf = JSON.parse(jsonText) as {
        animations?: Array<{
          name: string;
          channels: Array<{ target: { node: number; path: string }; sampler: number }>;
          samplers: Array<{ input: number; output: number }>;
        }>;
        nodes?: Array<{ name?: string }>;
        accessors?: unknown[];
      };

      assert.ok(Array.isArray(gltf.animations) && gltf.animations.length >= 1, `${id} GLB contains animations`);
      for (const anim of gltf.animations!) {
        assert.ok(anim.channels.length >= 1, `${id}.${anim.name} GLB has channels`);
        for (const ch of anim.channels) {
          assert.ok(
            ch.target.path === 'translation' || ch.target.path === 'rotation' || ch.target.path === 'scale',
            `Valid GLTF TRS target path (${ch.target.path})`,
          );
          assert.ok(ch.target.node >= 0 && ch.target.node < (gltf.nodes?.length ?? 0), 'Valid node index');
          const samp = anim.samplers[ch.sampler];
          assert.ok(samp && samp.input < (gltf.accessors?.length ?? 0) && samp.output < (gltf.accessors?.length ?? 0));
        }
      }
    } finally {
      built.dispose();
    }
  }
  sharedMat.dispose();
});

test('validateGlbBuffer accepts valid GLB 2.0 header and rejects corrupted bytes', () => {
  const valid = new ArrayBuffer(28);
  const dv = new DataView(valid);
  dv.setUint32(0, 0x46546c67, true); // glTF
  dv.setUint32(4, 2, true);
  dv.setUint32(8, 28, true);
  dv.setUint32(16, 0x4e4f534a, true); // JSON
  assert.doesNotThrow(() => validateGlbBuffer(valid));

  const bad = new ArrayBuffer(28);
  assert.throws(() => validateGlbBuffer(bad));
});

test('buildUnity6EditorScript generates valid Unity 6 asset post-setup script with Generic AnimationClips', () => {
  const cs = buildUnity6EditorScript();
  assert.ok(cs.includes('MenuItem("Tools/Tales of a YN/Setup Imported Robbery GLBs")'));
  assert.ok(cs.includes('Deli_Weed_Jar'));
  assert.ok(cs.includes('Body_Armor'));
  assert.ok(cs.includes('Grenade'));
  assert.ok(cs.includes('Syrup_Pint_Bottle'));
  assert.ok(cs.includes('CashBundle'));
  assert.ok(cs.includes('Bullion'));
  assert.ok(cs.includes('DDR5'));
  assert.ok(cs.includes('RAM_Stick'));
  assert.ok(cs.includes('importer.isReadable = true'));
  assert.ok(cs.includes('importer.importAnimation = true'));
  assert.ok(cs.includes('ModelImporterAnimationType.Generic'));
  assert.ok(cs.includes('WrapMode.ClampForever'));
  assert.ok(cs.includes('clip.loopTime = shouldLoop'));
});

