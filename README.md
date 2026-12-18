# Календарь звонков

Ссылка на готовое приложение: https://dar8sy-ai-for-developers-project-386.onrender.com/
[![hexlet-check](https://github.com/Da8sha/ai-for-developers-project-386/actions/workflows/hexlet-check.yml/badge.svg)](https://github.com/Da8sha/ai-for-developers-project-386/actions)

Разработайте совместно с ИИ сервис для бронирования календаря

Учебный проект Хекслета: https://ru.hexlet.io/programs/ai-for-developers
Как это должно работать: https://files.hexlet.app/a/2ipc5m

## Сценарии использования

1. Создание типа встречи (владелец)
   Владелец авторизуется в системе.
   Переходит в раздел «Типы встреч».
   Нажимает «Создать встречу».
   Указывает название, описание, продолжительность и доступные интервалы времени.
   Сохраняет тип встречи.

2. Публикация встречи
   Система создаёт уникальную ссылку для записи.
   Владелец копирует ссылку и передаёт её потенциальным участникам.

3. Запись на встречу (приглашённый пользователь)
   Пользователь открывает ссылку.
   Просматривает информацию о встрече.
   Выбирает доступную дату и время.
   Заполняет обязательные контактные данные (имя, email).
   Подтверждает запись.

4. Подтверждение записи
   Система проверяет доступность выбранного времени.
   Создаёт запись на встречу.
   Сохраняет информацию о встрече и участнике.
   Отображает пользователю подтверждение успешной записи.

5. Просмотр записи (владелец)
   Владелец переходит в раздел «Мои встречи» / «Записи».
   Новая запись отображается в списке.
   Владелец может просмотреть детали: название встречи, дату, время, данные участника и статус записи.

Результат: владелец создал тип встречи, пользователь самостоятельно записался на свободное время, а система сохранила запись и отобразила её в списке встреч владельца.

## Спецификация и карта проекта

- Спецификация проекта: [#13 «Спецификация проекта»](https://github.com/Da8sha/ai-for-developers-project-386/issues/13).
- Карта проекта (Wayfinder Map): [#4](https://github.com/Da8sha/ai-for-developers-project-386/issues/4) — спецификация `#13` и тикет `#12` являются её sub-issues.
- Реестр связей спецификации с тикетами реализации и критериями приёмки: [`docs/traceability.md`](docs/traceability.md).

## Стек

- Разное

## Установка

```bash
git clone https://github.com/Da8sha/ai-for-developers-project-386.git
cd ai-for-developers-project-386
```

### Вариант с mise (рекомендуется)

[mise](https://mise.jdx.dev/) ставит нужную версию Node и `hk` автоматически.

```bash
mise install        # поставит Node 26 и hk (см. mise.toml)
mise run dev        # dev сервер на http://localhost:5173
mise run smoke      # дымовой тест: сборка + проверка 200
```

#### Почему `hk --version` не срабатывает

`hk` установлен через `mise`, а не глобально. Без активации `mise` его shim нет в `PATH`, поэтому PowerShell выдаёт `CommandNotFoundException`.

Рабочие варианты:

```powershell
mise exec -- hk --version   # всегда работает
mise x -- hk --version      # то же
hk --version                # только после активации mise (см. ниже)
```

#### Активация mise (чтобы `hk` и `node` работали напрямую)

**PowerShell (Windows):**

```powershell
# добавить активацию в профиль (один раз)
# создаст профиль если его нет, затем добавит активацию
if (!(Test-Path $PROFILE)) { New-Item -ItemType File -Path $PROFILE -Force | Out-Null }
Add-Content $PROFILE 'Invoke-Expression (&mise activate pwsh | Out-String)'

# применить в текущей сессии (без предупреждения на PS 5.1)
$env:MISE_PWSH_CHPWD_WARNING = 0
Invoke-Expression (&mise activate pwsh | Out-String)

# проверка
hk --version  # -> hk 2.16.0
hk version    # альтернативный синтаксис
```

> На Windows PowerShell 5.1 `mise` выводит предупреждение `chpwd functionality requires PowerShell version 7`. Это нормально — `hk` всё равно работает. Чтобы скрыть его, добавь `$env:MISE_PWSH_CHPWD_WARNING=0` перед активацией. Лучше перейти на [PowerShell 7+](https://learn.microsoft.com/powershell/scripting/install/installing-powershell-on-windows).

**bash/zsh (Linux/macOS/WSL):**

```bash
echo 'eval "$(mise activate bash)"' >> ~/.bashrc  # или ~/.zshrc
eval "$(mise activate bash)"
hk --version
```

Без активации используй `mise exec -- hk <команда>` — это официальный способ `mise`.

### Вариант без mise

Требуется Node 26+.

```bash
npm install
npm run dev         # http://localhost:5173
npm run smoke       # дымовой тест
```

## Подключение Render MCP

Render MCP даёт MCP-клиенту (в этом проекте — OpenCode) доступ к Render API: агент может из своей сессии смотреть сервисы и деплои проекта и управлять ими, не заходя вручную в веб-консоль Render.

### Предусловия

- Аккаунт Render и созданный в нём API-ключ.
- Установленный OpenCode — MCP-клиент этого проекта.
- Для локального (Docker) варианта дополнительно нужен Docker; удалённому варианту он не требуется.

### Способ подключения

Подключение уже настроено в корневом `opencode.jsonc` (блок `mcp.servers`):

- `render` — основной, удалённый (remote) сервер Render, активен по умолчанию. Авторизация — не OAuth (`oauth: false`), а заголовок `Authorization: Bearer ...` со значением из переменной окружения.
- `render-local` — альтернативный локальный сервер, запускается как Docker-контейнер. Сейчас отключён (`disabled: true`); чтобы использовать его вместо удалённого, убери этот флаг и проверь, что Docker запущен.

### Переменная окружения

Используется одна переменная: **`RENDER_API_KEY`** — API-ключ Render. В конфигурации она подставляется как `{env:RENDER_API_KEY}`, то есть OpenCode берёт значение из окружения процесса при запуске.

### Пример конфигурации

Текущий блок из `opencode.jsonc` (значения секретов здесь нет — только ссылка на переменную):

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    "servers": {
      "render": {
        "type": "remote",
        "url": "https://mcp.render.com/mcp",
        "oauth": false,
        "headers": {
          "Authorization": "Bearer {env:RENDER_API_KEY}",
        },
      },
      "render-local": {
        "type": "local",
        "command": [
          "docker",
          "run",
          "-i",
          "--rm",
          "-e",
          "RENDER_API_KEY",
          "ghcr.io/render-oss/render-mcp-server",
        ],
        "environment": {
          "RENDER_API_KEY": "{env:RENDER_API_KEY}",
        },
        "disabled": true,
      },
    },
  },
}
```

### Где хранить секреты

Значение `RENDER_API_KEY` должно жить в окружении терминала/системы, из которой запускается OpenCode (например, задать на текущую сессию PowerShell:

```powershell
$env:RENDER_API_KEY = "<ключ из консоли Render>"
```

или в профиль PowerShell/системные переменные — по усмотрению пользователя), а не в файлах репозитория:

- не вписывай ключ литерально в `opencode.jsonc` вместо `{env:RENDER_API_KEY}` — конфиг коммитится в git;
- не коммить файл с ключом: `.env` уже в `.gitignore` и `.dockerignore`, но учти, что OpenCode подставляет `{env:...}` именно из окружения процесса — одного файла `.env` без задания переменной в окружении недостаточно.

### Как проверить подключение

- Из терминала в корне проекта:

  ```bash
  opencode mcp list
  ```

  Сервер `render` должен отображаться как подключённый (connected).

- В TUI OpenCode — команда `/mcps` со списком MCP-серверов и их статусами.

OpenCode перечитывает конфигурацию на лету при сохранении файлов; после правок может понадобиться `/reload` в TUI, перезапуск OpenCode не обязателен.

### Типичные ошибки

- **`RENDER_API_KEY` не задана в окружении** — заголовок авторизации пустой/отсутствующий, удалённый сервер отклоняет запрос (401). Переменная должна быть видна именно той сессии терминала, из которой запущен OpenCode.
- **Ключ вписан прямо в `opencode.jsonc`** — вместо `{env:RENDER_API_KEY}`; это и утечка в git, и признак неверной настройки.
- **Ожидается работа `render-local`, а он отключён** — у него `disabled: true`; для локального варианта также нужен запущенный Docker.
- **Попытка OAuth-входа для `render`** — в проекте намеренно `oauth: false`: используется Bearer-токен из `RENDER_API_KEY`, вход через `/mcps` не нужен.
- **Переменная задана «где-то ещё»** — в другой сессии терминала или в IDE: процесс OpenCode видит только своё окружение.

## Использование

```bash
npm run dev        # или mise run dev — страница бронирования
npm run build      # сборка в dist/
npm run preview    # превью сборки на http://localhost:4173
npm run smoke      # дымовой тест (200 OK)
```

Доступные задачи mise: `mise tasks ls`, `mise run <task>` (см. `mise.toml`).

> **Примечание:** данные хранятся в памяти браузера (in-memory мок на `localStorage`) и **сбрасываются после перезапуска/перезагрузки приложения** — созданные типы встреч и бронирования возвращаются к начальным демо-данным (3 типа встреч, пустой список бронирований).

---

<details>
<summary>Автоматические тесты Хекслета</summary>

Тесты запускаются на каждый коммит. За запуск отвечает файл `.github/workflows/hexlet-check.yml` — не удаляйте и не переименовывайте ни его, ни репозиторий.

</details>

## О Хекслете

[Хекслет](https://ru.hexlet.io/) — школа программирования: авторские программы обучения с практикой, поддержкой наставников и реальными проектами, которые остаются в резюме. Этот репозиторий — один из таких проектов.
