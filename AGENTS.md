# AGENTS.md — Flowday Frontend

> Краткая главная спека проекта. Детали лежат в `.agent/` и читаются **по необходимости**, а не каждую сессию.
> Последняя сверка с кодом: **11.11.2026**. Основная ветка — `dev`.
> При изменении API, стека, архитектуры или команд обновлять и этот файл, и соответствующий файл в `.agent/`.

---

## 1. Что это

**Flowday** — SPA-ежедневник: публичный лендинг `/` + планировщик `/todos` за авторизацией.

Задача: название, описание, метки, интервал `startDate/endDate`, статус выполнения. Режимы: **«День»** (карточки + таймлайн) и **«Список»** (просроченные / сегодня / неделя / будущие / без даты / выполненные). Есть фильтры по статусу, метки, очистка выполненных. UI русский, тёмная тема, mobile-first.

**Реализованы только `day` и `list`.** `week` и `month` — будущие режимы: типы уже есть, UI нет. Профиль — заглушка. Светлая тема отключена. Бэкенд в репозитории — учебный `json-server`, не продакшен.

---

## 2. Стек

- **React 19** + **TypeScript 5.9** (strict, `noUnusedLocals/Parameters`), **Vite 7**.
- **react-router-dom 7**, **TanStack Query 5**, **axios** (единый `$api`).
- **react-hook-form 7** + **zod 4**.
- **date-fns 4** + **date-fns-tz 3**; `react-datepicker` установлен, но пока не подключён (оставлен под будущие датапикеры).
- CSS Modules + CSS-переменные, **clsx**, **react-toastify**.
- **Cypress 15** (E2E), **ESLint 8**, **Prettier 3**.
- Мок-API: **json-server 0.17** + `json-server/db.json`.
- CI: GitHub Actions (Node 24). Деплой: Vercel (SPA rewrite).

---

## 3. Команды

| Команда                                                         | Что делает                                                         |
| --------------------------------------------------------------- | ------------------------------------------------------------------ |
| `npm run start:dev`                                             | Vite (**3000**) + json-server (**8000**) одновременно              |
| `npm start`                                                     | только Vite, без API                                               |
| `npm run start:dev:server`                                      | только json-server                                                 |
| `npm run build`                                                 | `tsc && vite build`; типы обязаны проходить                        |
| `npm run preview`                                               | превью `dist`                                                      |
| `npm run eslint` / `eslint:fix`                                 | линт `**/*.{ts,tsx}`; `cypress/` и `json-server/` **игнорируются** |
| `npm run cypress:open` / `cypress:run` / `cypress:run:headless` | E2E; нужен запущенный `start:dev`                                  |

Особенности: `npm run build` локально открывает `stats.html` (`visualizer.open: !CI`), в CI браузер не открывается; алиас `@` → `/src`; Vite слушает все интерфейсы (`host: true`).

---

## 4. Архитектура

FSD, направление зависимостей: `app → pages → widgets → features → entities → shared`.

- `app/` — провайдеры, роутер, gate авторизации, глобальные стили.
- `pages/` — `MainPage`, `TodosPage` (lazy), `LegalPage` (lazy; `/privacy`, `/consent`), `ErrorPage` (lazy).
- `widgets/` — `Header`, `Foooter`, `TodoDayView`, `TodoListView`, `ErrorFallback`.
- `features/` — действия и формы: `ManageTodo`, `CreateTodo`, `EditTodo`, `ToggleTodo`, `DeleteTodo`, `RemoveCompletedTodos`, `FilterTodos`, `FilterTodosView`, `DateNavigator`, `CreateLabel`, `DeleteLabel`, `LoginByEmail`, `RegisterByEmail`, `GetStartedButton`.
- `entities/` — `Todos`, `Label`, `User` (типы, чтение, карточка, auth).
- `shared/` — `api`, `ui`, `lib`, `hooks`, `layouts`, `constants`, `assets`.

