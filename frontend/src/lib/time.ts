/** Small client-side slot helpers (the server re-validates everything). */
function minutes(time: string): number {
  const [h = '0', m = '0'] = time.split(':');
  return Number(h) * 60 + Number(m);
}

export function buildSlot(start: string, end: string): string {
  return `${start}-${end}`;
}

export function isValidSlot(slot: string): boolean {
  const match = /^([01]\d|2[0-3]):[0-5]\d-([01]\d|2[0-3]):[0-5]\d$/.test(slot);
  if (!match) return false;
  const [s = '', e = ''] = slot.split('-');
  return minutes(s) < minutes(e);
}

export function slotsOverlap(a: string, b: string): boolean {
  const [as = '', ae = ''] = a.split('-');
  const [bs = '', be = ''] = b.split('-');
  return minutes(as) < minutes(be) && minutes(bs) < minutes(ae);
}

export function sortSlots(slots: string[]): string[] {
  return [...slots].sort((a, b) => minutes(a.split('-')[0] ?? '0:0') - minutes(b.split('-')[0] ?? '0:0'));
}
