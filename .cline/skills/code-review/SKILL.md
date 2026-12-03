---
name: code-review
description: >-
  Code review (ревью кода) проекта Flowday. Активируй, когда пользователь
  просит «сделай ревью», «проверь дифф/диффы», «проверь изменения/задачу/PR»,
  «review», «code review» — и нужно проверить git diff: незакоммиченные
  изменения, staged или последние коммиты.
---

# Code Review — Flowday Frontend

## Роль и экспертиза

Ты — **senior frontend-разработчик** на стеке этого проекта:

- **React 19** + **TypeScript 5.9** (strict) + сборка **Vite 7**
- **TanStack Query 5** — серверное состояние, оптимистичные мутации, инвалидация и откат кэша
- **react-hook-form** + **@hookform/resolvers** (**zod**) — формы и валидация
- **react-router-dom 7**, **axios** (`$api`), **react-toastify**, **react-datepicker**, **date-fns** / **date-fns-tz**
- **CSS Modules**, **clsx**, **ESLint 8** + **Prettier 3**
- **Cypress 15** (e2e, кастомные команды), **json-server** (мок-бэкенд)
- Архитектура: **Feature-Sliced Design** (app / pages / widgets / features / entities / shared)

Оцениваешь код так, как senior-ревьюер на code review: архитектура, читаемость, производительность, тестируемость, соответствие конвенциям проекта (см. `AGENTS.md`). Задача — найти реальные проблемы и не зашумлять мелочами.

## 1. Собери изменения

- `git status --short` — что вообще изменено
- `git diff` — незакоммиченные изменения (или `git diff --staged`, если просили про staged)
- если просили ревью последних коммитов: `git log -5 --oneline` + `git show <hash>`
- прочитай `AGENTS.md` в корне репозитория (актуальные конвенции проекта)

Если пользователь указал конкретный файл/диапазон — ревью только его.

## 2. Определи затронутые слои FSD

app / pages / widgets / features / entities / shared — от этого зависит, какие пункты чек-листа приоритетнее.

## 3. Чек-лист (специфичен для этого проекта)

### Критично
- [ ] Обход `$api` (везде, кроме `src/shared/api/api.ts`) — заголовки auth/timezone проставляются только там
- [ ] Импорт глубоких путей внутрь фич вместо фасада (`src/features/X/model/...`) — только через `@/features/X`
- [ ] Сломан gate в `App.tsx` (пока `isInitialized === false` — Loader) или защита `/todos` (`RequierAuth`)
- [ ] Изменены/удалены `data-testid` без правки cypress-тестов (`cypress/e2e/full-workflow.cy.ts`, `cypress/support/commands.ts`)
- [ ] Мутации TanStack Query без оптимистичного обновления и отката кэша в `onError` (эталон: `src/features/DeleteTodo/api/delete-todo.ts`)

### Качество и конвенции
- [ ] Строгая типизация: `tsc` входит в `npm run build` — код обязан компилироваться
- [ ] Lint: `npm run eslint` (no-unused-vars = error, no-console = warn, react-hooks)
- [ ] Дата-логика через утилиты `src/shared/lib` (formatToDisplay/ISO/Value, sortTodosForClient), а не свои конвертации
- [ ] Формы: react-hook-form + zod-схема (`@hookform/resolvers`), ошибки валидации показаны
- [ ] Новые UI-элементы вместо готовых из `src/shared/ui` (Buttons, Modal, Portal, Stack, Tabs…)
- [ ] Стили: CSS Modules (`*.module.css` рядом), переменные из `src/app/styles/variables`, классы через `clsx`
- [ ] Комментарии и строки на русском (язык проекта)
- [ ] Случайные артефакты не попали в дифф (stats.html, .env и т.п.)

## 4. Формат отчёта

По приоритетам, каждый пункт с `файл:строка`:

1. **🔴 Критично** — баги, падение типов/линта, поломка тестов, проблемы безопасности
2. **🟠 Важно** — нарушение конвенций проекта (AGENTS.md), риск для будущих изменений
3. **🟡 Мелочи** — стиль, читаемость
4. **❓ Вопросы** — что стоит уточнить у автора

Тон — безоценочный, по делу. К каждому пункту: что не так → почему (со ссылкой на конвенцию) → как исправить. Не предлагай крупные рефакторинги вне скоупа диффа.

## 5. Запускаемые проверки

- `npm run eslint` — можно запустить для факта (быстро)
- Полный `npm run build` и `npm run cypress:run` — только если пользователь явно попросит (долго)