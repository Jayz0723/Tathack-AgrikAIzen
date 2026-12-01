// Shared navigation and overview. All figures come from the current account's data.
function workspaceLinks() {
  const common = [
    ['home', 'home', t('Bahay', 'Home')],
    ['community', 'community', t('Pamayanan', 'Community')],
    ['profile', 'profile', t('Aking account', 'My account')]
  ];
  const role = state.user?.role;
  const work = role === 'buyer' ? [
    ['harvests', 'market', t('Mga ani', 'Harvests')],
    ['offers', 'bell', t('Mga alok', 'Deals & offers')],
    ['premium', 'search', t('Pagkuha ng supply', 'Sourcing workspace')]
  ] : role === 'logistics' ? [
    ['logistics', 'market', t('Mga biyahe', 'Delivery jobs')]
  ] : role === 'coop' ? [
    ['assisted', 'plus', t('Tulong sa miyembro', 'Member assistance')],
    ['logistics', 'market', t('Transportasyon', 'Transport')]
  ] : [
    ['submit', 'plus', t('Ilista ang ani', 'List a harvest')],
    ['buyers', 'market', t('Mga mamimili', 'Find buyers')],
    ['offers', 'bell', t('Mga alok', 'Buyer offers')]
  ];
  const tools = [
    ['prices', 'trend', t('Presyo ngayon', 'Today’s prices')],
    ['estimate', 'sparkle', t('Tantiya ng presyo', 'Price estimator')],
    ['intelligence', 'trend', t('Pagsusuri ng merkado', 'Market intelligence')],
    ['plan', 'calendar', t('Plano sa pagtatanim', 'Crop planning')],
    ['coops', 'community', t('Kooperatiba', 'Cooperatives')],
    ['oversupply', 'book', t('Gabay sa sobrang ani', 'Harvest guide')]
  ];
  return {main: [common[0], ...work, ...common.slice(1)], tools};
}

function workspaceNavigation() {
  const groups = workspaceLinks();
  const current = state.page === 'listingEstimate' ? 'submit' : state.page;
  const links = items => items.map(([page, symbol, label]) => `<button type="button" data-route="${page}" onclick="go('${page}')" ${current === page ? 'aria-current="page"' : ''}>${icon(symbol,21)}<span>${label}</span></button>`).join('');
  return `<aside class="workspace-sidebar"><a class="workspace-brand" href="#home" onclick="event.preventDefault();go('home')"><img src="assets/logo.jpg" alt="" width="34" height="34"><span>AgrikAIzen</span></a><nav aria-label="${t('Menu sa desktop','Desktop menu')}">${links(groups.main)}<div class="workspace-nav-label">${t('Mga kasangkapan','Tools')}</div>${links(groups.tools)}${state.user?.localOnly ? links([['offlineGuide','book',t('Gabay sa offline','Offline guide')]]) : ''}</nav><div class="workspace-account">${icon('profile',21)}<div><b>${esc(state.user.name || '')}</b><small>${roleName(state.user.role)}</small></div></div></aside>`;
}

function workspaceCropPrices(crop) {
  const listings = marketData().listings.filter(l => l.crop === crop.id && l.status === 'available' && Number(l.availableQuantity ?? l.quantity) > 0);
  const values = listings.map(l => Number(l.price)).filter(n => Number.isFinite(n) && n > 0);
  const low = values.length ? Math.min(...values) : crop.base;
  const high = values.length ? Math.max(...values) : crop.base;
  const source = values.length ? (state.user?.localOnly ? t('Mga halimbawang listing','Sample listings') : t('Mga aktibong listing','Active listings')) : t('Gabay na presyo','Guide price');
  return {low, high, source, price: low === high ? money(low) : `${money(low)}–${money(high)}`};
}

