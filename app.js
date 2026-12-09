"use strict";
const CATS=["Alimentação","Moradia","Transporte","Lazer","Saúde","Educação","Salário","Outros"];
const COLORS=["#e10600","#ffffff","#a30000","#ff8a80","#bdbdbd","#ff4d4d","#7a7a7a","#5c0000"];
const NF=new Intl.NumberFormat("pt-BR",{style:"currency",currency:"BRL"}),brl=n=>NF.format(n);
const $=id=>document.getElementById(id),vib=n=>{try{navigator.vibrate&&navigator.vibrate(n)}catch(e){}};
const J=JSON.stringify,now=()=>Date.now(),uid=()=>now().toString(36)+Math.random().toString(36).slice(2,6);
const f2=x=>x.getFullYear()+"-"+String(x.getMonth()+1).padStart(2,"0")+"-"+String(x.getDate()).padStart(2,"0");
const LS="fluxo_state_v2",today=f2(new Date()),pctf=(v,b)=>(b>0?v/b*100:0).toFixed(1).replace(".",",")+"%";
/* ===== Estado e mesclagem (usada na sincronização) ===== */
const blank=()=>({tx:{},rec:{},goals:{},del:{}});
const mg=(x={},y={})=>{const o={...x};for(const k in y)if(!o[k]||(y[k].u||0)>(o[k].u||0))o[k]=y[k];return o;};
function merge(a,b){a={...blank(),...a};b={...blank(),...b};const del={...a.del};for(const k in b.del)del[k]=Math.max(del[k]||0,b.del[k]);
  const m={tx:mg(a.tx,b.tx),rec:mg(a.rec,b.rec),goals:mg(a.goals,b.goals),del};
  for(const k in del){if(m.tx[k]&&(m.tx[k].u||0)<=del[k])delete m.tx[k];if(m.rec[k]&&(m.rec[k].u||0)<=del[k])delete m.rec[k];}return m;}
function loadLocal(){
  try{const j=JSON.parse(localStorage.getItem(LS));if(j)return{...blank(),...j};}catch(e){}
  try{const old=JSON.parse(localStorage.getItem("gastos")||"[]");if(old.length){const s=blank();old.forEach(t=>s.tx[t.id]={...t,u:now()});return s;}}catch(e){}
  return blank();}
let S=loadLocal(),R=null,cur=0,dirty=[1,1,1,1],pend=0,tmr=[],lvY=200,_a=null,_d=null,editId=null,tipo="out",pt=0,busy=0,smsg="",tt=0;
const pages=[$("p0"),$("p1"),$("p2"),$("p3")];
$("mes").value=today.slice(0,7);
const optCats=CATS.map(c=>`<option>${c}</option>`).join("");
$("cat").innerHTML=optCats;$("fxc").innerHTML=optCats;$("fc").innerHTML='<option value="">Todas</option>'+optCats;
function setRange(n){const d=new Date(),y=d.getFullYear(),mo=d.getMonth();$("rs").value=f2(n===0?new Date(y,0,1):new Date(y,mo-(n-1),1));$("re").value=f2(new Date(y,mo+1,0));}
setRange(6);
function mk(){const m=today.slice(0,7),d=[];
  const add=(day,t,desc,cat,v,off=0)=>{d.push({id:"d"+d.length,tipo:t,desc,cat,valor:v,data:f2(new Date(+m.slice(0,4),+m.slice(5)-1-off,day))})};
  for(let o=0;o<6;o++){add(5,"in","Salário","Salário",4200+o*60,o);add(8,"out","Aluguel","Moradia",1200,o);add(12,"out","Mercado","Alimentação",620-o*25,o);add(15,"out","Combustível","Transporte",280,o);add(20,"out","Cinema e jantar","Lazer",150+o*20,o);}
  add(22,"out","Farmácia","Saúde",95);return d;}
const isDemo=()=>!Object.keys(S.tx).length&&!Object.keys(S.rec).length;
const arr=()=>isDemo()?(_d||(_d=mk())):(_a||(_a=Object.values(S.tx))),inMonth=(t,m)=>t.data.slice(0,7)===m;
function month(){const m=$("mes").value||today.slice(0,7),c=arr().filter(t=>inMonth(t,m));let ent=0,sai=0;const by={};
  c.forEach(t=>{if(t.tipo==="in")ent+=t.valor;else{sai+=t.valor;by[t.cat]=(by[t.cat]||0)+t.valor}});
  return{c,ent,sai,by,ents:Object.entries(by).sort((a,b)=>b[1]-a[1])};}
