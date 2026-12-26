const field = (id) => document.getElementById(id);
const limits = { year: [1900, 2200], sales: [0, 1e9], growth: [-99, 1000], share: [0, 100], royalty: [0, 100], discount: [0, 1000] };

let patent = null; // what the search found
let shownTotal = 0;

// Royalty income per year, discounted from the end of each year. Sales are in millions. Income stops when the patent expires.
function project(v) {
  const life = patent?.life ?? Infinity;
  return Array.from({ length: Math.min(v.years, Math.ceil(life)) }, (_, i) => ({
    year: v.year + i,
    value: Math.min(1, life - i) * v.sales * (1 + v.growth / 100) ** i * v.share / 100 * v.royalty / 100 / (1 + v.discount / 100) ** (i + 1),
  }));
}
function money(millions) {
  const dollars = millions * 1e6;
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', notation: dollars >= 1e6 ? 'compact' : 'standard', minimumFractionDigits: 0, maximumFractionDigits: dollars >= 1e6 ? 2 : 0 }).format(dollars);
}
function draw() {
  const v = { years: Number(field('years').value) };
  let problem = '';
  for (const [id, [min, max]] of Object.entries(limits)) {
    const input = field(id), n = input.valueAsNumber, bad = !Number.isFinite(n) || n < min || n > max || (id === 'year' && !Number.isInteger(n));
    input.setAttribute('aria-invalid', bad);
    if (bad && !problem) problem = `${input.labels[0].textContent}: enter a ${id === 'year' ? 'whole ' : ''}number from ${min} to ${max}.`;
    v[id] = n;
  }
  field('err').textContent = problem;
  if (problem) { field('total').textContent = '–'; field('bars').replaceChildren(); shownTotal = 0; regions(); return; }
  const rows = project(v), top = Math.max(...rows.map((r) => r.value)) || 1;
  shownTotal = rows.reduce((sum, r) => sum + r.value, 0);
  field('total').textContent = money(shownTotal);
  regions();
  field('bars').innerHTML = rows.map((r) => `<div><span>${r.year}</span><i style="width:${(r.value / top * 100).toFixed(1)}%"></i><span>${money(r.value)}</span></div>`).join('');
}
field('val').addEventListener('input', draw);
field('val').addEventListener('submit', (event) => event.preventDefault());


// ---------- search ----------
// Text from the patent office is only ever added as text, never as HTML.
function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children.filter((c) => c !== null && c !== ''));
  return node;
}
function bars(rows, label) {
  const top = Math.max(...rows.map((r) => r.count)) || 1;
  return el('ul', { className: 'hbars' }, ...rows.map((r) => {
    const fill = el('i', { className: 'one' });
    fill.style.width = `${(r.count / top * 100).toFixed(1)}%`;
    return el('li', {}, el('div', {}, el('span', { textContent: r.name }), el('i', {}, fill), el('b', { textContent: label ? label(r) : r.count })));
  }));
}
const graph = (title, about, rows, label) => (rows?.length ? el('section', {}, el('h3', { textContent: title }), el('p', { textContent: about }), bars(rows, label)) : null);

// Splits the value by the size of each covered economy, and follows the numbers as they change.
function regions() {
  const box = field('regions');
  if (!box) return;
  const all = patent.regions.reduce((sum, r) => sum + r.share, 0);
  const main = patent.regions.slice(0, 7), rest = patent.regions.slice(7);
  const rows = main.map((r) => ({ name: r.name, count: shownTotal * r.share / all }));
  if (rest.length) rows.push({ name: `${rest.length} more`, count: shownTotal * rest.reduce((sum, r) => sum + r.share, 0) / all });
  box.replaceChildren(bars(rows, (r) => money(r.count)));
}
const number = (n) => new Intl.NumberFormat('en-US').format(n);

