import * as THREE from 'three';
import * as T from './textures';
import type { StyleId } from './styles';

export type MatKey =
  | 'wall' | 'cap' | 'trim' | 'frame' | 'glass' | 'wood' | 'wood2' | 'fabric' | 'fabric2' | 'fabric3'
  | 'linen' | 'metal' | 'stone' | 'cab' | 'cab2' | 'ceramic' | 'leaf' | 'soil' | 'pot' | 'black'
  | 'light' | 'shade' | 'screen' | 'mirror' | 'book1' | 'book2' | 'paper' | 'leather' | 'art' | 'steel'
  | 'floorWood' | 'floorTile' | 'floorTerrace' | 'floorCore' | 'rug0' | 'rug1' | 'rug2'
  | 'contact' | 'curtain' | 'plinth' | 'ceiling' | 'door';
export type Materials = Record<MatKey, THREE.MeshStandardMaterial>;

const P = {
  modern: {
    wall: '#f0ebe1', trim: '#f4f0e8', frame: '#4a453f', wood: '#cfae80', wood2: '#a98a64', fabric: '#e9e2d5', fabric2: '#b5a792',
    fabric3: '#b0694c', linen: '#f4f0e8', metal: '#38342f', cab: '#ece5d9', cab2: '#c9a97c', pot: '#cfc2ae', leaf: '#66764c',
    leather: '#a9764f', curtain: '#f1ebdf', book1: '#a5634a', book2: '#d9cfbf', door: '#e9e1d3', plinth: '#b08c62',
  },
  classic: {
    wall: '#efdfc2', trim: '#f7edda', frame: '#f3e7cf', wood: '#6d3722', wood2: '#4d2416', fabric: '#e7d5b0', fabric2: '#7f2732',
    fabric3: '#365143', linen: '#f5ead4', metal: '#c79a4c', cab: '#eadcbf', cab2: '#6d3722', pot: '#c9a469', leaf: '#4f6a3c',
    leather: '#6b2e22', curtain: '#a5434a', book1: '#6c2430', book2: '#355044', door: '#f3e6cd', plinth: '#5b2b1c',
  },
  newmodern: {
    wall: '#ddd5c9', trim: '#cfc5b6', frame: '#5b4633', wood: '#654a37', wood2: '#3b2b22', fabric: '#d6ccbd', fabric2: '#1f565c',
    fabric3: '#ab6236', linen: '#ebe4d8', metal: '#b98d50', cab: '#33494a', cab2: '#654a37', pot: '#2c3331', leaf: '#3f6248',
    leather: '#a35f36', curtain: '#cbbfae', book1: '#1f565c', book2: '#b98d50', door: '#5d4433', plinth: '#33251d',
  },
} as const;

