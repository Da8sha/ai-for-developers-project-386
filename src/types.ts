// Типы синхронизированы с tsp/main.tsp для фронтенда
export type BookingStatus = "confirmed" | "cancelled";
export type EventTypeStatus = "active" | "inactive";

export interface Attendee {
  name: string;
  email: string;
}

export interface ErrorResponse {
  code: string;
  message: string;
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

export interface CreateEventTypeRequest {
  title: string;
  description?: string;
  slug: string;
  durationMinutes: number;
}

export interface UpdateEventTypeRequest {
  title?: string;
  description?: string;
  durationMinutes?: number;
  status?: EventTypeStatus;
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

export interface BookingListResponse {
  items: Booking[];
  total: number;
}
