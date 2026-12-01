const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function fixture(localOnly = false) {
  const data = {listings:[], offers:[], drafts:[]};
  const crops = [{id:'palay',fil:'Palay',en:'Rice (palay)',base:27},{id:'kamatis',fil:'Kamatis',en:'Tomato',base:52}];
  const state = {user:{id:'farmer-1',role:'farmer',name:'Farm Owner',localOnly},lang:'en',page:'home'};
  const context = vm.createContext({state,crops,home:()=>'',header:()=>'',marketData:()=>data,myOffers:()=>data.offers.filter(o=>o.farmerId===state.user.id),t:(fil,en)=>state.lang==='en'?en:fil,
    cropName:id=>{const c=crops.find(c=>c.id===id);return state.lang==='en'?c.en:c.fil},money:n=>`₱${n.toFixed(2)}`,icon:()=>'',cropPhoto:()=>'',esc:s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),roleName:r=>r});
  vm.runInContext(fs.readFileSync(path.join(__dirname,'../js/workspace.js'),'utf8'),context);
  return {state,data,context,run:script=>vm.runInContext(script,context)};
}

test('price overview excludes sold, exhausted and invalid-priced listings and labels fallback prices',()=>{
  const f=fixture();
  f.data.listings=[
    {crop:'palay',status:'available',availableQuantity:100,price:24},
    {crop:'palay',status:'available',quantity:30,price:'25.5'},
    {crop:'palay',status:'sold',quantity:100,price:2},
    {crop:'palay',status:'available',availableQuantity:0,quantity:100,price:80},
    {crop:'palay',status:'available',quantity:100,price:'invalid'}
  ];
  const price=f.run('workspaceCropPrices(crops[0])');
  assert.equal(price.low,24);assert.equal(price.high,25.5);assert.equal(price.source,'Active listings');
  const fallback=f.run('workspaceCropPrices(crops[1])');
  assert.equal(fallback.low,52);assert.equal(fallback.source,'Guide price');
  f.state.user.localOnly=true;assert.equal(f.run('workspaceCropPrices(crops[0]).source'),'Sample listings');
});

test('home summary counts only this farmer’s available listings, pending offers and saved drafts',()=>{
  const f=fixture();
  f.data.listings=[{farmerId:'farmer-1',status:'available',quantity:50},{farmerId:'another-farmer',status:'available',quantity:50},{farmerId:'farmer-1',status:'available',quantity:100,availableQuantity:0}];
  f.data.offers=[{farmerId:'farmer-1',status:'pending'},{farmerId:'another-farmer',status:'pending'},{farmerId:'farmer-1',status:'accepted'}];
  f.data.drafts=[{farmerId:'farmer-1'},{farmerId:'another-farmer'}];
  const html=f.run('home()');
  assert.match(html,/<strong>1<\/strong><span>Active listings/);
  assert.match(html,/<strong>1<\/strong><span>Offers to review/);
  assert.match(html,/<strong>1<\/strong><span>Saved drafts/);
  assert.match(html,/1 offer to review/);
});

test('crop search accepts English or Filipino names and does not echo untrusted search input',()=>{
  const f=fixture();
  assert.match(f.run("workspacePriceRows('  RICE  ')"),/Rice \(palay\)/);
  assert.doesNotMatch(f.run("workspacePriceRows('palay')"),/Tomato/);
  assert.match(f.run("workspacePriceRows('kamatis')"),/Tomato/);
  const empty=f.run(`workspacePriceRows('<img src=x onerror=alert(1)>')`);
  assert.match(empty,/No crops found/);assert.doesNotMatch(empty,/onerror/);
  f.state.lang='fil';assert.match(f.run("workspacePriceRows('rice')"),/Palay/);
});

test('desktop navigation follows account role and highlights the listing review as the listing task',()=>{
  const f=fixture();
  for(const [role,expected] of [['farmer','submit'],['buyer','harvests'],['logistics','logistics'],['coop','assisted']]){
    f.state.user.role=role;
    const pages=Array.from(f.run('workspaceLinks().main'),item=>item[0]);
    assert.ok(pages.includes(expected));
    if(role!=='farmer')assert.ok(!pages.includes('submit'));
  }
  f.state.user.role='farmer';f.state.page='listingEstimate';
  assert.match(f.run('workspaceNavigation()'),/data-route="submit"[^>]*aria-current="page"/);
});