function count(el,to){const from=el._v||0;el._v=to;if(from===to){el.textContent=brl(to);return;}const t0=performance.now();
  (function s(t){const k=Math.min(1,(t-t0)/800),e=1-Math.pow(1-k,3);el.textContent=brl(from+(to-from)*e);if(k<1)requestAnimationFrame(s);})(t0);}
const SHADE=id=>`<radialGradient id="${id}" cx=".35" cy=".28" r=".85"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".3" stop-color="#fff" stop-opacity=".06"/><stop offset=".7" stop-color="#000" stop-opacity=".18"/><stop offset="1" stop-color="#000" stop-opacity=".7"/></radialGradient>`;
function wave(ph){let d="M0,"+(6+6*Math.sin(ph));for(let x=0;x<=400;x+=10)d+=` L${x},${(6+6*Math.sin(2*Math.PI*x/100+ph)).toFixed(1)}`;return d+" L400,220 L0,220Z";}
function toast(t,ms=1800){const e=$("toast");e.textContent=t;e.classList.add("on");clearTimeout(tt);tt=setTimeout(()=>e.classList.remove("on"),ms);}
/* ===== Persistência, gastos fixos e sincronização ===== */
function persist(){_a=null;try{localStorage.setItem(LS,J(S));}catch(e){}clearTimeout(pt);pt=setTimeout(sync,700);}
function autoRec(){let ch=0;const td=today,cm=td.slice(0,7);
  Object.values(S.rec).forEach(r=>{if(S.del[r.id])return;let[y,m]=r.from.split("-").map(Number);
    for(;;){const k=y+"-"+String(m).padStart(2,"0");if(k>cm)break;const dim=new Date(y,m,0).getDate(),dt=k+"-"+String(Math.min(r.dia,dim)).padStart(2,"0"),id="r_"+r.id+"_"+k;
      if(dt<=td&&!S.tx[id]&&!S.del[id]){S.tx[id]={id,tipo:r.tipo,desc:r.desc,cat:r.cat,valor:r.valor,data:dt,rid:r.id,u:now()};ch=1;}
      m++;if(m>12){m=1;y++;}}});
  return ch;}
function setStatus(t){smsg=t;const e=$("syst");if(e)e.textContent=t;}
async function sync(){
  if(!R||busy)return;busy=1;
  try{const rem=await R.pull();
    if(rem){const b=J(S);S=merge(S,rem);if(J(S)!==b){autoRec();try{localStorage.setItem(LS,J(S));}catch(e){}mark();}}
    if(autoRec()){try{localStorage.setItem(LS,J(S));}catch(e){}mark();}
    if(!rem||J(S)!==J(rem))await R.push(S);
    setStatus(R.kind==="claude"?"● Sincronizado automaticamente pela sua conta Claude":"● Sincronizado às "+new Date().toTimeString().slice(0,5));
  }catch(e){setStatus("● Sem conexão — dados salvos no aparelho");}
  busy=0;}
const supa=c=>{const h={apikey:c.key,"Content-Type":"application/json"};if(c.key.startsWith("eyJ"))h.Authorization="Bearer "+c.key;
  const u=c.url.replace(/\/$/,"")+"/rest/v1/rpc/";
  return{kind:"supa",
    pull:async()=>{const r=await fetch(u+"get_fluxo",{method:"POST",headers:h,body:J({p_code:c.code})});if(!r.ok)throw 0;return await r.json();},
    push:async s=>{const r=await fetch(u+"put_fluxo",{method:"POST",headers:h,body:J({p_code:c.code,p_data:s})});if(!r.ok)throw 0;}};};
