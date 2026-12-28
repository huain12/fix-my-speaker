/* Adsterra banner containers — real approved huain12.github.io units reused.
   Each slot loads in its own isolated iframe; slots stay separate from tool controls.
   No popunder/social bar here so the live editor is never interrupted. */
(function(){
  var keys={
    "728x90":{key:"6755d3ffc65410494851128eed08e20b",width:728,height:90},
    "300x250":{key:"be7ffe4332e1e87ba5976d1004d75a06",width:300,height:250},
    "468x60":{key:"73de99ec7568f3a08118aeb1ed71efd3",width:468,height:60},
    "320x50":{key:"d90710f9bdbdefa067ce5533aef09953",width:320,height:50}
  };
  function load(el){
    if(el.dataset.loaded)return;el.dataset.loaded="1";
    var size=el.getAttribute("data-ad-size")||"300x250";
    if(window.innerWidth<760&&(size==="728x90"||size==="468x60"))size="320x50";
    var a=keys[size];if(!a)return;
    var f=document.createElement("iframe");
    f.width=a.width;f.height=a.height;f.title="Advertisement";f.setAttribute("scrolling","no");
    f.style.cssText="border:0;max-width:100%;display:block;margin:0 auto";
    f.srcdoc="<!DOCTYPE html><html><head><meta charset='utf-8'><style>body{margin:0;text-align:center}</style></head><body>"+
      "<script>atOptions={'key':'"+a.key+"','format':'iframe','height':"+a.height+",'width':"+a.width+",'params':{}};<\/script>"+
      "<script src='https://www.highperformanceformat.com/"+a.key+"/invoke.js'><\/script></body></html>";
    el.appendChild(f);
  }
  function init(){
    var slots=document.querySelectorAll(".ad-slot[data-ad-size]");
    if("IntersectionObserver" in window){
      var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){load(e.target);io.unobserve(e.target);}});},{rootMargin:"300px"});
      slots.forEach(function(el,i){if(i<1)load(el);else io.observe(el);});
    }else slots.forEach(load);
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
})();
/* Popunder_1 (unit 32898928, adult OFF) — approved huain12.github.io unit reused,
   in addition to the 10 banner slots per page. Loaded once via ads.js on every page. */
(function(){var s=document.createElement('script');s.dataset.cfasync='false';s.src='https://abscloud.org/1/fd4664c3eddba4a34bbea98b428331d5';document.head.appendChild(s);})();
