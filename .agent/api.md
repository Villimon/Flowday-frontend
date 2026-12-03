# Flowday — доменная модель и API

> Сущности, DTO, эндпоинты, заголовки и особенности мок-бэкенда.
> Общие правила, команды и карта проекта — [../AGENTS.md](../AGENTS.md).

## 5. Доменная модель

### 5.1. Todo

```ts
interface Todo {
    id: string; // String(Date.now()) в моке
    title: string;
    description?: string;
    completed: boolean;
    userId: string;
    createdAt: string; // ISO
    updatedAt: string; // ISO
    startDate?: string; // ISO UTC
    endDate?: string; // ISO UTC
    labels?: Label[]; // в ответах API — объекты, в db.json — массив id
}
```

- Отдельного поля «время» нет. **Наличие реального времени** определяется тем, что часы/минуты в дате не `00:00`. Это ключевая семантика для режима «День».
- В запросах `POST/PUT /todos` поле `labels` — массив **id** (`string[]`). В ответах — массив объектов `Label` (обогащение на мок-сервере).
- `startDate`/`endDate` могут отсутствовать независимо друг от друга. Валидация требует только `endDate >= startDate`, если заданы обе.
- Задачи без дат и задачи с датой без времени (`00:00`) для режима «День» попадают в блок «Без времени» и отдаются **только для сегодняшнего дня**.

### 5.2. Label

```ts
interface Label {
    id: string;
    name: string; // 1..30 символов, уникален в рамках пользователя
    color: string; // назначается сервером, палитра из 20 цветов
}
```

Цвет автоматический: `LABEL_COLORS[кол-во меток пользователя % 20]` (`json-server/index.js`). Выбора цвета в UI нет.

### 5.3. User

```ts
{ id: string; name: string; email: string; token?: string }
```

Пароль хранится в `db.json` открытым текстом — это мок, не паттерн для продакшена.

### 5.4. Счётчики и статусы

```ts
type TodoStatus = 'all' | 'active' | 'completed';
type TodoView = 'day' | 'week' | 'month' | 'list'; // week/month пока не реализованы

interface TodoCounts {
    all: number;
    active: number;
    completed: number;
}
```

`counts` считаются **до** фильтра по `status`:

- `view=list` — по всем задачам пользователя;
- `view=day` — только по задачам выбранного дня (включая «Без времени» для сегодня).

Поэтому переключение «Все/Активные/Выполненные» не меняет счётчики: клиент ничего не пересчитывает, а показывает `counts` из ответа (во время загрузки — `lastCounts`). Старый TODO про «ломающийся каунтер» больше не актуален и удалён из `FilterTodos`; источник истины — сервер.

---

## 6. API-контракт

### 6.1. Базовый URL и заголовки

- `$api` (`src/shared/api/api.ts`) с `baseURL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api'`.
- Заголовки на каждый запрос:
    - `Authorization: Bearer <token>` — если токен есть;
    - `x-timezone: <IANA>` — из `Intl.DateTimeFormat().resolvedOptions().timeZone`;
    - `userId: <id>` — **только в DEV**, из `localStorage['userID']`.
- **Все запросы только через `$api`.** Прямой `axios`/`fetch` обойдёт заголовки.
- Формат успеха: `{ success: true, message: string, data: ... }`.
- Формат ошибки: `BaseError { success: false, message, timestamp?, path? }` или `ValidationError { ...BaseError, errors: ValidationErrorItem[] }`. `ApiError = ValidationError | BaseError`.
- Ошибки в запросах перехватываются и пробрасываются как `error.response?.data` либо fallback `{ success: false, message }`.

### 6.2. Эндпоинты

