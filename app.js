const menu = [
  {id:'cappuccino', name:'Капучино', category:'coffee', label:'Кофе · 250 мл', description:'Эспрессо и нежное взбитое молоко.', price:260},
  {id:'latte', name:'Латте', category:'coffee', label:'Кофе · 350 мл', description:'Мягкий молочный кофе с двойным эспрессо.', price:290},
  {id:'espresso', name:'Эспрессо', category:'coffee', label:'Кофе · 40 мл', description:'Яркий насыщенный шот свежей обжарки.', price:160},
  {id:'filter', name:'Фильтр-кофе', category:'coffee', label:'Кофе · 300 мл', description:'Чистый вкус и аромат зёрен дня.', price:220},
  {id:'tea', name:'Чай', category:'other', label:'Напитки · 400 мл', description:'Листовой чай на выбор: чёрный или зелёный.', price:190},
  {id:'croissant', name:'Круассан', category:'food', label:'Выпечка', description:'Слоёный круассан на сливочном масле.', price:210},
  {id:'dessert', name:'Десерт дня', category:'food', label:'Десерты', description:'Свежий десерт от нашей пекарни.', price:320}
];
const products = document.querySelector('#products');
const dialog = document.querySelector('#cartDialog');
const cartBody = document.querySelector('#cartBody');
const money = value => new Intl.NumberFormat('ru-RU').format(value) + ' ₽';
let cart = {};
try {
  const saved = JSON.parse(localStorage.getItem('zerna-cart') || '{}');
  for (const item of menu) {
    if (Number.isInteger(saved[item.id]) && saved[item.id] > 0) cart[item.id] = Math.min(saved[item.id], 99);
  }
} catch {}
let filter = 'all';
let toastTimer;
function persist() {
  try { localStorage.setItem('zerna-cart', JSON.stringify(cart)); } catch {}
  document.querySelector('#cartCount').textContent = Object.values(cart).reduce((a,b) => a+b, 0);
}
function notify(message) {
  const toast = document.querySelector('#toast');
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 1800);
}
function renderMenu() {
  products.innerHTML = menu.filter(item => filter === 'all' || item.category === filter).map(item =>
    `<article class="product">
      <img src="assets/${item.id}.jpg" alt="${item.name}" loading="lazy">
      <div class="product-info"><span class="product-tag">${item.label}</span>
      <h3>${item.name}</h3><p>${item.description}</p>
      <div class="product-bottom"><span class="price">${money(item.price)}</span>
      <button class="add" data-add="${item.id}" aria-label="Добавить ${item.name} в корзину">+</button></div></div>
    </article>`).join('');
}
function changeQuantity(id, amount) {
  if (!menu.some(item => item.id === id)) return;
  const next = Math.min(99, (cart[id] || 0) + amount);
  if (next <= 0) delete cart[id]; else cart[id] = next;
  persist();
}
document.querySelector('.filters').addEventListener('click', event => {
  const button = event.target.closest('[data-filter]');
  if (!button) return;
  filter = button.dataset.filter;
  document.querySelectorAll('[data-filter]').forEach(tab => {
    const active = tab === button;
    tab.classList.toggle('active', active);
    tab.setAttribute('aria-pressed', String(active));
  });
  renderMenu();
});
products.addEventListener('click', event => {
  const button = event.target.closest('[data-add]');
  if (!button) return;
  changeQuantity(button.dataset.add, 1);
  notify('Добавлено в корзину');
});
function renderCart() {
  const items = menu.filter(item => cart[item.id]);
  if (!items.length) {
    cartBody.innerHTML = '<p class="empty">Корзина пока пуста. Добавьте напиток или выпечку из меню.</p><button class="submit" id="backToMenu">Перейти к меню</button>';
    return;
  }
  const total = items.reduce((sum,item) => sum + item.price * cart[item.id], 0);
  cartBody.innerHTML = items.map(item => `<div class="cart-row"><div><strong>${item.name}</strong><small>${money(item.price * cart[item.id])}</small></div>
    <div class="qty"><button data-change="${item.id}" data-step="-1" aria-label="Убрать одну позицию">−</button><span>${cart[item.id]}</span>
    <button data-change="${item.id}" data-step="1" aria-label="Добавить одну позицию">+</button></div></div>`).join('') +
    `<div class="total"><span>Итого</span><span>${money(total)}</span></div>
    <form class="checkout" id="checkout"><label for="customerName">Имя для заказа</label>
    <input id="customerName" name="customerName" required maxlength="60" placeholder="Как к вам обращаться" autocomplete="given-name">
    <label for="pickup">Получение</label><select id="pickup" name="pickup"><option>С собой, как можно скорее</option><option>В кофейне, как можно скорее</option></select>
    <button class="submit" type="submit">Подтвердить демо-заказ</button>
    <p class="empty" style="font-size:12px;margin-top:8px">Демонстрация. Оплата и передача заказа в кофейню не выполняются.</p></form>`;
}
document.querySelector('#openCart').addEventListener('click', () => { renderCart(); dialog.showModal(); });
document.querySelector('#closeCart').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
cartBody.addEventListener('click', event => {
  const change = event.target.closest('[data-change]');
  if (change) {
    const id = change.dataset.change;
    const step = change.dataset.step;
    changeQuantity(id, Number(step));
    renderCart();
    cartBody.querySelector(`[data-change="${id}"][data-step="${step}"]`)?.focus();
  }
  if (event.target.closest('#backToMenu')) {
    dialog.close();
    document.querySelector('#menu').scrollIntoView();
  }
});
cartBody.addEventListener('submit', event => {
  if (event.target.id !== 'checkout') return;
  event.preventDefault();
  const name = new FormData(event.target).get('customerName').trim();
  if (!name) { document.querySelector('#customerName').focus(); return; }
  const pickup = new FormData(event.target).get('pickup');
  cart = {};
  persist();
  cartBody.innerHTML = '<div class="success"><h3>Демо-заказ оформлен</h3><p id="confirmation"></p></div><button class="submit" id="finish">Готово</button>';
  cartBody.querySelector('#confirmation').textContent = `${name}, спасибо! ${pickup}. Реальный заказ не отправлен.`;
});
cartBody.addEventListener('click', event => { if (event.target.closest('#finish')) dialog.close(); });
persist();
renderMenu();
