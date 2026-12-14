import { describe, it, expect, beforeEach, vi } from "vitest";

import { clearBookings, generateTimeSlots, resetEventTypes } from "./mockData";

describe("api: createBooking / fetchAvailability (mock fallback)", () => {
  beforeEach(() => {
    resetEventTypes();
    clearBookings();
    try {
      localStorage.clear();
    } catch {
      // ignore - jsdom may not have localStorage
    }
    vi.stubGlobal(
      "fetch",
      vi.fn(() =>
        Promise.resolve({ ok: false, status: 0 } as unknown as Response),
      ),
    );
  });

  it("fetchAvailability возвращает слоты по контракту TimeSlot[]", async () => {
    const { fetchAvailability } = await import("./api");
    const now = new Date();
    const from = now.toISOString();
    const to = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000).toISOString();
    const slots = await fetchAvailability(
      "30min-call",
      from,
      to,
      "Europe/Moscow",
    );
    expect(Array.isArray(slots)).toBe(true);
    for (const s of slots) {
      expect(typeof s.startAt).toBe("string");
      expect(typeof s.endAt).toBe("string");
      expect(new Date(s.startAt).getTime()).not.toBeNaN();
    }
  });

  it("createBooking успешно бронирует валидный слот", async () => {
    const { createBooking } = await import("./api");
    const slots = generateTimeSlots(30, { limit: 5 });
    expect(slots.length).toBeGreaterThan(0);
    const slot = slots[0]!;
    const booking = await createBooking({
      eventTypeSlug: "30min-call",
      attendee: { name: "Ivan", email: "ivan@example.com" },
      startAt: slot.startAt,
      timezone: "Europe/Moscow",
    });
    expect(booking.id).toBeTruthy();
    expect(booking.status).toBe("confirmed");
    expect(booking.startAt).toBe(slot.startAt);
  });

  it("createBooking отклоняет повторное бронирование того же слота (409)", async () => {
    const { createBooking } = await import("./api");
    const slots = generateTimeSlots(30, { limit: 5 });
    const slot = slots[0]!;
    await createBooking({
      eventTypeSlug: "30min-call",
      attendee: { name: "A", email: "a@example.com" },
      startAt: slot.startAt,
      timezone: "Europe/Moscow",
    });
    await expect(
      createBooking({
        eventTypeSlug: "30min-call",
        attendee: { name: "B", email: "b@example.com" },
        startAt: slot.startAt,
        timezone: "Europe/Moscow",
      }),
    ).rejects.toThrow(/already booked/i);
  });

  it("createBooking валидирует timezone и отбрасывает неверный слот", async () => {
    const { createBooking } = await import("./api");
    await expect(
      createBooking({
        eventTypeSlug: "30min-call",
        attendee: { name: "A", email: "a@example.com" },
        startAt: new Date().toISOString(),
        timezone: "Invalid/Zone",
      }),
    ).rejects.toThrow(/timezone/i);

    await expect(
      createBooking({
        eventTypeSlug: "30min-call",
        attendee: { name: "A", email: "a@example.com" },
        startAt: "2026-01-17T10:00:00Z", // Saturday
        timezone: "Europe/Moscow",
      }),
    ).rejects.toThrow();
  });

  it("createBooking запрещает частичное пересечение встреч разных типов одного владельца", async () => {
    const { createBooking, fetchAvailability } = await import("./api");
    const slots30 = generateTimeSlots(30, { limit: 5 });
    expect(slots30.length).toBeGreaterThan(0);
    const baseSlot = slots30[0]!;
    await createBooking({
      eventTypeSlug: "30min-call",
      attendee: { name: "A", email: "a@example.com" },
      startAt: baseSlot.startAt,
      timezone: "Europe/Moscow",
    });

    // Слот другого типа (60 мин) со стартом +15 мин частично пересекается с 30-мин слотом
    const overlappingStart = new Date(
      new Date(baseSlot.startAt).getTime() + 15 * 60_000,
    ).toISOString();

    await expect(
      createBooking({
        eventTypeSlug: "60min-consult",
        attendee: { name: "B", email: "b@example.com" },
        startAt: overlappingStart,
        timezone: "Europe/Moscow",
      }),
    ).rejects.toThrow(/already booked|пересекается/i);

    // fetchAvailability для другого типа не должен возвращать пересекающиеся слоты
    {
      const from = baseSlot.startAt;
      const to = new Date(
        new Date(baseSlot.startAt).getTime() + 2 * 60 * 60 * 1000,
      ).toISOString();
      const avail60 = await fetchAvailability(
        "60min-consult",
        from,
        to,
        "Europe/Moscow",
      );
      expect(avail60.some((s) => s.startAt === overlappingStart)).toBe(false);
    }

    // и наоборот: сначала 60 мин, затем 30 мин внутри него
    clearBookings();
    const slots60 = generateTimeSlots(60, { limit: 5 });
    const base60 = slots60[0]!;
    await createBooking({
      eventTypeSlug: "60min-consult",
      attendee: { name: "C", email: "c@example.com" },
      startAt: base60.startAt,
      timezone: "Europe/Moscow",
    });
    const innerStart = new Date(
      new Date(base60.startAt).getTime() + 15 * 60_000,
    ).toISOString();
    await expect(
      createBooking({
        eventTypeSlug: "30min-call",
        attendee: { name: "D", email: "d@example.com" },
        startAt: innerStart,
        timezone: "Europe/Moscow",
      }),
    ).rejects.toThrow(/already booked|пересекается/i);
  });
});
