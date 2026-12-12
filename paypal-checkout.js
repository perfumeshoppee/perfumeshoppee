'use strict';
(() => {
 const cfg=window.PS_CHECKOUT;
 const strings={
  PL:{button:'Zapłać przez PayPal',title:'Dane do zamówienia',name:'Imię i nazwisko',email:'Adres e-mail',phone:'Numer telefonu',continue:'Przejdź do płatności',close:'Zamknij',point:'Wybierz punkt InPost na mapie przed płatnością.',legacy:'Dodaj ponownie produkty z koszyka zapisanego przed aktualizacją.',fail:'Nie udało się potwierdzić płatności. Nie płać drugi raz, dopóki nie sprawdzisz statusu PayPal.',count:'Razem do zapłaty',paid:'Płatność potwierdzona. Numer zamówienia: ',cancel:'Płatność została anulowana.',price:'Cena się zmieniła. Odśwież stronę i sprawdź koszyk.',test:'TRYB TESTOWY — bez prawdziwych płatności',pickup:'Odbiór osobisty · Szczecin'},
  UA:{button:'Оплатити через PayPal',title:'Дані замовлення',name:'Ім’я та прізвище',email:'Електронна пошта',phone:'Номер телефону',continue:'Перейти до оплати',close:'Закрити',point:'Перед оплатою обери пункт InPost на карті.',legacy:'Заново додай товари з кошика, збереженого до оновлення.',fail:'Не вдалося підтвердити оплату. Не плати повторно, доки не перевіриш статус у PayPal.',count:'Разом до сплати',paid:'Оплату підтверджено. Номер замовлення: ',cancel:'Оплату скасовано.',price:'Ціна змінилася. Онови сторінку й перевір кошик.',test:'ТЕСТОВИЙ РЕЖИМ — без реальних платежів',pickup:'Самовивіз · Щецин'}
 };
 const endpoint=/^https:\/\/perfume-shoppee-checkout\.[a-z0-9-]+\.workers\.dev$/;
 const ready=!!cfg?.enabled&&endpoint.test(cfg.api)&&!!cfg.clientId&&['sandbox','live'].includes(cfg.mode)&&(cfg.mode==='live'||new URLSearchParams(location.search).get('checkout-test')==='1');
 const $=id=>document.getElementById(id);
 let sdk,req=null,ref='',ctx,current,closed=false;
 const words=()=>strings[window.PSCheckoutCart?.lang()==='UA'?'UA':'PL'];
 function sync(){const b=$('psPayButton');if(b){b.hidden=!ready;b.disabled=!window.PSCheckoutCart?.hasItems();b.textContent=words().button}}
 window.PSCheckoutPayment={sync};
 async function call(path,value){
  const token=await ctx.authToken();
  const r=await fetch(cfg.api+path,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(value)});
  const result=await r.json();if(!r.ok)throw Error(result.error);return result;
 }
 function load(){
  if(window.paypal?.Buttons)return Promise.resolve();
  if(!sdk)sdk=new Promise((resolve,reject)=>{
   const src=new URL('https://www.paypal.com/sdk/js');src.search=new URLSearchParams({'client-id':cfg.clientId,currency:'PLN',intent:'capture',components:'buttons'});
   const s=document.createElement('script');s.src=src.href;s.onload=()=>window.paypal?.Buttons?resolve():reject(Error('sdk'));s.onerror=()=>{s.remove();reject(Error('sdk'))};document.head.append(s);
  }).catch(e=>{sdk=null;throw e});
  return sdk;
 }
 function info(t){$('psPayInfo').textContent=t}
 function setup(){
  const b=$('psPayButton');if(!b)return;sync();if(!ready)return;
  ctx=window.PSCheckoutCart;
  const d=$('psPayDialog'), form=$('psPayForm');
  $('psPayClose').onclick=()=>{if(!req)d.close()};
  d.oncancel=e=>{if(req)e.preventDefault()};
  b.onclick=()=>{
   if(req)return;
   const w=words();ctx=window.PSCheckoutCart;current=ctx.snapshot();closed=false;
   if(!current.lines?.length||current.lines.some(p=>!p.productId)){alert(w.legacy);return}
   if(current.delivery==='inpost'&&!current.point){alert(w.point);return}
   ref=crypto.randomUUID();form.reset();form.hidden=false;info('');$('psPayArea').replaceChildren();
   const labels={psPayTitle:w.title,psPayNameLabel:w.name,psPayEmailLabel:w.email,psPayPhoneLabel:w.phone,psPaySubmit:w.continue,psPayTotal:w.count+': '+ctx.money(current.expectedCents),psPayDelivery:current.point?.name||w.pickup,psPayMode:cfg.mode==='sandbox'?w.test:''};
   for(const [k,v] of Object.entries(labels))$(k).textContent=v;
   $('psPayClose').setAttribute('aria-label',w.close);d.showModal();
  };
  form.onsubmit=async e=>{
   e.preventDefault();if(req)return;
   const w=words(),customer={name:$('psPayName').value,email:$('psPayEmail').value,phone:$('psPayPhone').value};
   $('psPaySubmit').disabled=true;
   try{
    await load();
    form.hidden=true;
    await window.paypal.Buttons({fundingSource:window.paypal.FUNDING.PAYPAL,
     createOrder:async()=>{
      if(closed)throw Error('checkout-closed');
      req=call('/create',{...current,ref,customer});
      try{return (await req).id}catch(e){if(e.message==='price-changed'){closed=true;info(w.price)}throw e}finally{req=null}
     },
     onApprove:async data=>{
      req=call('/capture',{ref,id:data.orderID});
      try{
       const r=await req;
       if(!r.paid){info(w.fail);return}
       closed=true;ctx.removePurchased(current.cartIds);$('psPayArea').replaceChildren();info(w.paid+ref);
      }catch{info(w.fail)}finally{req=null}
     },
     onCancel:()=>info(w.cancel),
     onError:()=>{if(!closed)info(w.fail)}
    }).render('#psPayArea');
   }catch{form.hidden=false;info(w.fail)}
   finally{$('psPaySubmit').disabled=false}
  };
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',setup,{once:true});else setup();
})();
