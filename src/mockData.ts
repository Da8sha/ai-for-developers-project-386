import type { EventType, TimeSlot } from "./types";

export const eventTypes: EventType[] = [
  {
    id: "evt_1",
    ownerId: "owner_1",
    title: "30 мин звонок",
    description: "Быстрый созвон для знакомства и обсуждения задачи",
    slug: "30min-call",
    durationMinutes: 30,
    status: "active",
    createdAt: "2026-01-10T10:00:00Z",
    updatedAt: "2026-01-10T10:00:00Z",
  },
  {
    id: "evt_2",
    ownerId: "owner_1",
    title: "60 мин консультация",
    description: "Глубокий разбор проекта, архитектуры и плана работ",
    slug: "60min-consult",
    durationMinutes: 60,
    status: "active",
    createdAt: "2026-01-12T10:00:00Z",
    updatedAt: "2026-01-12T10:00:00Z",
  },
  {
    id: "evt_3",
    ownerId: "owner_1",
    title: "15 мин интро",
    description: "Короткое интро — познакомимся и сверим ожидания",
    slug: "15min-intro",
    durationMinutes: 15,
    status: "active",
    createdAt: "2026-01-15T10:00:00Z",
    updatedAt: "2026-01-15T10:00:00Z",
  },
];

/**
 * Генерирует слоты для ближайших дней с 10:00 до 17:00
 * с шагом равным durationMinutes, пропускает уже прошедшее время.
 */
export function generateTimeSlots(
  durationMinutes: number,
  daysAhead = 7,
): TimeSlot[] {
  const slots: TimeSlot[] = [];
  const now = new Date();

  for (let d = 0; d < daysAhead; d++) {
    const day = new Date(now);
    day.setDate(now.getDate() + d);
    // пропускаем выходные для демонстрации "рабочего календаря"
    const dow = day.getDay();
    if (dow === 0 || dow === 6) continue;

    for (let hour = 10; hour < 17; hour++) {
      for (let minute = 0; minute < 60; minute += durationMinutes) {
        if (hour === 16 && minute + durationMinutes > 60) break;
        const start = new Date(day);
        start.setHours(hour, minute, 0, 0);
        if (start <= now) continue;
        const end = new Date(start.getTime() + durationMinutes * 60_000);
        slots.push({
          startAt: start.toISOString(),
          endAt: end.toISOString(),
        });
        // лимит 24 слота чтобы не перегружать UI
        if (slots.length >= 24) return slots;
      }
    }
  }
  return slots;
}
