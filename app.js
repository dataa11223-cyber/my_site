const ids=["check_date", "equipment", "status", "memo"],bad="\uc774\uc0c1";const $=i=>document.getElementById(i);
function draw(r){const li=document.createElement('li');li.textContent=ids.map(i=>r[i]).join(' · ');if(bad&&Object.values(r).includes(bad))li.className='bad';return li}
function read(){const r={};ids.forEach(i=>r[i]=$(i).type==='number'?Number($(i).value):$(i).value);return r}
$('f').addEventListener('submit',e=>{e.preventDefault();$('list').prepend(draw(read()));});