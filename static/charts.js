const tip = Object.assign(document.createElement('div'), { id: 'tip', hidden: true });
document.body.append(tip);
const place = (x, y) => {
  tip.style.left = `${Math.max(8, Math.min(x + 14, innerWidth - tip.offsetWidth - 8))}px`;
  tip.style.top = `${y - tip.offsetHeight - 12 < 8 ? y + 18 : y - tip.offsetHeight - 12}px`;
};
const show = (el, x, y) => { tip.textContent = el.dataset.tip; tip.hidden = false; place(x, y); };
const hide = () => { tip.hidden = true; };
for (const el of document.querySelectorAll('[data-tip]')) {
  el.addEventListener('pointermove', (e) => show(el, e.clientX, e.clientY));
  el.addEventListener('pointerleave', hide);
  el.addEventListener('focus', () => { const r = (el.querySelector('.dot,i i') || el).getBoundingClientRect(); show(el, r.right, r.top); });
  el.addEventListener('blur', hide);
}
addEventListener('keydown', (e) => { if (e.key === 'Escape') hide(); });
