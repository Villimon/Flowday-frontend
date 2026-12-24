# Flowday — архитектура, роутинг и данные

> FSD-слои, маршруты, авторизация, TanStack Query и матрица мутаций.
> Общие правила, команды и карта проекта — [../AGENTS.md](../AGENTS.md).

## 3. Архитектура: Feature-Sliced Design

`src/` построен по FSD. Направление зависимостей: `app → pages → widgets → features → entities → shared`. Кросс-импорты между фичами существуют (`CreateTodo`/`EditTodo` → `ManageTodo`, `ManageTodo` → `CreateLabel`/`DeleteLabel`) и считаются допустимыми только через публичный `index.ts` слайса.

### 3.1. Реальное дерево

```
/
├─ src/
│  ├─ index.tsx                 # createRoot → BrowserRouter → QueryClientProvider → App (+ devtools в DEV)
│  ├─ app/
│  │  ├─ App.tsx                # gate по useAuth().isInitialized, MainLayout, ToastContainer
│  │  ├─ providers/
│  │  │  ├─ ErrorBoundary/      # классовый ErrorBoundary → ErrorFallback
│  │  │  └─ router/
│  │  │     ├─ config/route-config.tsx
│  │  │     └─ ui/{app-router,requier-auth}.tsx
│  │  ├─ styles/                # index.css, reset.css, styles/default.css, variables/{global,light.theme}.css
│  │  └─ types/global.d.ts      # __IS_DEV__, __API__, __APP_VERSION__
│  ├─ pages/
│  │  ├─ MainPage/              # лендинг: LandingInfo, FeaturesSection, TodoShowcase, Footer
│  │  ├─ TodosPage/             # рабочая страница, lazy (*.async.tsx)
│  │  ├─ LegalPage/             # /privacy и /consent: политика и согласие на обработку ПД, lazy (*.async.tsx)
│  │  └─ ErrorPage/             # 404, lazy
│  ├─ widgets/
│  │  ├─ Header/                # логотип, «Планировщик», меню пользователя / login+register
│  │  ├─ Foooter/               # футер лендинга + changelog-модалка (папка исторически с опечаткой)
│  │  ├─ TodoDayView/           # режим «День»: карточки + таймлайн
│  │  ├─ TodoListView/          # режим «Список»: группы задач
│  │  └─ ErrorFallback/         # UI ошибки/404
│  ├─ features/
│  │  ├─ ManageTodo/            # общая форма задачи (не самостоятельный экран)
│  │  ├─ CreateTodo/ EditTodo/ ToggleTodo/ DeleteTodo/ RemoveCompletedTodos/
│  │  ├─ FilterTodos/ FilterTodosView/ DateNavigator/
│  │  ├─ CreateLabel/ DeleteLabel/
│  │  └─ LoginByEmail/ RegisterByEmail/ GetStartedButton/
│  ├─ entities/
│  │  ├─ Todos/                 # типы, useTodos, getTodoCategory, getTodoDisplayDateTime, TodoCard
│  │  ├─ Label/                 # типы, useLabels, LabelList
│  │  └─ User/                  # fetchMe, useAuth
│  └─ shared/
│     ├─ api/                   # $api (axios) + keys-factories/
│     ├─ assets/                # svg-иконки (импорт как React-компонент)
│     ├─ constants/             # localstorage.ts, router.ts
│     ├─ hooks/                 # useDevice (useMedia), useModal
│     ├─ layouts/               # main-layout
│     ├─ lib/                   # formatToDisplay / formatToISO / formatToValue / sortTodosForClient
│     ├─ types/                 # api.types.ts (BaseError, ValidationError, ApiError)
│     └─ ui/                    # Buttons, Card, Chip, DateTimePicker, Icon, Input, Loader,
│                               # Menu, Modal, Overlay, Portal, Stack, Tabs, Text, Textarea
├─ cypress/                     # e2e/, support/; screenshots/ — артефакты
├─ json-server/                 # db.json, index.js, routes/todos/, lib/enrich*WithLabels.js
├─ public/                      # favicon, site.webmanifest, PNG для PWA
├─ .github/workflows/main.yml   # CI: build + eslint + e2e
├─ package.json  vite.config.ts  tsconfig.json  index.html  vercel.json
└─ AGENTS.md
```

**Виджетов `TodoWeekView` и `TodoMonthView` нет.** Не добавлять их в документацию/импорты, пока не реализованы.

### 3.2. Паттерн «единицы» (фича / сущность / виджет)

