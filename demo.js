const demoRead = (key, fallback) => {
  try { return JSON.parse(localStorage.getItem('zerna-demo-' + key)) ?? fallback; } catch { return fallback; }
};
const demoWrite = (key, value) => {
  try { localStorage.setItem('zerna-demo-' + key, JSON.stringify(value)); } catch {}
};
const demoBrandDefault = {name:'Зёрна', color:'#a14d32', symbol:'bean'};
let demoBrand = demoRead('brand', demoBrandDefault);
let stamps = Math.max(0, Math.min(5, Number(demoRead('stamps', 0)) || 0));
let demoOrders = demoRead('orders', []);
const panel = document.querySelector('#panelDialog');
const panelBody = document.querySelector('#panelBody');
const panelTitle = document.querySelector('#panelTitle');
const tourDialog = document.querySelector('#tourDialog');
const escapeText = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const brandSymbols = {bean:'', flower:'✿', sun:'☀'};
const originalBean = document.querySelector('.brand-icon').innerHTML;
function applyBrand() {
  document.documentElement.style.setProperty('--accent', demoBrand.color);
  const name = demoBrand.name.trim() || 'Зёрна';
  document.querySelector('.brand-name').textContent = name.toLowerCase();
  document.querySelector('.brand-icon').innerHTML = demoBrand.symbol === 'bean' ? originalBean : '<span class="symbol-mark">' + (brandSymbols[demoBrand.symbol] || '✿') + '</span>';
  document.querySelector('.header .brand').setAttribute('aria-label', name + ', на главную');
  document.querySelector('.footer .brand').innerHTML = '<span class="footer-name"></span><span class="brand-dot">.</span>';
  document.querySelector('.footer-name').textContent = name.toLowerCase();
  document.querySelector('.about-copy p').textContent = '«' + name + '» — маленькая городская кофейня для неспешных утренних встреч и коротких перерывов. Мы готовим кофе из свежих зёрен и каждый день привозим выпечку.';
  document.title = name + ' — кофейня';
  demoWrite('brand', demoBrand);
}
function showPanel(title, html) {
  panelTitle.textContent = title;
  panelBody.innerHTML = html;
  if (!panel.open) panel.showModal();
}
function renderStamps() {
  document.querySelector('#stamps').innerHTML = Array.from({length:6}, (_, i) =>
    '<span class="stamp ' + (i < stamps ? 'filled' : '') + '">' + (i === 5 ? '★' : i < stamps ? '✓' : i + 1) + '</span>').join('');
  document.querySelector('#stampText').textContent = stamps === 5 ? 'Следующий кофе бесплатно' : stamps + ' из 5 отметок';
  demoWrite('stamps', stamps);
}
function earnStamp() { stamps = Math.min(5, stamps + 1); renderStamps(); }
document.querySelector('#addStamp').addEventListener('click', () => {
  stamps = stamps === 5 ? 0 : stamps + 1;
  renderStamps();
});
function openBrand() {
  showPanel('Конструктор бренда', `<p class="panel-note">Изменения сразу появятся на этой странице в вашем браузере.</p>
    <label class="field">Название кофейни<input id="brandName" maxlength="24" value="${escapeText(demoBrand.name)}"></label>
    <label class="field">Цвет акцента<input id="brandColor" type="color" value="${escapeText(demoBrand.color)}"></label>
    <label class="field">Знак<select id="brandSymbol"><option value="bean">Кофейное зерно</option><option value="flower">Цветок</option><option value="sun">Солнце</option></select></label>
    <button class="submit" id="resetBrand">Вернуть исходный бренд</button>`);
  panelBody.querySelector('#brandSymbol').value = demoBrand.symbol;
}
panelBody.addEventListener('input', event => {
  if (event.target.id === 'brandName') demoBrand.name = event.target.value.trim() || 'Зёрна';
  else if (event.target.id === 'brandColor') demoBrand.color = event.target.value;
  else if (event.target.id === 'brandSymbol') demoBrand.symbol = event.target.value;
  else return;
  applyBrand();
});
function openBarista() {
  const seed = [
    {name:'Капучино', total:260}, {name:'Латте + круассан', total:500},
    {name:'Эспрессо', total:160}, {name:'Фильтр-кофе', total:220}
  ];
  const orders = [...demoOrders, ...seed];
  const total = orders.reduce((sum, order) => sum + order.total, 0);
  const counts = {};
  orders.forEach(order => {
    const lines = order.lines || [{name:order.name,qty:1}];
    lines.forEach(line => { counts[line.name] = (counts[line.name] || 0) + line.qty; });
  });
  const ranking = Object.entries(counts).sort((a,b) => b[1]-a[1]).slice(0,4);
  showPanel('Панель бариста', `<p class="panel-note">Демонстрационные данные в этом браузере.</p>
    <div class="metrics"><div><small>Заказов</small><strong>${orders.length}</strong></div><div><small>Выручка</small><strong>${money(total)}</strong></div><div><small>Средний чек</small><strong>${money(Math.round(total/orders.length))}</strong></div></div>
    <h3>Популярные позиции</h3><div class="ranking">${ranking.map(([name,count]) => `<div><span>${escapeText(name)} · ${count}</span><i style="width:${count/ranking[0][1]*100}%"></i></div>`).join('')}</div>
    <h3>Последние заказы</h3><div class="order-list">${orders.slice(0,6).map(order => `<div><span>${escapeText(order.name)}</span><strong>${money(order.total)}</strong></div>`).join('')}</div>
    <button class="submit" id="simulateOrder">Симулировать заказ</button>`);
}
function recordOrder(name, total, lines) {
  demoOrders.unshift({name, total, lines});
  demoOrders = demoOrders.slice(0,100);
  demoWrite('orders', demoOrders);
}
function openQR() {
  const url = location.protocol === 'file:' ? 'https://timof1311.github.io/zerna-cafe/' : location.origin + location.pathname;
  showPanel('QR-меню', `<p class="panel-note">Отсканируйте код камерой телефона, чтобы открыть меню.</p><div class="qr-box" id="qrBox"></div>
    <p class="qr-url">${escapeText(url)}</p><button class="submit" id="downloadQR">Скачать QR как SVG</button>`);
  try {
    const svg = makeQR(url);
    panelBody.querySelector('#qrBox').innerHTML = svg;
    panelBody.querySelector('#downloadQR').onclick = () => {
      const link = document.createElement('a');
      link.href = URL.createObjectURL(new Blob([svg], {type:'image/svg+xml'}));
      link.download = 'coffee-menu-qr.svg';
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    };
  } catch {
    panelBody.querySelector('#qrBox').textContent = 'Адрес слишком длинный для QR-кода.';
    panelBody.querySelector('#downloadQR').hidden = true;
  }
}
document.addEventListener('click', event => {
  const action = event.target.closest('[data-panel]')?.dataset.panel;
  if (action === 'brand') openBrand();
  if (action === 'barista') openBarista();
  if (action === 'qr') openQR();
  if (action === 'tour') startTour();
  if (event.target.closest('#resetBrand')) { demoBrand = {...demoBrandDefault}; applyBrand(); openBrand(); }
  if (event.target.closest('#simulateOrder')) { recordOrder('Капучино + круассан',399); openBarista(); }
});
document.querySelector('#closePanel').onclick = () => panel.close();
panel.addEventListener('click', event => { if (event.target === panel) panel.close(); });
const tourSteps = [
  ['.hero','Главная страница','Здесь гости знакомятся с кофейней.'],
  ['.demo-strip','Настройка бренда','Откройте конструктор и поменяйте название, цвет или знак.'],
  ['#menu','Интерактивное меню','Выберите напиток и настройте объём, молоко и сироп.'],
  ['#offer','Специальное предложение','Добавьте комбо по специальной цене.'],
  ['#loyalty','Карта гостя','Накапливайте штампы и получите шестой кофе бесплатно.'],
  ['.demo-strip','Панель бариста и QR','Посмотрите аналитику, симулируйте заказ или скачайте QR-меню.']
];
let tourIndex = 0;
function renderTour() {
  document.querySelectorAll('.tour-highlight').forEach(el => el.classList.remove('tour-highlight'));
  const [selector,title,description] = tourSteps[tourIndex];
  const target = document.querySelector(selector);
  target.classList.add('tour-highlight');
  target.scrollIntoView({block:'center', behavior:'smooth'});
  document.querySelector('#tourBody').innerHTML = `<span class="demo-label">ШАГ ${tourIndex+1} / ${tourSteps.length}</span>
    <h3>${title}</h3><p>${description}</p><div class="tour-buttons"><button id="endTour">Закрыть</button><button id="nextTour">${tourIndex === tourSteps.length-1 ? 'Завершить' : 'Далее →'}</button></div>`;
}
function startTour() { tourIndex = 0; renderTour(); tourDialog.show(); }
document.querySelector('#tourBody').addEventListener('click', event => {
  if (event.target.closest('#endTour')) tourDialog.close();
  if (event.target.closest('#nextTour')) {
    if (tourIndex === tourSteps.length-1) tourDialog.close();
    else { tourIndex++; renderTour(); }
  }
});
tourDialog.addEventListener('close', () => document.querySelectorAll('.tour-highlight').forEach(el => el.classList.remove('tour-highlight')));
let offerEnd = Number(demoRead('offerEnd', 0));
if (!offerEnd) { offerEnd = Date.now() + 15*60*1000; demoWrite('offerEnd',offerEnd); }
function updateOffer() {
  const seconds = Math.max(0, Math.ceil((offerEnd-Date.now())/1000));
  document.querySelector('#offerTimer').textContent = seconds ? 'До конца демо: ' + String(Math.floor(seconds/60)).padStart(2,'0') + ':' + String(seconds%60).padStart(2,'0') : 'Акция завершена';
  const button = document.querySelector('#addCombo');
  button.textContent = seconds ? 'Заказать за 399 ₽ ↗' : 'Запустить демо снова';
}
document.querySelector('#addCombo').addEventListener('click', () => {
  if (Date.now() >= offerEnd) { offerEnd = Date.now()+15*60*1000; demoWrite('offerEnd',offerEnd); updateOffer(); }
  else { addCartItem({id:'combo', name:'Капучино + круассан', price:399, coffee:true}); notify('Комбо добавлено в корзину'); }
});
applyBrand();
renderStamps();
updateOffer();
setInterval(updateOffer,1000);
