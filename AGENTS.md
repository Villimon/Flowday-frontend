# AGENTS.md — Flowday Frontend

Контекст для ИИ-ассистентов и новых разработчиков. Держать в актуальном состоянии при изменениях стек/команд/архитектуры.

## О проекте

Flowday — веб-ежедневник/трекер задач. Карточки задач (todos) группируются по дням, есть просмотры «день / неделя / месяц / список», метки (labels), фильтры со счётчиками, блок «Выполненные», авторизация по email. UI — на русском языке, адаптивный (мобильные устройства в приоритете).

## Стек

- **React 19** + TypeScript 5.9 (strict), сборка — **Vite 7**
- **TanStack Query 5** (`@tanstack/react-query`) — серверное состояние
- **axios** — HTTP-клиент, **react-router-dom 7** — маршруты
- **react-hook-form** + **@hookform/resolvers** (+ **zod**) — формы и валидация
- **react-datepicker**, **date-fns** / **date-fns-tz** — даты; **react-toastify** — тосты; **clsx** — классы
- Линт/формат: **ESLint 8** (+ `plugin:@tanstack/eslint-plugin-query`) и **Prettier 3**
- E2E/компонентные тесты: **Cypress 15**
- Локальный мок-бэкенд: **json-server** (`json-server/`)
- Деплой: **Vercel** (SPA-rewrites в `vercel.json`)

## Команды

| Команда | Что делает |
|---|---|
| `npm run start:dev` | одновременно поднимает Vite (**порт 3000**) и json-server (**порт 8000**) |
| `npm start` | только Vite dev-сервер |
| `npm run build` | `tsc && vite build` (строгая проверка типов обязательна) |
| `npm run preview` | превью продакшен-сборки |
| `npm run eslint` / `eslint:fix` | линт всего `**/*.{ts,tsx}` |
| `npm run cypress:open` / `cypress:run` / `cypress:run:headless` | E2E-тесты |

## Навыки (Skills) — агенты по требованию

- `.cline/skills/code-review/` — агент «ревью кода». Активируется по фразе «сделай ревью» / «проверь дифф» (или вручную `/code-review`), собирает `git diff`, гоняет чек-лист этого проекта и выдаёт отчёт по приоритетам. Обновлять вместе с конвенциями в этом файле.
- Новые агенты/скиллы создавать в `.cline/skills/<имя>/SKILL.md`; `name` в frontmatter должен совпадать с именем папки.

## Окружение и важные детали конфигурации

- Алиас `@` → `/src` (`vite.config.ts` + `tsconfig.json`), импорты делать через `@/...`.
- Глобальные `define` в Vite: `__IS_DEV__`, `__API__` (`http://localhost:8000`), `__APP_VERSION__` (из `package.json`). Актуальный API-URL при этом берётся из `import.meta.env.VITE_API_URL` (fallback `http://localhost:8000/api`).
- **Vite-порт 3000**, **json-server — 8000**. Все запросы API строго через `/api` (`http://localhost:8000/api`). Данные json-server лежат в `json-server/db.json`, кастомные роуты — `json-server/routes/todos/index.js`, обогащение задач метками — `json-server/lib/enrich*WithLabels.js`.
- **json-server особенностей три**: (1) искусственная задержка **800 мс** на каждый запрос — заложено специально, не баг; (2) свои эндпоинты авторизации `/api/auth/login` и `/api/auth/register`; (3) тестовый сброс БД — `POST /api/test/reset` (используется в Cypress-команде `resetDatabase`).
- **`vite.config.ts` подключает `rollup-plugin-visualizer` с `open: true`** — при `vite build` он сам открывает `stats.html` в браузере. Это ожидаемо, но может мешать в CI; сам файл уже в `.gitignore`.
- Аутентификация: Bearer-токен в `localStorage` (ключи — в `src/shared/constants/localstorage`). axios-инстанс `$api` в `src/shared/api/api.ts` сам добавляет заголовки: `Authorization`, `x-timezone`, а в dev ещё и `userId`. Новые запросы делать только через `$api`.
- Ключи кэширования TanStack Query — через фабрики в `src/shared/api/keys-factories/`: `TODO_KEYS` (all/lists/list(filters)/details/detail(id)) и `LABEL_KEYS` (all/lists). Названия фабрик — `create-todo-factories.ts` / `create-label-factories.ts` — не соответствуют содержимому, это исторически так.

## Архитектура и структура — Feature-Sliced Design (FSD)

`src/` построена по FSD. Реальное дерево (упрощено — опущены `*.module.css`). Корень репозитория:

