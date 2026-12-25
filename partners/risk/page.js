// Works out limits and stress tests from the positions the desk sends every second.
const LIMITS = { Gross: 2_600_000, Technology: 700_000, Consumer: 400_000, Financials: 300_000, Health: 250_000, Energy: 300_000, Crypto: 500_000, FX: 1_000_000 }
const STRESS = [
  ['Equities fall 10 %', (p) => (p.group === 'Crypto' || p.group === 'FX' ? 0 : -0.1)],
  ['Technology falls 15 %', (p) => (p.sector === 'Technology' ? -0.15 : 0)],
  ['Oil rises 20 %', (p) => (p.sector === 'Energy' ? 0.12 : p.sector === 'Consumer' ? -0.03 : 0)],
  ['Bitcoin halves', (p) => (p.group === 'Crypto' ? -0.5 : 0)],
  ['March 2020 again', (p) => (p.group === 'Crypto' ? -0.45 : p.sector === 'Health' ? -0.14 : -0.24)],
]

on('desk.book', ({ positions }) => {
  const used = { Gross: 0 }
  for (const each of positions) {
    used.Gross += Math.abs(each.value)
    used[each.sector] = (used[each.sector] ?? 0) + Math.abs(each.value)
  }
  let worst = 0
  show('limits', ...Object.entries(LIMITS).map(([name, limit]) => {
    const share = (used[name] ?? 0) / limit
    worst = Math.max(worst, share)
    const bar = el(`div.bar.${share > 1 ? 'over' : share > 0.8 ? 'warn' : 'ok'}`, el('i'))
    bar.firstChild.style.width = `${Math.min(100, share * 100)}%`
    return el('tr', [el('td', name), el('td', bar), el('td.num', `${Math.round(share * 100)} %`), el('td.num.dim', money(limit))])
  }))
  const state = document.getElementById('state')
  state.textContent = worst > 1 ? 'Limit exceeded' : worst > 0.8 ? 'Close to a limit' : 'Within all limits'
  state.className = worst > 1 ? 'down' : worst > 0.8 ? '' : 'up'
  show('largest', ...positions.toSorted((a, b) => Math.abs(b.value) - Math.abs(a.value)).slice(0, 6).map((each) =>
    el('tr', [el('td', each.symbol), el('td.dim', each.value < 0 ? 'short' : 'long'), el('td.num', money(each.value)), el(`td.num.${each.pnl < 0 ? 'down' : 'up'}`, money(each.pnl))])))
  show('stress', ...STRESS.map(([name, move]) => {
    const result = positions.reduce((sum, each) => sum + each.value * move(each), 0)
    return el('tr', [el('td', name), el(`td.num.${result < 0 ? 'down' : 'up'}`, money(result))])
  }))
})