async function initRemote(){
  if(window.claude&&claude.use){
    try{const db=await claude.use("db"),user=await claude.use("user");
      if(db&&user){const id=await user.id(),col=db.collection("data/users/"+id);let last=null;
        R={kind:"claude",pull:async()=>last,push:async s=>{await col.doc("state").set({__state:1,s});}};
        col.onSnapshot(sn=>{const docs=sn.docs.map(d=>d.data()).filter(Boolean),st=docs.find(d=>d.__state),lg=docs.filter(d=>d.tipo&&d.id);
          last=st?st.s:null;
          if(lg.length){let ch=0;lg.forEach(t=>{if(!S.tx[t.id]&&!S.del[t.id]){S.tx[t.id]={...t,u:1};ch=1;}});if(ch){persist();mark();}setTimeout(()=>lg.forEach(t=>{try{col.doc(t.id).delete();}catch(e){}}),4000);}
          sync();},()=>{});
        return;}
    }catch(e){}}
  try{const c=JSON.parse(localStorage.getItem("fluxo_sync")||"null");if(c&&c.url&&c.key&&c.code&&c.code.length>=20)R=supa(c);}catch(e){}
}
/* ===== Metas ===== */
function checkGoals(t){if(t.tipo!=="out")return false;const g=S.goals[t.cat];if(!g||!g.v)return false;const k=t.data.slice(0,7);let sp=0;
  Object.values(S.tx).forEach(x=>{if(x.tipo==="out"&&x.cat===t.cat&&x.data.slice(0,7)===k)sp+=x.valor;});const p=sp/g.v;
  if(p>=1){toast(`⚠ Meta de ${t.cat} estourada: ${Math.round(p*100)}%`,3500);vib([60,40,60]);return true;}
  if(p>=.8){toast(`Atenção: ${Math.round(p*100)}% da meta de ${t.cat}`,3500);vib(40);return true;}return false;}