```
/                        # корень
├─ src/                  # код приложения (дерево ниже)
├─ public/               # статика: favicon'ы, site.webmanifest, web-app-manifest'ы
├─ cypress/              # e2e (e2e/, support/) + артефакты (screenshots/)
├─ json-server/          # мок-бэкенд: db.json, index.js, routes/, lib/
├─ .github/workflows/main.yml   # CI: build + eslint + cypress:run (см. «Тесты»)
├─ package.json  vite.config.ts  tsconfig.json  index.html  vercel.json
└─ AGENTS.md
```

```
src/
├─ index.tsx                  # точка входа: BrowserRouter → QueryClientProvider → App
├─ app/                       # сборка приложения
│  ├─ App.tsx
│  ├─ providers/ErrorBoundary/    # глобальный обработчик ошибок
│  ├─ providers/router/           # маршрутизация: config/route-config.tsx, ui/app-router.tsx, ui/requier-auth.tsx (защищённый роут)
│  ├─ styles/                     # index.css, reset.css; variables/ (global.css, light.theme.css); styles/default.css
│  └─ types/global.d.ts
├─ pages/                     # страницы-роуты: MainPage (лендинг), TodosPage (рабочая), ErrorPage
├─ widgets/                   # композиционные блоки: Header, Footer (модель changelog внутри), TodoDayView / TodoWeekView / TodoMonthView / TodoListView, ErrorFallback
├─ features/                  # фичи — по папке на фичу
│  ├─ CreateTodo  EditTodo  ToggleTodo  DeleteTodo  ManageTodo  RemoveCompletedTodos
│  ├─ FilterTodos  FilterTodosView  DateNavigator
│  ├─ CreateLabel  DeleteLabel
│  └─ LoginByEmail  RegisterByEmail  GetStartedButton
├─ entities/                  # доменные сущности: Todos, Label, User
└─ shared/                    # переиспользуемое
   ├─ api/                    # $api (axios) + keys-factories/
   ├─ assets/                 # svg-иконки
   ├─ constants/              # localstorage.ts (ключи токенов), router.ts (маршруты)
   ├─ hooks/                  # useDevice, useModal
   ├─ layouts/                # main-layout
   ├─ lib/                    # форматтеры дат (formatToDisplay/ISO/Value), sortTodosForClient
   ├─ types/                  # api.types.ts (BaseError, ValidationError, ApiError)
   └─ ui/                     # UI-киты: Buttons, Card, Chip, DateTimePicker, Icon, Input, Loader, Menu, Modal, Overlay, Portal, Stack (Flex/HStack/VStack), Tabs, Text, Textarea
```

### Внутренний паттерн «единицы» (фичи, сущности, виджета)

Одна единица = `index.ts` (фасад: реэкспорты) + подпапки:

- `api/` — запросы/мутации TanStack Query: `create-todo.ts`, `delete-todo.ts`, `fetch-*.ts` + хуки-обёртки `use-*.ts`. **Может отсутствовать**, если фича не ходит на сервер (напр. `FilterTodos`, `DateNavigator`).
- `model/` — типы (`model/types/`), чистые функции (`model/lib/`, `helpers/`), zod-схемы форм (`model/schema/`).
- `ui/` — компоненты с CSS-Modules рядом (`<name>.module.css`).

### Ключевые особенности

- **Дизайн-система — `src/shared/ui`** (Buttons, Modal, Portal, Stack, Tabs…). Новые элементы интерфейса собирать из них, а не писать свои.
- **Стили — CSS Modules**: рядом с компонентом лежит `<name>.module.css`, импорты классами (`styles.foo`).
- У страниц часто пара `*.tsx` + `*.async.tsx` — асинхронная обвязка (получение данных) и рендер.
- **Маршруты**: `/` (MainPage/лендинг) и `/todos` (TodosPage, `authOnly: true`), всё остальное — `*` → ErrorPage. Конфиг: `src/app/providers/router/config/route-config.tsx`, enum `AppRoutes` — в `src/shared/constants/router.ts`.
- **Защита /todos**: `RequierAuth` (`router/ui/requier-auth.tsx`) при отсутствии авторизации делает `<Navigate to="/">` с сохранением `from`. Проверка авторизации — `useAuth()` (`src/entities/User/api/use-auth.ts`): `isAuth = Boolean(данных)`, `isInitialized = query завершён` (`retry: false`).
- **Старт приложения**: `App.tsx` не рендерит роутер, пока `useAuth().isInitialized === false` — показывает `Loader`. Не «ломать» этот gate.
- **Известные TODO-планы (НЕ баги)**: в `src/app/App.tsx` закомментированы планы на SEO-метаданные (релиз 1.0.0), оффлайн-кэш через `query-persist-client`, Real-Time-синхронизацию через WebSocket/SSE. Не выдавать за ошибки и не реализовывать без задачи.
- **Кэш TanStack Query**: `gcTime`/`staleTime` = 5 минут, задано в `src/index.tsx`.
- `src/pages/*/index.ts` и т.п. — фасадные реэкспорты; импортировать из папки единицы по имени, а не из глубоких путей.

