const $=s=>document.querySelector(s);
const brl=c=>(c/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const esc=s=>String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const store={get(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
let st=null,cfg={zones:[],whatsapp:'',name:''},products=[],cart=store.get('bdc_cart',{}),cat='';

const glyph=c=>{
  const k=/^Cerveja/.test(c)?'b':/^Vinho/.test(c)?'w':/Conveni/.test(c)?'i':/Energ|Drinks|Refri/.test(c)?'c':/Cigarr/.test(c)?'g':'x';
  const col={b:'#ffb020',w:'#b0305a',i:'#7ea6ff',c:'#2d6bff',x:'#c98a4b',g:'#d9d2c3'}[k];
  if(k==='b')return `<svg viewBox="0 0 48 48" fill="none"><path d="M13 12h16v28a3 3 0 0 1-3 3H16a3 3 0 0 1-3-3z" fill="${col}"/><path d="M29 18h5a4 4 0 0 1 4 4v6a4 4 0 0 1-4 4h-5" stroke="${col}" stroke-width="3"/><path d="M12 12c0-5 6-6 8-3 2-4 9-3 9 3z" fill="#f7f1e3"/></svg>`;
  if(k==='w')return `<svg viewBox="0 0 48 48" fill="${col}"><path d="M20 4h8v10c4 3 6 6 6 11v16a3 3 0 0 1-3 3H17a3 3 0 0 1-3-3V25c0-5 2-8 6-11z"/></svg>`;
  if(k==='i')return `<svg viewBox="0 0 48 48" fill="none" stroke="${col}" stroke-width="3"><path d="M8 18l16-8 16 8v16l-16 8-16-8z"/><path d="M8 18l16 8 16-8M24 26v16"/></svg>`;
  if(k==='g')return `<svg viewBox="0 0 48 48" fill="none"><rect x="6" y="28" width="26" height="7" rx="1.5" fill="${col}"/><rect x="32" y="28" width="10" height="7" rx="1.5" fill="#e08a3c"/><path d="M38 22c0-4 4-4 4-8M33 22c0-3 3-4 3-7" stroke="${col}" stroke-width="2.5" stroke-linecap="round"/></svg>`;
  if(k==='c')return `<svg viewBox="0 0 48 48" fill="${col}"><rect x="13" y="8" width="22" height="34" rx="4"/><rect x="15" y="4" width="18" height="5" rx="2" fill="#7ea6ff"/></svg>`;
  return `<svg viewBox="0 0 48 48" fill="${col}"><path d="M18 3h12v7l4 6v25a4 4 0 0 1-4 4H18a4 4 0 0 1-4-4V16l4-6z"/></svg>`;
};

function tileInner(p){
  if(p.image_url)return `<img src="${esc(p.image_url)}" alt="" loading="lazy">`;
  const b=(cfg.brands||[]).find(z=>norm(z.name)===norm(p.brand));
  return b?badge(b,true):glyph(p.category);
}

const stockOf=p=>p.stock==null?null:Math.max(0,Math.floor(Number(p.stock)));
const maxQty=p=>{const s=stockOf(p);return s===null?99:Math.min(99,s)};
function fixCart(){for(const id of Object.keys(cart)){const p=products.find(x=>x.id==id);if(!p){delete cart[id];continue}const m=maxQty(p);if(m<1)delete cart[id];else if(cart[id]>m)cart[id]=m}}
async function refreshProducts(){
  try{const n=await fetch('/api/products',{cache:'no-store'}).then(r=>r.json());if(!Array.isArray(n))return;
    const sig=a=>a.map(p=>p.id+':'+p.stock).join();const changed=sig(n)!==sig(products);
    products=n;store.set('bdc_cache',{c:cfg,p:products});fixCart();if(changed)render()}catch(e){}
}
function rowHtml(p){
  const q=cart[p.id]||0,s=stockOf(p),out=s===0,low=s!==null&&s>0&&s<=3;
  return `<div class="row${out?' out':''}"><div class="tile">${tileInner(p)}</div>
  <div class="info"><h3>${esc(p.name)}</h3>${p.description?`<small>${esc(p.description)}</small>`:''}<div class="price">${brl(p.price_cents)}</div>${low?`<span class="lowtag">🔥 ${s===1?'Último!':'Os '+s+' últimos!'}</span>`:''}</div>
  <button class="fav ${favs.has(p.id)?'on':''}" data-fav="${p.id}" aria-label="${favs.has(p.id)?'Tirar dos favoritos':'Favoritar'} ${esc(p.name)}" aria-pressed="${favs.has(p.id)}">${favs.has(p.id)?'♥':'♡'}</button>
  ${out?'<span class="soldout">Esgotado</span>':q?`<div class="step"><button data-m="${p.id}" aria-label="Tirar um ${esc(p.name)}">−</button><span>${q}</span><button data-a="${p.id}" aria-label="Adicionar mais um ${esc(p.name)}" ${q>=maxQty(p)?'disabled':''}>+</button></div>`:`<button class="add" data-a="${p.id}" aria-label="Adicionar ${esc(p.name)}">+</button>`}</div>`;
}
function render(){
  const cats=[...new Set(products.map(p=>p.category))];
  $('#chips').innerHTML=cats.map(c=>`<a class="chip ${c===cat?'on':''}" href="#c-${encodeURIComponent(c)}" data-c="${esc(c)}">${esc(c)}</a>`).join('');
  $('#menu').innerHTML=cats.length?cats.map(c=>`<h2 class="cat" id="c-${encodeURIComponent(c)}">${esc(c)}</h2>`+products.filter(p=>p.category===c).map(rowHtml).join('')).join(''):'<div class="empty">Nenhum produto disponível agora.</div>';
  bar();
  if(sOpen)renderSearch();
}

let sOpen=false,sBrand='';
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function badge(b,big){
  const sz=big?'width:100%;height:100%;border-radius:0;font-size:26px;':'';
  if(b.logo_url)return `<span class="lg" style="${sz}background:#fff"><img src="${esc(b.logo_url)}" alt=""></span>`;
  const bg=/^#[0-9a-f]{6}$/i.test(b.color||'')?b.color:'#2d6bff',h=bg.slice(1);
  const L=(parseInt(h.slice(0,2),16)*299+parseInt(h.slice(2,4),16)*587+parseInt(h.slice(4,6),16)*114)/1000;
  return `<span class="lg" style="${sz}background:${bg};color:${L>150?'#111':'#fff'}">${esc(b.name.slice(0,2).toUpperCase())}</span>`;
}
function renderSearch(){
  const q=norm($('#sq').value.trim()),box=$('#sres');
  if(q){
    const r=products.filter(p=>norm(p.name+' '+p.brand+' '+p.category+' '+p.description).includes(q));
    box.innerHTML=r.length?r.map(rowHtml).join(''):`<div class="empty">Nada encontrado para “${esc($('#sq').value.trim())}”. Tente outro nome.</div>`;
  }else if(sBrand){
    const r=products.filter(p=>norm(p.brand)===norm(sBrand));
    box.innerHTML=`<button class="sback" id="allBrands">← Todas as marcas</button><h2 class="cat" style="margin-top:6px">${esc(sBrand)}</h2>`+(r.length?r.map(rowHtml).join(''):'<div class="empty">Sem opções dessa marca agora.</div>');
  }else{
    const bs=(cfg.brands||[]).filter(b=>products.some(p=>norm(p.brand)===norm(b.name)));
    box.innerHTML=bs.length?`<h2 class="cat">Marcas que amamos</h2><div class="brands">${bs.map(b=>`<button class="bchip" data-b="${esc(b.name)}">${badge(b)}<span>${esc(b.name)}</span></button>`).join('')}</div>`:'<div class="empty">Digite o nome da bebida que procura.</div>';
  }
}
function openSearch(){sOpen=true;sBrand='';$('#sq').value='';$('#search').classList.add('open');document.body.style.overflow='hidden';renderSearch();setTimeout(()=>$('#sq').focus(),50)}
function closeSearch(){sOpen=false;$('#search').classList.remove('open');document.body.style.overflow=''}
$('#openSearch').onclick=openSearch;
$('#sq').oninput=renderSearch;
$('#sBack').onclick=()=>{if(sBrand||$('#sq').value){sBrand='';$('#sq').value='';renderSearch()}else closeSearch()};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&sOpen&&!sheet.classList.contains('open'))closeSearch()});
document.addEventListener('click',e=>{
  const bb=e.target.closest('[data-b]');if(bb){sBrand=bb.dataset.b;renderSearch();$('#sres').scrollTop=0;$('#sq').blur()}
  if(e.target.closest('#allBrands')){sBrand='';renderSearch()}
});
function totals(){let n=0,s=0;for(const p of products){const q=cart[p.id]||0;n+=q;s+=q*p.price_cents}return{n,s}}
function bar(){const t=totals();const nc=$('#navCnt');if(nc)nc.textContent=t.n;$('#bar').hidden=!t.n;$('#bc').textContent=t.n+(t.n===1?' item':' itens');$('#bt').textContent=brl(t.s);store.set('bdc_cart',cart)}
function change(id,d){const p=products.find(x=>x.id==id),q=Math.max(0,Math.min(p?maxQty(p):99,(cart[id]||0)+d));if(q)cart[id]=q;else delete cart[id];render();if($('#sheet').classList.contains('open')){if(view==='cart')showCart();else if(view==='favs')showFavs()}}