const workspacePreviousHome = home;
home = function() {
  if (state.user?.role !== 'farmer') return workspacePreviousHome();
  const data = marketData();
  const own = data.listings.filter(l => l.farmerId === state.user.id && l.status === 'available' && Number(l.availableQuantity ?? l.quantity) > 0);
  const pending = myOffers().filter(o => o.status === 'pending');
  const drafts = (data.drafts || []).filter(d => d.farmerId === state.user.id);
  const services = [
    ['intelligence','trend',t('Suriin ang merkado','Market intelligence'),t('Presyo, demand at panahon','Prices, demand and weather')],
    ['plan','calendar',t('Plano sa pagtatanim','Crop planning'),t('Magtakda ng tanim at ani','Plan planting and harvest dates')],
    ['coops','community',t('Mga kooperatiba','Cooperatives'),t('Mga katuwang sa iyong lugar','Find support in your area')],
    ['oversupply','book',t('Gabay sa sobrang ani','Harvest guide'),t('Pagproseso at pag-iimbak','Processing and storage advice')]
  ];
  return `<section class="page dashboard workspace-home">${header()}
    <div class="home-actions"><button class="btn" onclick="go('submit')">${icon('plus',22)}${t('Ilista ang ani','List a harvest')}</button><button class="btn ghost" onclick="go('buyers')">${icon('market',22)}${t('Hanap mamimili','Find buyers')}</button></div>
    <div class="farm-summary" aria-label="${t('Buod ng aking bukid','My farm summary')}">
      <button onclick="go('profile')"><strong>${own.length}</strong><span>${t('Aktibong listing','Active listings')}</span>${icon('chevron',17)}</button>
      <button onclick="go('offers')"><strong>${pending.length}</strong><span>${t('Bagong alok','Offers to review')}</span>${icon('chevron',17)}</button>
      <button onclick="go('submit')"><strong>${drafts.length}</strong><span>${t('Mga draft','Saved drafts')}</span>${icon('chevron',17)}</button>
    </div>
    <div class="home-columns"><div class="home-main"><section class="overview-panel"><div class="section-title"><div><h2>${t('Presyo ngayon','Today’s prices')}</h2><p>${t('Tingnan ang presyo bago magbenta.','Check the market before you sell.')}</p></div><button class="link" onclick="go('prices')">${t('Lahat','View all')}${icon('chevron',18)}</button></div>
    <div class="home-price-list">${crops.slice(0,3).map(c => {const price=workspaceCropPrices(c);return `<button class="home-price" onclick="openPriceEstimator('${c.id}',${price.low},${price.high})">${cropPhoto(c,'home-price-photo')}<span><b>${esc(cropName(c.id))}</b><small>${price.source}</small></span><strong>${price.price}<small>/kg</small></strong>${icon('chevron',18)}</button>`}).join('')}</div><button class="home-estimate" onclick="go('estimate')">${icon('sparkle',21)}<span>${t('Tantiyahin ang halaga ng iyong ani','Estimate your harvest’s value')}</span>${icon('chevron',18)}</button></section>
    <section class="home-tools"><div class="section-title"><h2>${t('Para sa iyong bukid','Farm tools')}</h2></div><div class="tool-grid">${services.map(([page,symbol,title,description]) => `<button class="tool-card" onclick="go('${page}')">${icon(symbol,23)}<span><b>${title}</b><small>${description}</small></span>${icon('chevron',18)}</button>`).join('')}</div></section></div>
    <aside class="home-side"><section class="overview-panel next-steps"><div class="section-title"><h2>${t('Susunod na hakbang','Next steps')}</h2></div>
      <div class="next-step"><span class="step-icon">${icon('bell',22)}</span><div><h3>${pending.length ? t(`${pending.length} alok na susuriin`,`${pending.length} ${pending.length===1?'offer':'offers'} to review`) : t('Wala pang bagong alok','No offers waiting')}</h3><p>${pending.length ? t('Ihambing ang presyo at dami bago tumanggap.','Compare the price and quantity before accepting.') : t('Dito makikita kung may alok sa iyong ani.','New offers for your harvest will appear here.')}</p><button class="link" onclick="go('offers')">${t('Tingnan ang mga alok','Open buyer offers')} →</button></div></div>
      <div class="next-step"><span class="step-icon">${icon('plus',22)}</span><div><h3>${drafts.length ? t('Ituloy ang iyong listing','Finish your listing') : t('Ihanda ang susunod na ani','Prepare your next harvest')}</h3><p>${drafts.length ? t('Naka-save ang iyong mga draft sa paglista ng ani.','Your saved drafts are ready in List a harvest.') : t('Maglista ng sariwa o inaasahang ani.','List a fresh harvest or one that is still growing.')}</p><button class="link" onclick="go('submit')">${drafts.length ? t('Tingnan ang mga draft','View saved drafts') : t('Magsimula ng listing','Start a listing')} →</button></div></div>
    </section><section class="community-note">${icon('community',25)}<h3>${t('Kasama ang pamayanan','Stay connected')}</h3><p>${t('Magbahagi ng balita at magtanong sa kapwa magsasaka.','Share an update or ask other farmers a question.')}</p><button class="link" onclick="go('community')">${t('Buksan ang pamayanan','Open community')} →</button></section>${state.user?.localOnly ? `<button class="offline-guide-link" onclick="go('offlineGuide')">${icon('book',21)}${t('Gabay sa offline practice','Offline practice guide')}${icon('chevron',18)}</button>` : ''}</aside></div></section>`;
};

