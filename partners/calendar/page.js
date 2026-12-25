// Times are counted from now, so there is always something ahead.
const EVENTS = [
  [-95, 'EUR', 'Industrial production', 1, '0.3 %', '0.1 %'], [-40, 'USD', 'Durable goods orders', 2, '0.8 %', '0.5 %'],
  [12, 'USD', 'Consumer confidence', 3, '', '98.2'], [47, 'USD', 'New home sales', 2, '', '690K'], [90, 'USD', 'Oil inventories', 2, '', '−1.4M'],
  [185, 'JPY', 'Central bank minutes', 2, '', ''], [610, 'GBP', 'Retail sales', 2, '', '0.4 %'], [700, 'EUR', 'Inflation, final', 3, '', '2.1 %'],
  [940, 'USD', 'Jobless claims', 2, '', '221K'], [1310, 'USD', 'Rate decision', 3, '', '3.75 %'], [1340, 'USD', 'Press conference', 3, '', ''],
]
const RATES = [['United States', 0.24, 0.51, 0.72], ['Euro area', 0.08, 0.19, 0.33], ['United Kingdom', 0.41, 0.63, 0.8], ['Switzerland', 0.12, 0.2, 0.26]]
const MOVES = [['Rate decision', 'SPX', '±0.9 %'], ['Consumer confidence', 'AMZN', '±0.6 %'], ['Oil inventories', 'XOM', '±0.7 %'], ['Inflation, final', 'EURUSD', '±0.4 %'], ['Central bank minutes', 'USDJPY', '±0.5 %']]
const started = Date.now()

function draw() {
  const now = Date.now()
  const events = EVENTS.map(([minutes, currency, name, weight, actual, expected]) => ({ at: started + minutes * 60_000, currency, name, weight, actual, expected }))
  const next = events.find((each) => each.at > now)
  const seconds = next && Math.floor((next.at - now) / 1000)
  document.getElementById('next').textContent = next ? `${next.name} in ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}` : ''
  show('events', el('tr', ['Time', '', 'Event', 'Weight', 'Actual', 'Expected'].map((name, i) => el(i > 3 ? 'th.num' : 'th', name))), ...events.map((each) =>
    el(each === next ? 'tr.soon' : 'tr', [
      el('td.dim', new Date(each.at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })), el('td', each.currency), el('td', each.name),
      el('td.dots', '●'.repeat(each.weight)), el('td.num', each.actual), el('td.num.dim', each.expected),
    ])))
}
show('rates', ...RATES.map(([bank, ...chances]) => el('tr', [el('td', bank), ...chances.flatMap((chance) => {
  const bar = el('div.bar', el('i'))
  bar.firstChild.style.width = `${chance * 100}%`
  return [el('td.num', `${Math.round(chance * 100)} %`), el('td', bar)]
})])))
show('moves', ...MOVES.map(([event, symbol, move]) => el('tr', [
  el('td', event), el('td.num', move), el('td.num', el('button', symbol, { onclick: () => tell({ type: 'symbol.selected', symbol }) })),
])))
draw()
setInterval(draw, 1000)