document.addEventListener('click',e=>{
  const a=e.target.closest('[data-a]'),m=e.target.closest('[data-m]');
  if(a)change(a.dataset.a,1);if(m)change(m.dataset.m,-1);
  const c=e.target.closest('[data-c]');if(c){cat=c.dataset.c;document.querySelectorAll('.chip').forEach(x=>x.classList.toggle('on',x===c))}
});

let view='';
const sheet=$('#sheet'),panel=$('#panel');
function open(html,v){view=v;panel.innerHTML=html;sheet.classList.add('open');document.body.style.overflow='hidden'}
function closeSheet(){sheet.classList.remove('open');document.body.style.overflow=''}
sheet.addEventListener('click',e=>{if(e.target===sheet||e.target.closest('.close'))closeSheet()});

function showCart(note){
  const t=totals(),items=products.filter(p=>cart[p.id]),nt=note?`<div class="notice">${esc(note)}</div>`:'';
  if(!items.length){open(`<button class="close" aria-label="Fechar">×</button><h2>Carrinho</h2>${nt}<div class="empty">Seu carrinho está vazio. Toque no + para adicionar bebidas.</div>`,'cart');return}
  open(`<button class="close" aria-label="Fechar">×</button><h2>Seu carrinho</h2>${nt}
  ${items.map(p=>`<div class="line"><span>${esc(p.name)}</span><div class="step"><button data-m="${p.id}" aria-label="Tirar um">−</button><span>${cart[p.id]}</span><button data-a="${p.id}" aria-label="Adicionar mais um" ${cart[p.id]>=maxQty(p)?'disabled':''}>+</button></div></div>`).join('')}
  <div class="line"><span>Subtotal</span><b>${brl(t.s)}</b></div>
  <button class="btn" style="width:100%;margin-top:12px" id="toCheckout">Continuar para entrega</button>`,'cart');
  $('#toCheckout').onclick=showCheckout;
}
$('#openCart').onclick=()=>showCart();