/* ===== Páginas ===== */
function r0(){
  const{c,ent,sai,by,ents}=month(),demo=isDemo();
  count($("ent"),ent);count($("sai"),sai);count($("saldo"),ent-sai);$("saldo").className="big"+(ent-sai<0?" red":"");
  const base=ent>0?ent:sai;
  $("pcb").innerHTML=(ent>0?`<div class="pr"><div><span>Gasto sobre o saldo total (entradas)</span><b class="red">${pctf(sai,base)}</b></div></div><div class="pr"><div><span>Saldo restante</span><b>${pctf(Math.max(0,ent-sai),base)}</b></div></div>`:`<div class="pr"><div><span>Sem entradas neste mês — % sobre o total gasto</span></div></div>`)+ents.map(([k,v])=>`<div class="pr"><div><span>${k}</span><span>${brl(v)} · ${pctf(v,base)}</span></div><u><b style="width:${Math.min(100,base>0?v/base*100:0)}%"></b></u></div>`).join("");
  const gl=Object.keys(S.goals).filter(k=>S.goals[k].v>0).map(k=>({k,g:S.goals[k].v,s:by[k]||0})).sort((a,b)=>b.s/b.g-a.s/a.g);
  $("gwrap").hidden=demo||!gl.length;
  $("gl").innerHTML=gl.map(x=>{const p=x.s/x.g;return `<div class="pr"><div><span>${p>=1?"⚠ ":""}${x.k}</span><span>${brl(x.s)} / ${brl(x.g)} · ${Math.round(p*100)}%</span></div><u><b class="${p>=.8?"al":""}" style="width:${Math.min(100,p*100)}%"></b></u></div>`}).join("");
  const q=$("q").value.trim().toLowerCase(),fc=$("fc").value,se=!!(q||fc);
  const rows=se?arr().filter(t=>(!fc||t.cat===fc)&&(!q||(t.desc+" "+t.cat).toLowerCase().includes(q))):c;
  $("lh").textContent=se?"Resultados da busca":"Lançamentos do mês";
  let te=0,ts=0;rows.forEach(t=>{if(t.tipo==="in")te+=t.valor;else ts+=t.valor;});
  $("ls").textContent=se?`${rows.length} lançamentos · entradas ${brl(te)} · saídas ${brl(ts)}`:"Toque em um lançamento para editar";
  const L=$("list"),fr=document.createDocumentFragment();L.textContent="";
  if(!rows.length){L.innerHTML='<div class="empty">Nenhum lançamento</div>';return;}
  rows.slice().sort((a,b)=>b.data.localeCompare(a.data)).slice(0,150).forEach((t,i)=>{
    const r=document.createElement("div");r.className="row"+(demo?"":" ed");r.style.setProperty("--d",Math.min(i,12)*35+"ms");
    const l=document.createElement("div"),n=document.createElement("div"),s=document.createElement("small");
    n.textContent=(t.rid?"🔁 ":"")+t.desc;s.textContent=t.cat+" · "+t.data.split("-").reverse().join("/");l.append(n,s);
    const v=document.createElement("div");v.className="v"+(t.tipo==="out"?" red":"");v.textContent=(t.tipo==="out"?"− ":"+ ")+brl(t.valor);
    const x=document.createElement("button");x.className="x rip";x.textContent="✕";x.title="Excluir";x.disabled=demo;
    x.onclick=e=>{e.stopPropagation();vib(12);r.classList.add("gone");setTimeout(()=>delTx(t.id),280);};
    if(!demo)r.onclick=()=>openEdit(t.id);
    const rt=document.createElement("div");rt.style.cssText="display:flex;align-items:center;gap:4px";rt.append(v,x);r.append(l,rt);fr.append(r);});
  L.append(fr);
}
function fill(){const l=$("lv");if(!l)return;l.style.transition="none";l.style.transform="translateY(200px)";l.getBoundingClientRect();l.style.transition="";l.style.transform=`translateY(${lvY}px)`;}
function r1(){
  const{ent,sai,ents}=month(),p=ent>0?Math.max(0,Math.min(1,(ent-sai)/ent)):0;lvY=190-p*180;
  $("orb").innerHTML=`<svg viewBox="0 0 200 200"><defs><clipPath id="cp"><circle cx="100" cy="100" r="90"/></clipPath>${SHADE("sh1")}</defs><circle cx="100" cy="100" r="90" fill="#0b0b0b"/><g clip-path="url(#cp)"><g class="lvl" id="lv" style="transform:translateY(200px)"><g class="w2"><path d="${wave(2)}" fill="#ff4d4d" opacity=".5"/></g><g class="w1"><path d="${wave(0)}" fill="#e10600"/></g></g></g><circle cx="100" cy="100" r="90" fill="url(#sh1)"/><circle cx="100" cy="100" r="90" fill="none" stroke="rgba(255,255,255,.25)"/><ellipse cx="72" cy="52" rx="26" ry="12" fill="#fff" opacity=".22" transform="rotate(-30 72 52)"/><text x="100" y="108" text-anchor="middle" style="font:700 30px 'Cormorant Garamond',serif;fill:#fff">${Math.round(p*100)}%</text></svg>`;
  setTimeout(()=>{const l=$("lv");if(l)l.style.transform=`translateY(${lvY}px)`;},120);
  const pie=$("pie"),pi=$("pinfo");pi.textContent="";
  if(!ents.length){pie.innerHTML='<div class="empty">Sem gastos neste mês</div>';$("legend").innerHTML="";$("orbs").innerHTML='<div class="empty">Sem gastos neste mês</div>';return;}
  let a0=-Math.PI/2,paths="";const RR=88;
  ents.forEach(([c,v],i)=>{const fr=v/sai,a1=a0+(fr>=1?2*Math.PI-.001:fr*2*Math.PI),big=a1-a0>Math.PI?1:0,mid=(a0+a1)/2,q=a=>[100+RR*Math.cos(a),100+RR*Math.sin(a)].join(",");
    paths+=`<path class="sl" data-i="${i}" style="--tx:${(8*Math.cos(mid)).toFixed(1)}px;--ty:${(8*Math.sin(mid)).toFixed(1)}px" d="M100,100 L${q(a0)} A${RR},${RR} 0 ${big} 1 ${q(a1)}Z" fill="${COLORS[i%8]}" stroke="#0a0a0a" stroke-width="1.5"/>`;a0=a1;});
  pie.innerHTML=`<svg viewBox="0 0 200 200"><defs>${SHADE("sh2")}</defs><g class="pie" id="pg">${paths}</g><circle cx="100" cy="100" r="90" fill="url(#sh2)" pointer-events="none"/><ellipse cx="72" cy="52" rx="26" ry="12" fill="#fff" opacity=".18" transform="rotate(-30 72 52)" pointer-events="none"/></svg>`;
  pie.querySelectorAll(".sl").forEach(s=>s.onclick=()=>{vib(10);const on=s.classList.contains("sel");pie.querySelectorAll(".sl").forEach(x=>x.classList.remove("sel"));$("pg").classList.toggle("hs",!on);
    if(on){pi.textContent="";return;}s.classList.add("sel");const[c,v]=ents[+s.dataset.i];pi.textContent=`${c} · ${brl(v)} · ${pctf(v,sai)} dos gastos`;});
  $("legend").innerHTML=ents.map(([c],i)=>`<span><i style="background:${COLORS[i%8]}"></i>${c}</span>`).join("");
  const mx=ents[0][1];
  $("orbs").innerHTML=ents.slice(0,10).map(([c,v],i)=>{const s=46+84*Math.sqrt(v/mx),k=COLORS[i%8],dk=["#ffffff","#bdbdbd","#ff8a80"].includes(k),pc=Math.round(v/sai*100)+"%";
    return `<div class="ob" data-p="${pc}" data-v="${brl(v)}" style="--d:${-i*.7}s;--e:${i*70}ms"><i style="width:${s}px;height:${s}px;color:${dk?"#111":"#fff"};background:radial-gradient(circle at 32% 28%,rgba(255,255,255,.9),${k} 38%,rgba(0,0,0,.65) 130%)">${pc}</i>${c}</div>`}).join("");
  $("orbs").querySelectorAll(".ob").forEach(o=>o.onclick=()=>{vib(10);const i=o.firstChild,sh=i.textContent===o.dataset.p;i.textContent=sh?o.dataset.v:o.dataset.p;i.style.fontSize=sh?".62rem":"";o.classList.remove("pp");void o.offsetWidth;o.classList.add("pp");});
}
function r2(){
  const all=arr();let rs=$("rs").value,re=$("re").value;if(rs&&re&&rs>re)[rs,re]=[re,rs];
  const inR=all.filter(t=>(!rs||t.data>=rs)&&(!re||t.data<=re)),dayMode=!!(rs&&re)&&(new Date(re)-new Date(rs))/864e5<=31,keys=[],lab=[];
  if(rs&&re){
    if(dayMode){for(let d=new Date(rs+"T12:00:00");f2(d)<=re;d.setDate(d.getDate()+1)){const k=f2(d);keys.push(k);lab.push(k.slice(8)+"/"+k.slice(5,7));}}
    else{for(let d=new Date(rs.slice(0,7)+"-01T12:00:00");f2(d).slice(0,7)<=re.slice(0,7);d.setMonth(d.getMonth()+1)){const k=f2(d).slice(0,7);keys.push(k);lab.push(k.slice(5)+"/"+k.slice(2,4));}}
  }
  const kl=dayMode?10:7,idx={};keys.forEach((k,i)=>idx[k]=i);const sums=keys.map(()=>[0,0]);
  inR.forEach(t=>{const i=idx[t.data.slice(0,kl)];if(i!==undefined)sums[i][t.tipo==="in"?0:1]+=t.valor;});
  const mx=Math.max(1,...sums.flat()),gw=dayMode?34:90,bw=dayMode?10:28,rx=bw>14?6:3;let b="";
  sums.forEach((s,i)=>{const x=30+i*gw,h1=s[0]/mx*130,h2=s[1]/mx*130,dl=Math.min(i*.04,.8);
    b+=`<rect class="bar" style="--d:${dl}s" x="${x}" y="${150-h1}" width="${bw}" height="${h1}" fill="#fff" rx="${rx}"><title>${lab[i]} · Entradas: ${brl(s[0])}</title></rect><rect class="bar" style="--d:${dl+.04}s" x="${x+bw+2}" y="${150-h2}" width="${bw}" height="${h2}" fill="#e10600" rx="${rx}"><title>${lab[i]} · Saídas: ${brl(s[1])}</title></rect><text x="${x+bw+1}" y="168" text-anchor="middle">${lab[i]}</text>`;});
  const W=50+sums.length*gw;
  $("bars").innerHTML=sums.length?`<svg viewBox="0 0 ${W} 178" width="100%" style="min-width:${W}px;max-height:300px"><line x1="10" y1="150" x2="${W-10}" y2="150" stroke="#2a2a2a"/>${b}</svg>`:'<div class="empty">Escolha as datas</div>';
  let te=0,ts=0;sums.forEach(s=>{te+=s[0];ts+=s[1];});
  $("tots").innerHTML=`<span>Entradas: <b>${brl(te)}</b></span><span>Saídas: <b class="red">${brl(ts)}</b></span><span>Saldo: <b>${brl(te-ts)}</b></span>`+(te>0?`<span>Gasto: <b>${pctf(ts,te)}</b></span>`:"");
}
function r3(){
  const m=$("mes").value||today.slice(0,7),sp={};arr().forEach(t=>{if(t.tipo==="out"&&inMonth(t,m))sp[t.cat]=(sp[t.cat]||0)+t.valor;});
  const gm=$("gm");
  if(!gm.contains(document.activeElement)){
    gm.innerHTML=CATS.filter(c=>c!=="Salário").map(c=>{const g=(S.goals[c]||{}).v||0,s=sp[c]||0,p=g?s/g:0;
      return `<div class="gr"><span>${c}</span><input type="number" inputmode="decimal" min="0" step="1" data-c="${c}" placeholder="sem meta" value="${g||""}"></div>${g?`<div class="pr"><div><span>${brl(s)} de ${brl(g)}</span><span>${Math.round(p*100)}%</span></div><u><b class="${p>=.8?"al":""}" style="width:${Math.min(100,p*100)}%"></b></u></div>`:""}`;}).join("");
    gm.querySelectorAll("input").forEach(i=>i.onchange=()=>{const v=Math.max(0,parseFloat(i.value)||0);S.goals[i.dataset.c]={v,u:now()};persist();mark();toast(v>0?"Meta salva ✓":"Meta removida");});
  }
  const fl=$("fxl"),rl=Object.values(S.rec).sort((a,b)=>a.dia-b.dia);fl.textContent="";
  if(!rl.length)fl.innerHTML='<div class="empty">Nenhum gasto fixo cadastrado</div>';
  rl.forEach(r=>{const d=document.createElement("div");d.className="row";const l=document.createElement("div"),n=document.createElement("div"),s=document.createElement("small");
    n.textContent=r.desc;s.textContent=`${r.tipo==="in"?"Entrada":"Saída"} · todo dia ${r.dia} · ${r.cat}`;l.append(n,s);
    const v=document.createElement("div");v.className="v"+(r.tipo==="out"?" red":"");v.textContent=brl(r.valor);
    const x=document.createElement("button");x.className="x rip";x.textContent="✕";x.title="Remover";
    x.onclick=()=>{vib(12);delete S.rec[r.id];S.del[r.id]=now();persist();mark();toast("Gasto fixo removido");};
    const rt=document.createElement("div");rt.style.cssText="display:flex;align-items:center;gap:4px";rt.append(v,x);d.append(l,rt);fl.append(d);});
  const hp=!!localStorage.getItem("fluxo_pin");
  $("pins").textContent=hp?"🔒 PIN ativado neste aparelho. O app pede o PIN ao abrir.":"Proteja o app com um PIN de 4 dígitos. Vale só para este aparelho.";
  $("pinb").textContent=hp?"Remover PIN":"Ativar PIN";
  const cl=R&&R.kind==="claude";$("sbox").hidden=cl;
  $("syst").textContent=smsg||(cl?"● Sincronizado automaticamente pela sua conta Claude":R?"● Conectando…":"Sem sincronização: os dados ficam só neste aparelho. Preencha abaixo para sincronizar celular e PC.");
}
const RN=[r0,r1,r2,r3];
function banner(){$("banner").innerHTML=isDemo()?'<div class="banner">👀 Dados de <b>exemplo</b> só para você avaliar o visual. Salve seu primeiro lançamento e eles somem.</div>':"";}
function paint(){if(dirty[cur]){dirty[cur]=0;RN[cur]();}}
function mark(){_a=null;dirty=[1,1,1,1];if(!pend){pend=1;requestAnimationFrame(()=>{pend=0;banner();paint();});}}
function go(i){
  if(i===cur)return;vib(8);
  const dir=i>cur?1:-1,from=pages[cur],to=pages[i];tmr.forEach(clearTimeout);tmr=[];
  pages.forEach((p,k)=>{if(k!==cur&&k!==i){p.hidden=true;p.className="pg";}});
  to.hidden=false;from.style.setProperty("--dir",dir);to.style.setProperty("--dir",dir);from.className="pg out";to.className="pg in";
  cur=i;$("nav").style.setProperty("--idx",i);document.querySelectorAll("nav button").forEach((b,k)=>b.classList.toggle("on",k===i));
  $("mes").classList.toggle("hide",i===2);
  if(i===0)["ent","sai","saldo"].forEach(k=>$(k)._v=0);
  dirty[i]=1;paint();window.scrollTo(0,0);
  tmr.push(setTimeout(()=>{from.hidden=true;from.className="pg";},380),setTimeout(()=>{to.className="pg";},1200));
}
/* ===== Interações ===== */
document.querySelectorAll("nav button").forEach(b=>b.onclick=()=>go(+b.dataset.p));
document.addEventListener("pointerdown",e=>{const t=e.target.closest(".rip");if(!t||t.disabled)return;const r=t.getBoundingClientRect(),s=Math.max(r.width,r.height)*2,p=document.createElement("span");
  p.className="rp";p.style.cssText=`width:${s}px;height:${s}px;left:${e.clientX-r.left-s/2}px;top:${e.clientY-r.top-s/2}px`;t.appendChild(p);setTimeout(()=>p.remove(),650);},{passive:true});
