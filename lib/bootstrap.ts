// Reference loader bootstrap (window.__open / window.__fail).
const BOOTSTRAP_JS = String.raw`window.__open=function(now){var l=document.getElementById('load');if(!l)return;if(now){l.remove();return}l.className='off';setTimeout(function(){l.remove()},1400)};
window.__fail=function(){var l=document.getElementById('load');if(!l)return;document.getElementById('lm').textContent='The village could not load. Check your connection and try again.';l.querySelector('.ln').hidden=true;document.getElementById('again').hidden=false};addEventListener('error',function(e){if(!e.target||e.target===window||/three/.test(e.target.src||''))window.__fail()},true);`;

export default BOOTSTRAP_JS;