function showCheckout(){
  const d=me?{name:me.name,phone:me.phone,zone:me.zone,address:me.address,...Object.fromEntries(Object.entries(store.get('bdc_cust',{})).filter(([k,v])=>v&&!me[k]))}:store.get('bdc_cust',{}),t=totals();
  open(`<button class="close" aria-label="Fechar">×</button><h2>Entrega e pagamento</h2>
  ${me?'':`<div class="perk"><span>💙 Crie sua conta e ganhe pontos a cada pedido entregue.</span><button type="button" class="linkbtn" id="perkGo">Entrar</button></div>`}
  <form id="f" novalidate>
  <label for="n">Seu nome</label><input id="n" autocomplete="name" aria-describedby="e-n" value="${esc(d.name)}"><div class="fe" id="e-n" role="alert" hidden></div>
  <label for="p">WhatsApp com DDD</label><input id="p" type="tel" inputmode="tel" autocomplete="tel" aria-describedby="e-p" value="${esc(d.phone)}"><div class="fe" id="e-p" role="alert" hidden></div>
  <label for="z">Bairro</label><select id="z" aria-describedby="e-z"><option value="">Escolha o bairro</option>${cfg.zones.map(z=>`<option value="${esc(z.name)}" data-f="${z.fee_cents}" ${d.zone===z.name?'selected':''}>${esc(z.name)} — entrega ${brl(z.fee_cents)}</option>`).join('')}</select><div class="fe" id="e-z" role="alert" hidden></div>
  <label for="a">Endereço com número e complemento</label><input id="a" autocomplete="street-address" aria-describedby="e-a" value="${esc(d.address)}"><div class="fe" id="e-a" role="alert" hidden></div>
  <label class="savechk" for="sv"><input type="checkbox" id="sv" ${store.get('bdc_saveaddr',true)?'checked':''}><span>${me?'Salvar estes dados de entrega na minha conta':'Salvar meus dados de entrega neste aparelho'} para os próximos pedidos</span></label>
  <label id="paylbl">Pagamento na entrega</label>
  <div class="pay" id="payg" role="radiogroup" aria-labelledby="paylbl" aria-describedby="e-pay"><label><input type="radio" name="pay" value="pix"><span>Pix</span></label><label><input type="radio" name="pay" value="cartao"><span>Cartão</span></label><label><input type="radio" name="pay" value="dinheiro"><span>Dinheiro</span></label></div><div class="fe" id="e-pay" role="alert" hidden></div>
  <div id="chg" hidden><label for="c">Troco para quanto?</label><input id="c" inputmode="decimal" placeholder="Ex.: 100"></div>
  <label for="o">Observações (opcional)</label><textarea id="o"></textarea>
  <label for="cp">Cupom de desconto (opcional)</label>
  <div style="display:flex;gap:8px"><input id="cp" maxlength="40" autocapitalize="characters" autocomplete="off" placeholder="Digite seu cupom"><button type="button" class="btn ghost" id="cpb" style="white-space:nowrap">Aplicar</button></div>
  <div class="hint" id="cpm" role="status" style="margin-top:6px"></div>
  <div class="line" style="margin-top:12px"><span>Subtotal</span><b>${brl(t.s)}</b></div>
  <div class="line" id="dl" hidden><span>Desconto <span id="dc"></span></span><b id="dv"></b></div>
  <div class="line"><span>Entrega</span><b id="fee">—</b></div>
  <p class="hint" id="fh" style="margin:2px 0 6px"></p>
  <div class="line"><span>Total</span><span class="tot" id="tot">${brl(t.s)}</span></div>
  <div class="err" id="err" role="alert"></div>
  <button class="btn" style="width:100%" id="send">Enviar pedido</button></form>`,'co');
  if($('#perkGo'))$('#perkGo').onclick=()=>showAuth('login',showCheckout);
  let cp=null;
  const upd=()=>{const o=$('#z').selectedOptions[0],f0=o&&o.dataset.f?+o.dataset.f:null,fm=cfg.free_delivery_min_cents||0,disc=cp?cp.discount_cents:0,paid=t.s-disc,free=fm>0&&paid>=fm,f=f0==null?null:(free?0:f0);
    $('#dl').hidden=!disc;$('#dc').textContent=cp?'('+cp.code+')':'';$('#dv').textContent='−'+brl(disc);
    $('#fee').textContent=f0==null?'—':(free&&f0>0?'Grátis':brl(f));$('#tot').textContent=brl(paid+(f||0));
    $('#fh').textContent=fm>0?(free?'🎉 Frete grátis neste pedido!':`Frete grátis em compras a partir de ${brl(fm)} (faltam ${brl(fm-paid)}).`):''};
  const cpMsg=(t_,ok)=>{const m=$('#cpm');m.textContent=t_;m.style.color=ok?'var(--ok)':'var(--danger)'};
  $('#cp').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('#cpb').click()}};
  $('#cp').oninput=()=>{if(cp){cp=null;upd()}cpMsg('')};
  $('#cpb').onclick=async()=>{
    const code=$('#cp').value.trim().toUpperCase();if(!code)return cpMsg('Digite o código do cupom.');
    const b=$('#cpb');b.disabled=true;
    try{const r=await fetch('/api/coupons/validate?code='+encodeURIComponent(code)+'&subtotalCents='+t.s,{cache:'no-store'}),j=await r.json();
      if(!r.ok)throw new Error(j.error||'Cupom inválido.');cp=j;cpMsg('Cupom aplicado! Desconto de '+brl(j.discount_cents)+'.',true);upd()}
    catch(x){cp=null;upd();cpMsg(navigator.onLine?x.message:'Sem internet. Conecte-se para aplicar o cupom.')}
    b.disabled=false};
  $('#z').onchange=upd;upd();
  if(pendingCoupon){$('#cp').value=pendingCoupon;pendingCoupon='';$('#cpb').click()}
  if(st&&!st.open){$('#err').textContent=st.message;$('#send').disabled=true}
  document.querySelectorAll('[name=pay]').forEach(r=>r.onchange=()=>{$('#chg').hidden=r.value!=='dinheiro'||!r.checked});

  const RULES=[['n',()=>$('#n').value.trim().length>=2,'Informe seu nome.'],
    ['p',()=>$('#p').value.replace(/\D/g,'').length>=10,'Informe seu WhatsApp com DDD. Ex.: (21) 99999-9999.'],
    ['z',()=>!!$('#z').value,'Escolha o bairro de entrega.'],
    ['a',()=>$('#a').value.trim().length>=5,'Informe o endereço com número e complemento.'],
    ['pay',()=>!!document.querySelector('[name=pay]:checked'),'Escolha a forma de pagamento.']];
  const fld=k=>k==='pay'?$('#payg'):$('#'+k);
  const mark=(k,msg)=>{const el=fld(k),fe=$('#e-'+k);el.classList.toggle('bad',!!msg);if(k!=='pay')el.setAttribute('aria-invalid',msg?'true':'false');fe.textContent=msg||'';fe.hidden=!msg};
  ['n','p','a'].forEach(k=>$('#'+k).addEventListener('input',()=>mark(k,'')));
  $('#z').addEventListener('change',()=>mark('z',''));
  document.querySelectorAll('[name=pay]').forEach(r=>r.addEventListener('change',()=>mark('pay','')));
  $('#f').onsubmit=async e=>{
    e.preventDefault();const err=$('#err');err.textContent='';
    const bad=RULES.filter(r=>!r[1]());RULES.forEach(r=>mark(r[0],r[1]()?'':r[2]));
    if(bad.length){const el=fld(bad[0][0]);
      err.textContent=bad.length>1?'Faltam alguns dados: preencha os campos em vermelho.':'Falta um dado: preencha o campo em vermelho.';
      el.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'center'});
      if(bad[0][0]!=='pay')el.focus({preventScroll:true});return}
    const pay=(document.querySelector('[name=pay]:checked')||{}).value;
    const body={name:$('#n').value,phone:$('#p').value,zone:$('#z').value,address:$('#a').value,payment:pay,change_for:$('#c').value,notes:$('#o').value,coupon:cp?cp.code:'',items:Object.entries(cart).map(([id,qty])=>({id,qty}))};
    const btn=$('#send');btn.disabled=true;btn.textContent='Enviando…';
    try{
      const r=await fetch('/api/orders',{method:'POST',headers:{'Content-Type':'application/json',...(ctoken?{Authorization:'Bearer '+ctoken}:{})},body:JSON.stringify(body)});
      const j=await r.json();if(!r.ok){const er=new Error(j.error||'Não foi possível enviar.');er.stock=!!j.stock;throw er}
      const keep=$('#sv').checked;store.set('bdc_saveaddr',keep);
      if(keep){
        store.set('bdc_cust',{name:body.name,phone:body.phone,zone:body.zone,address:body.address});
        if(ctoken&&me)try{me=await capi('me',{method:'PATCH',body:JSON.stringify({name:body.name,zone:body.zone,address:body.address})})}catch(x2){}
      }else store.set('bdc_cust',{});
      cart={};render();done(j,body);refreshProducts();if(ctoken)loadMe();
    }catch(x){
      if(x.stock){await refreshProducts();showCart(x.message);return}
      err.textContent=navigator.onLine?x.message:'Sem internet. Conecte-se para enviar o pedido.';btn.disabled=false;btn.textContent='Enviar pedido'}
  };
}
function done(o,b){
  const payTxt={pix:'Pix',cartao:'Cartão',dinheiro:'Dinheiro'+(b.change_for?' (troco p/ '+b.change_for+')':'')}[b.payment];
  const msg=`Pedido #${o.id} — ${cfg.name}\n`+o.items.map(i=>`${i.qty}x ${i.name}`).join('\n')+`\n\n${o.discount_cents?'Cupom '+o.coupon_code+': -'+brl(o.discount_cents)+'\n':''}Entrega: ${brl(o.fee_cents)}\nTotal: ${brl(o.total_cents)}\nPagamento: ${payTxt}\n\n${b.name}\n${b.address} — ${b.zone}\n${b.phone}`+(b.notes?`\nObs.: ${b.notes}`:'');
  open(`<button class="close" aria-label="Fechar">×</button><div class="ok"><div class="disp">Pedido #${o.id} enviado!</div>
  <p style="margin:10px 0 16px;color:var(--muted)">Total ${brl(o.total_cents)}${o.discount_cents?' (cupom '+esc(o.coupon_code)+': −'+brl(o.discount_cents)+')':''}${o.free_delivery?' (frete grátis)':''} · pagamento na entrega.${cfg.estimated_min&&cfg.estimated_max?` Previsão de entrega: ${cfg.estimated_min} a ${cfg.estimated_max} minutos.`:''} Para agilizar, confirme pelo WhatsApp.</p>
  ${cfg.whatsapp?`<a class="btn" style="width:100%" target="_blank" rel="noopener" href="https://wa.me/${cfg.whatsapp}?text=${encodeURIComponent(msg)}">Confirmar no WhatsApp</a>`:''}</div>`,'ok');
}



