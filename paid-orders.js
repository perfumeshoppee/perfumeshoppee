(() => {
 'use strict';
 const output=document.querySelector('#orders'),status=document.querySelector('#status'),button=document.querySelector('#refresh'),cfg=window.PS_CHECKOUT;
 let current=null,gen=0;
 const text=(tag,value,root)=>{const e=document.createElement(tag);e.textContent=value;root.append(e);return e};
 const money=c=>(c/100).toLocaleString('pl-PL',{minimumFractionDigits:2,maximumFractionDigits:2})+' zł';
 async function refresh(){
  const user=current,g=++gen;output.replaceChildren();if(!user)return;
  button.disabled=true;
  try{
   if(!await ShopCatalog.canEdit(user))throw Error('denied');
   if(!/^https:\/\/perfume-shoppee-checkout\.[a-z0-9-]+\.workers\.dev$/.test(cfg.api))throw Error('not-set');
   const r=await fetch(cfg.api+'/orders',{method:'POST',headers:{Authorization:'Bearer '+await user.getIdToken(),'Content-Type':'application/json'},body:'{}'});
   const result=await r.json();if(!r.ok)throw Error('api');
   if(g!==gen)return;
   status.textContent=result.orders.length?(cfg.mode==='sandbox'?'Tryb Sandbox — wysyłka testowa jest wyłączona.':'Ostatnie opłacone zamówienia.'):'Brak opłaconych zamówień.';
   for(const x of result.orders){
    const card=text('article','',output);
    text('h2',money(x.quote.totalCents)+' · '+x.ref.slice(0,8),card);
    text('time',new Date(x.paidAt).toLocaleString('pl-PL',{timeZone:'Europe/Warsaw'}),card);
    text('p',x.contact.name+' · '+x.contact.email+' · '+x.contact.phone,card);
    text('p',x.quote.point?'InPost '+x.quote.point.code+' · '+x.quote.point.address:'Odbiór osobisty · Szczecin',card);
    const ul=text('ul','',card);
    for(const l of x.quote.orderLines)text('li',l.quantity+' × '+l.name+' '+l.size+' · '+money(l.quantity*l.unitCents),ul);
   }
  }catch{if(g===gen)status.textContent='Nie udało się pobrać zamówień. Sprawdź dostęp i konfigurację.'}
  finally{if(g===gen)button.disabled=false}
 }
 button.onclick=refresh;
 ShopCatalog.onUser(u=>{
  current=u&&!u.isAnonymous?u:null;gen++;output.replaceChildren();button.hidden=!current;
  if(current)refresh();else status.textContent='Zaloguj się w panelu administracyjnym.';
 });
})();
