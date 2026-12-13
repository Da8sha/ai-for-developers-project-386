# ADR-0004: Проверка овербукинга по ownerId в момент подтверждения, конвертация таймзон

- Статус: Принято
- Дата: 2026-12-14

## Контекст

Два гостя могут видеть один и тот же свободный слот. Шаг 15 мин + длительность → слоты перекрываются (напр. 60 мин в 09:00 перекрывает 09:15). Гостю слоты всегда видны в его часовом поясе.

## Решение

- Проверка овербукинга в `POST /public/bookings` (момент подтверждения), по `ownerId`: новое `[start, end)` пересекается с любым `confirmed` бронированием владельца `newStart < bookedEnd && newEnd > bookedStart` → `409`. Кто первый нажал — бронирует.
- `GET availability` исключает перекрывающиеся слоты (`hasOverlap` по ownerId), возвращает до 24, сгенерированных с запасом 500.
- Валидация слота: `start ∈ generateTimeSlots(duration)` (окно, 09-18 MSK, сетка 15, не выходные) иначе `400`.
- Конвертация: хранение `UTC ISO`, генерация в `Europe/Moscow`, отображение `formatSlot(slot, guestTimezone)` через `Intl timeZone`.
- Хранилище `bookings` в `mockData.ts` + `localStorage`.

## Последствия

- `src/mockData.ts` — `bookings`, `hasOverlap`, `addBooking`.
- `src/api.ts` — `fetchAvailability` фильтрация, `createBooking` двойная проверка.