function showPatent(d) {
  patent = d;
  const t = d.technology, facts = [['Quality score', d.score === null ? '–' : `${d.score} / 10`, `From ${d.coverage}% of the facts`], ['Years left', d.dead || d.life === null ? '–' : d.life.toFixed(1), 'Estimated, 20 years from filing'], ['Cited by', number(d.citations), 'later patents']];
  field('found').replaceChildren(
    el('h2', { textContent: d.title || d.number }),
    el('p', { className: 'note', textContent: [d.number, d.owner, d.status, d.filed && `Filed ${d.filed}`].filter(Boolean).join(' · ') }),
    el('dl', { className: 'facts' }, ...facts.map(([k, v, s]) => el('div', {}, el('dt', { textContent: k }), el('dd', { textContent: v }), el('small', { textContent: s })))),
    el('h3', { textContent: 'Core technology' }),
    el('p', { className: 'core' }, el('b', { textContent: t.path[0] || t.name || 'Not classified yet' })),
    el('p', { className: 'note', textContent: [t.path.length > 1 && `More exactly: ${t.path.slice(1).join(', then ')}`, t.code && `CPC code ${t.code}`].filter(Boolean).join('. ') }),
    t.about ? el('p', { textContent: t.about }) : null,
  );
  field('found').hidden = false;

  const f = d.field, note = field('calc-note');
  field('graphs').replaceChildren(...[
    d.regions.length && !d.dead ? el('section', {}, el('h3', { textContent: 'Estimated value by region' }), el('p', { textContent: 'The value above, split by the size of each economy where the patent was filed.' }), el('div', { id: 'regions' })) : null,
    f && graph('Top players in this technology', `Owners of ${f.sample} inventions sampled from ${number(f.total)} publications under ${f.code}.`, f.players),
    f && graph('Where this technology is filed', 'Patent office of each sampled invention.', f.offices),
    graph('Who cites this patent', 'They may be customers, competitors or buyers.', d.citing_players),
    graph('Where the citations come from', 'Patent office of each citing patent.', d.citing_offices),
    graph('Citations by year', 'When the citing patents were published.', d.citing_years),
  ].filter(Boolean));
  field('graphs').hidden = false;
  field('graphs-note').hidden = false;
  field('graphs-note').textContent = `Counts come from the European Patent Office's data. The sample is the first 100 publications it lists, not a full study.${d.european ? ' A European patent is counted for Germany, France and the United Kingdom only.' : ''}`;

  field('calc').hidden = false;
  field('calc-title').hidden = note.hidden = false;
  document.querySelector('#calc .split').hidden = d.dead;
  if (d.dead) {
    note.textContent = 'This patent is no longer in force, or 20 years from filing have passed, so it has no future royalties to value.';
  } else {
    for (const key of ['sales', 'growth', 'share', 'royalty', 'discount']) field(key).value = d.defaults[key];
    field('year').value = new Date().getFullYear() + 1;
    field('years').value = d.life > 10 ? '20' : '10';
    const covered = d.regions.length ? `the ${d.reach}% of the world economy where it was filed` : 'the whole world, because it is not filed in any country yet';
    const link = el('a', { href: d.royalty.url, textContent: d.royalty.source, rel: 'noopener' });
    note.replaceChildren(`These are starting numbers, not a finding about this patent. Sales take our US$${d.world_sales} million example and scale it to ${covered}. The royalty starts from a published ${d.royalty.rate}% for ${d.royalty.field} (`, link, `) and moves with the quality score. Growth, market share and discount rate are the same example for every patent. Change any of them.${d.life === null ? '' : ' Income stops when the patent is expected to expire.'}`);
  }
  field('bars-note').textContent = "Bars show each year's royalty income in today's money.";
  draw();
}

// Back to the plain tool, with nothing left over from the search.
function clearPatent() {
  patent = null;
  field('val').reset();
  for (const id of ['found', 'graphs', 'graphs-note', 'calc-title', 'calc-note']) field(id).hidden = true;
  field('found').replaceChildren();
  field('graphs').replaceChildren();
  field('said').textContent = '';
  document.querySelector('#calc .split').hidden = false;
  draw();
}

const tabs = [...document.querySelectorAll('[role=tab]')];
function choose(tab) {
  for (const t of tabs) { t.setAttribute('aria-selected', t === tab); t.tabIndex = t === tab ? 0 : -1; }
  const searching = tab.id === 'tab-find';
  field('find').hidden = !searching;
  field('calc').hidden = searching && !patent;
  if (!searching && patent) clearPatent();
}
if (tabs.length) {
  for (const tab of tabs) {
    tab.addEventListener('click', () => { choose(tab); });
    tab.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { const next = tabs[1 - tabs.indexOf(tab)]; next.focus(); next.click(); } });
  }
  choose(tabs[0]);

  field('search').addEventListener('submit', async (event) => {
    event.preventDefault();
    const form = event.target, button = form.querySelector('button'), said = field('said');
    if (!form.number.value.trim()) { said.textContent = 'Enter a patent number.'; form.number.focus(); return; }
    button.disabled = true;
    said.textContent = 'Searching. This can take up to 30 seconds.';
    try {
      const r = await fetch(form.dataset.api, { method: 'POST', body: new URLSearchParams({ number: form.number.value }), signal: AbortSignal.timeout(90000) });
      const d = await r.json();
      if (r.ok) { said.textContent = `Showing ${d.number}.`; showPatent(d); } else said.textContent = d.error;
    } catch { said.textContent = 'The search could not be reached. Try again in a minute, or enter your own numbers.'; }
    button.disabled = false;
  });
}
draw();
