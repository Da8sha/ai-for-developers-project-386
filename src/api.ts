import {
  bookings,
  cancelBooking,
  createEventType,
  deleteEventType,
  eventTypes,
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

export class ApiError extends Error {
  readonly status: number;
  readonly code?: string;
  constructor(status: number, message: string, code?: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

function toApiError(error: unknown, response?: Response): ApiError {
  const status = response?.status ?? 0;
  const body = error as { message?: string; code?: string } | undefined;
  const message =
    body?.message ??
    (status === 0
      ? "API недоступно. Попробуйте позже."
      : `Ошибка API (${status})`);
  return new ApiError(status, message, body?.code);
}

async function unwrapPublic<T>(
  fn: () => Promise<{ data?: T; error?: unknown; response?: Response }>,
): Promise<T> {
  let result: Awaited<ReturnType<typeof fn>>;
  try {
    result = await fn();
  } catch {
    throw new ApiError(0, "API недоступно. Попробуйте позже.");
  }
  if (result.error || !result.response?.ok || result.data === undefined) {
    throw toApiError(result.error, result.response);
  }
  return result.data;
}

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

// SDK client via /api proxy (fallback to mock on any fail, owner only)
const sdkBaseUrl =
  typeof window !== "undefined" && window.location?.origin
    ? `${window.location.origin}/api`
    : "/api";
const sdkClient = createClient(createConfig({ baseUrl: sdkBaseUrl }));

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
  return unwrapPublic<EventType[]>(() =>
    sdk.publicEventTypesList({ client: sdkClient }),
  );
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
  return unwrapPublic<TimeSlot[]>(() =>
    sdk.publicEventTypesGetAvailability({
      client: sdkClient,
      path: { slug },
      query: { from, to, timezone },
    } as never),
  );
}

export async function createBooking(
  req: CreateBookingRequest,
): Promise<Booking> {
  return unwrapPublic<Booking>(() =>
    sdk.publicBookingsCreate({ client: sdkClient, body: req } as never),
  );
}
