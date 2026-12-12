"use strict";
const $=id=>document.getElementById(id), c=ShopCatalog, f=$("form");
const base=[["brand","Бренд"],["nameUK","Назва українською"],["namePL","Назва польською"],["category","Категорія"]];
const prices=[["price2ml","2 мл"],["price5ml","5 мл"],["price10ml","10 мл"],["fullPrice","Флакон або набір"],["fullVol","Об’єм флакона"]];
const extra=[["descUK","Опис українською"],["descPL","Опис польською"],["discount","Знижка, %"],["old2ml","Стара ціна 2 мл"],["old5ml","Стара ціна 5 мл"],["old10ml","Стара ціна 10 мл"],["oldFull","Стара ціна флакона"]];
const cat={uniseks:"Унісекс",female:"Жіночі",male:"Чоловічі",sets:"Набори"};
let rows=[],current=null;
function message(s,error=false,form=false){const el=$(form?"form-message":"message");el.textContent=s;el.classList.toggle("error",error)}
function addFields(id,arr){for(const [k,title] of arr){const label=document.createElement("label");label.textContent=title;const input=document.createElement(k==="category"?"select":k.startsWith("desc")?"textarea":"input");input.name=k;input.maxLength=k.startsWith("desc")?8000:300;if(k.startsWith("price")||k.startsWith("old")||k==="fullPrice"||k==="discount"){input.inputMode="decimal";input.placeholder="Наприклад, 39,90"}if(k==="category")for(const key in cat)input.add(new Option(cat[key],key));label.append(input);$(id).append(label)}}
addFields("base-fields",base);addFields("prices",prices);addFields("extra",extra);
function out(p){return /^out|^(sold|no|0)$/i.test(p.status)}
function draw(){
 const needle=$("search").value.trim().toLowerCase();
 const list=rows.filter(x=>[x.brand,x.nameUK,x.namePL].join(" ").toLowerCase().includes(needle)).sort((a,b)=>Number(b._index)-Number(a._index));
 $("count").textContent=list.length+" товарів";
 $("rows").replaceChildren(...list.slice(0,50).map(p=>{
 const li=document.createElement("li"), info=document.createElement("div"), title=document.createElement("strong"), status=document.createElement("div"), bar=document.createElement("div");
 title.textContent=[p.brand,p.nameUK||p.namePL].filter(Boolean).join(" · ");status.className="state";status.textContent=p.published?(out(p)?"У вітрині · немає в наявності":"У вітрині"):"Приховано";info.append(title,status);bar.className="buttons";
 const button=(label,fn)=>{const b=document.createElement("button");b.textContent=label;b.type="button";b.className="secondary";b.addEventListener("click",fn);return b};
 bar.append(button("Змінити",()=>edit(p)),button(p.published?"Приховати":"Показати",async e=>{const b=e.currentTarget;b.disabled=true;try{await c.setPublished(p.id,!p.published);await refresh();message(p.published?"Товар приховано.":"Товар у вітрині.")}catch(err){message(err.message,true)}finally{b.disabled=false}}));li.append(info,bar);return li;
 }));
 if(list.length>50)$("count").append(" · показано перші 50, решту знайдеш через пошук");
}
async function refresh(){rows=await c.all();draw()}
function edit(p=null){current=p;f.reset();message("",false,true);$("form-title").textContent=p?"Редагувати товар":"Новий товар";for(const [k] of [...base,...prices,...extra]){let val=p?.[k]??"";if(k==="category")val=cat[String(val).toLowerCase()]?String(val).toLowerCase():"uniseks";f.elements[k].value=val;}f.elements.published.checked=p?.published??true;f.elements.out.checked=p?out(p):false;for(const k of ["isBest","isNew"])f.elements[k].checked=/^(yes|true|tak|1|x|да|так)$/i.test(p?.[k]??"");f.elements.photo.value=(p?.photo??"").replace(/,\s*(?=(?:https?:|data:|\/|images\/))/g,"\n");f.hidden=false;f.scrollIntoView({block:"start"});f.elements.brand.focus({preventScroll:true})}
function validPhoto(url){return /^https?:\/\/[^,\s]+$/i.test(url)||/^\/?images\/[^,\r\n]+$/i.test(url)}
f.onsubmit=async e=>{
 e.preventDefault();message("",false,true);
 const data={id:current?.id,_index:current?._index,published:f.elements.published.checked,status:f.elements.out.checked?"out":"",isBest:f.elements.isBest.checked?"yes":"",isNew:f.elements.isNew.checked?"yes":""};
 for(const [k] of [...base,...prices,...extra])data[k]=f.elements[k].value.trim();
 if(!data.nameUK&&!data.namePL){message("Додай назву хоча б однією мовою.",true,true);return}
 const priceKeys=["price2ml","price5ml","price10ml","fullPrice","old2ml","old5ml","old10ml","oldFull","discount"];
 for(const k of priceKeys){if(data[k]&&!/^\d{1,6}([.,]\d{1,2})?$/.test(data[k])){message("Перевір ціни. Приклад: 39,90.",true,true);return}data[k]=data[k].replace(",",".")}
 if(!priceKeys.slice(0,4).some(k=>Number(data[k])>0)||Number(data.discount)>99){message("Вкажи ціну більшу за нуль; знижка не більше 99%.",true,true);return}
 const links=f.elements.photo.value.split(/\n/).map(s=>s.trim()).filter(Boolean);
 if(links.length>5||links.some(x=>!validPhoto(x))){message("До 5 фото. Використовуй посилання http(s) або існуючі фото магазину.",true,true);return}
 $("save").disabled=true;try{
 
 data.photo=links.join(", ");await c.save(data);f.hidden=true;await refresh();message("Товар збережено.");$("workspace").scrollIntoView({block:"start"});
 }catch(err){message(err.name==="QuotaExceededError"?"У браузері забагато тестових фото. Спробуй менші файли.":err.message,true,true)}finally{$("save").disabled=false}
};
$("search").oninput=draw;$("new").onclick=()=>edit();$("cancel").onclick=()=>{f.hidden=true;current=null};$("logout").onclick=()=>c.signOut();
$("import").onclick=async()=>{if(!confirm("Додати відсутні товари зі знімка каталогу? Наявні не зміняться."))return;$("import").disabled=true;try{const n=await c.addMissing();await refresh();message("Додано "+n+" позицій.")}catch(e){message(e.message,true)}finally{$("import").disabled=false}};
$("login").onsubmit=async e=>{e.preventDefault();const el=e.currentTarget;try{await c.signIn(el.elements.email.value,el.elements.password.value);el.reset()}catch(e){message("Не вдалося увійти. Перевір пошту і пароль.",true)}};
async function boot(){
 if(c.demo){$("demo").hidden=false;$("workspace").hidden=false;await refresh();return}
 c.onUser(async user=>{try{const ok=await c.canEdit(user);$("workspace").hidden=!ok;$("login").hidden=!!user;$("logout").hidden=false;$("import").hidden=false;
 if(ok){message("");await refresh()}else if(user){message("Цей акаунт не має доступу до каталогу.",true);const b=document.createElement("button");b.textContent="Вийти";b.type="button";b.onclick=()=>c.signOut().then(()=>message(""));$("message").append(" ",b)}
 }catch(e){message(e.message,true)}});
}
boot().catch(e=>message(e.message,true));
