(()=>{
const key='jadwali-glass-appearance-v1', themes=['glass','black','gray','gold'];
const valid=x=>themes.includes(x)?x:'glass';
function get(){try{return valid(localStorage.getItem(key))}catch{return 'glass'}}
function apply(value){
 const theme=valid(value);
 document.documentElement.dataset.theme=theme;
 document.querySelector('meta[name="theme-color"]')?.setAttribute('content',{glass:'#101113',black:'#101010',gray:'#292a2e',gold:'#211a10'}[theme]);
}
function set(value){const theme=valid(value);try{localStorage.setItem(key,theme)}catch{}apply(theme);}
window.jadwaliTheme={get,set};
apply(get());window.addEventListener('storage',event=>{if(event.key===key)apply(event.newValue)});
})();
