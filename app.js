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
const customize = document.querySelector('#customDialog');
const money = value => new Intl.NumberFormat('ru-RU').format(value) + ' ₽';
let cart = [];
let filter = 'all';
let toastTimer;
function persistCart() {
  demoWrite('cart',cart);
  document.querySelector('#cartCount').textContent = cart.reduce((sum,item) => sum + item.qty,0);
}
const savedCart = demoRead('cart',[]);
if (Array.isArray(savedCart)) cart = savedCart.filter(item => item && typeof item.name === 'string' && Number.isFinite(item.price) && item.price >= 0 && Number.isInteger(item.qty) && item.qty > 0 && item.qty <= 99);
function notify(message) {
  const toast = document.querySelector('#toast');
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'),1800);
}
function addCartItem(item) {
  const key = item.id + '|' + item.name;
  const existing = cart.find(row => row.key === key);
  if (existing) existing.qty = Math.min(99,existing.qty+1);
  else cart.push({...item,key,qty:1});
  persistCart();
}
function renderMenu() {
  products.innerHTML = menu.filter(item => filter === 'all' || item.category === filter).map(item =>
    `<article class="product">
      <img src="assets/${item.id}.jpg" alt="${item.name}" loading="lazy">
      <div class="product-info"><span class="product-tag">${item.label}</span>
      <h3>${item.name}</h3><p>${item.description}</p>
      <div class="product-bottom"><span class="price">${money(item.price)}</span>
      <button class="add" data-add="${item.id}" aria-label="Добавить ${item.name}">+</button></div></div>
    </article>`).join('');
}
document.querySelector('.filters').addEventListener('click', event => {
  const button = event.target.closest('[data-filter]');
  if (!button) return;
  filter = button.dataset.filter;
  document.querySelectorAll('[data-filter]').forEach(tab => {
    tab.classList.toggle('active',tab === button);
    tab.setAttribute('aria-pressed',String(tab === button));
  });
  renderMenu();
});
let selectedCoffee;
const sizeOption = document.querySelector('#coffeeSize');
const milkOption = document.querySelector('#coffeeMilk');
const syrupOption = document.querySelector('#coffeeSyrup');
function coffeePrice() {
  return selectedCoffee.price + Number(sizeOption.value) + Number(milkOption.value) + Number(syrupOption.value);
}
function updateCoffeePrice() {
  document.querySelector('#customPrice').textContent = money(coffeePrice());
  document.querySelector('#previewLiquid').style.height = sizeOption.value === '70' ? '90%' : '68%';
  document.querySelector('#previewLiquid').style.background = milkOption.value === '40' ? '#caa46d' : milkOption.value === '50' ? '#dbc5a0' : '#96623e';
  const recipe = [sizeOption,milkOption,syrupOption].map(select => select.selectedOptions[0].dataset.label).filter(Boolean);
  document.querySelector('#previewRecipe').textContent = selectedCoffee.name + ' · ' + recipe.join(' · ');
}
function openCoffee(item) {
  selectedCoffee = item;
  document.querySelector('#customTitle').textContent = 'Собери свой ' + item.name.toLowerCase();
  document.querySelector('#customPhoto').src = 'assets/' + item.id + '.jpg';
  document.querySelector('#customPhoto').alt = item.name;
  document.querySelector('#coffeeForm').reset();
  updateCoffeePrice();
  customize.showModal();
}
products.addEventListener('click', event => {
  const button = event.target.closest('[data-add]');
  if (!button) return;
  const item = menu.find(row => row.id === button.dataset.add);
  if (item.category === 'coffee') openCoffee(item);
  else { addCartItem(item); notify('Добавлено в корзину'); }
});
document.querySelector('#coffeeForm').addEventListener('change',updateCoffeePrice);
document.querySelector('#coffeeForm').addEventListener('submit', event => {
  event.preventDefault();
  const labels = [sizeOption,milkOption,syrupOption].map(select => select.selectedOptions[0].dataset.label).filter(Boolean);
  addCartItem({id:selectedCoffee.id, name:selectedCoffee.name + (labels.length ? ' · ' + labels.join(', ') : ''), price:coffeePrice(),coffee:true});
  customize.close();
  notify('Напиток добавлен в корзину');
});
document.querySelector('#closeCustom').onclick = () => customize.close();
function renderCart() {
  if (!cart.length) {
    cartBody.innerHTML = '<p class="empty">Корзина пока пуста.</p><button class="submit" id="backToMenu">Перейти к меню</button>';
    return;
  }
  const total = cart.reduce((sum,item) => sum+item.price*item.qty,0);
  const reward = stamps === 5 && cart.some(item => item.coffee && item.id !== 'combo');
  const discount = reward ? Math.max(...cart.filter(item => item.coffee && item.id !== 'combo').map(item => item.price)) : 0;
  cartBody.innerHTML = cart.map((item,index) => `<div class="cart-row"><div><strong>${escapeText(item.name)}</strong><small>${money(item.price*item.qty)}</small></div>
    <div class="qty"><button data-index="${index}" data-step="-1" aria-label="Убрать одну позицию">−</button><span>${item.qty}</span>
    <button data-index="${index}" data-step="1" aria-label="Добавить одну позицию">+</button></div></div>`).join('') +
    (reward ? `<p class="panel-note">Подарок по карте гостя: −${money(discount)}</p>` : '') +
    `<div class="total"><span>Итого</span><span>${money(total-discount)}</span></div>
    <form class="checkout" id="checkout"><label for="customerName">Имя для заказа</label>
    <input id="customerName" name="customerName" required maxlength="60" placeholder="Как к вам обращаться" autocomplete="given-name">
    <label for="pickup">Получение</label><select id="pickup" name="pickup"><option>С собой</option><option>В кофейне</option></select>
    <button class="submit" type="submit">Подтвердить демо-заказ</button>
    <p class="panel-note">Оплата и передача заказа в кофейню не выполняются.</p></form>`;
}
document.querySelector('#openCart').onclick = () => { renderCart(); dialog.showModal(); };
document.querySelector('#closeCart').onclick = () => dialog.close();
dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
cartBody.addEventListener('click', event => {
  const change = event.target.closest('[data-index]');
  if (change) {
    const index = Number(change.dataset.index);
    cart[index].qty = Math.min(99,cart[index].qty+Number(change.dataset.step));
    if (cart[index].qty <= 0) cart.splice(index,1);
    persistCart(); renderCart();
  }
  if (event.target.closest('#backToMenu')) { dialog.close(); document.querySelector('#menu').scrollIntoView(); }
  if (event.target.closest('#finish')) dialog.close();
});
cartBody.addEventListener('submit', event => {
  if (event.target.id !== 'checkout') return;
  event.preventDefault();
  const name = new FormData(event.target).get('customerName').trim();
  if (!name) { document.querySelector('#customerName').focus(); return; }
  const total = cart.reduce((sum,item) => sum+item.price*item.qty,0);
  const eligible = cart.filter(item => item.coffee && item.id !== 'combo');
  const reward = stamps === 5 && eligible.length > 0;
  const discount = reward ? Math.max(...eligible.map(item => item.price)) : 0;
  recordOrder(cart.map(item => item.name + ' × ' + item.qty).join(', '),total-discount,cart.map(item => ({name:item.name.split(' · ')[0],qty:item.qty})));
  if (reward) { stamps = 0; renderStamps(); }
  else if (eligible.length) earnStamp();
  cart = []; persistCart();
  cartBody.innerHTML = '<div class="success"><h3>Демо-заказ оформлен</h3><p id="confirmation"></p></div><button class="submit" id="finish">Готово</button>';
  cartBody.querySelector('#confirmation').textContent = name + ', спасибо! Заказ появился в демо-панели бариста.';
});
persistCart();
renderMenu();
