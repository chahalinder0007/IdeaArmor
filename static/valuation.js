const field = (id) => document.getElementById(id);
const limits = { year: [1900, 2200], sales: [0, 1e9], growth: [-99, 1000], share: [0, 100], royalty: [0, 100], discount: [0, 1000] };

// Royalty income per year, discounted from the end of each year. Sales are in millions.
function project(v) {
  return Array.from({ length: v.years }, (_, i) => ({
    year: v.year + i,
    value: v.sales * (1 + v.growth / 100) ** i * v.share / 100 * v.royalty / 100 / (1 + v.discount / 100) ** (i + 1),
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
draw();
