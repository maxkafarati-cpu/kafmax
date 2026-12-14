const PHONE = '2348072470751';   // orders go to this WhatsApp number
const $ = s => document.querySelector(s);
const P = Object.fromEntries(window.PRODUCTS.map(p => [p.id, p]));
const money = n => '₦' + n.toLocaleString('en-NG');
const pic = p => p.photo || 'img/' + p.id + '.svg';
const full = p => p.brand + ' ' + p.name;

/* ---------- product cards ---------- */
const card = p => `<article class="card">
  <button type="button" class="pic" data-view="${p.id}" aria-label="See ${full(p)}">
    <img src="${pic(p)}" alt="${full(p)}${p.photo ? '' : ' (drawing)'}" width="600" height="720" loading="lazy">
    ${p.tag ? `<span class="tag">${p.tag}</span>` : ''}
  </button>
  <div>
    <p class="brand">${p.brand}</p>
    <h3>${p.name}</h3>
    <p class="fam">${p.set ? p.size : p.family + ' · ' + p.size}</p>
    ${p.set ? `<p class="line">${p.line}</p>` : ''}
    <div class="row"><b>${money(p.price)}</b><button type="button" class="add" data-add="${p.id}">Add to bag</button></div>
  </div>
</article>`;

let filter = 'all';
function draw() {
  let list = window.PRODUCTS.filter(p => !p.set && (filter === 'all' || p.for === filter));
  const order = $('#sort').value;
  if (order) list.sort((a, b) => order === 'up' ? a.price - b.price : b.price - a.price);
  $('#grid').innerHTML = list.map(card).join('');
}
$('#sets').innerHTML = window.PRODUCTS.filter(p => p.set).map(card).join('');
draw();
$('#sort').onchange = draw;
$('#chips').onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  filter = b.dataset.f;
  $('#chips').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
  draw();
};

/* ---------- product window ---------- */
let open = null;
function view(id) {
  const p = open = P[id];
  $('#product').innerHTML = `<button type="button" class="x" data-close aria-label="Close">×</button><div class="detail">
    <img src="${pic(p)}" alt="${full(p)}${p.photo ? '' : ' (drawing)'}" width="600" height="720">
    <div class="info">
      <p class="eyebrow">${p.brand} · ${p.size}</p>
      <h3 id="pname">${p.name}</h3>
      <p>${p.line}</p>
      <ul class="notes">${p.set ? `<li>${p.inside}</li>` : p.notes ? `<li><span>Notes</span>${p.notes}</li>` : `<li><span>Top</span>${p.top}</li><li><span>Heart</span>${p.heart}</li><li><span>Base</span>${p.base}</li>`}</ul>
      ${p.photo ? '' : '<p class="drawn">The picture is a drawing. Ask on WhatsApp for a photo of the bottle.</p>'}
      <button type="button" class="btn gold" id="padd">Add to bag · ${money(p.price)}</button>
    </div></div>`;
  $('#product').showModal();
}

/* ---------- bag ---------- */
let bag = [];
try { bag = JSON.parse(localStorage.getItem('kafmax_bag') || '[]').filter(l => P[l.id] && l.qty > 0); } catch (e) { bag = []; }
const total = () => bag.reduce((t, l) => t + P[l.id].price * l.qty, 0);
function save() {
  try { localStorage.setItem('kafmax_bag', JSON.stringify(bag)); } catch (e) { /* private mode: the bag still works until the page closes */ }
  $('#count').textContent = bag.reduce((n, l) => n + l.qty, 0);
  $('#total').textContent = money(total());
  $('#order').hidden = !bag.length;
  $('#lines').innerHTML = bag.length ? bag.map((l, i) => `<li>
    <img src="${pic(P[l.id])}" alt="" width="56" height="67">
    <div>${P[l.id].name}<small>${P[l.id].size} · ${money(P[l.id].price)}</small></div>
    <div class="qty"><button type="button" data-q="-1" data-i="${i}" aria-label="One less ${P[l.id].name}">−</button>${l.qty}<button type="button" data-q="1" data-i="${i}" aria-label="One more ${P[l.id].name}">+</button></div>
  </li>`).join('') : '<li class="empty">Your bag is empty.</li>';
}
let timer;
function add(id) {
  const line = bag.find(l => l.id === id);
  line ? line.qty++ : bag.push({ id, qty: 1 });
  save();
  const b = $('#bagbtn'); b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump');
  $('#toast').textContent = P[id].name + ' added to your bag';
  $('#toast').classList.add('on'); clearTimeout(timer); timer = setTimeout(() => $('#toast').classList.remove('on'), 2200);
}
save();
$('#bagbtn').onclick = () => $('#bag').showModal();

document.addEventListener('click', e => {
  if (e.target.matches('dialog')) return e.target.close();          // click outside closes
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.view) view(b.dataset.view);
  else if (b.dataset.add) add(b.dataset.add);
  else if (b.hasAttribute('data-close')) b.closest('dialog').close();
  else if (b.id === 'padd') { add(open.id); $('#product').close(); }
  else if (b.dataset.q) {
    const l = bag[+b.dataset.i];
    l.qty += +b.dataset.q;
    if (l.qty < 1) bag.splice(+b.dataset.i, 1);
    save();
  }
});

/* ---------- order on WhatsApp ---------- */
const orderText = (name, area) => ['Hello Kafmax, I would like to order:',
  ...bag.map(l => `• ${l.qty} × ${full(P[l.id])} (${P[l.id].size}) — ${money(P[l.id].price * l.qty)}`),
  `Subtotal: ${money(total())}`, `Name: ${name}`, `Delivery area: ${area}`].join('\n');
$('#order').onsubmit = e => {
  e.preventDefault();
  if (!bag.length) return;
  const f = new FormData(e.target);
  window.open(`https://wa.me/${PHONE}?text=${encodeURIComponent(orderText(f.get('name').trim(), f.get('area').trim()))}`, '_blank', 'noopener');
};

/* ---------- scent finder ---------- */
$('#quiz').onchange = () => {
  const a = Object.fromEntries(new FormData($('#quiz')));
  if (!a.vibe || !a.when || !a.who) return;
  const score = p => (p.vibe === a.vibe ? 4 : 0) + (p.when === a.when ? 2 : 0) + (a.who === 'any' ? (p.for === 'unisex' ? 1 : 0) : p.for === a.who ? 3 : p.for === 'unisex' ? 1 : -3);
  const best = window.PRODUCTS.filter(p => !p.set).sort((x, y) => score(y) - score(x)).slice(0, 2);
  $('#match').innerHTML = '<p>Your matches</p>' + best.map(card).join('');
};

/* ---------- Christmas season: December and the first days of January ---------- */
const today = new Date();
if (today.getMonth() === 11 || (today.getMonth() === 0 && today.getDate() <= 5)) {
  $('#season').textContent = 'The Christmas collection';
  $('#snow').innerHTML = Array.from({ length: 26 }, (_, i) =>
    `<i style="left:${(i * 37) % 100}%;animation-duration:${7 + (i % 6)}s;animation-delay:-${(i * 1.3) % 12}s;scale:${.6 + (i % 4) * .2}"></i>`).join('');
}
