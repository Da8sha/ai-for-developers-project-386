// Типы скопированы из tsp/main.tsp для фронтенда
export type BookingStatus = "confirmed" | "cancelled";
export type EventTypeStatus = "active" | "inactive";

export interface Attendee {
  name: string;
  email: string;
}

export interface TimeSlot {
  startAt: string;
  endAt: string;
}

export interface EventType {
  id: string;
  ownerId: string;
  title: string;
  description?: string;
  slug: string;
  durationMinutes: number;
  status: EventTypeStatus;
  createdAt: string;
  updatedAt: string;
}

export interface Booking {
  id: string;
  eventTypeId: string;
  ownerId: string;
  attendee: Attendee;
  startAt: string;
  endAt: string;
  timezone: string;
  status: BookingStatus;
  createdAt: string;
}

export interface CreateBookingRequest {
  eventTypeSlug: string;
  attendee: Attendee;
  startAt: string;
  timezone: string;
}