Единица = `index.ts` + `api/` + `model/` + `ui/`. Публичный API сущностей и фич расширен: `useTodos`, `TodoCard`, типы и `FetchTodoParams` — из `@/entities/Todos`; `Label` — из `@/entities/Label`; `TodoFormData`/`ManageTodoDto` — из `@/features/ManageTodo`. Остались глубокие импорты `shared/ui` (`Chip`, `Tabs` и др.) — не углублять без задачи.

---

## 5. Как текут данные

1. **Auth.** `GET /auth/me` при наличии `token`; `useAuth()` → `['user']`, `retry: false`. `App.tsx` не рендерит роутер, пока `isInitialized === false`. `/todos` закрыт `RequierAuth`.
2. **HTTP.** Только через `$api`. Он ставит `Authorization`, `x-timezone` и dev-`userId`.
3. **Чтение.** `useTodos({ status, view, currentDate })` → `GET /todos` → `{ counts, todos }`; ключ строится из `status/view/date`.
4. **Мутации.** Toggle/Delete/DeleteLabel/RemoveCompleted — оптимистичные со снапшотом и откатом. Create/Edit — патч кэша + `invalidateQueries`. Источник истины — сервер.
5. **Состояние страницы.** `status`, `view`, `currentDate` живут в `useState` на `TodosPage` и **не сохраняются в URL**.

Полная матрица мутаций и ключей — `.agent/architecture.md`, §8.

---

## 6. Инварианты, которые нельзя ломать

1. **Все запросы — через `$api`.** Прямой `axios`/`fetch` обойдёт токен и таймзону.
2. **Только режимы `day` и `list`.** `week`/`month` — будущие режимы; типы есть, UI нет. Не документировать как готовые.
3. **Таймзона.** Реальный бэкенд читает `x-timezone` и передаёт в сервис — там всё корректно. Локальный json-server читает `timezone` из query и по умолчанию считает по Москве; это отличие мока, а не баг приложения.
4. **`userId` в заголовке** отправляется только в DEV и нужен только json-server. Реальный бэкенд определяет пользователя по токену.
5. **`counts` — источник истины сервер.** Клиент может временно скорректировать их при оптимистичном патче, но после `invalidateQueries` сверяется с сервером; сервер считает до фильтра по `status`.
6. **Даты — через `shared/lib`.** `formatToDisplay` / `formatToValue` / `formatToBackendISO`. `00:00` означает «без времени».
7. **Ключи `TODO_KEYS` / `LABEL_KEYS` и инвалидации** не менять без ревизии всех мутаций.
8. **`App.tsx` gate `isInitialized`** и `RequierAuth` не обходить.
9. **`data-testid` и текст «ГРАФИК ДНЯ»** не переименовывать без правки Cypress.
10. **Мок:** задержка 800 мс специально; `db.json` мутируется — не коммитить случайные данные.
11. **Планы из `.agent/techdebt.md`, §15** не реализовывать без отдельной задачи.
12. **Не переформатировать файлы целиком** без задачи — в проекте уже смешаны 2 и 4 пробела.
13. **Задачи без времени — бэклог.** В `day` они всегда показываются только в сегодняшнем блоке «Без времени», независимо от даты; в `list` дата важна (вчерашняя — `overdue`). Это осознанное продуктовое решение, не «исправлять».
14. **Многодневный диапазон с временем.** Если `endTime > startTime` (`3–8 декабря, с 13:00 до 15:00`), это ежедневное окно: задача показывается каждый день диапазона в это время. Если `endTime <= startTime` (`23:00–02:00`), это непрерывный интервал через полночь: разрезать по дням, а не повторять каждый день.

---

## 7. Как агенту работать с деталями

**Не читать всё сразу и не исследовать проект заново.** Сначала работай по этому файлу. Если задача касается конкретной области — открой только нужный файл из таблицы ниже. Если ответа нет, тогда иди в код.