export function makeMaterials(s: StyleId): Materials {
  const p = P[s];
  const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(o);
  const cloth = (color: string, map: THREE.Texture, sheen = 0.35, bump = 1.2) =>
    new THREE.MeshPhysicalMaterial({ color, map, bumpMap: map, bumpScale: bump, roughness: 0.94, sheen, sheenRoughness: 0.5, sheenColor: new THREE.Color(color).lerp(new THREE.Color('#fff3df'), 0.45) });
  const timber = (hex: string, roughness: number) => {
    const map = T.grain(hex);
    return std({ map, bumpMap: map, bumpScale: 0.5, roughness });
  };
  const linen = T.weave('linen');
  const main = T.weave(s === 'modern' ? 'boucle' : s === 'classic' ? 'damask' : 'boucle');
  const velvet = T.weave(s === 'modern' ? 'linen' : 'velvet');
  const floor = s === 'modern' ? T.planks('#d0b285') : s === 'classic' ? T.herringbone('#b67c48') : T.planks('#75583f', 9);
  const tile = s === 'modern'
    ? T.terrazzo('#dfdad0', ['#b9ad9c', '#f4f0e8', '#9c8f7f', '#c79a7f'], 2)
    : s === 'classic' ? T.marble('#ecdfc8', '#b08a5e', 4, 3, '#a98b62') : T.marble('#b9b3a6', '#efeadf', 6, 2, '#807a6f');
  const stone = s === 'modern' ? T.marble('#ece7dd', '#a99f92', 11) : s === 'classic' ? T.marble('#eadcc6', '#9c7448', 14) : T.marble('#25332f', '#c4c8b8', 15);
  const rug = (v: number) => { const map = T.rug(s, v); return std({ map, bumpMap: map, bumpScale: 1.5, roughness: 1 }); };
  return {
    wall: std({ color: p.wall, roughness: 0.93 }),
    cap: std({ color: s === 'modern' ? '#53352e' : s === 'classic' ? '#43191d' : '#17383b', roughness: 0.8 }),
    trim: std({ color: p.trim, roughness: 0.62 }),
    frame: std({ color: p.frame, roughness: 0.45, metalness: s === 'classic' ? 0 : 0.35 }),
    glass: std({ color: '#d8e8e6', transparent: true, opacity: 0.2, roughness: 0.05, metalness: 0.1, depthWrite: false }),
    wood: timber(p.wood, s === 'classic' ? 0.34 : 0.55),
    wood2: timber(p.wood2, s === 'classic' ? 0.32 : 0.5),
    fabric: cloth(p.fabric, main),
    fabric2: cloth(p.fabric2, velvet, s === 'modern' ? 0.3 : 0.95),
    fabric3: cloth(p.fabric3, velvet, 0.6),
    linen: cloth(p.linen, linen, 0.2, 0.7),
    metal: std({ color: p.metal, roughness: s === 'modern' ? 0.5 : 0.27, metalness: s === 'modern' ? 0.6 : 0.92 }),
    stone: std({ map: stone, roughness: 0.2 }),
    cab: std({ color: p.cab, roughness: 0.52 }),
    cab2: timber(p.cab2, 0.46),
    ceramic: std({ color: '#f5f1e9', roughness: 0.16 }),
    leaf: std({ color: p.leaf, roughness: 0.62, side: THREE.DoubleSide }),
    soil: std({ color: '#4a3527', roughness: 1 }),
    pot: std({ color: p.pot, roughness: 0.7 }),
    black: std({ color: '#262321', roughness: 0.32 }),
    light: std({ color: '#fff0d2', emissive: '#ffd79a', emissiveIntensity: 1.5, roughness: 0.6 }),
    shade: std({ color: '#f5e7cd', emissive: '#ffcf8c', emissiveIntensity: 0.42, roughness: 0.9, side: THREE.DoubleSide }),
    screen: std({ color: '#1c2022', roughness: 0.13, metalness: 0.4 }),
    mirror: std({ color: '#dfe5e2', roughness: 0.03, metalness: 1 }),
    book1: std({ color: p.book1, roughness: 0.8 }),
    book2: std({ color: p.book2, roughness: 0.8 }),
    paper: std({ color: '#eee5d4', roughness: 0.95 }),
    leather: std({ color: p.leather, roughness: 0.48 }),
    art: std({ map: T.art(s), roughness: 0.85 }),
    steel: std({ color: '#b9bab6', roughness: 0.3, metalness: 0.85 }),
    floorWood: std({ map: floor, bumpMap: floor, bumpScale: 0.6, roughness: s === 'classic' ? 0.38 : 0.5 }),
    floorTile: std({ map: tile, roughness: 0.3 }),
    floorTerrace: std({ map: s === 'modern' ? T.planks('#b99872', 7) : T.marble(s === 'classic' ? '#cfa27b' : '#7f8078', '#efe0c6', 3, 4, '#8b6b50'), roughness: 0.8 }),
    floorCore: std({ map: T.marble('#cfc6b8', '#978b7b', 21, 2, '#9f9586'), roughness: 0.5 }),
    rug0: rug(0), rug1: rug(1), rug2: rug(2),
    contact: std({ map: T.contact(), transparent: true, opacity: 0.42, depthWrite: false, roughness: 1, envMapIntensity: 0, polygonOffset: true, polygonOffsetFactor: -2 }),
    curtain: (() => { const m = cloth(p.curtain, linen, 0.4, 0.6); m.side = THREE.DoubleSide; return m; })(),
    plinth: timber(p.plinth, 0.4),
    ceiling: std({ color: '#f6f1e7', roughness: 1 }),
    door: s === 'newmodern' ? timber(p.door, 0.45) : std({ color: p.door, roughness: 0.5 }),
  };
}
