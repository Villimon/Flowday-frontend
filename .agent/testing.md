# Flowday — тесты и CI

> Cypress, кастомные команды, data-testid и GitHub Actions.
> Общие правила, команды и карта проекта — [../AGENTS.md](../AGENTS.md).

## 11. Тесты (Cypress)

### 11.1. Конфигурация

- `cypress.config.ts`: `baseUrl: http://localhost:3000`, спеки `cypress/e2e/**/*.cy.{ts,tsx}`, viewport 1280×720, таймауты 10/10/30 с, `video: false`, `screenshotOnRunFailure: true`.
- Env: `apiUrl` (`http://localhost:8000/api`), `testUserEmail` (`test@example.com`), `testUserPassword` (`123123123`), переопределяются через `CYPRESS_*`.
- Component-тесты **сконфигурированы, но не работают**: указан `cypress/support/component.ts` и папка `cypress/component/`, которых нет. Перед первым компонентным тестом создать оба.
- E2E ходит в **реальный json-server**, не мокать без причины.

### 11.2. Спеки и команды

Один сквозной спек: `cypress/e2e/full-workflow.cy.ts` — лендинг, логин/логаут, создание/редактирование/toggle/удаление задач, метки, режимы `day`/`list`, API-проверки. Тест 3 ожидает текст **«ГРАФИК ДНЯ»** — не переименовывать без правки спека.

Кастомные команды (`cypress/support/commands.ts`):

`resetDatabase`, `login`, `loginViaUI`, `loginViaUIWhithRedirectToTodos` (опечатка в имени зафиксирована в типах), `logout`, `createTodoViaUI`, `editTodoViaUI`, `deleteTodoViaUI`, `toggleTodoStatus`, `createLabelViaUI`, `deleteLabelViaUI`, `addLabelToTodo`, `getByTestId`.

- `login()` логинит через API и сразу открывает `/todos`.
- `resetDatabase()` вызывает `POST /test/reset` с заголовком `userID` и чистит задачи/метки тестового пользователя.
- `cypress-real-events` нужен для `realHover()` — карточки показывают действия по hover.

### 11.3. `data-testid`

Статические: `create-todo-button`, `todo-title-input`, `todo-description-input`, `todo-date-picker-start-input`, `todo-date-picker-end-input`, `submit-todo-button`, `todo-card`, `todo-icon`, `edit-todo-button`, `delete-todo-button`, `create-label-button`, `label-name-input`, `submit-label-button`, `email-input`, `password-input`, `submit-login-button`, `submit-register-button`, `login-button-redirect`, `menu`, `logout-button`.

Динамические: `label-option-${label.name}`, `remove-button-${label.name}` (в `Chip`; `label` — имя метки).

В `LoginByEmail` атрибут написан как `data-testId` (заглавная `I`) — в HTML имена атрибутов регистронезависимы, Cypress находит, но для нового кода использовать строго `data-testid`.

### 11.4. CI

`.github/workflows/main.yml`, Node 24, триггеры push/PR в `dev`/`master`:

1. `pipeline`: `npm ci` → `npm run build` → `npm run eslint`.
2. `e2e-tests` (после `pipeline`): `npm ci` → `npm run start:dev` в фоне → `wait-on tcp:localhost:8000` → `npm run cypress:run` с env.

`eslint` **не проверяет** `cypress/` и `json-server/` (ignorePatterns), но `tsc` в `build` их захватывает.

---
