const HOUSES = ['Alder & Co', 'Brightwater', 'Castell', 'Dunmore', 'Eastlake', 'Fairholm']
const RATINGS = ['Buy', 'Buy', 'Outperform', 'Hold', 'Hold', 'Sell']
const IDEAS = [['NVDA', 'buy', 200], ['TSLA', 'sell', 150], ['LLY', 'buy', 40], ['XOM', 'buy', 500], ['GS', 'sell', 60], ['AMZN', 'buy', 250], ['V', 'buy', 180]]
let prices = {}

function draw({ symbol, price, digits }) {
  const next = random(symbol)
  const money = (value) => value.toFixed(Math.min(digits, 4))
  const analysts = HOUSES.map((house) => {
    const rating = RATINGS[Math.floor(next() * RATINGS.length)]
    const lean = { Buy: 0.16, Outperform: 0.1, Hold: 0.01, Sell: -0.13 }[rating]
    return { house, rating, target: price * (1 + lean + (next() - 0.5) * 0.06), days: Math.ceil(next() * 40) }
  })
  const target = analysts.reduce((sum, each) => sum + each.target, 0) / analysts.length
  const buys = analysts.filter((each) => each.rating === 'Buy' || each.rating === 'Outperform').length
  document.getElementById('symbol').textContent = symbol
  const tile = (label, value, tone = '') => el('div', [el('span.dim', label), el(`strong.${tone}`, value)])
  show('view', tile('Consensus', buys > 3 ? 'Buy' : buys > 1 ? 'Hold' : 'Sell'), tile('Target', money(target)), tile('Upside', `${((target / price - 1) * 100).toFixed(1)} %`, target > price ? 'up' : 'down'))
  show('analysts', ...analysts.map((each) => el('tr', [
    el('td', each.house), el(`td.${each.rating === 'Sell' ? 'down' : each.rating === 'Hold' ? 'dim' : 'up'}`, each.rating),
    el('td.num', money(each.target)), el('td.num.dim', `${each.days} d ago`),
  ])))
  const base = 1 + next() * 8
  show('estimates', el('tr', ['', '2025', '2026', '2027'].map((year) => el('th.num', year))), ...['Sales growth', 'Margin', 'Earnings growth', 'Price / earnings'].map((name, row) =>
    el('tr', [el('td', name), ...[0, 1, 2].map((year) => el('td.num', row === 3 ? (12 + base * 4 - year * base * 0.5).toFixed(1) : `${(base * (row + 1) * (1 + year * 0.12)).toFixed(1)} %`))])))
}

function drawIdeas() {
  show('ideas', ...IDEAS.map(([symbol, side, quantity]) => {
    const price = prices[symbol]
    const limit = price && Number((price * (side === 'buy' ? 0.998 : 1.002)).toFixed(2))
    return el('tr', [
      el('td', symbol), el(`td.${side === 'buy' ? 'up' : 'down'}`, side), el('td.num', String(quantity)), el('td.num', limit ? limit.toFixed(2) : ''),
      // Only a proposal: it fills the ticket of the desk, and a person sends it.
      el('td.num', el('button', 'To ticket', { onclick: () => limit && tell({ type: 'order.proposed', symbol, side, quantity, price: limit }) })),
    ])
  }))
}

on('desk.symbol', draw)
on('desk.book', (message) => {
  prices = message.prices
  if (!document.getElementById('ideas').hasChildNodes()) drawIdeas()
})
drawIdeas()
draw({ symbol: 'NVDA', price: 187.4, digits: 2 })
setInterval(drawIdeas, 5000)
