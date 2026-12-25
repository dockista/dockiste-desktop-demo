# dockista desktop demo: a trading desk

A desktop app built with [dockista desktop](https://github.com/dockista/dockista-desktop),
[Tauri](https://tauri.app) and React. All prices, orders and people are simulated.

![The Trade workspace: watchlist, candles, orders, positions, order book, ticket, research, risk and chat](docs/trade.webp)

Thirteen panels are part of the app. Research, Risk, Chat and Calendar are not: they are web apps on
origins of their own, as if from other departments, without an iframe. They follow the desk, and it listens
to them.

![The Macro workspace: market map, FX rates, correlation, volatility, signals, calendar and chat](docs/macro.webp)

## Run it

You need Windows 10 or 11, [Rust](https://rustup.rs) 1.96 or newer, Node 22.18 or newer and pnpm 10.

```bash
pnpm install
pnpm start    # the first start takes some minutes
```

While dockista-desktop is private, cargo needs your git login for it. If it cannot fetch the repository,
set `CARGO_NET_GIT_FETCH_WITH_CLI=true`.

## What to try

- Open **Everything**: fourteen panes at once, all live.
- Select a symbol. The whole desk follows, and so does Research.
- Press **To ticket** at an idea in Research. It fills the ticket, and you decide whether to send it. After
  the fill, the limits in Risk move.
- Press a symbol in Chat or Calendar. The desk switches to it.
- Drag a tab out of the window, also one of a web app, and spread the panels over your screens. Drag it into
  another window, or back. The page of a web app is not loaded again.
- Close the app and start it again: every window is where it was.
- Open the menu behind a + over a web app. The web app makes room for it.
- Add **ECB** from that menu: a real website as a panel.
- Drag tabs, float them with Shift, undo, search with Ctrl+K, light mode: all of that is dockista.

## How it is built

```
src/trading/desk.ts   panels, web apps, layouts, and the messages to and from the web apps
src/trading/          the simulated market (tested) and one file per panel
src/shell/            windows, workspaces, theme, undo and toolbar
src-tauri/            the Tauri app: about ten lines of Rust, and the list of web apps in tauri.conf.json
partners/             the web apps: ordinary pages, one origin each
```

The market, the panels and the shell come from the React demo of dockista for the web. What makes it a
desktop app is little, and marked with "desktop" in `src/shell/shell.ts`: one call of `createWorkspace`,
which shows the web apps and looks after the windows.

**Who may do what:** the core of dockista desktop says which web app sent a message, and a page cannot
pretend to be another one. So Chat may switch the symbol, and only Research may fill the ticket. No web app
can send an order. See the end of `src/trading/desk.ts`.

## Use the latest dockista desktop

Until it is on npm, `vendor/` has a packed copy of `@dockista/desktop`. To renew it from a checkout next to this
repository:

```bash
node scripts/update-dockista.mjs
pnpm install
```

To work on dockista-desktop at the same time, point cargo at your checkout with a file
`.cargo/config.toml`, which git ignores:

```toml
[patch."https://github.com/dockista/dockista-desktop.git"]
tauri-plugin-dockista = { path = "../../dockista-desktop/crates/tauri-plugin-dockista" }
```

## License

[MIT](LICENSE), © Andreas Köhn