## Конвенции и паттерны

- **Мутации TanStack Query — оптимистичные**: optimistically обновляем кэш, в `onError` — полный откат предыдущих значений кэша (см. эталон: `src/features/DeleteTodo/api/delete-todo.ts`, `ToggleTodo`). Не забывать про `queryClient.setQueryData` для всех затронутых ключей.
- **Формы** — `react-hook-form` + `@hookform/resolvers` (zod-схема), рендер ошибок валидации. Пример: `src/features/CreateTodo`, `EditTodo`.
- **Даты**: утилиты `src/shared/lib/formatToDisplay.ts` / `formatToISO.ts` / `formatToValue.ts` / `sortTodosForClient.ts` — использовать их, а не изобретать свои конвертации.
- **Стили** — чистый CSS без препроцессоров. CSS-переменные — в `src/app/styles/variables/` (`global.css`, `light.theme.css`), глобальные правила — `src/app/styles/styles/default.css` (там же `color-scheme: dark` для нативных контролов). Классы компонентов — через `clsx`.
- **Ошибки**: `ErrorBoundary` в `src/app/providers/ErrorBoundary`, fallback-виджет `src/widgets/ErrorFallback`.
- **Коммиты/PR** — на русском языке, основная ветка `dev`.
- **Lint-правила-дисциплина**: `@typescript-eslint/no-unused-vars` — error (можно `_`-префикс), `no-console` — warn (кроме warn/error), `react-hooks` strict. `tsc` идёт в `build`, так что код должен быть типобезопасен.

## Стиль кода (Prettier)

4 пробела, без табов, `singleQuote`, `semi`, `printWidth: 100`, `trailingComma: es5`, `arrowParens: avoid`, `jsxSingleQuote: false`.

## Тесты (Cypress)

- Config: `cypress.config.ts` — e2e `baseUrl: http://localhost:3000`, spec'ы в `cypress/e2e/**/*.cy.{ts,tsx}`. Пока есть один спек: `cypress/e2e/full-workflow.cy.ts` + поддержка в `cypress/support/{commands,e2e}.ts`. Component-тесты сконфигурированы, но папки `cypress/component/` ещё нет — создать, когда появятся первые компонентные спеки.
- **Кастомные команды** (`cypress/support/commands.ts`): `loginViaUI`, `login`, `logout`, `createTodoViaUI`, `editTodoViaUI`, `deleteTodoViaUI`, `toggleTodoStatus`, `createLabelViaUI`, `deleteLabelViaUI`, `addLabelToTodo`, `resetDatabase`, `getByTestId`. Переиспользовать их в новых спеках.
- **UI опирается на `data-testid`** (`create-todo-button`, `todo-title-input`, `email-input` и т.д.) — не переименовывать/не убирать без правки тестов.
- **CI** (`.github/workflows/main.yml`): на push/PR в `dev`/`master` — `npm ci` → `npm run build` → `npm run eslint`; отдельный job `e2e-tests` поднимает `npm run start:dev`, ждёт `tcp:localhost:8000` и гоняет `npm run cypress:run` с env (apiUrl, test user). Node 24.
- Env-переменные (или `CYPRESS_apiUrl` / `CYPRESS_testUserEmail` / `CYPRESS_testUserPassword`):
  - `apiUrl: http://localhost:8000/api`
  - тестовый пользователь `test@example.com` / `123123123`
- Перед E2E поднять `npm run start:dev` (нужны и Vite, и json-server). Есть интеграционные тесты с реальными запросами к json-server — не мокать их без необходимости.

## Частые «грабли»

- Не обходить `$api` — заголовки авторизации/timezone проставляются только там.
- Не импортировать глубокие пути внутрь фич (`src/features/X/model/types/...`) — использовать фасад (`src/features/X`).
- `__IS_DEV__` / `__API__` — это `define` времени сборки, в рантайме из `import.meta.env` брать `VITE_*`.
- В `vite.config.ts` `server.host: true` — сервер слушает все интерфейсы, не только localhost.