const field = (id) => document.getElementById(id);
const limits = { year: [1900, 2200], sales: [0, 1e9], growth: [-99, 1000], share: [0, 100], royalty: [0, 100], discount: [0, 1000] };

let patent = null; // what the search found

// Royalty income per year, discounted from the end of each year. Sales are in millions. Income stops when the patent expires.
function project(v) {
  const life = patent?.life ?? Infinity;
  // After a search, fast market growth slows from year 6. Your own numbers are used exactly as typed.
  const later = patent ? Math.min(v.growth, patent.later_growth) : v.growth;
  const grown = (i) => (1 + v.growth / 100) ** Math.min(i, 5) * (1 + later / 100) ** Math.max(0, i - 5);
  return Array.from({ length: Math.min(v.years, Math.ceil(life)) }, (_, i) => ({
    year: v.year + i,
    value: Math.min(1, life - i) * v.sales * grown(i) * v.share / 100 * v.royalty / 100 / (1 + v.discount / 100) ** (i + 1),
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
  if (problem) { field('total').textContent = '–'; field('bars').replaceChildren(); return; }
  const rows = project(v), top = Math.max(...rows.map((r) => r.value)) || 1;
  field('total').textContent = money(rows.reduce((sum, r) => sum + r.value, 0));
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
// The numbers are hidden: the platform sends only bar lengths, and the blurred text is a stand-in.
function bars(rows) {
  return el('ul', { className: 'hbars' }, ...rows.map((r) => {
    const fill = el('i', { className: 'one' }), blur = el('b', { className: 'blur', textContent: '000' });
    fill.style.width = `${r.width}%`;
    blur.setAttribute('aria-hidden', 'true');
    return el('li', {}, el('div', {}, el('span', { textContent: r.name }), el('i', {}, fill), blur));
  }));
}
const graph = (title, about, rows) => (rows?.length ? el('section', {}, el('h3', { textContent: title }), el('p', { textContent: about }), bars(rows)) : null);

const number = (n) => new Intl.NumberFormat('en-US').format(n);

function showGraphs(d) {
  const f = d.field;
  field('graphs').replaceChildren(...[
    d.dead ? null : graph('Estimated value by region', 'The estimated value, split by the size of each economy where the patent was filed.', d.regions),
    f && graph('Top players in this technology', 'Owners of a sample of recent inventions in the same technology.', f.players),
    f && graph('Where this technology is filed', 'Patent office of each sampled invention.', f.offices),
    graph('Who cites this patent', 'They may be customers, competitors or buyers.', d.citing_players),
    graph('Where the citations come from', 'Patent office of each citing patent.', d.citing_offices),
    graph('Citations by year', 'When the citing patents were published.', d.citing_years),
  ].filter(Boolean));
  field('graphs').hidden = field('graphs-note').hidden = false;
}
const contact = () => el('a', { href: field('graphs').dataset.contact, textContent: 'Contact us' });

// Made-up data, shown until patent lookup is turned on in config.toml.
function showExample() {
  const rows = (text) => text.split(', ').map((r) => { const at = r.lastIndexOf(' '); return { name: r.slice(0, at), width: Number(r.slice(at + 1)) }; });
  showGraphs({
    regions: rows('United States 100, China 65, Germany 15, Japan 15, United Kingdom 15, France 10'),
    field: { players: rows('Company A 100, Company B 80, Company C 65, Company D 45, Company E 40, Company F 25'), offices: rows('United States 100, China 85, Europe (EPO) 50, Japan 40, International (WO) 35, South Korea 25') },
    citing_players: rows('Company B 100, Company G 70, Company A 55, Company H 40, Company I 25, Company J 15'),
    citing_offices: rows('United States 100, China 60, Europe (EPO) 45, International (WO) 30, Japan 20, South Korea 15'),
    citing_years: rows('2019 15, 2020 25, 2021 40, 2022 55, 2023 70, 2024 100, 2025 85, 2026 60'),
  });
  field('graphs-note').replaceChildren('The numbers are hidden here. ', contact(), ' for a full study of your patent.');
}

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

  const note = field('calc-note');
  showGraphs(d);
  field('graphs-note').replaceChildren('The numbers are hidden here. ', contact(), ` for the full figures. The graphs use the European Patent Office's data. The technology sample is up to 100 publications, not a full study.${d.european ? ' A European patent is counted for Germany, France and the United Kingdom only.' : ''}`);

  field('calc').hidden = false;
  field('calc-title').hidden = note.hidden = false;
  document.querySelector('#calc .split').hidden = d.dead;
  if (d.dead) {
    note.textContent = 'This patent is no longer in force, or 20 years from filing have passed, so it has no future royalties to value.';
  } else {
    for (const key of ['sales', 'growth', 'share', 'royalty', 'discount']) field(key).value = d.defaults[key];
    field('year').value = d.start;
    field('years').value = d.life > 10 ? '20' : '10';
    const covered = d.regions.length ? `the ${d.reach}% of the world economy where it was filed` : 'the whole world, because it is not filed in any country yet';
    const link = (x) => (x.url ? el('a', { href: x.url, textContent: x.source, rel: 'noopener' }) : x.source);
    const m = d.market;
    note.replaceChildren(
      el('p', { textContent: 'These are starting numbers, not a finding about this patent. Change any of them.' }),
      el('ul', {},
        m ? el('li', {}, el('b', { textContent: 'Market: ' }), `${m.name}, about US$${number(m.size)} billion worldwide in ${m.year}, growing ${m.growth}% a year. This is the average of ${m.publishers.length} sources${m.live ? ', searched for this patent' : ', from our own list'}${m.left_out ? `, leaving out ${m.left_out} whose figures were far from the rest` : ''}: `, ...(m.links ? m.links.flatMap((x, i) => [i ? ', ' : '', link(x)]) : [m.publishers.join(', ')]), `. We bring it to ${d.start} and scale it to ${covered}.`)
          : el('li', {}, el('b', { textContent: 'Market: ' }), `no published market in our list fits this technology, so this is an example of US$${d.world_sales} million, scaled to ${covered}.`),
        el('li', {}, el('b', { textContent: 'Share: ' }), `${d.defaults.share}% is our assumption. ${m ? `A published market is much wider than one patent, so we take 0.01% of it, or US$${d.most_sales} million of sales a year worldwide if that is less. ` : ''}The share changes the value more than anything else, so check it first.`),
        el('li', {}, el('b', { textContent: 'Royalty: ' }), `starts from an average of ${d.royalty.rate}% for ${d.royalty.field} (`, link(d.royalty), ') and moves with the quality score.'),
        el('li', {}, el('b', { textContent: 'Risk and time: ' }), `${d.defaults.discount}% a year, for low to moderate risk. Growth slows to ${d.later_growth}% at most from year 6.${d.life === null ? '' : ' Income stops when the patent is expected to expire.'}`),
      ),
      el('p', { textContent: `For comparison, sellers asked about US$${number(d.asking)} on average for a US patent in 2024.` }),
    );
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
if ('example' in field('graphs').dataset) showExample();
draw();