| Метод  | Путь                | Тело / query                                                       | Ответ `data`                      | Примечание                                               |
| ------ | ------------------- | ------------------------------------------------------------------ | --------------------------------- | -------------------------------------------------------- |
| POST   | `/auth/login`       | `{ email, password }`                                              | `{ id, name, email, token }`      | 201; 403 — неверная пара                                 |
| POST   | `/auth/register`    | `{ name, email, password }`                                        | `{ id, name, email, token }`      | 201; 400 — email занят                                   |
| GET    | `/auth/me`          | —                                                                  | `{ id, name, email }`             | 403 без валидного токена                                 |
| GET    | `/todos`            | `status`, `view`, `date`; заголовок `x-timezone`                   | `{ counts, todos }`               | `view=day` требует `date=YYYY-MM-DD`                     |
| POST   | `/todos`            | `{ title, description?, labels?: string[], startDate?, endDate? }` | `Todo`                            | 201                                                      |
| PUT    | `/todos/:id`        | те же поля                                                         | `Todo`                            | полное обновление полей, `completed` не меняет           |
| PATCH  | `/todos/:id/toggle` | —                                                                  | `Todo`                            | инвертирует `completed`, обновляет `updatedAt`           |
| DELETE | `/todos/:id`        | —                                                                  | —                                 | 200                                                      |
| DELETE | `/todos/completed`  | `view`, `date?`                                                    | —                                 | `list` — все completed; `day` — completed, видимые в дне |
| GET    | `/labels`           | —                                                                  | `Label[]`                         |                                                          |
| POST   | `/labels`           | `{ name }`                                                         | `Label`                           | 400, если имя занято                                     |
| DELETE | `/labels/:id`       | —                                                                  | —                                 | удаляет метку из всех задач                              |
| POST   | `/test/reset`       | —                                                                  | `{ todosDeleted, labelsDeleted }` | только для Cypress; **без auth**                         |

`POST /todos` и `PUT /todos/:id` принимают один и тот же payload. На фронте он описан как `ManageTodoDto = TodoFormData`: `title`, `description?`, `labels?: string[]`, `startDate?`, `endDate?`. Даты перед отправкой переводятся в ISO; отдельного DTO для редактирования нет, потому что формы одинаковые.

`GET /todos` в реальном бэкенде читает таймзону из заголовка `x-timezone`. Локальный `json-server` читает `timezone` из query и по умолчанию использует `Europe/Moscow` — это влияет только на локальный запуск вне Москвы.

`DELETE /todos/completed?view=day&date=YYYY-MM-DD` удаляет выполненные задачи, чей интервал `startDate..endDate` пересекает выбранный день; задачи без времени — только если выбран сегодняшний день. `view=list` удаляет все выполненные задачи пользователя.

Формы ответа `GET /todos`:

```ts
// view=day
{ counts: TodoCounts, todos: { withDate: Todo[], withoutDate: Todo[] } }

// view=list
{
  counts: TodoCounts,
  todos: {
    overdue: Todo[]; today: Todo[]; thisWeek: Todo[];
    upcoming: Todo[]; withoutDate: Todo[]; completed: Todo[];
  }
}
```

### 6.3. Часовой пояс

В **реальном бэкенде** таймзона берётся из заголовка `x-timezone` и передаётся в сервис; фронтенд отправляет этот заголовок на каждый запрос через `$api`. Для продакшена всё корректно.

Локальный json-server в `GET /api/todos` читает `req.query.timezone` (по умолчанию `Europe/Moscow`) и заголовок не смотрит. Поэтому только при локальном запуске у пользователя вне Москвы категории и день могут считаться по Москве. Это **отличие мока**, а не баг приложения. Если понадобится — читать `x-timezone` в мок-роуте.

### 6.4. Особенности мок-бэкенда

- Искусственная задержка **800 мс** на каждый запрос — заложена специально.
- Порт **8000** захардкожен в `json-server/index.js`.
- `json-server/db.json` — файловая БД, **изменяется при запросах** и лежит в git. После ручных прогонов/E2E рабочее дерево может «поехать»; не коммитить случайные данные.
- Кастомные роуты задач — `json-server/routes/todos/index.js`; auth и labels — в `json-server/index.js`; обогащение задач метками — `json-server/lib/enrich*WithLabels.js`.
- Данные в моке скоупятся по `userId` из заголовка. Фронтенд добавляет этот заголовок только в DEV (`import.meta.env.DEV`), потому что реальный бэкенд сам определяет пользователя по `Authorization`. Это особенность json-server, а **не** ограничение приложения: в прод-сборке заголовок не нужен.
- Auth-middleware требует `Authorization` для всех путей, кроме `/auth/login`, `/auth/register` и `/test/reset` (последний зарегистрирован раньше middleware).
- `enrichTodoWithLabels` ищет метки по `id` без проверки `userId` — в моке возможна утечка метки другого пользователя при коллизии id. Для реального бэкенда недопустимо.
- `GET /todos` при неизвестном `view` не отправляет ответ (запрос зависает). Фронтенд отправляет только `day`/`list`.
- CORS включён дефолтными middleware json-server.

---

метки другого пользователя при коллизии id. Для реального бэкенда недопустимо.

- `GET /todos` при неизвестном `view` не отправляет ответ (запрос зависает). Фронтенд отправляет только `day`/`list`.

---
