import {
  addBooking,
  bookings,
  cancelBooking,
  createEventType,
  deleteEventType,
  eventTypes,
  generateTimeSlots,
  hasOverlap,
  updateEventType,
} from "./mockData";
import { createClient, createConfig } from "./sdk/client";
import * as sdk from "./sdk/sdk.gen";
import type {
  Booking,
  CreateBookingRequest,
  EventType,
  TimeSlot,
} from "./types";

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

const OWNER_TOKEN_KEY = "owner_token";
const OWNER_TOKEN_VALUE = "mock-owner";
let ownerMemory = false;

export function isOwner(): boolean {
  try {
    if (
      typeof localStorage !== "undefined" &&
      localStorage.getItem(OWNER_TOKEN_KEY) === OWNER_TOKEN_VALUE
    )
      return true;
  } catch {
    // ignore
  }
  return ownerMemory;
}

export function setOwner(value: boolean): void {
  ownerMemory = value;
  try {
    if (typeof localStorage !== "undefined") {
      if (value) localStorage.setItem(OWNER_TOKEN_KEY, OWNER_TOKEN_VALUE);
      else localStorage.removeItem(OWNER_TOKEN_KEY);
    }
  } catch {
    // ignore
  }
}

function assertOwner(): void {
  if (!isOwner()) throw new Error("Unauthorized: только владелец");
}

function validateTimezone(tz: string): void {
  try {
    Intl.DateTimeFormat(undefined, { timeZone: tz });
  } catch {
    throw new Error(`Invalid timezone: ${tz}`);
  }
}

// SDK client via /api proxy (fallback to mock on any fail)
const sdkClient = createClient(createConfig({ baseUrl: "/api" }));

async function trySdk<T>(
  fn: () => Promise<{ data?: T; error?: unknown; response?: Response }>,
): Promise<T | null> {
  try {
    const { data, error, response } = await fn();
    if (error || !response?.ok || data === undefined)
      throw new Error(`SDK fail ${response?.status}`);
    return data as T;
  } catch (e) {
    console.warn("[api] SDK fallback to mock:", (e as Error).message);
    return null;
  }
}

// Public

export async function fetchEventTypes(): Promise<EventType[]> {
  const data = await trySdk<EventType[]>(() =>
    // SDK doesn't have public list, use direct fetch fallback via SDK? try owner list without auth? fallback to mock
    Promise.resolve({
      data: undefined,
      error: {},
      response: { ok: false, status: 0 } as unknown as Response,
    }),
  );
  void data;
  await delay(250);
  return eventTypes.filter((e) => e.status === "active");
}

export async function fetchOwnerEventTypes(): Promise<EventType[]> {
  assertOwner();
  const data = await trySdk<EventType[]>(() =>
    sdk.ownerEventTypesList({
      client: sdkClient,
      headers: { Authorization: `Bearer ${OWNER_TOKEN_VALUE}` },
    } as never),
  );
  if (data) return data;
  await delay(200);
  return [...eventTypes];
}

export async function createOwnerEventType(input: {
  title: string;
  description?: string;
  slug: string;
  durationMinutes: number;
}): Promise<EventType> {
  assertOwner();
  const data = await trySdk<EventType>(() =>
    sdk.ownerEventTypesCreate({
      client: sdkClient,
      headers: { Authorization: `Bearer ${OWNER_TOKEN_VALUE}` },
      body: input,
    } as never),
  );
  if (data) {
    try {
      createEventType(input);
    } catch {
      // ignore
    }
    return data;
  }
  await delay(300);
  return createEventType(input);
}

export async function updateOwnerEventType(
  id: string,
  patch: {
    title?: string;
    description?: string;
    slug?: string;
    durationMinutes?: number;
  },
): Promise<EventType> {
  assertOwner();
  const data = await trySdk<EventType>(() =>
    sdk.ownerEventTypesUpdate({
      client: sdkClient,
      headers: { Authorization: `Bearer ${OWNER_TOKEN_VALUE}` },
      path: { eventTypeId: id },
      body: patch,
    } as never),
  );
  if (data) return data;
  await delay(300);
  return updateEventType(id, patch);
}