let me=null,ctoken=store.get('bdc_ct',''),favs=new Set(),pendingCoupon='';
const firstName=n=>String(n||'').trim().split(/\s+/)[0];
const fmtPhone=v=>{const d=String(v||'').replace(/\D/g,'');return d.length===11?`(${d.slice(0,2)}) ${d.slice(2,7)}-${d.slice(7)}`:d.length===10?`(${d.slice(0,2)}) ${d.slice(2,6)}-${d.slice(6)}`:v};
const fmtDate=d=>new Date(d).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'});
async function capi(path,opt={}){
  const r=await fetch('/api/customers/'+path,{cache:'no-store',...opt,headers:{'Content-Type':'application/json',...(ctoken?{Authorization:'Bearer '+ctoken}:{})}});
  const j=await r.json().catch(()=>({}));
  if(r.status===401&&!/^(login|register)$/.test(path)){logoutLocal();throw new Error(j.error||'Entre na sua conta.')}
  if(!r.ok)throw new Error(j.error||'Não foi possível concluir.');
  return j;
}
function logoutLocal(){ctoken='';me=null;favs=new Set();store.set('bdc_ct','');updateNav();if(products.length)render()}
function updateNav(){
  $('#who').textContent=me?`Olá, ${firstName(me.name)}! 👋`:'Entrar';
  renderDrawer();
}
async function loadMe(){
  if(!ctoken){updateNav();return}
  try{me=await capi('me');favs=new Set(await capi('me/favorites'))}catch(e){if(ctoken){}}
  updateNav();if(products.length)render();
}

