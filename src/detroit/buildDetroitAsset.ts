import { BuiltDetroitAsset } from './assetBuildHelpers';
import { DetroitAssetId, DetroitStudioOptions, getAssetById } from './detroitTypes';
import { buildKit1Asset } from './kits/buildKit1DisplayCases';
import { buildKit2Asset } from './kits/buildKit2SecurityHardware';
import { buildKit5Asset } from './kits/buildKit5PawnGunStore';
import { buildKit6Asset } from './kits/buildKit6Pharmacy';
import { buildKit7Asset } from './kits/buildKit7TrapHouse';
import { buildKit8Asset } from './kits/buildKit8Supercenter';
import { buildKit9Asset } from './kits/buildKit9BackOffice';
import { buildKit10Asset } from './kits/buildKit10ChaseBank';
import { buildKit11Asset } from './kits/buildKit11WesternBank';
import { buildKit12Asset } from './kits/buildKit12MetroTrustBank';
import { buildKit13Asset } from './kits/buildKit13Microcenter';
import { DetroitMaterials } from './pbrMaterials';

export function buildDetroitAsset(
  assetId: DetroitAssetId,
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
): BuiltDetroitAsset {
  const def = getAssetById(assetId);
  switch (def.kitId) {
    case 'kit1':
      return buildKit1Asset(assetId, mats, options);
    case 'kit2':
      return buildKit2Asset(assetId, mats, options);
    case 'kit5':
      return buildKit5Asset(assetId, mats, options);
    case 'kit6':
      return buildKit6Asset(assetId, mats, options);
    case 'kit7':
      return buildKit7Asset(assetId, mats, options);
    case 'kit8':
      return buildKit8Asset(assetId, mats, options);
    case 'kit9':
      return buildKit9Asset(assetId, mats, options);
    case 'kit10':
      return buildKit10Asset(assetId, mats, options);
    case 'kit11':
      return buildKit11Asset(assetId, mats, options);
    case 'kit12':
      return buildKit12Asset(assetId, mats, options);
    case 'kit13':
      return buildKit13Asset(assetId, mats, options);
  }
}
