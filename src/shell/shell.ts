// The frame around the desk: engine, windows, workspaces, theme and undo. It knows nothing of React
// or of the panels. It comes from the web demos of dockista. What makes it a desktop app is marked
// with "desktop".
//
// The pop-out button opens the same page in a new window, so this runs once in each of them.
import { createHistory, tryDeserialize } from '@dockista/core'
import type { LayoutConfig, LayoutEngine, LayoutHistory, PanelNode } from '@dockista/core'
import {
  DEFAULT_TAB_MENU, addButton, announcer, compass, contextMenu, crossSplitters, doubleClicks, edges, floating, keyboard, pinnedTabs,
  openMenu, openPanelList, renameTabs, smartGuides, smoothTabs, splitterDrop, tabGroupItems, tabGroups, tabIcons, tabList,
} from '@dockista/dom'
import type { DomRenderer, FeatureContext, RendererFeature } from '@dockista/dom'
import { appPanel, createWorkspace, windowItems } from '@dockista/desktop'
import type { SavedLayout, Workspace } from '@dockista/desktop'
import { icon } from './icons'

export type Theme = 'light' | 'dark'

export interface PanelInfo {
  title: string
  icon: string
}

export interface ShellOptions<Data> {
  /** Names the desk in localStorage. */
  id: string
  panels: Record<string, PanelInfo>
  /** desktop: the web apps, by their id in tauri.conf.json. */
  webApps: Record<string, PanelInfo>
  /** The layouts to choose from. The first one is shown at the start. */
  workspaces: Record<string, LayoutConfig>
  /** The data all windows share. Only called in the main window. */
  createData: () => Data
  theme: Theme
  features?: RendererFeature[]
}

export interface Shell<Data> {
  engine: LayoutEngine
  renderer: DomRenderer
  history: LayoutHistory
  data: Data
  /** Whether this is a popped-out window, which shows only its panels. */
  isChild: boolean
  panels: Record<string, PanelInfo>
  workspaces: string[]
  workspace(): string
  openWorkspace(name: string): void
  /** Puts the open workspace back to how it was delivered. */
  resetWorkspace(): void
  /** Opens a panel, or shows it if it is open already. */
  openPanel(panelType: string): void
  /** A menu of all panels at a button. */
  openPanelMenu(at: HTMLElement): void
  /** The search over all open panels. */
  search(): void
  theme(): Theme
  setTheme(theme: Theme): void
  /** Called when the theme or the workspace has changed. */
  subscribe(listener: () => void): () => void
}

const GAP = 6

