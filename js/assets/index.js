// 에셋 키트 진입점. 게임에 적용할 때는 이 파일 하나만 불러오면 됩니다.
//   const kit = createAssetKit(renderer);  kit.props.cone() → THREE.Group
import { MaterialLibrary, ATLAS, signTexture } from './materials.js';
import { makeProps } from './props.js';
import { makePortProps } from './portProps.js';
import { makeBuildingKit, GRID } from './buildingKit.js';
import { makeViewmodel } from './viewmodel.js';
import { makeVehicles } from './vehicle.js';
import { makeVfxTextures, VFX_PRESETS, snapshot } from './vfx.js';

export function createAssetKit(renderer, { textureSize = 512, pbr = null } = {}) {
  const lib = new MaterialLibrary(renderer, textureSize);
  if (pbr) lib.usePhotos(pbr);
  return {
    lib,
    props: makeProps(lib),
    port: makePortProps(lib),
    building: makeBuildingKit(lib),
    vehicles: makeVehicles(lib),
    viewmodel: (o) => makeViewmodel(lib, o),
    vfx: { textures: makeVfxTextures(), presets: VFX_PRESETS, snapshot },
  };
}
export { ATLAS, GRID, signTexture, VFX_PRESETS };
