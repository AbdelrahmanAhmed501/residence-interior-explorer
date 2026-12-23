export type StyleId = 'modern' | 'classic' | 'newmodern';
export type ViewMode = 'model' | 'overhead' | 'inside';

export interface StyleMeta {
  id: StyleId;
  name: string;
  line: string;
  /** Material sample chips, drawn in CSS. */
  chips: string[];
  plan: { wood: string; tile: string; furniture: string; accent: string; wall: string };
}

export const STYLES: StyleMeta[] = [
  {
    id: 'modern',
    name: 'Modern',
    line: 'Pale oak, bone wool, clean edges',
    chips: [
      'repeating-linear-gradient(92deg,#d8bd94 0 5px,#cfb187 5px 7px,#dcc49e 7px 12px)',
      'radial-gradient(circle at 30% 30%,#f3eee4,#ddd4c4)',
      'linear-gradient(135deg,#c4b8a4,#ab9d87)',
      'linear-gradient(135deg,#3b3733,#24211f)',
    ],
    plan: { wood: '#dcc6a2', tile: '#dedad1', furniture: '#f4efe6', accent: '#b8a78e', wall: '#3b2c28' },
  },
  {
    id: 'classic',
    name: 'Classic',
    line: 'Mahogany, damask, burnished gold',
    chips: [
      'repeating-linear-gradient(92deg,#6b3521 0 4px,#5a2b1a 4px 6px,#753d27 6px 11px)',
      'linear-gradient(135deg,#8c2f39,#5f1a25)',
      'linear-gradient(135deg,#eadbb9,#d4bd8d)',
      'linear-gradient(135deg,#e0bd74,#9d7331 55%,#d5ad60)',
    ],
    plan: { wood: '#c98f55', tile: '#e6d8bd', furniture: '#ead9b6', accent: '#7f2a35', wall: '#3a1a1c' },
  },
  {
    id: 'newmodern',
    name: 'New Modern',
    line: 'Smoked oak, petrol velvet, dark marble',
    chips: [
      'repeating-linear-gradient(92deg,#5d4635 0 4px,#4d392b 4px 6px,#69503d 6px 11px)',
      'linear-gradient(135deg,#2c6469,#153d42)',
      'linear-gradient(118deg,#26332f 0 40%,#a9b0a2 41% 43%,#2b3a35 44% 72%,#8d968a 73% 74%,#24302c 75%)',
      'linear-gradient(135deg,#c29a62,#86622f 60%,#b98f55)',
    ],
    plan: { wood: '#8a6c54', tile: '#a7a498', furniture: '#d8cfc1', accent: '#235a5f', wall: '#152a2c' },
  },
];