export async function deleteOwnerEventType(id: string): Promise<void> {
  assertOwner();
  const data = await trySdk<void>(() =>
    sdk.ownerEventTypesDelete({
      client: sdkClient,
      headers: { Authorization: `Bearer ${OWNER_TOKEN_VALUE}` },
      path: { eventTypeId: id },
    } as never),
  );
  if (data !== null && data !== undefined) return;
  // fallback check via trySdk null means fail
  const success = await trySdk<void>(() =>
    sdk.ownerEventTypesDelete({
      client: sdkClient,
      headers: { Authorization: `Bearer ${OWNER_TOKEN_VALUE}` },
      path: { eventTypeId: id },
    } as never),
  );
  void success;
  await delay(300);
  deleteEventType(id);
}

export async function fetchOwnerBookings(): Promise<Booking[]> {
  assertOwner();
  const data = await trySdk<{ items: Booking[]; total: number }>(() =>
    sdk.ownerBookingsList({
      client: sdkClient,
      headers: { Authorization: `Bearer ${OWNER_TOKEN_VALUE}` },
    } as never),
  );
  if (data)
    return (
      (data as { items: Booking[] }).items ?? (data as unknown as Booking[])
    );
  await delay(200);
  return [...bookings];
}

export async function cancelOwnerBooking(id: string): Promise<Booking> {
  assertOwner();
  const data = await trySdk<Booking>(() =>
    sdk.ownerBookingsCancel({
      client: sdkClient,
      headers: { Authorization: `Bearer ${OWNER_TOKEN_VALUE}` },
      path: { bookingId: id },
    } as never),
  );
  if (data) return data;
  await delay(300);
  const b = bookings.find((x) => x.id === id);
  if (!b) throw new Error("Booking not found");
  cancelBooking(id);
  return { ...b, status: "cancelled" as const };
}

export async function fetchAvailability(
  slug: string,
  from: string,
  to: string,
  timezone: string,
): Promise<TimeSlot[]> {
  const et = eventTypes.find((e) => e.slug === slug);
  if (!et) throw new Error("Event type not found");
  if (timezone) validateTimezone(timezone);
  if (from && isNaN(new Date(from).getTime())) throw new Error("Invalid from");
  if (to && isNaN(new Date(to).getTime())) throw new Error("Invalid to");

  const data = await trySdk<TimeSlot[]>(() =>
    sdk.publicEventTypesGetAvailability({
      client: sdkClient,
      path: { slug },
      query: { from, to, timezone },
    } as never),
  );
  if (data) {
    const filtered = (data as TimeSlot[]).filter(
      (slot) => !hasOverlap(et.ownerId, slot.startAt, slot.endAt),
    );
    return filtered;
  }

  await delay(300);
  const raw = generateTimeSlots(et.durationMinutes, {
    from,
    to,
    timezone,
    limit: 500,
  });
  const filtered = raw.filter(
    (slot) => !hasOverlap(et.ownerId, slot.startAt, slot.endAt),
  );
  return filtered;
}

export async function createBooking(
  req: CreateBookingRequest,
): Promise<Booking> {
  const data = await trySdk<Booking>(() =>
    sdk.publicBookingsCreate({
      client: sdkClient,
      body: req,
    } as never),
  );
  if (data) return data as Booking;

  await delay(400);
  const et = eventTypes.find((e) => e.slug === req.eventTypeSlug);
  if (!et) throw new Error("Event type not found");
  validateTimezone(req.timezone);
  const start = new Date(req.startAt);
  if (isNaN(start.getTime())) throw new Error("Invalid startAt");
  const end = new Date(start.getTime() + et.durationMinutes * 60_000);

  const windowSlots = generateTimeSlots(et.durationMinutes, { limit: 500 });
  const isValidSlot = windowSlots.some(
    (s) => s.startAt === start.toISOString(),
  );
  if (!isValidSlot) {
    const probe = generateTimeSlots(et.durationMinutes, {
      from: new Date(start.getTime() - 24 * 60 * 60 * 1000).toISOString(),
      to: new Date(end.getTime() + 24 * 60 * 60 * 1000).toISOString(),
      limit: 500,
    });
    if (!probe.some((s) => s.startAt === start.toISOString())) {
      throw new Error(
        "Slot not available: вне окна, сетки 15 мин или 09-18 MSK пн-пт",
      );
    }
  }

  if (hasOverlap(et.ownerId, start.toISOString(), end.toISOString())) {
    throw new Error(
      "Slot already booked: пересекается с существующим бронированием владельца",
    );
  }

  const booking: Booking = {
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
  if (hasOverlap(et.ownerId, booking.startAt, booking.endAt)) {
    throw new Error("Slot already booked");
  }
  addBooking(booking);
  void bookings;
  return booking;
}
