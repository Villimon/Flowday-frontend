# Flowday — окружение, деплой и конвенции

> Переменные, Vercel, code style, процесс и чек-лист.
> Общие правила, команды и карта проекта — [../AGENTS.md](../AGENTS.md).

## 12. Окружение, деплой, конфигурация

- **`VITE_API_URL`** — единственная рабочая переменная API. Читается Vite на этапе сборки. На Vercel переменная настроена; fallback на `http://localhost:8000/api` нужен только для локального запуска. При добавлении нового окружения переменную не забыть.
- **`VITE_SITE_URL`** — публичный URL фронтенда для `canonical`, Open Graph, `robots.txt` и `sitemap.xml`. Порядок: `VITE_SITE_URL` → `VERCEL_PROJECT_PRODUCTION_URL` → `VERCEL_URL` → `http://localhost:3000`. Указывать без завершающего `/`. В локальной и тестовой среде можно не задавать: на Vercel URL подхватится автоматически.
- `__IS_DEV__` (`true`), `__API__` (`http://localhost:8000`), `__APP_VERSION__` (из `package.json`) объявлены в `vite.config.ts` и `global.d.ts`. Реально используется только `__APP_VERSION__` (чип версии в футере). `__IS_DEV__` и `__API__` зарезервированы под будущие окружения/тесты и сейчас не читаются — это не баг, но и не рабочая конфигурация. Для рантайм-проверок брать `import.meta.env.DEV/PROD`. `react-datepicker` также оставлен под будущую замену датапикеров.
- `localStorage`: `token` (`TOKEN_LOCAL_STORAGE_KEY`), `userID` (`USER_ID_STORAGE_KEY`, только DEV).
- Vercel: `vercel.json` содержит SPA-rewrite `/(.*) → /` и заголовок `X-Robots-Tag: noindex, nofollow` для `/todos`. Явных `buildCommand`/`outputDirectory` нет — используются дефолты Vite (`npm run build`, `dist`).
- `index.html`: `lang="ru"`, title, description, canonical, robots, Open Graph, JSON-LD (`WebApplication`), favicon и `site.webmanifest`. Twitter/X-метаданные не настраиваются. `robots.txt` и `sitemap.xml` генерируются `vite/seo-plugin.ts` при сборке; в dev их отдаёт middleware. OG-картинка — `public/og-image.png` (1200×630).
- PWA-манифест и иконки есть, но service worker не подключён. Блок `screenshots` удалён, потому что файлов скриншотов в `public/` нет.
- Бандл: один `vendor`-чанк; при росте приложения имеет смысл разнести тяжёлые зависимости, но это отдельная задача.

---

## 13. Конвенции и правила

### 13.1. Код

- TypeScript strict; `npm run build` должен проходить без ошибок. `noUnusedLocals`/`noUnusedParameters` включены (неиспользуемые параметры — с префиксом `_`).
- Компоненты — функциональные, `memo` для часто переиспользуемых, `displayName` задаётся.
- Именование файлов — `kebab-case` (`todo-card.tsx`, `create-todo.ts`), папок-слайсов — `PascalCase`, компоненты в коде — `PascalCase`.
- Импорты через `@/...`; внутри слайса допустимы относительные.
- Не импортировать внутренности чужого слайса глубже его `index.ts` (в существующем коде есть исключения, см. `architecture.md`, §3.2).
- `useMemo`/`useCallback` — по необходимости, не для каждого значения; мемоизация пропсов в `TodoCard`/`TodoList` важна для списков.
- Никаких `any` без причины (`no-explicit-any` — warn); не оставлять `console.log` (`no-console` — warn, разрешены `warn`/`error`).
- `react-hooks` strict: не нарушать правила хуков и зависимости.

### 13.2. Стиль (Prettier)

4 пробела, без табов, `singleQuote: true`, `semi: true`, `printWidth: 100`, `trailingComma: 'es5'`, `arrowParens: 'avoid'`, `bracketSpacing: true`, `bracketSameLine: false`, `jsxSingleQuote: false`.

Исторически часть файлов отформатирована иначе (2 пробела, например `constants/router.ts`, `useDevice.ts`). Не переформатировать целые файлы без задачи — это создаёт шум в диффе.

### 13.3. Процесс

- Язык интерфейса, коммитов и PR — русский.
- Основная ветка — `dev`; PR/CI идут в `dev`/`master`.
- Новые фичи/фиксы сопровождать обновлением этого файла, если меняются стек, API, архитектура, команды или контракты.
- Не переименовывать/удалять `data-testid` без правки Cypress.
- Не обходить `$api`.
- Не менять ключи TanStack Query и логику инвалидации без проверки всех мутаций.
- Не реализовывать пункты из `techdebt.md`, §15 без явной задачи: это осознанные планы, а не забытые баги.
- Не «чинить» искусственную задержку 800 мс в json-server.
- Не коммитить случайные изменения `json-server/db.json` после локальных прогонов.

### 13.4. Чек-лист перед PR

1. `npm run build` — типы и сборка проходят.
2. `npm run eslint` — без новых ошибок.
3. Затронутый пользовательский сценарий проверен в `day` и `list`, на десктопе и ≤768px.
4. Проверены пустые состояния, загрузка, ошибка API.
5. Не сломаны `data-testid`; при необходимости обновлён `full-workflow.cy.ts`.
6. Новые запросы — через `$api`, ключи — через фабрики, мутации — с корректным откатом/инвалидацией.
7. Даты — через `shared/lib`, без самодельных конвертаций.
8. Обновлён `AGENTS.md`, если изменились контракты/команды/архитектура.

---