$("logo").onclick=e=>{const l=e.currentTarget;l.classList.remove("go");void l.offsetWidth;l.classList.add("go");vib(10);};
$("orb").onclick=()=>{vib(15);const o=$("orb");o.classList.remove("bump");void o.offsetWidth;o.classList.add("bump");fill();};
const tg=()=>{$("pct").classList.toggle("open");$("cs").classList.toggle("open");vib(8);};
$("cs").onclick=tg;$("cs").onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();tg();}};
$("mes").onchange=mark;$("rs").onchange=$("re").onchange=mark;$("q").oninput=$("fc").onchange=mark;
document.querySelectorAll(".rg button").forEach(b=>b.onclick=()=>{vib(8);setRange(+b.dataset.m);mark();});
const open=el=>el.classList.add("on"),close=el=>el.classList.remove("on");
[$("ovf"),$("md"),$("ovr")].forEach(o=>o.onclick=e=>{if(e.target===o)close(o);});
$("xf").onclick=()=>close($("ovf"));$("xr").onclick=()=>close($("ovr"));
document.addEventListener("keydown",e=>{if(e.key==="Escape"){close($("ovf"));close($("md"));close($("ovr"));}});
function setTipo(t){tipo=t;$("bOut").classList.toggle("on",t==="out");$("bIn").classList.toggle("on",t==="in");}
$("bOut").onclick=()=>{setTipo("out");vib(6);};$("bIn").onclick=()=>{setTipo("in");vib(6);if(!editId)$("cat").value="Salário";};
function openNew(){editId=null;$("ft").textContent="Novo lançamento";$("bDel").hidden=true;$("f").reset();$("data").value=today;setTipo("out");open($("ovf"));}
function openEdit(id){const t=S.tx[id];if(!t)return;editId=id;vib(8);$("ft").textContent="Editar lançamento";$("bDel").hidden=false;
  $("desc").value=t.desc;$("valor").value=t.valor;$("data").value=t.data;$("cat").value=t.cat;setTipo(t.tipo);open($("ovf"));}
