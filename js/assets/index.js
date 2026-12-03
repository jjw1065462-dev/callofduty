// 에셋 키트 진입점. 게임에 적용할 때는 이 파일 하나만 불러오면 됩니다.
//   const kit = createAssetKit(renderer);  kit.props.cone() → THREE.Group
import { MaterialLibrary, ATLAS, signTexture } from './materials.js';
import { makeProps } from './props.js';
import { makeBuildingKit, GRID } from './buildingKit.js';
import { makeViewmodel } from './viewmodel.js';
import { makeVfxTextures, VFX_PRESETS, snapshot } from './vfx.js';

export function createAssetKit(renderer, { textureSize = 512 } = {}) {
  const lib = new MaterialLibrary(renderer, textureSize);
  return {
    lib,
    props: makeProps(lib),
    building: makeBuildingKit(lib),
    viewmodel: () => makeViewmodel(lib),
    vfx: { textures: makeVfxTextures(), presets: VFX_PRESETS, snapshot },
  };
}
export { ATLAS, GRID, signTexture, VFX_PRESETS };
