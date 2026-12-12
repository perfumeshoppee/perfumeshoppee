(() => {
  'use strict';
  const cfg = window.PS_DELIVERY_MAP || {};
  const allowed = new Set(['allegro','dhl','dpd','fedex','furgonetkaPunkt','gls','inpost','izidrop','meest','novapost','orlen','packeta','poczta','ups']);
  const services = [...new Set(Array.isArray(cfg.approvedServices) ? cfg.approvedServices.filter(x => allowed.has(x)) : [])];
  const mapKey = typeof cfg.mapKey === 'string' ? cfg.mapKey.trim() : '';
  const enabled = !!mapKey && services.length > 0;
  const sdkUrl = 'https://furgonetka.pl/js/dist/map/map.js';
  let pending, widget, generation = 0, point = null;
  const text = (value,n) => (typeof value === 'string' || typeof value === 'number')
    ? String(value).replace(/[\x00-\x1F\x7F\u202A-\u202E\u2066-\u2069]/g, ' ').trim().slice(0,n) : '';
  function load() {
    if (typeof window.Furgonetka?.Map === 'function') return Promise.resolve();
    if (!pending) pending = new Promise((resolve,reject) => {
      const script=document.createElement('script');
      const bad=()=>{clearTimeout(timer);script.remove();reject(new Error('map-unavailable'))};
      const timer=setTimeout(bad,12000);
      script.src=sdkUrl;script.async=true;
      script.onload=()=>{if(typeof window.Furgonetka?.Map==='function'){clearTimeout(timer);resolve()}else bad()};
      script.onerror=bad;
      document.head.append(script);
    }).catch(err=>{pending=null;throw err});
    return pending;
  }
  window.PerfumePickupMap = Object.freeze({
    enabled,
    get selection(){return point && {...point}},
    clear(){point=null;generation++},
    async show(locale,onSelect,onInvalid){
      if(!enabled) throw new Error('map-disabled');
      const seq=++generation;
      await load();
      if(seq!==generation)return;
      widget = new window.Furgonetka.Map({
        apiKey:mapKey,env:'production',courierServices:services,
        countryCodesFilter:['PL'],mapBounds:'pl',locale:locale==='uk'?'uk':'pl',
        availableServiceTypes:['parcel_machine','service_point'],showServiceTypeFilter:true,
        callback: ({point:p}={}) => {
          if(seq!==generation)return;
          const code=text(p?.code,80),name=text(p?.name,160),type=text(p?.type,30);
          if (p?.country_code!=='PL' || !code || !services.includes(type)){onInvalid?.();return}
          point={code,name,type};onSelect({...point});
        }
      });
      widget.show();
    }
  });
})();