$("fab").onclick=()=>{vib(10);openNew();};
function delTx(id){delete S.tx[id];S.del[id]=now();persist();mark();}
$("bDel").onclick=()=>{if(editId){delTx(editId);close($("ovf"));toast("Lançamento excluído");vib([20,30,20]);}};
$("f").onsubmit=e=>{e.preventDefault();const v=parseFloat($("valor").value);if(!(v>0))return;
  let t;if(editId&&S.tx[editId]){t=S.tx[editId];Object.assign(t,{tipo,desc:$("desc").value.trim(),cat:$("cat").value,valor:v,data:$("data").value,u:now()});}
  else{const id=uid();t=S.tx[id]={id,tipo,desc:$("desc").value.trim(),cat:$("cat").value,valor:v,data:$("data").value,u:now()};}
  const was=editId;editId=null;close($("ovf"));persist();mark();vib([15,30,15]);
  if(!checkGoals(t))toast(was?"Lançamento atualizado ✓":"Lançamento salvo ✓");};
$("fxadd").onclick=()=>{vib(8);$("fx").reset();$("fxdia").value=Math.min(28,new Date().getDate());open($("ovr"));};
$("fx").onsubmit=e=>{e.preventDefault();const v=parseFloat($("fxv").value),d=Math.max(1,Math.min(31,parseInt($("fxdia").value)||1));if(!(v>0))return;
  const id=uid();S.rec[id]={id,tipo:$("fxt").value,desc:$("fxd").value.trim(),cat:$("fxc").value,valor:v,dia:d,from:today.slice(0,7),u:now()};
  autoRec();close($("ovr"));persist();mark();vib([15,30,15]);toast("Gasto fixo criado ✓");};
