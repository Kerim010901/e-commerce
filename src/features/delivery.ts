import type { DeliveryZone, Order, StoreSettings, TimeSlot } from '@/types';
import { addDays, toISODate } from '@/utils/format';

export interface SlotAvailability {
  slot: TimeSlot;
  remaining: number;
  available: boolean;
  reason?: 'past' | 'full';
}

export interface DeliveryDay {
  date: string;
  slots: SlotAvailability[];
  available: boolean;
}

const minutes = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

/** Builds the next `count` delivery days with live slot capacity (based on existing orders). */
export function deliveryDays(settings: StoreSettings, zone: DeliveryZone | undefined, orders: Order[], now = new Date(), count = 7): DeliveryDay[] {
  const booked = new Map<string, number>();
  for (const o of orders) {
    if (o.status === 'cancelled' || o.status === 'delivered') continue;
    const key = `${o.delivery.date}|${o.delivery.slotId}`;
    booked.set(key, (booked.get(key) ?? 0) + 1);
  }
  const today = toISODate(now);
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const cutoff = nowMinutes + settings.sameDayCutoffHours * 60;

  return Array.from({ length: count }, (_, i) => {
    const date = toISODate(addDays(now, i));
    const slots = settings.slots.map((slot): SlotAvailability => {
      const used = booked.get(`${date}|${slot.id}`) ?? 0;
      const remaining = Math.max(0, slot.capacity - used);
      if (date === today && (!zone?.sameDay || minutes(slot.from) < cutoff)) return { slot, remaining, available: false, reason: 'past' };
      if (remaining === 0) return { slot, remaining, available: false, reason: 'full' };
      return { slot, remaining, available: true };
    });
    return { date, slots, available: slots.some((s) => s.available) };
  });
}

export function nextAvailableSlot(days: DeliveryDay[]): { date: string; slot: TimeSlot } | null {
  for (const d of days) {
    const s = d.slots.find((x) => x.available);
    if (s) return { date: d.date, slot: s.slot };
  }
  return null;
}

export const slotLabel = (slot: TimeSlot) => `${slot.from}–${slot.to}`;