```
<Unit>/
├─ index.ts          # публичный фасад (реэкспорты)
├─ api/              # запросы и мутации TanStack Query: fetch-*.ts / create-*.ts + use-*.ts
├─ model/
│  ├─ types/         # доменные типы и DTO
│  ├─ lib/           # чистые функции
│  ├─ helpers/
│  └─ schema/        # zod-схемы форм
└─ ui/               # компоненты + <name>.module.css рядом
```

`api/` может отсутствовать, если фича не ходит на сервер (`FilterTodos`, `FilterTodosView`, `DateNavigator`, `GetStartedButton`).

**Публичный API сущностей и фич расширен.** Внешний код ходит через фасады:

- `useTodos`, `TodoCard`, `getTodoCategory`, `sortTodosForClient`, типы и `FetchTodoParams` — из `@/entities/Todos`;
- `Label`, `LabelResponseDto` — из `@/entities/Label`;
- `TodoFormData`, `ManageTodoDto`, `ManageTodoResponseDto` — из `@/features/ManageTodo`.

Внутри слайса `ui` может импортировать свой `api` напрямую — это нормально. Остались глубокие импорты `shared/ui` (`Chip`, `Loader`, `Menu`, `Tabs`, `Textarea` и др.), потому что баррель неполный; это P2, не блокер. Новый код по возможности импортировать из фасада.

### 3.3. Слои и ответственность

- **app** — сборка приложения, провайдеры, роутер, глобальные стили. Здесь нет бизнес-логики.
- **pages** — композиция виджетов и фич для конкретного роута; состояние страницы (`TodosPage`) живёт здесь.
- **widgets** — крупные самостоятельные блоки интерфейса.
- **features** — действия пользователя (создать/удалить/переключить/отфильтровать) и формы.
- **entities** — доменные типы, запросы на чтение, карточка задачи, метки, пользователь.
- **shared** — инфраструктура без знания о домене.

---

## 4. Роутинг, авторизация, guard

### 4.1. Маршруты

| Путь     | Компонент                      | Доступ                |
| -------- | ------------------------------ | --------------------- |
| `/`      | `MainPage` (лендинг)           | публичный             |
| `/todos` | `TodosPage` (`authOnly: true`) | только авторизованные |
| `*`      | `ErrorPage`                    | публичный             |

- Конфиг: `src/app/providers/router/config/route-config.tsx`, enum `AppRoutes` — `src/shared/constants/router.ts`.
- `AppRoutes` — внутренние ключи (`main`, `todos`, `not_found`), а не URL. URL строятся через `getRouteMain()` / `getRouteTodos()`.
- `TodosPage` и `ErrorPage` ленивые (`*.async.tsx` + `Suspense` c ключом `location.key`), `MainPage` — нет.
- `AppRouter` рендерит `<Routes>` из `routeConfig`, оборачивая `authOnly` в `RequierAuth`.

### 4.2. Поток авторизации

```
GET /auth/me (только если в localStorage есть token)
   ├─ 200 → User → isAuth = true
   ├─ нет token → fetchMe возвращает null → isAuth = false
   └─ 403/ошибка → query error → isAuth = false
```

- `useAuth()` (`entities/User/api/use-auth.ts`): queryKey `['user']`, `staleTime` 5 мин, `retry: false`.
  `isInitialized = !isLoading` — фоновый refetch не должен размонтировать роутер.
- **`App.tsx` не рендерит роутер, пока `isInitialized === false`** — показывает `Loader`. Этот gate не ломать.
- `RequierAuth` при `!isAuth` делает `<Navigate to="/" state={{ from: location }} replace />`. Возврат на исходный маршрут после логина **не реализован**, `state.from` нигде не читается.
- Логин (`LoginByEmail`) и регистрация (`RegisterByEmail`) — модалки в `Header`. После успеха:
    - токен → `localStorage['token']`;
    - в DEV также `localStorage['userID']`;
    - `queryClient.setQueryData(['user'], user)`.
- «Начать бесплатно» (`GetStartedButton`) при неавторизованном открывает модалку логина с `isRedirect` и после успеха ведёт на `/todos`. Обычный логин в хедере редиректа не делает.
- Логаут: удаляет `token`, ставит `['user'] = null`, вызывает `queryClient.removeQueries()` и `queryClient.clear()`. **`userID` не удаляется** (мелкий техдолг).
- `401/403` централизованно не обрабатываются: протухший токен остаётся в `localStorage`, пользователь видит экран логина после редиректа; следующая авторизация перезапишет токен.

---

## 8. Данные, кэш и оптимистичные обновления

### 8.1. QueryClient

```ts
new QueryClient({
    defaultOptions: {
        queries: { gcTime: 5 * 60_000, staleTime: 5 * 60_000 },
    },
});
```