function openDrawer(){document.body.classList.add('dr-open');$('#drawer').setAttribute('aria-hidden','false');document.body.style.overflow='hidden'}
function closeDrawer(){document.body.classList.remove('dr-open');$('#drawer').setAttribute('aria-hidden','true');if(!sheet.classList.contains('open')&&!sOpen)document.body.style.overflow=''}
function renderDrawer(){
  const items=me?[['acc','👤','Minha conta'],['orders','🧾','Meus pedidos'],['coupons','🎟️','Meus cupons'],['favs','⭐','Meus favoritos'],['settings','⚙️','Configurações'],['out','🚪','Sair da conta']]
    :[['menu','🍺','Cardápio'],['brands','🔎','Marcas'],['auth','👤','Entrar ou criar conta']];
  items.splice(me?items.length-1:items.length,0,['theme',isLight()?'🌙':'☀️',isLight()?'Modo escuro':'Modo claro']);
  $('#drawerBody').innerHTML=`<div class="dr-head">${me?`<h3>Olá, ${esc(firstName(me.name))}! 👋</h3><small>${esc(fmtPhone(me.phone))}</small><span class="pts">💙 ${me.points} ponto${me.points===1?'':'s'} no Clube do Cruzeiro</span>`
    :`<h3>Bem-vindo! 👋</h3><small>Entre para acompanhar pedidos, salvar favoritos e ganhar pontos.</small>`}</div>
  <ul class="dr-list">${items.map(i=>`<li><button data-go="${i[0]}" class="${i[0]==='out'?'out':''}"><span class="ic">${i[1]}</span>${i[2]}</button></li>`).join('')}</ul>`;
}
const GO={
  acc:()=>showAccount(),orders:()=>showOrders(),coupons:()=>showCoupons(),favs:()=>showFavs(),settings:()=>showSettings(),
  auth:()=>showAuth(),menu:()=>{location.hash='#menu'},brands:()=>openSearch(),
  theme:()=>toggleTheme(),
  out:()=>{logoutLocal();closeSheet()}
};
$('#drawer').addEventListener('click',e=>{const b=e.target.closest('[data-go]');if(!b)return;closeDrawer();GO[b.dataset.go]()});
$('#burger').onclick=openDrawer;$('#drClose').onclick=closeDrawer;$('#drawerBg').onclick=closeDrawer;
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('dr-open'))closeDrawer()});
$('#navCart').onclick=()=>showCart();$('#navBrands').onclick=()=>openSearch();
$('#who').onclick=()=>me?(renderDrawer(),openDrawer()):showAuth();


