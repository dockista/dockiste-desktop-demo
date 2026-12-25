const ROOMS = {
  Desk: [
    ['Lena', 'NVDA bid is holding, someone is working a big order'], ['Omar', 'Out of half the TSLA short'], ['Priya', 'Reminder: rate decision tomorrow at 20:00'],
    ['Lena', 'JPM guidance is better than the street had'], ['Marc', 'Anyone seen size in LLY?'], ['Omar', 'LLY 400 offered at the figure'],
    ['Priya', 'EURUSD option strikes at 1.1750 roll off today'], ['Marc', 'XOM weak again, crude below 64'], ['Lena', 'Taking lunch, Omar has my AAPL'],
    ['Omar', 'AAPL done, average is fine'], ['Marc', 'BTC funds took in 610 million, wow'], ['Priya', 'Risk asks us to keep Technology below the limit'],
  ],
  Brokers: [
    ['Halvorsen', 'Can show 5,000 MSFT, natural seller'], ['Kite', 'AMZN block, 20K, looking for a buyer'], ['Halvorsen', 'GS prints at the low, more to come'],
    ['Birch', 'V: two buyers on the wire'], ['Kite', 'Offered 15K UNH, discretion'], ['Birch', 'CVX pairs well against XOM here'], ['Halvorsen', 'NDX roll is one tick wider'],
  ],
}
const SYMBOL = /\b(NVDA|AAPL|MSFT|AMZN|TSLA|JPM|GS|V|LLY|UNH|XOM|CVX|SPX|NDX|BTC|ETH|EURUSD|GBPUSD|USDJPY|USDCHF|AUDUSD|USDCAD)\b/
const time = (ago = 0) => new Date(Date.now() - ago).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
const said = Object.fromEntries(Object.entries(ROOMS).map(([room, lines]) => [room, lines.map(([who, text], i) => ({ who, text, at: time((lines.length - i) * 97_000) }))]))
let room = 'Desk'
let step = 0

function draw() {
  show('rooms', ...Object.keys(ROOMS).map((name) => {
    const button = el('button', name, { onclick: () => { room = name; draw() } })
    button.setAttribute('aria-pressed', String(name === room))
    return button
  }))
  const list = document.getElementById('messages')
  list.replaceChildren(...said[room].slice(-60).map(({ who, text, at }) => el(`li.${who === 'You' ? 'mine' : 'theirs'}`, [
    el('span.dim', at), el('b', who),
    // A symbol is a button that shows it on the whole desk.
    el('span', text.split(SYMBOL).map((part) => (SYMBOL.test(part) ? el('button', part, { onclick: () => tell({ type: 'symbol.selected', symbol: part }) }) : part))),
  ])))
  list.scrollTop = list.scrollHeight
}

setInterval(() => {
  const name = step % 3 === 2 ? 'Brokers' : 'Desk'
  const [who, text] = ROOMS[name][step++ % ROOMS[name].length]
  said[name].push({ who, text, at: time() })
  if (name === room) draw()
}, 6000)
document.getElementById('form').onsubmit = (event) => {
  event.preventDefault()
  const input = document.getElementById('text')
  if (input.value.trim()) said[room].push({ who: 'You', text: input.value.trim(), at: time() })
  input.value = ''
  draw()
}
draw()
