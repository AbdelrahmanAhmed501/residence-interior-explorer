import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { CEILING, HEIGHTS } from '../scene/heights';

const m = (v: number) => `${v.toFixed(2)} m`;

export function PlanNotes() {
  const rows: [string, string][] = [
    ['Ceiling height', m(CEILING)],
    ['Window sill and head', `${m(HEIGHTS.window.sill)} / ${m(HEIGHTS.window.head)}`],
    ['Bathroom window sill', m(HEIGHTS.high.sill)],
    ['Interior door height', m(HEIGHTS.door.head)],
    ['Entrance door height', m(HEIGHTS.double.head)],
    ['Terrace door height', m(HEIGHTS.balcony.head)],
    ['Terrace railing height', m(1.05)],
  ];
  return (
    <Dialog.Root>
      <Dialog.Trigger asChild><button type="button" className="paper-btn" data-testid="button-plan-notes">Plan notes</button></Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="notes-veil" />
        <Dialog.Content className="notes" data-testid="panel-plan-notes">
          <Dialog.Close className="close" aria-label="Close plan notes" data-testid="button-close-notes"><X size={22} strokeWidth={1.5} /></Dialog.Close>
          <h2>What is measured, what is estimated</h2>
          <Dialog.Description className="mt-4">The model follows your photographed plan. A few things are not on the drawing, so they have been assumed. Measure on site before ordering or building anything.</Dialog.Description>
          <Dialog.Title className="sr-only">Plan notes</Dialog.Title>
          <h3>Assumed heights</h3>
          <p>The plan is flat and gives no vertical dimensions.</p>
          <dl>{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
          <h3>Scaled dimensions</h3>
          <p>The footprint is set to 18.0 by 11.4 m, not counting the terraces. Room sizes, wall thicknesses and door and window positions were scaled from the photo, squared up, and rounded, so they can differ from the building. The terrace curves and chamfers are approximate.</p>
          <h3>Kitchen</h3>
          <p>Appliances follow your cabinet sketch, with the 90 cm sliding door. The right-hand run in the sketch adds up to 4.40 m, longer than the room allows here, so those units are drawn slightly narrower. The plan shows a hinged kitchen door; the sketch was followed instead.</p>
          <h3>Sunlight</h3>
          <p>The plan does not mark north. The sunlight control shows how light and shadow move, not the real direction of the sun at this address.</p>
          <h3>Furniture and finishes</h3>
          <p>Everything placed in the rooms is a suggestion, drawn to believable sizes. Doors swing whichever way keeps the rooms clear.</p>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