- `useTodos` дополнительно: `retryOnMount: false`, `refetchOnWindowFocus: false`, `enabled` только когда для `day` есть дата.
- `useLabels` — те же `retryOnMount/refetchOnWindowFocus: false`.
- `useAuth` — `staleTime` 5 мин, `retry: false`.
- Глобального `onError`/`retry` для мутаций нет; ошибки показываются тостами и/или текстом в форме.

### 8.2. Ключи

```ts
TODO_KEYS.all; // ['todos']
TODO_KEYS.lists; // ['todos', 'list']
TODO_KEYS.list(f); // ['todos', 'list', ...f]
TODO_KEYS.details; // ['todos', 'detail']
TODO_KEYS.detail(id);

LABEL_KEYS.all; // ['labels']
LABEL_KEYS.lists; // ['labels', 'list']
// авторизация: ['user']
```

`useTodos` формирует ключ как `[...TODO_KEYS.list([status, view, date?]), queryParams]`, то есть статус/вид/дата попадают в ключ дважды (строкой и объектом). Это историческая избыточность, менять ключи без необходимости нельзя — сломаются инвалидации.

Фабрики лежат в `create-todo-factories.ts` / `create-label-factories.ts`; названия не соответствуют содержимому — исторически так.

### 8.3. Матрица мутаций

| Мутация                   | Оптимистично? | Что делает в кэше                                                                                                                                       | Откат               |
| ------------------------- | ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------- |
| `useToggleTodo`           | да            | отменяет запросы, снимает снапшот всех `TODO_KEYS.lists()`, меняет `completed` и `counts`, переносит задачу между группами/оставляет в дневных массивах | снапшот в `onError` |
| `useDeleteTodo`           | да            | удаляет из всех списков, корректирует `all` и `active/completed`                                                                                        | снапшот             |
| `useDeleteLabel`          | да            | удаляет метку из `labels` и из всех задач; откат обоих кэшей                                                                                            | снапшот             |
| `useCreateTodo`           | нет           | в `onSuccess` патчит только релевантный день/список: `getTodoDayBucket` / `getTodoCategory`; `counts` — только в дневном кэше, куда задача попала; затем `invalidateQueries` | серверный refetch   |
| `useEditTodo`             | нет           | в `onSuccess` убирает задачу из старых групп/дней и добавляет в новый bucket (`getTodoDayBucket` / `getTodoCategory`); `counts` дня меняет на разницу `previousTodo → updatedTodo` | серверный refetch   |
| `useRemoveCompletedTodos` | да            | отменяет запросы и снимает снапшот всех `TODO_KEYS.lists()`, собирает удаляемые completed из целевого кэша, удаляет их из всех day/list/status-кэшей и корректирует `all/completed` по каждому дню и списку | снапшот всех кэшей |
| `useCreateLabel`          | нет           | в `onSuccess` добавляет метку в кэш и инвалидирует `LABEL_KEYS.lists()`                                                                                 | —                   |
| login / register          | нет           | `setQueryData(['user'], user)`                                                                                                                          | —                   |

Нюансы:

- `useToggleTodo` в `onSettled` инвалидирует списки только если нет других параллельных toggle-мутаций (`queryClient.isMutating({ mutationKey }) <= 1`).
- `useCreateTodo` обновляет каждый кэш по его ключу: для `day` проверяет попадание в конкретный день через `getTodoDayBucket` (учитывает `00:00` как «без времени» и диапазон `startDate`/`endDate`), для `list` — категорию через `getTodoCategory`. Массив не трогается на вкладке «Выполненные», потому что новая задача активна; `counts` списка общие, поэтому `all/active` увеличиваются во всех list-кэшах. После этого всё равно вызывается `invalidateQueries` для сверки с сервером.
- `useEditTodo` получает `previousTodo` из DTO, поэтому считает старый и новый день для каждого дневного кэша и корректирует `counts` на разницу. В список задача добавляется только если `status` включает её `completed`-состояние; `counts` списка не меняются, потому что `PUT` не меняет `completed`.
- `useRemoveCompletedTodos`: `onMutate` собирает completed-задачи из целевого кэша и патчит **все** `TODO_KEYS.lists()`: в list-кэшах уменьшает `all/completed` на общее число удалённых, в day-кэшах — на число удалённых, попадающих в этот день через `getTodoDayBucket`; затем `onSuccess` инвалидирует все списки для сверки с сервером. Для `day` сервер удаляет completed, чей интервал пересекает выбранный день.
- Все мутации чтения/записи идут через `$api`; `queryClient.setQueryData` для затронутых ключей обязателен.

---
�е списки для сверки с сервером. Для `day` сервер удаляет completed, чей интервал пересекает выбранный день.
- Все мутации чтения/записи идут через `$api`; `queryClient.setQueryData` для затронутых ключей обязателен.

---
