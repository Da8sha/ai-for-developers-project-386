# ADR-0005: Фолбек на мок, фильтр inactive, таймзона гостя, пагинация, бронирования владельца, FAQ

- Статус: Принято
- Дата: 2026-12-14

## Решение

- **B** Фолбек любой fail → мок: `tryFetch` с timeout 2с, `console.warn`, fallback к `mockData`.
- **C** Гость видит только `active`, владелец — все.
- **D** `select#timezone` 7 IANA, гость видит только свою зону, перезапрос при change.
- **E** Пагинация 24 клиентская: `api` отдаёт до 500, `main` показывает по 24, кнопка «Показать ещё 24».
- **F** `OwnerBookings` список/отмена без email: `hasOverlap` по `ownerId`, отмена меняет `status cancelled`.
- **G** Блоки `#benefits` и `#faq` статика.

## Связи

- Спецификация [#13](https://github.com/Da8sha/ai-for-developers-project-386/issues/13) (§2, §5, §7), карта проекта [#4](https://github.com/Da8sha/ai-for-developers-project-386/issues/4); тикеты B–G — [#5](https://github.com/Da8sha/ai-for-developers-project-386/issues/5), [#6](https://github.com/Da8sha/ai-for-developers-project-386/issues/6), [#7](https://github.com/Da8sha/ai-for-developers-project-386/issues/7), [#8](https://github.com/Da8sha/ai-for-developers-project-386/issues/8), [#9](https://github.com/Da8sha/ai-for-developers-project-386/issues/9), [#10](https://github.com/Da8sha/ai-for-developers-project-386/issues/10), см. [`../traceability.md`](../traceability.md)
