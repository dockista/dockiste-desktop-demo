// The desk: its panels, web apps and layouts, the market, and the messages to and from the web apps.
import { useSyncExternalStore } from 'react'
import type { LayoutConfig, PanelNodeConfig, StackNodeConfig } from '@dockista/core'
import { appPanel, bus } from '@dockista/desktop'
import { createShell } from '../shell/shell'
import type { PanelInfo } from '../shell/shell'
import { createMarket } from './market'

export const PANELS = {
  watchlist: { title: 'Watchlist', icon: 'list' },
  chart: { title: 'Chart', icon: 'chart' },
  book: { title: 'Order book', icon: 'book' },
  trades: { title: 'Trades', icon: 'tape' },
  ticket: { title: 'Ticket', icon: 'ticket' },
  orders: { title: 'Orders', icon: 'check' },
  positions: { title: 'Positions', icon: 'wallet' },
  map: { title: 'Market map', icon: 'layers' },
  rates: { title: 'FX rates', icon: 'line' },
  correlation: { title: 'Correlation', icon: 'grid' },
  surface: { title: 'Volatility', icon: 'surface' },
  news: { title: 'News', icon: 'news' },
  signals: { title: 'Signals', icon: 'signal' },
} satisfies Record<string, PanelInfo>
export type PanelType = keyof typeof PANELS

/** Web apps from src-tauri/tauri.conf.json, with a title and an icon for menus and tabs. */
const WEB_APPS = {
  research: { title: 'Research', icon: 'search' },
  risk: { title: 'Risk', icon: 'shield' },
  chat: { title: 'Chat', icon: 'users' },
  calendar: { title: 'Calendar', icon: 'clock' },
  // A real website, not made for any of this. In the menu behind the +.
  ecb: { title: 'ECB', icon: 'book' },
} satisfies Record<string, PanelInfo>
type WebApp = keyof typeof WEB_APPS

const isWebApp = (type: PanelType | WebApp): type is WebApp => type in WEB_APPS
const panel = (type: PanelType | WebApp): PanelNodeConfig =>
  // With a fixed id a web app keeps running when another layout is opened that has it too.
  isWebApp(type) ? { ...appPanel(type), id: `app:${type}`, ...WEB_APPS[type] } : { type: 'panel', id: type, panelType: type, ...PANELS[type] }
const stack = (types: (PanelType | WebApp)[], extra: Partial<StackNodeConfig> = {}): StackNodeConfig => ({ type: 'stack', children: types.map(panel), ...extra })
const px = (size: number) => ({ size, unit: 'px' as const })

const workspaces: Record<string, LayoutConfig> = {
  Trade: {
    root: {
      type: 'row', sizes: [px(270), 1, px(280), px(330)],
      children: [
        { type: 'column', sizes: [3, 2], children: [stack(['watchlist'], { snap: true }), stack(['news', 'signals'], { snap: true })] },
        {
          type: 'column', sizes: [5, 3],
          children: [stack(['chart', 'map'], { fill: true }), { type: 'row', sizes: [1, 1], children: [stack(['orders', 'trades']), stack(['positions', 'correlation'])] }],
        },
        { type: 'column', sizes: [1, px(384)], children: [stack(['book']), stack(['ticket'])] },
        { type: 'column', sizes: [5, 4, 3], children: [stack(['research', 'calendar']), stack(['risk']), stack(['chat'])] },
      ],
    },
  },
  Macro: {
    root: {
      type: 'row', sizes: [5, 4, 4],
      children: [
        { type: 'column', sizes: [4, 3], children: [stack(['map']), stack(['rates'])] },
        { type: 'column', sizes: [4, 3, 3], children: [stack(['correlation']), stack(['surface']), stack(['signals', 'news'])] },
        { type: 'column', sizes: [3, 2], children: [stack(['calendar']), stack(['chat'])] },
      ],
    },
  },
  Everything: {
    root: {
      type: 'column', sizes: [4, 3, 3],
      children: [
        { type: 'row', sizes: [3, 6, 3, 3, 3], children: [stack(['watchlist']), stack(['chart'], { fill: true }), stack(['book']), stack(['ticket']), stack(['research'])] },
        { type: 'row', sizes: [4, 4, 3, 3], children: [stack(['orders']), stack(['positions']), stack(['trades']), stack(['risk'])] },
        { type: 'row', sizes: [4, 3, 3, 3, 3], children: [stack(['map']), stack(['correlation', 'surface']), stack(['rates']), stack(['news', 'signals']), stack(['chat'])] },
      ],
    },
  },
}

export const shell = createShell({
  id: 'trading', panels: PANELS, webApps: WEB_APPS, workspaces, theme: 'dark',
  createData() {
    const market = createMarket()
    market.start()
    return market
  },
})

export const market = shell.data

/** Renders the component again with every step of the market. */
export function useMarket(): typeof market {
  useSyncExternalStore(market.subscribe, market.version)
  return market
}

// ---- messages, only from the main window

if (!shell.isChild) {
  const tell = (message: { type: string }, to?: string): void => { bus.publish(message, { to }).catch((error) => console.error(error)) }
  const symbol = (): void => {
    const { symbol, last, digits } = market.get(market.selected())
    tell({ type: 'desk.symbol', ...{ symbol, price: last, digits } })
  }
  const theme = (): void => tell({ type: 'desk.theme', ...{ theme: shell.theme() } })
  /** Every second, for the limits in the risk department and for research. Positions are nobody else's
   * business, so the chat does not get them. */
  const book = (): void => {
    const positions = market.positions().map(({ symbol, quantity, average, realized }) => {
      const { last, sector, group } = market.get(symbol)
      return { symbol, sector, group, value: Math.round(quantity * last), pnl: Math.round(realized + quantity * (last - average)) }
    })
    const prices = Object.fromEntries(market.instruments().map(({ symbol, last }) => [symbol, Number(last.toPrecision(7))]))
    for (const to of ['risk', 'research']) tell({ type: 'desk.book', ...{ positions, prices } }, to)
  }

  let told = market.selected()
  market.subscribe(() => {
    if (market.selected() === told) return
    told = market.selected()
    symbol()
  })
  shell.subscribe(theme)
  setInterval(book, 1000)

  // `from.app` comes from the core of dockista desktop. A page cannot pretend to be another one, so each
  // may do just what is meant for it.
  bus.subscribe((message, from) => {
    if (from.app === null) return
    if (message.type === 'partner.ready') {
      theme()
      symbol()
      book()
    }
    if ((from.app === 'chat' || from.app === 'calendar') && message.type === 'symbol.selected') market.select(String(message.symbol))
    if (from.app === 'research' && message.type === 'order.proposed') propose(message)
  })
}

/** Puts an idea of research into the ticket. Sending it is up to the trader. */
function propose({ symbol, side, quantity, price }: { symbol: unknown; side: unknown; quantity: unknown; price: unknown }): void {
  market.select(String(symbol))
  shell.openPanel('ticket')
  shell.engine.dispatch({
    type: 'setPanelState', nodeId: 'ticket',
    state: { symbol, side: side === 'sell' ? 'Sell' : 'Buy', type: 'Limit', quantity: String(Number(quantity) || 0), price: String(Number(price) || '') },
  })
}