$("bZero").onclick=()=>{const n=Object.keys(S.tx).length,e=n===0;$("mdt").innerHTML=e?"Não há lançamentos salvos para apagar.":`Isso apaga <b>todas</b> as ${n} entradas e saídas (metas e gastos fixos continuam). Não dá para desfazer.`;$("mdY").style.display=e?"none":"";open($("md"));};
$("mdN").onclick=()=>close($("md"));
$("mdY").onclick=()=>{const t=now();Object.keys(S.tx).forEach(k=>{S.del[k]=t;});S.tx={};close($("md"));persist();mark();toast("Tudo zerado");vib([20,40,20]);};
/* ===== Sincronização (tela) ===== */
try{const c=JSON.parse(localStorage.getItem("fluxo_sync")||"null");if(c){$("su").value=c.url||"";$("sk").value=c.key||"";$("sc").value=c.code||"";}}catch(e){}
$("sgen").onclick=()=>{vib(8);$("sc").value=[...crypto.getRandomValues(new Uint8Array(18))].map(b=>b.toString(36).padStart(2,"0")).join("");toast("Código gerado. Copie e use o mesmo nos outros aparelhos",3200);};
$("ssave").onclick=()=>{const c={url:$("su").value.trim(),key:$("sk").value.trim(),code:$("sc").value.trim()};
  if(!/^https:\/\//.test(c.url)||!c.key||c.code.length<20){toast("Preencha URL (https://…), chave e um código com 20+ caracteres",3500);return;}
  try{localStorage.setItem("fluxo_sync",J(c));}catch(e){}R=supa(c);smsg="● Conectando…";r3();sync();toast("Sincronização ligada ✓");vib([15,30,15]);};
/* ===== PIN ===== */
let pinMode=null,buf="",tmp="";
async function hp(p){const s="fluxo|"+p;if(window.crypto&&crypto.subtle){const b=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s));return[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,"0")).join("");}let h=5381;for(const c of s)h=((h*33)^c.charCodeAt(0))>>>0;return"f"+h;}
const dots=()=>document.querySelectorAll("#dots i").forEach((d,i)=>d.classList.toggle("f",i<buf.length));
function showLock(m){pinMode=m;buf="";tmp="";$("lt").textContent={unlock:"Digite seu PIN",set1:"Crie um PIN de 4 dígitos",off:"Digite o PIN para remover"}[m];$("lc").hidden=m==="unlock";dots();$("lock").classList.add("on");}
const hideLock=()=>$("lock").classList.remove("on");
function shake(){const d=$("dots");d.classList.remove("sk");void d.offsetWidth;d.classList.add("sk");vib([40,30,40]);setTimeout(()=>{buf="";dots();},350);}
async function key(k){
  if(k==="x"){buf=buf.slice(0,-1);dots();return;}if(buf.length>=4)return;buf+=k;dots();vib(6);if(buf.length<4)return;
  const h=await hp(buf),st=localStorage.getItem("fluxo_pin");
  if(pinMode==="unlock"||pinMode==="off"){
    if(h===st){if(pinMode==="off"){localStorage.removeItem("fluxo_pin");toast("PIN removido");mark();}hideLock();}else shake();
  }else if(pinMode==="set1"){tmp=buf;buf="";pinMode="set2";$("lt").textContent="Repita o PIN";dots();}
  else if(pinMode==="set2"){if(buf===tmp){localStorage.setItem("fluxo_pin",h);hideLock();toast("PIN ativado ✓");mark();vib([15,30,15]);}else{pinMode="set1";tmp="";$("lt").textContent="Não confere. Crie de novo";shake();}}
}
$("pad").innerHTML=[1,2,3,4,5,6,7,8,9,"",0,"x"].map(k=>k===""?"<span></span>":`<button type="button" class="rip" data-k="${k}">${k==="x"?"⌫":k}</button>`).join("");
$("pad").onclick=e=>{const b=e.target.closest("button");if(b)key(b.dataset.k);};
$("lc").onclick=hideLock;
$("pinb").onclick=()=>{vib(8);showLock(localStorage.getItem("fluxo_pin")?"off":"set1");};
let hiddenAt=0;
document.addEventListener("visibilitychange",()=>{
  if(document.hidden){hiddenAt=now();return;}
  if(localStorage.getItem("fluxo_pin")&&hiddenAt&&now()-hiddenAt>30000)showLock("unlock");
  if(autoRec()){persist();mark();}sync();});
/* ===== Início ===== */
(async()=>{
  if(localStorage.getItem("fluxo_pin"))showLock("unlock");
  if(autoRec())persist();
  banner();paint();
  await initRemote();sync();setInterval(()=>{if(R&&R.kind==="supa"&&!document.hidden)sync();},25000);
})();
if("serviceWorker" in navigator){window.addEventListener("load",()=>{try{navigator.serviceWorker.register("sw.js").catch(()=>{});}catch(e){}});}
