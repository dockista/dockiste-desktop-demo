// What the partner pages share. Each is an ordinary web page on an origin of its own, as if from another
// department. Inside a dockista desktop app they find window.dockista and follow the desk.
const listeners = {}
const on = (type, handler) => (listeners[type] = handler)
const tell = (message) => window.dockista?.publish(message)

window.dockista?.subscribe((message) => {
  if (message.type === 'desk.theme') document.documentElement.dataset.theme = message.theme
  listeners[message.type]?.(message)
})
// Says hello once the page has set its handlers.
addEventListener('load', () => tell({ type: 'partner.ready' }))

/** el('td.num', 'text or children', { onclick }) */
function el(tag, content = '', props = {}) {
  const [name, ...classes] = tag.split('.')
  const element = Object.assign(document.createElement(name), props)
  element.className = classes.join(' ')
  element.append(...[content].flat())
  return element
}
const show = (id, ...content) => document.getElementById(id).replaceChildren(...content)
const money = (value) => `${value < 0 ? '−' : ''}$${Math.abs(value) >= 1e6 ? `${(Math.abs(value) / 1e6).toFixed(2)}M` : `${Math.round(Math.abs(value) / 1e3)}K`}`
/** The same numbers for the same name, every time. */
function random(name) {
  let seed = [...name].reduce((sum, c) => (Math.imul(sum, 31) + c.charCodeAt(0)) | 0, 7)
  return () => ((seed = Math.imul(seed ^ (seed >>> 15), 0x2c1b3c6d) + 0x6d2b79f5) >>> 0) / 4294967296
}