function closeAuth(){const a=$('#authPage');a.classList.remove('open');a.innerHTML='';if(!sheet.classList.contains('open')&&!sOpen)document.body.style.overflow=''}
function showAuth(tab='login',after,note){
  const reg=tab==='register',a=$('#authPage'),wa=cfg.whatsapp;
  a.dataset.tab=reg?'register':'login';
  const forgot=wa?`<a class="afor" target="_blank" rel="noopener" href="https://wa.me/${esc(wa)}?text=${encodeURIComponent('Olá! Esqueci minha senha do site. Pode criar uma nova para mim?')}">Esqueci minha senha</a>`:`<p class="ahelp" style="text-align:center">Esqueceu a senha? Chame o bar no WhatsApp para criar uma nova.</p>`;
  a.innerHTML=`<div class="atop"><button type="button" class="aback" id="aBack">← Voltar</button><div class="tools"><button class="themebtn" id="aTheme" type="button"></button><div class="abrand"><img src="/icons/icon-192.png" alt=""><b>Bar <span>do Cruzeiro</span></b></div></div></div>
  <div class="awrap">
    <span class="aeye">Sua conta ♥</span>
    <h1>Entre e veja seus pedidos</h1>
    <p class="asub">Crie sua conta com WhatsApp e senha para guardar os próximos pedidos no seu histórico e ganhar pontos.</p>
    ${note?`<p class="anote">${esc(note)}</p>`:''}
    <div class="agrid">
      <section class="acard log" aria-labelledby="lt">
        <h2 id="lt">Já tenho conta</h2>
        <form id="lf" novalidate>
          <label for="lp">WhatsApp com DDD</label><input id="lp" name="phone" type="tel" inputmode="tel" autocomplete="username" placeholder="(21) 99999-9999">
          <label for="lw">Senha</label><input id="lw" name="password" type="password" autocomplete="current-password">
          <button class="abtn blue" id="lgo">Entrar</button>
          <div class="msg err" id="lm" role="alert"></div>
          ${forgot}
        </form>
      </section>
      <section class="acard reg" aria-labelledby="rt">
        <h2 id="rt">Criar conta</h2>
        <form id="rf" novalidate>
          <label for="rn">Nome completo</label><input id="rn" name="name" autocomplete="name" maxlength="80">
          <label for="rp">WhatsApp com DDD</label><input id="rp" type="tel" inputmode="tel" autocomplete="tel" placeholder="(21) 99999-9999">
          <label for="rw">Crie uma senha</label><input id="rw" type="password" autocomplete="new-password">
          <p class="ahelp">Use pelo menos 6 caracteres.</p>
          <button class="abtn amber" id="rgo">Criar minha conta</button>
          <div class="msg err" id="rm" role="alert"></div>
        </form>
      </section>
    </div>
  </div>`;
  a.classList.add('open');a.scrollTop=0;document.body.style.overflow='hidden';
  $('#aBack').onclick=closeAuth;$('#aTheme').onclick=toggleTheme;paintTheme();
  const ph=store.get('bdc_cust',{}).phone;if(ph)$('#lp').value=ph;
  const wire=(form,msg,btn,isReg)=>{
    $(form).onsubmit=async e=>{
      e.preventDefault();const m=$(msg),b=$(btn);m.textContent='';b.disabled=true;const t0=b.textContent;b.textContent='Aguarde…';
      try{
        const body=isReg?{name:$('#rn').value,phone:$('#rp').value,password:$('#rw').value}:{phone:$('#lp').value,password:$('#lw').value};
        const j=await capi(isReg?'register':'login',{method:'POST',body:JSON.stringify(body)});
        ctoken=j.token;store.set('bdc_ct',ctoken);me=j.profile;
        try{favs=new Set(await capi('me/favorites'))}catch(x){}
        updateNav();render();closeAuth();closeSheet();if(after)after();
      }catch(x){m.textContent=navigator.onLine?x.message:'Sem internet. Conecte-se para continuar.';b.disabled=false;b.textContent=t0}
    };
  };
  wire('#lf','#lm','#lgo',false);wire('#rf','#rm','#rgo',true);
  setTimeout(()=>{const f=$(reg?'#rn':'#lp');if(f)f.focus({preventScroll:true})},60);
}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('#authPage').classList.contains('open'))closeAuth()});
const needLogin=(fn,note)=>()=>{if(!me)return showAuth('login',fn,note);fn()};

function showAccount(){
  if(!me)return showAuth('login',showAccount);
  open(`<button class="close" aria-label="Fechar">×</button><h2>Minha conta</h2>
  <div class="pointsbox"><small>Clube do Cruzeiro</small><strong>${me.points} ponto${me.points===1?'':'s'}</strong><small>1 ponto a cada R$ 1,00 em bebidas dos pedidos entregues.</small></div>
  <div class="kv"><small>Nome</small><b>${esc(me.name)}</b></div>
  <div class="kv"><small>WhatsApp</small><b>${esc(fmtPhone(me.phone))}</b></div>
  <div class="kv"><small>Endereço de entrega</small><b>${me.address?esc(me.address)+(me.zone?' — '+esc(me.zone):''):'Ainda não cadastrado'}</b></div>
  <div class="kv"><small>Pedidos feitos</small><b>${me.orders}</b></div>
  <div class="kv"><small>Cliente desde</small><b>${new Date(me.created_at).toLocaleDateString('pt-BR')}</b></div>
  <div style="display:flex;gap:8px;margin-top:14px;flex-wrap:wrap"><button class="btn sm" id="gOrd">Meus pedidos</button><button class="btn ghost" id="gSet">Editar dados</button></div>`,'acc');
  $('#gOrd').onclick=showOrders;$('#gSet').onclick=showSettings;
}

async function showOrders(){
  if(!me)return showAuth('login',showOrders);
  open(`<button class="close" aria-label="Fechar">×</button><h2>Meus pedidos</h2><p class="hint">Carregando…</p>`,'orders');
  try{
    const list=await capi('me/orders');
    open(`<button class="close" aria-label="Fechar">×</button><h2>Meus pedidos</h2>`+(list.length?list.map(o=>`<div class="ord"><div class="oh"><b>Pedido #${o.id}</b><span class="spill ${esc(o.status)}">${esc(o.status)}</span></div>
      <small style="color:var(--muted)">${fmtDate(o.created_at)} · ${esc(o.payment)}</small>
      <ul>${o.items.map(i=>`<li>${i.qty}× ${esc(i.name)}</li>`).join('')}</ul>
      <div class="line"><span>Total${o.discount_cents?` (cupom ${esc(o.coupon_code)})`:''}</span><b>${brl(o.total_cents)}</b></div>
      <button class="btn sm" data-again="${o.id}">Pedir de novo</button></div>`).join(''):'<div class="empty">Você ainda não fez pedidos. Que tal começar agora?</div>'),'orders');
    panel.querySelectorAll('[data-again]').forEach(b=>b.onclick=()=>{
      const o=list.find(x=>x.id==b.dataset.again);let n=0,miss=0;
      for(const i of o.items){const p=products.find(x=>x.id==i.id);if(!p||maxQty(p)<1){miss++;continue}cart[p.id]=Math.min(maxQty(p),(cart[p.id]||0)+i.qty);n++}
      render();showCart(miss?(n?'Alguns itens não estão mais disponíveis e ficaram de fora.':'Esses itens não estão mais disponíveis.'):'');
    });
  }catch(x){if(me)panel.innerHTML=`<button class="close" aria-label="Fechar">×</button><h2>Meus pedidos</h2><div class="notice">${esc(x.message)}</div>`}
}