| Файл                                               | Что внутри                                                        | Когда читать                         |
| -------------------------------------------------- | ----------------------------------------------------------------- | ------------------------------------ |
| [`.agent/architecture.md`](.agent/architecture.md) | FSD-дерево, роутинг, auth, TanStack Query, ключи, матрица мутаций | меняешь роуты, auth, кэш или мутации |
| [`.agent/api.md`](.agent/api.md)                   | `Todo`/`Label`/`User`, DTO, эндпоинты, заголовки, мок             | трогаешь API или типы                |
| [`.agent/planner.md`](.agent/planner.md)           | режимы `day`/`list`, таймлайн, фильтры, даты, метки, формы        | меняешь планировщик или формы        |
| [`.agent/ui.md`](.agent/ui.md)                     | `shared/ui`, стили, токены, адаптив, доступность                  | добавляешь UI или стили              |
| [`.agent/testing.md`](.agent/testing.md)           | Cypress, команды, `data-testid`, CI                               | правишь тесты или тестовые атрибуты  |
| [`.agent/operations.md`](.agent/operations.md)     | env, Vercel, code style, процесс, чек-лист                        | настройка окружения или PR           |
| [`.agent/techdebt.md`](.agent/techdebt.md)         | P1/P2, дорожная карта, частые грабли                              | планируешь рефакторинг               |

Правила чтения:

1. Начинай с этого файла и таблицы выше.
2. Читай только те файлы `.agent/`, которые относятся к задаче.
3. Не перечитывай весь проект, если в `.agent/` уже есть актуальный ответ.
4. Если код и документация расходятся — **верифицируй по коду**, затем обнови этот файл или нужный `.agent/`-файл.
5. Не дублируй детали обратно в `AGENTS.md`: здесь только краткая карта и инварианты.

---

## 8. Частые грабли

- **Не забыть `$api`** — иначе не будет `Authorization` и `x-timezone`.
- **`__IS_DEV__` / `__API__`** — зарезервированные compile-time define, сейчас не читаются. Для окружения использовать `import.meta.env.VITE_*` и `import.meta.env.DEV/PROD`.
- **`localStorage['userID']`** — только DEV/мок, не завязывать прод-логику.
- **`/todos` защищён**, но возврат на исходный URL после логина не реализован (`state.from` не читается).
- **`status` не меняет `counts`** — счётчики приходят с сервера.
- **Очистка выполненных** работает корректно; TODO в коде — только про мгновенную оптимистичную синхронизацию дня и списка.
- **Создание/редактирование задачи** патчат только подходящий день (`getTodoDayBucket`) или категорию списка (`getTodoCategory`); редактирование дополнительно пересчитывает `counts` дня по `previousTodo`; `invalidateQueries` остаётся для сверки с сервером.
- **`useAuth.isInitialized`** — только `!isLoading`, не `!isFetching`; иначе фоновый refetch размонтирует роутер и покажет `Loader`.
- **`db.json`** меняется при запросах; после E2E проверять diff.
- **`npm run eslint`** не линтит `cypress/` и `json-server/`, но `tsc` в build их видит.
- **Vercel:** `VITE_API_URL` настроен; `VITE_SITE_URL` опционален — иначе canonical/OG/sitemap берут `VERCEL_PROJECT_PRODUCTION_URL`/`VERCEL_URL`; локальный fallback — `localhost:8000/api` и `localhost:3000`.

---

## 9. Перед PR

1. `npm run build` — типы и сборка проходят.
2. `npm run eslint` — без новых ошибок.
3. Проверен сценарий в `day` и `list`, на десктопе и ≤768px.
4. Проверены пустые состояния, загрузка и ошибка API.
5. Не сломаны `data-testid`; при необходимости обновлён `full-workflow.cy.ts`.
6. Новые запросы — через `$api`, ключи — через фабрики, мутации — с откатом/инвалидацией.
7. Обновлены `AGENTS.md` и нужный файл в `.agent/`, если изменились контракты.
