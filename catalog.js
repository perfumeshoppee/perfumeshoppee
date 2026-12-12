(() => {
"use strict";
const cfg=window.SHOP_CONFIG, seed=window.CATALOG_SEED, key="perfume-copy-catalog-v1";
const fields="brand nameUK namePL category descUK descPL price2ml price5ml price10ml fullPrice fullVol photo status isBest isNew old2ml old5ml old10ml oldFull discount".split(" ");
const pack=p=>({...Object.fromEntries(fields.map(k=>[k,String(p[k]??"").trim()])),_index:Number.isFinite(p._index)?p._index:Date.now(),published:p.published===true});
const local=()=>JSON.parse(localStorage.getItem(key)??JSON.stringify(seed)), write=rows=>localStorage.setItem(key,JSON.stringify(rows));
let app,db;
const init=()=>{if(!cfg.firebase?.projectId)throw Error("Потрібно підключити Firebase.");if(!app){app=firebase.initializeApp(cfg.firebase,"shopCatalog");db=app.firestore()}return app};
const col=()=>{init();return db.collection("catalogProducts")};
const docs=snap=>snap.docs.map(d=>({...pack(d.data()),id:d.id}));
window.ShopCatalog={
demo:cfg.demo,staging:cfg.staging,fields,
onUser:fn=>init().auth().onAuthStateChanged(fn),
signIn:(email,password)=>init().auth().signInWithEmailAndPassword(email,password),
signOut:()=>init().auth().signOut(),
async canEdit(user){init();return !!user&&!user.isAnonymous&&(await db.collection("catalogAdmins").doc(user.uid).get()).data()?.active===true},
async publicList(){return cfg.demo?local().filter(p=>p.published):docs(await col().where("published","==",true).get())},
async all(){return cfg.demo?local():docs(await col().get())},
async save(p){const id=p.id||(cfg.demo?crypto.randomUUID():col().doc().id), body=pack(p);if(!cfg.demo)await col().doc(id).set(body);else{const rows=local(),i=rows.findIndex(x=>x.id===id);if(i<0)rows.push({...body,id});else rows[i]={...body,id};write(rows)}return id},
async setPublished(id,published){if(!cfg.demo)await col().doc(id).update({published});else write(local().map(x=>x.id===id?{...x,published}:x))},
async addMissing(){let count=0;const products=col();for(let i=0;i<seed.length;i+=40){const p=seed.slice(i,i+40);count+=await db.runTransaction(async tx=>{const refs=p.map(x=>products.doc(x.id)), snap=await Promise.all(refs.map(x=>tx.get(x)));let added=0;p.forEach((x,j)=>{if(!snap[j].exists){tx.set(refs[j],pack(x));added++}});return added})}return count}
};
})();