async function showCoupons(){
  if(!me)return showAuth('login',showCoupons);
  open(`<button class="close" aria-label="Fechar">×</button><h2>Meus cupons</h2><p class="hint">Carregando…</p>`,'coupons');
  try{
    const list=await capi('me/coupons');
    const desc=c=>(c.discount_type==='percent'?c.discount_value+'% de desconto':brl(c.discount_value)+' de desconto')+(c.min_subtotal_cents?' · pedido mínimo '+brl(c.min_subtotal_cents):'');
    open(`<button class="close" aria-label="Fechar">×</button><h2>Meus cupons</h2>`+(list.length?list.map(c=>`<div class="cpn ${c.active?'':'off'}"><div><b>${esc(c.code)}</b><small>${esc(desc(c))}</small>${c.used?`<small>Você já usou ${c.used}×</small>`:''}</div>${c.active?`<button class="btn sm" data-use="${esc(c.code)}">Usar</button>`:'<small>Indisponível</small>'}</div>`).join(''):'<div class="empty">Nenhum cupom disponível por enquanto. Fique de olho: o bar avisa quando tiver novidade!</div>'),'coupons');
    panel.querySelectorAll('[data-use]').forEach(b=>b.onclick=()=>{pendingCoupon=b.dataset.use;Object.keys(cart).length?showCheckout():showCart('Cupom '+pendingCoupon+' guardado: adicione bebidas e ele será aplicado no pedido.')});
  }catch(x){if(me)panel.innerHTML=`<button class="close" aria-label="Fechar">×</button><h2>Meus cupons</h2><div class="notice">${esc(x.message)}</div>`}
}

function showFavs(){
  if(!me)return showAuth('login',showFavs);
  const list=products.filter(p=>favs.has(p.id));
  open(`<button class="close" aria-label="Fechar">×</button><h2>Meus favoritos</h2>`+(list.length?list.map(rowHtml).join(''):'<div class="empty">Toque no ♡ ao lado de uma bebida para guardá-la aqui.</div>'),'favs');
}
async function toggleFav(id){
  if(!me)return showAuth('login',()=>toggleFav(id),'Entre para salvar seus favoritos.');
  const on=favs.has(id);on?favs.delete(id):favs.add(id);render();if(view==='favs')showFavs();
  try{await capi('me/favorites/'+id,{method:on?'DELETE':'PUT'})}catch(x){on?favs.add(id):favs.delete(id);render();if(view==='favs')showFavs()}
}
document.addEventListener('click',e=>{const f=e.target.closest('[data-fav]');if(f)toggleFav(+f.dataset.fav)});

function showSettings(){
  if(!me)return showAuth('login',showSettings);
  open(`<button class="close" aria-label="Fechar">×</button><h2>Configurações</h2>
  <form id="sf2" novalidate>
  <label for="sn">Nome</label><input id="sn" value="${esc(me.name)}" maxlength="80" autocomplete="name">
  <label for="sz">Bairro</label><select id="sz"><option value="">Escolha o bairro</option>${cfg.zones.map(z=>`<option value="${esc(z.name)}" ${me.zone===z.name?'selected':''}>${esc(z.name)}</option>`).join('')}</select>
  <label for="sa">Endereço com número e complemento</label><input id="sa" value="${esc(me.address)}" maxlength="200" autocomplete="street-address">
  <label>Trocar senha <small style="color:var(--muted)">(deixe em branco para manter)</small></label>
  <input id="sc" type="password" placeholder="Senha atual" autocomplete="current-password" style="margin-bottom:8px"><input id="sw" type="password" placeholder="Nova senha (mínimo 6)" autocomplete="new-password">
  <div class="msg" id="sm" role="status"></div>
  <button class="btn" style="width:100%" id="ssv">Salvar alterações</button></form>
  <button class="linkbtn" id="sout" style="margin-top:14px;color:var(--rose)">Sair da conta</button>`,'settings');
  $('#sout').onclick=()=>{logoutLocal();closeSheet()};
  $('#sf2').onsubmit=async e=>{
    e.preventDefault();const m=$('#sm'),b=$('#ssv');m.className='msg';m.textContent='';b.disabled=true;
    try{
      const body={name:$('#sn').value,zone:$('#sz').value,address:$('#sa').value};
      if($('#sw').value){body.newPassword=$('#sw').value;body.currentPassword=$('#sc').value}
      me=await capi('me',{method:'PATCH',body:JSON.stringify(body)});updateNav();
      m.className='msg ok';m.textContent='Dados salvos ✓';$('#sc').value=$('#sw').value='';
    }catch(x){m.className='msg err';m.textContent=x.message}
    b.disabled=false;
  };
}
loadMe();


