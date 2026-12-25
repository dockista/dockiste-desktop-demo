# Trading desk, the demo of dockista desktop

A desktop app with React 19, Tauri 2 and [dockista desktop](https://github.com/dockista/dockista-desktop). All data is
simulated. [README.md](README.md) says what it shows and how it is built.

## Commands

```bash
pnpm start       # the app, with the partner pages and live reload
pnpm typecheck
pnpm test        # the simulated market
pnpm web:build
```

## Rules

- It shows what dockista desktop can do, so it uses the public functions only. If something is missing, add
  it there and not here.
- What makes it a desktop app is marked with "desktop" in `src/shell/shell.ts`. Keep that short: people copy it.
- `partners/` are other companies' pages: no imports from `src/`, an origin each, talk over `window.dockista` only.
- Who may do what is decided at the end of `src/trading/desk.ts` by `from.app`. No web app may send an order.
- Dark by default and dense. Colors are variables in `theme.css`, light mode has to work too.
- Every window runs the same code. The market exists once, in the main window.
- Prices, orders and people are invented.