export function createShell<Data>(options: ShellOptions<Data>): Shell<Data> {
  const { id, webApps, workspaces } = options
  // Web apps are in the same menus as the panels of the desk.
  const panels = { ...options.panels, ...Object.fromEntries(Object.entries(webApps).map(([app, info]) => [`app:${app}`, info])) }
  const names = Object.keys(workspaces)
  const key = (name: string): string => `${id}:${name}`
  const listeners = new Set<() => void>()
  const changed = (): void => { for (const listener of [...listeners]) listener() }

  // ---- windows

  let desk: Workspace
  let context: FeatureContext

  const features: RendererFeature[] = [
    edges({ hoverDelay: 350 }),
    floating({ adjust: smartGuides({ snapTogether: true }) }),
    // In front of the compass, which refuses everything beside its fields.
    splitterDrop(),
    compass(),
    smoothTabs(),
    tabGroups(),
    tabList({ shortcut: 'Mod+K' }),
    pinnedTabs(),
    tabIcons((name) => icon(name)),
    renameTabs(),
    addButton((stack) => {
      const button = [...context.root.querySelectorAll<HTMLElement>('.dk-stack')].find((el) => el.dataset.nodeId === stack.id)?.querySelector<HTMLElement>('.dk-add')
      if (button) openPanelMenu(button, stack.id)
    }),
    // Keeps what the toolbar needs to open menus and the search.
    (own) => {
      context = own
      return { update() {}, destroy() {} }
    },
    doubleClicks(),
    crossSplitters(),
    keyboard(),
    announcer(),
    contextMenu({
      items: (panel, stack, context) => [
        ...DEFAULT_TAB_MENU, 'separator', ...tabGroupItems(panel, stack, context), 'separator', ...windowItems(desk, panel),
      ],
    }),
    ...(options.features ?? []),
  ]
  let current = read(key('workspace')) ?? names[0]
  if (!workspaces[current]) current = names[0]

  // desktop: everything about windows is in here. Web apps run in panels, tabs move to other windows
  // and out of them, and every change is saved with the windows and their places.
  desk = createWorkspace(null, {
    layout: load(current),
    onSave: (layout) => write(key(`layout:${current}`), JSON.stringify(layout)),
    renderer: { features, splitterSize: GAP, dragImage },
    popout: { whenBlocked: 'float' },
  })
  const { engine } = desk
  document.documentElement.classList.toggle('is-child', desk.isChild)

  // A popped-out window uses the data of the window that opened it. With data of its own it would
  // show other prices.
  const shared = window as Window & { deskData?: Data }
  const data = (desk.isChild && (window.opener as typeof shared | null)?.deskData) || options.createData()
  shared.deskData = data

  // ---- workspaces, saved as they are left

  function load(name: string): SavedLayout {
    try {
      const saved = JSON.parse(read(key(`layout:${name}`)) ?? 'null') as SavedLayout | null
      if (saved && 'state' in tryDeserialize(saved)) return saved
    } catch {
      // Not JSON.
    }
    return workspaces[name]
  }

  const history = createHistory(engine, { userOnly: true })

  // ---- theme, the same in all windows

  let theme = (read(key('theme')) as Theme | null) ?? options.theme
  const showTheme = (): void => { document.documentElement.dataset.theme = theme }
  showTheme()
  window.addEventListener('storage', (e) => {
    if (e.key !== key('theme') || !e.newValue) return
    theme = e.newValue as Theme
    showTheme()
    changed()
  })

  // ---- panels

  const allPanels = (): PanelNode[] => {
    const found: PanelNode[] = []
    const visit = (node: ReturnType<LayoutEngine['findNode']> | null): void => {
      if (!node) return
      if (node.type === 'panel') found.push(node)
      else node.children.forEach(visit)
    }
    const state = engine.getState()
    ;[state.root, ...state.floating.map((g) => g.root), ...Object.values(state.edges).map((e) => e.stack)].forEach(visit)
    return found
  }

  function openPanel(panelType: string, stackId?: string): void {
    const open = allPanels().find((p) => typeOf(p) === panelType)
    if (open) {
      const stack = engine.getParent(open.id)
      if (stackId && stack?.id !== stackId) engine.dispatch({ type: 'moveNode', sourceId: open.id, targetId: stackId, position: 'tab', origin: 'user' })
      else if (stack) engine.dispatch({ type: 'setActivePanel', stackId: stack.id, panelId: open.id, origin: 'user' })
      engine.dispatch({ type: 'focusPanel', nodeId: open.id, origin: 'user' })
      return
    }
    engine.dispatch({
      type: 'addPanel', origin: 'user',
      targetId: stackId ?? engine.getState().root?.id ?? '', position: stackId ? 'tab' : 'right', size: stackId ? undefined : 0.5,
      panel: panelType.startsWith('app:') ? { ...appPanel(panelType.slice(4)), id: panelType, ...panels[panelType] } : { panelType, ...panels[panelType] },
    })
  }

  /** All panels of the desk, for the + button of a stack and the one in the toolbar. */
  function openPanelMenu(at: HTMLElement, stackId?: string): void {
    const open = new Set(allPanels().map(typeOf))
    openMenu(
      Object.entries(panels).map(([panelType, info]) => ({
        label: info.title,
        icon: () => icon(info.icon)!,
        checked: open.has(panelType),
        run: () => openPanel(panelType, stackId),
      })),
      { label: 'Panels', at, container: context.root },
    )
  }

  return {
    engine, history, data, panels,
    renderer: desk.renderer,
    isChild: desk.isChild,
    workspaces: names,
    workspace: () => current,
    openWorkspace(name) {
      if (name === current || !workspaces[name]) return
      current = name
      write(key('workspace'), name)
      desk.open(load(name))
      changed()
    },
    resetWorkspace() {
      remove(key(`layout:${current}`))
      desk.open(workspaces[current])
    },
    openPanel,
    openPanelMenu,
    search: () => openPanelList(context, 1),
    theme: () => theme,
    setTheme(next) {
      theme = next
      write(key('theme'), next)
      showTheme()
      changed()
    },
    subscribe(listener) {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
  }
}

/** Web apps share one panel type and say in their state which one they are. */
const typeOf = (panel: PanelNode): string => (panel.panelType === 'app' ? `app:${(panel.panelState as { app: string }).app}` : panel.panelType)

/** What follows the pointer: a small card per dragged panel. */
function dragImage(dragged: readonly PanelNode[]): HTMLElement | undefined {
  if (dragged.length === 0) return undefined
  const el = document.createElement('div')
  el.className = 'drag-card'
  for (const panel of dragged) {
    const line = document.createElement('div')
    line.append(icon(panel.icon ?? '') ?? '', panel.title)
    el.append(line)
  }
  return el
}

// Storage can be blocked or full. Then nothing is remembered.
function read(key: string): string | null {
  try { return localStorage.getItem(key) } catch { return null }
}
function write(key: string, value: string): void {
  try { localStorage.setItem(key, value) } catch { /* see above */ }
}
function remove(key: string): void {
  try { localStorage.removeItem(key) } catch { /* see above */ }
}