function isLight(){return document.documentElement.dataset.theme==='light'}
function paintTheme(){
  const l=isLight(),sun='<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',moon='<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>';
  document.querySelectorAll('.themebtn').forEach(b=>{b.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true">${l?moon:sun}</svg>`;b.setAttribute('aria-label',l?'Mudar para modo escuro':'Mudar para modo claro');b.title=l?'Modo escuro':'Modo claro'});
  const m=document.querySelector('meta[name=theme-color]');if(m)m.content=l?'#f3f6fd':'#000000';
}
function toggleTheme(){const t=isLight()?'dark':'light';document.documentElement.dataset.theme=t;store.set('bdc_theme',t);paintTheme();renderDrawer()}
$('#themeBtn').onclick=toggleTheme;paintTheme();renderDrawer();


let dp;
const ua=navigator.userAgent,isIOS=/iphone|ipad|ipod/i.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1),inApp=/FBAN|FBAV|Instagram|WhatsApp|; wv\)/i.test(ua);
const isInstalled=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
if(!isInstalled())$('#install').hidden=false;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();dp=e});
addEventListener('appinstalled',()=>{$('#install').hidden=true;dp=null});
function installHelp(){
  const steps=inApp?['Você abriu o site dentro de outro app (Instagram, WhatsApp…). Toque no menu (⋮ ou ⋯) e escolha <b>Abrir no navegador</b>.','No navegador, toque em <b>Instalar app</b> de novo.']
    :isIOS?['Abra este site no <b>Safari</b>.','Toque no botão <b>Compartilhar</b> (o quadrado com uma seta para cima), na barra de baixo.','Role a lista e toque em <b>Adicionar à Tela de Início</b>.','Toque em <b>Adicionar</b>. O ícone do Bar do Cruzeiro aparece na tela do celular.']
    :['Toque no menu <b>⋮</b> do Chrome (canto superior direito).','Toque em <b>Instalar app</b> ou <b>Adicionar à tela inicial</b>.','Confirme. O ícone do Bar do Cruzeiro aparece na tela do celular.'];
  open(`<button class="close" aria-label="Fechar">×</button><h2>Instalar o app</h2>
  <p class="hint" style="margin-top:6px">Abra o bar direto do celular, sem digitar o endereço.</p>
  <ol class="how">${steps.map(t=>`<li>${t}</li>`).join('')}</ol>
  ${inApp||isIOS?'':'<p class="hint">No computador, use o ícone de instalar na barra de endereço do Chrome ou do Edge.</p>'}`,'install');
}
$('#install').onclick=async()=>{
  if(!dp)return installHelp();
  dp.prompt();const c=await dp.userChoice;dp=null;if(c.outcome==='accepted')$('#install').hidden=true;
};
if(isIOS&&!isInstalled())$('#iosHint').hidden=false;

let wantReload=false;
function showUpdate(reg){
  if($('#upd'))return;
  const d=document.createElement('div');d.id='upd';d.className='upd';d.setAttribute('role','status');
  d.innerHTML='<span>Há uma nova atualização disponível.</span><button type="button" class="btn">Atualizar</button>';
  const b=d.querySelector('button');
  b.onclick=()=>{b.disabled=true;b.textContent='Atualizando…';wantReload=true;
    if(reg.waiting)reg.waiting.postMessage('SKIP_WAITING');else location.reload();
    setTimeout(()=>location.reload(),4000)};
  document.body.append(d);
}
if('serviceWorker' in navigator){
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(wantReload)location.reload()});
  addEventListener('load',async()=>{
    let reg;try{reg=await navigator.serviceWorker.register('/sw.js')}catch(e){return}
    const check=()=>{if(reg.waiting&&navigator.serviceWorker.controller)showUpdate(reg)};
    check();
    reg.addEventListener('updatefound',()=>{const w=reg.installing;if(w)w.addEventListener('statechange',()=>{if(w.state==='installed')check()})});
    const look=()=>reg.update().catch(()=>{});
    document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')look()});
    setInterval(look,10*60e3);
  });
}


const gate=$('#gate');
if(!store.get('bdc_18',false))gate.classList.add('open');
$('#yes').onclick=()=>{store.set('bdc_18',true);gate.classList.remove('open')};
$('#no').onclick=()=>{$('#gt').textContent='Que pena!';$('#gp').textContent='Só vendemos para maiores de 18 anos. Volte quando completar a idade.';$('#yes').hidden=$('#no').hidden=true};


(async()=>{
  try{
    const [c,p]=await Promise.all([fetch('/api/config').then(r=>r.json()),fetch('/api/products').then(r=>r.json())]);
    cfg=c;products=p;store.set('bdc_cache',{c,p});
  }catch(e){const k=store.get('bdc_cache',null);if(k){cfg=k.c;products=k.p}else{$('#menu').innerHTML='<div class="empty">Não foi possível carregar o cardápio. Verifique a internet e tente de novo.</div>';return}}
  fixCart();
  render();
  loadStore();setInterval(()=>{loadStore();refreshProducts()},60000);
})();
async function loadStore(){
  try{st=await fetch('/api/store',{cache:'no-store'}).then(r=>r.json())}catch(e){return}
  const b=$('#sb');if(!st||!b)return;
  const est=cfg.estimated_min&&cfg.estimated_max?` · entrega em ${cfg.estimated_min} a ${cfg.estimated_max} min`:'';
  b.hidden=false;b.classList.toggle('closed',!st.open);
  b.textContent=st.open?'🟢 Aberto agora'+(st.all_day?'':' · até '+st.closing_time)+est:'🔴 '+st.message;
  if(!st.open){const s=$('#send');if(s&&!s.disabled){$('#err').textContent=st.message;s.disabled=true}}
}