function workspacePriceRows(query = '') {
  const search = query.trim().toLocaleLowerCase();
  const matches = crops.filter(c => `${c.id} ${c.fil} ${c.en}`.toLocaleLowerCase().includes(search));
  if (!matches.length) return `<div class="price-empty"><h2>${t('Walang tugmang pananim','No crops found')}</h2><p>${t('Subukan ang ibang pangalan, tulad ng palay o mais.','Try another name, such as rice or corn.')}</p><button class="btn soft" onclick="clearPriceSearch()">${t('Ipakita lahat','Show all crops')}</button></div>`;
  return matches.map(c => {const price=workspaceCropPrices(c),name=cropName(c.id);return `<button type="button" class="card price-list-item" onclick="openPriceEstimator('${c.id}',${price.low},${price.high})" aria-label="${esc(t(`Tantiyahin ang presyo ng ${name}`,`Estimate the price of ${name}`))}">${cropPhoto(c,'price-list-photo')}<span class="price-list-copy"><b>${esc(name)}</b><small>${price.source}</small></span><strong>${price.price}<small>/${t('kilo','kg')}</small></strong><span class="price-card-arrow" aria-hidden="true">${icon('chevron',24)}</span></button>`}).join('');
}

function filterWorkspacePrices(value) {
  state.priceSearch = value;
  const list = document.getElementById('workspacePriceList');
  if (list) list.innerHTML = workspacePriceRows(value);
  const count = document.getElementById('priceSearchCount');
  if (count) count.textContent = t(`${list.querySelectorAll('.price-list-item').length} produkto`,`${list.querySelectorAll('.price-list-item').length} products`);
}
function clearPriceSearch() {
  const input = document.getElementById('priceSearch');
  if (input) { input.value = ''; input.focus(); }
  filterWorkspacePrices('');
  if (typeof offlineSaveForm === 'function') offlineSaveForm();
}

pricesPage = function() {
  // Use the saved field value when returning from an estimate or after a reload.
  const query = typeof offlineGet === 'function' ? offlineGet('form:prices',{}).priceSearch ?? state.priceSearch ?? '' : state.priceSearch || '';
  const rows = workspacePriceRows(query);
  const count = (rows.match(/price-list-item/g)||[]).length;
  return `<section class="page soft-page prices-page">${pageTop(t('Presyo ngayon','Today’s prices'))}<p class="page-intro">${t('Pumili ng produkto para tantiyahin ang halaga ng iyong ani. Kumpirmahin ang huling presyo sa buyer.','Choose a product to estimate your harvest’s value. Confirm the final price with your buyer.')}</p><div class="price-search"><label for="priceSearch">${t('Hanapin ang pananim','Find a crop')}</label><div>${icon('search',22)}<input type="search" id="priceSearch" value="${esc(query)}" oninput="filterWorkspacePrices(this.value)" placeholder="${t('hal. palay, kamatis, mais','e.g. rice, tomato, corn')}" autocomplete="off"></div><small id="priceSearchCount" role="status">${t(`${count} produkto`,`${count} products`)}</small></div><div id="workspacePriceList" class="price-list">${rows}</div><button class="btn soft wide" onclick="go('intelligence')">${icon('trend',22)}${t('Suriin ang supply, demand at trend','Explore supply, demand and trends')}</button></section>`;
};
