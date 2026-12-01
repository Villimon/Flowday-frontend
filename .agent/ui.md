# Flowday — UI и дизайн-система

> shared/ui, стили, токены, адаптив и доступность.
> Общие правила, команды и карта проекта — [../AGENTS.md](../AGENTS.md).

## 10. UI и дизайн-система

### 10.1. `shared/ui`

Баррель `src/shared/ui/index.ts` экспортирует: `Button`, `Card`, `DateTimePicker`, `HStack`, `Input`, `Modal`, `Text`, `VStack`.

Остальные компоненты подключаются глубокими путями: `Chip`, `Icon`, `Loader`, `Menu`, `Overlay`, `Portal`, `Tabs`, `Textarea`, `Flex`.

Ключевые пропсы:

- **Button**: `variant` (`filled | outline | ghost | clear | glass`), `color` (`primary | success | error | warning | neutral`), `size` (`xs…xl`), `radius`, `loading`, `disabled`, `fullWidth`, `square`, `iconOnly`, `icon`, `iconPosition`, `iconColor`, `as` (полиморфизм: `Link`, `a`, `button`), ARIA-пропсы. `type` по умолчанию `button`.
- **Text**: `title`/`text`/`children`, `variant` (`primary | secondary | tertiary | success | error | warning | accent`), `size` (`xs…7xl`), `weight`, `align`, `as`, `headerTag`, `truncate`, `nowrap`, ARIA.
- **Card**: `variant` (`elevated | outline | filled | ghost`), `padding` (`0…24`), `radius` (`none…full`), `fullWidth`, `fullHeight`, `maxWidth`, `horizontalPadding`, `verticalPadding`.
- **Modal**: `isOpen`, `onClose`, `size` (`xs…full`), `variant` (`default | danger | success | warning`), `disableClose`, `closeOnOverlayClick`, `showCloseButton`, `title`, `description`, `role`. Рендерится через `Portal` + `Overlay`, закрывается по `Escape` и клику по оверлею, блокирует скролл `body`.
- **Tabs**: `tabs: { value, content, Icon?, count?, disabled? }[]`, `value`, `onTabClick`, `size`, `iconOnlyOnMobile`, `direction`, `fullWidth`, ARIA `tablist`.
- **Input / Textarea / DateTimePicker**: `label`, `error`, `isInvalid`, `isOptional`, `description`, `size`, `variant`, `radius`, `isLoading`, `disabled`, `fullWidth`, ARIA.
- **Stack**: `HStack`/`VStack`/`Flex` с `gap`, `align`, `justify`, `wrap`, `fullWidth`, `as`.

**Правило:** новые элементы интерфейса собирать из `shared/ui`, а не писать одноразовые кнопки/модалки/инпуты.

### 10.2. Стили

- CSS Modules: `<name>.module.css` рядом с компонентом, классы через `styles.foo`, склейка — `clsx`.
- Никаких препроцессоров.
- Токены — `src/app/styles/variables/global.css` (палитра, spacing, типографика, радиусы, тени, z-index, transitions, контейнеры, высоты кнопок).
- Тёмная тема — `src/app/styles/styles/default.css` (`:root` + базовые стили + `color-scheme: dark`). Светлая — `variables/light.theme.css`, импорт закомментирован.
- `container` — `max-width: 1400px`, паддинги 15px.
- Шрифты `Plus Jakarta Sans` / `Outfit` указаны в переменных, но **не загружаются** (нет `@import`/`<link>`), фактически работает системный fallback.
- Иконки — SVG через `vite-plugin-svgr`: `import Icon from '@/shared/assets/x.svg'`, затем `<Icon />` или `<Icon Svg={Icon} />`.
- Адаптив: брейкпоинты **400 / 480 / 768 / 1024 / 1100px** через `useMedia` и CSS-медиа. Мобильные — приоритет.
- Мобильный `font-size: 16px !important` для полей ввода (защита от зума iOS) — `global.css`.

### 10.3. Доступность

- У компонентов есть ARIA-пропсы (`aria-label`, `aria-describedby`, `aria-invalid`, `role`, `aria-live`), модалки — `role="dialog"`, табы — `role="tablist"`.
- Многие интерактивные иконки (`edit`, `delete`, `toggle`) имеют `aria-label`.
- E2E опирается на `data-testid`, а не на текст/классы — сохранять тестовые атрибуты.

---
