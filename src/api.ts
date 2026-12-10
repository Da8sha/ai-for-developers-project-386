import { eventTypes, generateTimeSlots } from "./mockData";
import type {
  Booking,
  CreateBookingRequest,
  EventType,
  TimeSlot,
} from "./types";

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function fetchEventTypes(): Promise<EventType[]> {
  await delay(250);
  return eventTypes;
}

export async function fetchAvailability(
  slug: string,
  _from: string,
  _to: string,
  _timezone: string,
): Promise<TimeSlot[]> {
  await delay(300);
  const et = eventTypes.find((e) => e.slug === slug);
  if (!et) throw new Error("Event type not found");
  return generateTimeSlots(et.durationMinutes);
}

export async function createBooking(
  req: CreateBookingRequest,
): Promise<Booking> {
  await delay(400);
  const et = eventTypes.find((e) => e.slug === req.eventTypeSlug);
  if (!et) throw new Error("Event type not found");
  const start = new Date(req.startAt);
  const end = new Date(start.getTime() + et.durationMinutes * 60_000);
  return {
    id: `book_${Math.random().toString(36).slice(2, 8)}`,
    eventTypeId: et.id,
    ownerId: et.ownerId,
    attendee: req.attendee,
    startAt: start.toISOString(),
    endAt: end.toISOString(),
    timezone: req.timezone,
    status: "confirmed",
    createdAt: new Date().toISOString(),
  };
}
