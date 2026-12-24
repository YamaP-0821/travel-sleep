// 地図: 実際の道路・線路・航路に沿って乗り物を動かす。データは map-jp.json と map-osm.json(端末の中だけで計算する)
const TMap=(()=>{
const CH='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_',IX=new Int8Array(128);[...CH].forEach((c,i)=>IX[c.charCodeAt(0)]=i);
const R=Math.PI/180,my=la=>Math.log(Math.tan(Math.PI/4+la*R/2))/R,W0=138,H0=my(36);
// 画面用の座標: 経度1度=10000。緯度はメルカトル
const X=lo=>(lo-W0)*1e4,Y=la=>(H0-my(la))*1e4,LO=x=>x/1e4+W0,LA=y=>(2*Math.atan(Math.exp((H0-y/1e4)*R))-Math.PI/2)/R;
const kmu=y=>111.32*Math.cos(LA(y)*R)/1e4;// 1単位が何kmか
function dec(s,q){const o=[];let x=0,y=0,i=0;const n=()=>{let c,r=0,h=0;do{c=IX[s.charCodeAt(i++)];r|=(c&31)<<h;h+=5}while(c>31);return r&1?~(r>>1):r>>1};while(i<s.length){x+=n();y+=n();o.push(X(x/q),Y(y/q))}return Float32Array.from(o)}
const box=p=>{let a=1e9,b=1e9,c=-1e9,d=-1e9;for(let i=0;i<p.length;i+=2){a=Math.min(a,p[i]);c=Math.max(c,p[i]);b=Math.min(b,p[i+1]);d=Math.max(d,p[i+1])}return[a,b,c,d]};
const len=p=>{let l=0;for(let i=2;i<p.length;i+=2)l+=Math.hypot(p[i]-p[i-2],p[i+1]-p[i-1])*kmu(p[i+1]);return l};
const ln=(p,k,n='')=>({p,b:box(p),k,n});
// 路線名を、普段の呼び方に近づける
const OP={阪神電気鉄道:'阪神',阪急電鉄:'阪急',東急電鉄:'東急',近畿日本鉄道:'近鉄',名古屋鉄道:'名鉄',京王電鉄:'京王',京成電鉄:'京成',京浜急行電鉄:'京急',小田急電鉄:'小田急',西武鉄道:'西武',東武鉄道:'東武',南海電気鉄道:'南海',西日本鉄道:'西鉄',相模鉄道:'',京阪電気鉄道:'',山陽電気鉄道:'山陽電鉄',京福電気鉄道:'嵐電',広島電鉄:'広電',神戸電鉄:'神鉄',伊予鉄道:'伊予鉄',高松琴平電気鉄道:'ことでん',富山地方鉄道:'富山地鉄',東京地下鉄:'',東京都:'',仙台市:'地下鉄',札幌市:'地下鉄',京都市:'地下鉄',名古屋市:'地下鉄',神戸市:'地下鉄',横浜市:'地下鉄',函館市:'市電',熊本市:'市電',鹿児島市:'市電'};
const nice=n=>{const i=n.indexOf(' ');let o=i>0?n.slice(0,i):'',l=i>0?n.slice(i+1):n;l=l.replace(/^\d+号線\((.+)\)$/,'地下鉄$1').replace(/^\d+号線(?=.*線)/,'');if(l==='常磐新線')return'つくばエクスプレス';if(l==='臨海副都心線')return'りんかい線';if(!o)return l;const p=OP[o]!=null?OP[o]:o;return l.startsWith(p)?l:p+l};
let D=null,ld=null;const idle=()=>new Promise(r=>setTimeout(r,0));
function load(){return ld||(ld=(async()=>{
  const g=f=>fetch(f).then(r=>{if(!r.ok)throw 0;return r.json()}),[j,o]=await Promise.all([g('map-jp.json'),g('map-osm.json')]);
  const net=async d=>{d.names=d.names.map(nice);const E=[],ad=Array.from({length:d.n},()=>[]),nx=new Float32Array(d.n),ny=new Float32Array(d.n);let c=0;for(const[a,b,k,n,s]of d.e){const p=dec(s,1e4),e=ln(p,k,d.names[n]);e.a=a;e.z=b;e.l=len(p);ad[a].push(E.length);ad[b].push(E.length);nx[a]=p[0];ny[a]=p[1];nx[b]=p[p.length-2];ny[b]=p[p.length-1];E.push(e);if(++c%6e3===0)await idle()}
    // つながりごとの番号と大きさ
    const cp=new Int32Array(d.n).fill(-1),sz=[];for(let i=0;i<d.n;i++)if(cp[i]<0){const q=[i];cp[i]=sz.length;let l=0;while(q.length){const u=q.pop();for(const e of ad[u]){l+=E[e].l;const v=E[e].a===u?E[e].z:E[e].a;if(cp[v]<0){cp[v]=sz.length;q.push(v)}}}sz.push(l)}
    return{E,ad,nx,ny,n:d.n,cp,sz}};
  const pt=(n,x,y,k,q=1e4)=>({n,x:X(x/q),y:Y(y/q),k});
  const d={land:j.land.map(s=>ln(dec(s,1e4))),pref:j.pref.map(s=>ln(dec(s,1e3))),world:[],lake:ln(dec(j.lake,1e4)),air:j.air.map(a=>({...pt(a[0],a[2],a[3],a[4],1e3),al:a[1].split(','),lo:a[2]/1e3,la:a[3]/1e3}))};
  for(const s of j.world){const p=dec(s,1e2);d.world.push(ln(p));const q=p.map((v,i)=>i%2?v:v+36e5);d.world.push(ln(q))}
  await idle();d.rail=await net(j.rail);d.st=j.rail.st.map(s=>({...pt(s[0],s[1],s[2],s[3]),m:s[4]}));await idle();d.road=await net(o.road);d.ic=o.road.ic.map(s=>pt(...s));
  d.sea=o.sea.map(r=>({n:r[0],po:r[1].map(p=>({...pt(p[0].replace(/[（※].*|\s.*$/g,''),p[1],p[2],r[4]),full:p[0]})),L:r[2].map(s=>ln(dec(s,1e4),r[4])),lf:r[4]}));
  return D=d})().catch(e=>{ld=null;throw e}))}

// ---- 地名を場所にする ----
const km=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)*kmu((a.y+b.y)/2);
const clean=s=>String(s||'').replace(/[\s　]/g,'');
function hits(list,s,al){let L=0,o=[];for(const c of list)for(let n of al?c.al:[c.n]){if(al===2&&s.length>1&&n.startsWith(s))n=s;if(n.length<L||!s.includes(n)||n.length<2&&s.replace(/駅.*$/,'')!==n)continue;if(n.length>L){L=n.length;o=[]}o.push(c)}return[L,o]}
const city=(P,s)=>{let L=0,b=null;for(const k in P)for(const y of k.split('・'))if(y.length>L&&s.includes(y)){L=y.length;b={n:y,x:X(P[k][1]),y:Y(P[k][0]),city:1}}return[L,b]};
function places(P,env,s){s=clean(s);if(!s)return[];const[cl,c]=city(P,s);
  if(env==='air'){const[l,h]=hits(D.air,s,1);return h.length?h:c?[D.air.filter(a=>a.k).sort((a,b)=>km(a,c)-km(b,c))[0]]:[]}
  if(env==='ship'){const po=[];for(const r of D.sea)for(const p of r.po)po.push({...p,al:p.full.split(/[・（）()／、]/).map(x=>x.replace(/港$/,'')).filter(x=>x)});const[l,h]=hits(po,s.replace(/(フェリー)?(ターミナル|埠頭|ふ頭|桟橋|客船.*|港)$/,'')||s,2);const o=h.slice();if(c)o.push(...po.filter(p=>km(p,c)<45&&!h.some(q=>q.x===p.x&&q.y===p.y)).map(p=>({...p,far:1})));return o}
  const[l,h]=hits(D.st,s.replace(/駅/,''));
  if(env==='train'){const z=s.replace(/駅$/,'');if(z.length>1&&!c)D.st.forEach(x=>x.n!==z&&x.n.endsWith(z)&&x.n.length-z.length<4&&!h.includes(x)&&h.push({...x,far:1}));if(h.length&&(l>=cl||!c)){if(c&&l===cl){const n=h.filter(x=>km(x,c)<40);if(n.length)return[n.sort((a,b)=>a.k-b.k||km(a,c)-km(b,c))[0]]}return h}return c?[D.st.filter(x=>km(x,c)<12).sort((a,b)=>a.k-b.k||b.m-a.m||km(a,c)-km(b,c))[0]||c]:[]}
  if(c&&cl>=l)return[c];const[il,ih]=hits(D.ic,s);return il>l?ih:h.length?h:c?[c]:[]}

// ---- 道すじを探す ----
function dij(net,src,dst,cost){const d=new Float64Array(net.n).fill(1e9),pr=new Int32Array(net.n).fill(-1),h=[];
  const up=(v,k)=>{let i=h.length;h.push([k,v]);while(i){const p=i-1>>1;if(h[p][0]<=h[i][0])break;[h[p],h[i]]=[h[i],h[p]];i=p}},pop=()=>{const t=h[0],l=h.pop();if(h.length){h[0]=l;let i=0;for(;;){let c=2*i+1;if(c>=h.length)break;if(c+1<h.length&&h[c+1][0]<h[c][0])c++;if(h[i][0]<=h[c][0])break;[h[c],h[i]]=[h[i],h[c]];i=c}}return t};
  const ds=new Set([].concat(dst));for(const z of[].concat(src)){d[z]=0;up(z,0)}let end=-1;while(h.length){const[k,u]=pop();if(ds.has(u)){end=u;break}if(k>d[u])continue;for(const e of net.ad[u]){const E=net.E[e],w=cost(E);if(w==null)continue;const v=E.a===u?E.z:E.a;if(k+w<d[v]){d[v]=k+w;pr[v]=e;up(v,k+w)}}}
  if(end<0||pr[end]<0)return null;const o=[];let u=end;while(pr[u]>=0){const E=net.E[pr[u]],r=E.z!==u;o.push([E,r]);u=r?E.z:E.a}return o.reverse()}
const nears=(net,p,n=1,comp=-1,ok)=>{const c=[];for(let i=0;i<net.n;i++){if(comp>=0&&net.cp[i]!==comp||ok&&!ok(i))continue;const d=Math.hypot(net.nx[i]-p.x,net.ny[i]-p.y);if(c.length<n||d<c[c.length-1][0]){c.push([d,i]);c.sort((a,b)=>a[0]-b[0]);if(c.length>n)c.pop()}}return c.map(x=>x[1])};
// 点を{x,y,km,時間の重み,路線名}の列にまとめる
function build(parts,a,b,extra){const x=[],y=[],t=[0],k=[0],nm=[];const add=(px,py,v,n)=>{const i=x.length;if(i&&Math.hypot(px-x[i-1],py-y[i-1])<.5)return;x.push(px);y.push(py);nm.push(n);if(i){const l=Math.hypot(px-x[i-1],py-y[i-1])*kmu((py+y[i-1])/2);k.push(k[i-1]+l);t.push(t[i-1]+l/v)}};
  for(const[p,rev,v,n]of parts)for(let i=0;i<p.length;i+=2){const j=rev?p.length-2-i:i;add(p[j],p[j+1],v,n)}
  if(x.length<2)return null;if(nm.length>1)nm[0]=nm[1];return{x,y,k,t,nm,km:k[k.length-1],T:t[t.length-1],a,b,box:[Math.min(...x),Math.min(...y),Math.max(...x),Math.max(...y)],poi:[],...extra}}
const RV=[85,33,40,30];
const TV=[210,68,46];
// 同じ駅と、歩いてすぐの同じ名前を含む駅(梅田と大阪梅田など)ののりば全部
function plat(p){const net=D.rail,o=new Set;for(const q of p.city?[]:D.st)if(Math.abs(q.x-p.x)<110&&Math.abs(q.y-p.y)<110&&km(p,q)<.8&&(q.n===p.n||q.n.length>1&&p.n.length>1&&(q.n.includes(p.n)||p.n.includes(q.n)))){const s=nears(net,q)[0];o.add(s);for(const e of net.ad[s]){const E=net.E[e];if(E.k===4)o.add(E.a===s?E.z:E.a)}}if(!o.size)nears(net,p,1,-1,i=>net.sz[net.cp[i]]>60).concat(nears(net,p,3)).forEach(x=>o.add(x));return[...o]}
function leg(env,a,b,hs,pen,pw=5){const bus=env==='bus',net=bus?D.road:D.rail,w=E=>pen&&pen.has(E.n)?pw:1;let r;
  if(bus){const as=nears(net,a,1,-1,i=>net.sz[net.cp[i]]>60)[0],e=nears(net,b,1,net.cp[as])[0];if(Math.hypot(net.nx[e]-b.x,net.ny[e]-b.y)*kmu(b.y)>25)return null;r=dij(net,as,e,E=>w(E)*(pen&&pen.has('*')&&E.k===0?9:1)*E.l/(RV[E.k]*(E.n==='常磐自動車道'?.86:1)))}
  else r=dij(net,plat(a),plat(b),E=>E.k===4?.12+E.l/4:!hs&&E.k===0?null:w(E)*E.l/TV[E.k]);
  if(!r)return null;const P=r.map(([E,rv])=>[E.p,rv,bus?RV[E.k]:E.k===4?8:TV[E.k],E.k===4||E.k===3||E.k===2&&bus?'':E.n]);
  if(bus||a.city){P.unshift([[a.x,a.y],false,30,'']);P.push([[b.x,b.y],false,30,''])}const o=build(P,a,b);if(!o)return null;if(!bus){const n=o.x.length-1;o.a={...a,x:o.x[0],y:o.y[0]};o.b={...b,x:o.x[n],y:o.y[n]}}
  const L=new Map;let tr=0;for(const[E]of r)if(E.k===4&&!bus)tr++;else if(E.n&&!(bus&&E.k>1))L.set(E.n,(L.get(E.n)||0)+E.l);const mj=[...L].filter(x=>x[1]>o.km*(bus?.14:.1));o.tr=tr;o.T0=r.reduce((t,[E])=>t+(bus?E.l/RV[E.k]:E.k===4?.12:E.l/TV[E.k]),0);o.mj=mj.map(x=>x[0]);
  const top=bus?mj.slice().sort((x,y)=>y[1]-x[1]).slice(0,2).map(x=>x[0]):o.mj;o.lb=(bus?o.mj.filter(x=>top.includes(x)):o.mj.length>3?[o.mj[0],o.mj[1],'ほか']:o.mj).join('・')||(bus?'一般道':'');o.sig=o.mj.slice().sort().join('+');if(!bus){o.nd=new Set;for(const[E]of r)if(E.k!==4){o.nd.add(E.a);o.nd.add(E.z)}}return o}
const pair=(A,B)=>{const ps=[];for(const a of A)for(const b of B)ps.push([km(a,b),a,b,km(a,b)+(a.far?150:0)+(b.far?150:0)]);ps.sort((a,b)=>a[3]-b[3]);return ps.find(p=>p[0]>.8)};
function land(env,A,B,min){const pk=pair(A,B);if(!pk)return null;const[d,a,b]=pk;if(env==='bus')return leg(env,a,b);
  // 乗車時間から、新幹線か在来線かを見分ける
  const v=d*1.15/(min/60),slow=leg(env,a,b,false),fast=d>35?leg(env,a,b,true):null;if(!slow||!fast)return slow||fast;return slow.km/(min/60)>105||slow.T>min/60*1.7&&fast.T<slow.T*.8?fast:slow}
// 同じ区間のほかの行き方。使った路線をわざと通りにくくして、別の道が見つかるかを試す
async function alts(P,env,a,b,min){const A=places(P,env,a),B=places(P,env,b),o=new Map,put=r=>{if(r&&!o.has(r.sig)){r.env=env;o.set(r.sig,r);return true}};if(!A.length||!B.length)return[];
  if(env==='air'){const M={東京:['羽田','成田'],大阪:['伊丹','関西','神戸'],札幌:['新千歳','丘珠'],名古屋:['セントレア','小牧'],ソウル:['仁川','金浦']},ex=(s,L)=>{s=clean(s);const k=Object.keys(M).find(k=>s.includes(k)&&!M[k].some(x=>s.includes(x)));return k?M[k].map(x=>D.air.find(p=>p.al.includes(x))).filter(Boolean):[L[0]]};for(const p of ex(a,A))for(const q of ex(b,B)){const r=p!==q&&arc(p,q);if(r){r.lb=[p,q].map(z=>z.n.replace(/.*\((.+)\)/,'$1')).join(' → ');r.sig=[p.n,q.n].sort().join('+');put(r)}}return[...o.values()].slice(0,6)}
  if(env==='ship')return seas(A,B).map(x=>{x.env=env;return x}).slice(0,5);
  const pk=pair(A,B);if(!pk)return[];const[d,x,y]=pk,bus=env==='bus',Q=[];const base=land(env,A,B,min);if(!base)return[];put(base);Q.push([base,new Set,base.fast]);
  if(!bus&&d>35)for(const h of[true,false]){await idle();const r=leg(env,x,y,h);if(put(r))Q.push([r,new Set,h])}if(bus&&d<160){await idle();put(leg(env,x,y,0,new Set(['*'])))}
  for(let n=0;Q.length&&n<11;){const[r,pn]=Q.shift();for(const m of r.mj){if(n++>10)break;const z=new Set(pn);z.add(m);// まず少しだけ避けてみて、変わらなければ強く避ける(途中まで同じ線路を通る行き方を拾うため)
    for(const pw of[1.5,5]){await idle();const t=leg(env,x,y,!bus&&r.mj.some(q=>/新幹線/.test(q))&&!/新幹線/.test(m),z,pw);if(put(t)&&pn.size<1)Q.push([t,z])}}}
  const all=[...o.values()],bt=Math.min(...all.map(r=>r.T0)),bk=Math.min(...all.map(r=>r.km)),slow=all.filter(r=>!r.mj.some(q=>/新幹線/.test(q))),st=slow.length?Math.min(...slow.map(r=>r.T0)):bt;
  return all.filter(r=>r===base||r.km<bk*(bus?1.5:1.65)+2&&r.T0<(bus||r.mj.some(q=>/新幹線/.test(q))?bt:st)*(bus?2.3:1.8)+(bus?.2:.12)).sort((p,q)=>p.T0-q.T0).filter((r,i,L)=>r===base||!L.slice(0,i).some(q=>q.tr<r.tr&&q.mj.every(m=>r.mj.includes(m)))).slice(0,5)}
const sea=(A,B)=>seas(A,B)[0]||null;
function seas(A,B){// 港のある航路を優先。乗り継ぎは探さない
  const o=[];for(const r of D.sea){let best=null;for(const a of A)for(const b of B){const i=r.po.findIndex(p=>Math.hypot(p.x-a.x,p.y-a.y)<60),j=r.po.findIndex(p=>Math.hypot(p.x-b.x,p.y-b.y)<60);if(i<0||j<0||i===j)continue;const pa=r.po[i],pb=r.po[j],sc=km(pa,pb)+(a.far?90:0)+(b.far?90:0)+(r.lf?-40:0)+Math.abs(i-j)*8;if(best&&sc>=best.sc)continue;const g=seaPath(r,pa,pb);if(g)best={sc,r,pa,pb,g}}if(best)o.push(best)}
  o.sort((x,y)=>x.sc-y.sc);const L=o.filter(x=>x.sc<o[0].sc+60).map(x=>{const r=build([[x.g,false,1,x.r.n]],x.pa,x.pb);if(r){r.lb=x.r.n;r.sig=x.r.n}return r}).filter(Boolean),n=new Set;return L.filter(r=>!n.has(r.sig)&&n.add(r.sig))}
function seaPath(r,a,b){const V=[],ad=[],node=(x,y)=>{for(let i=0;i<V.length;i++)if(Math.hypot(V[i][0]-x,V[i][1]-y)<130)return i;V.push([x,y]);ad.push([]);return V.length-1};
  const pn=r.po.map(p=>node(p.x,p.y));for(const l of r.L){const p=l.p,cut=[0,p.length-2];for(const q of r.po){let bd=250,bi=-1;for(let i=0;i<p.length;i+=2){const d=Math.hypot(p[i]-q.x,p[i+1]-q.y);if(d<bd){bd=d;bi=i}}if(bi>=0)cut.push(bi)}cut.sort((x,y)=>x-y);for(let i=1;i<cut.length;i++){if(cut[i]===cut[i-1])continue;const s=p.slice(cut[i-1],cut[i]+2),u=node(s[0],s[1]),v=node(s[s.length-2],s[s.length-1]),L=len(s);ad[u].push([v,L,s,0]);ad[v].push([u,L,s,1])}}
  for(let i=0;i<V.length;i++)for(let j=0;j<i;j++){const d=Math.hypot(V[i][0]-V[j][0],V[i][1]-V[j][1]);if(d<600){const s=[...V[i],...V[j]];ad[i].push([j,d*.02+1,s,0]);ad[j].push([i,d*.02+1,s,1])}}
  const s=node(a.x,a.y),e=node(b.x,b.y),d=V.map(()=>1e9),pr=[],dn=[];d[s]=0;for(;;){let u=-1;for(let i=0;i<V.length;i++)if(!dn[i]&&(u<0||d[i]<d[u]))u=i;if(u<0||d[u]>1e8||u===e)break;dn[u]=1;for(const[v,L,p,rv]of ad[u])if(d[u]+L<d[v]){d[v]=d[u]+L;pr[v]=[u,p,rv]}}
  if(d[e]>1e8||s===e)return null;const o=[];let u=e;while(u!==s){const[q,p,rv]=pr[u],l=[];for(let i=0;i<p.length;i+=2){const j=rv?p.length-2-i:i;l.push([p[j],p[j+1]])}o.unshift(...l);u=q}return[a.x,a.y,...o.flat(),b.x,b.y]}
function arc(a,b,ex){// 大圏: 地球の上の最短の弧
  const v=p=>{const lo=LO(p.x)*R,la=LA(p.y)*R;return[Math.cos(la)*Math.cos(lo),Math.cos(la)*Math.sin(lo),Math.sin(la)]},p=v(a),q=v(b),w=Math.acos(Math.min(1,p[0]*q[0]+p[1]*q[1]+p[2]*q[2]));if(w<1e-5)return null;const o=[];let l0=LO(a.x);
  for(let i=0;i<=120;i++){const f=i/120,s=Math.sin((1-f)*w)/Math.sin(w),t=Math.sin(f*w)/Math.sin(w),z=[0,1,2].map(j=>p[j]*s+q[j]*t);let lo=Math.atan2(z[1],z[0])/R;while(lo-l0>180)lo-=360;while(l0-lo>180)lo+=360;l0=lo;o.push(X(lo),Y(Math.asin(z[2])/R))}
  return build([[o,false,1,'']],a,b,ex)}
function route(P,env,a,b,min){const A=places(P,env,a),B=places(P,env,b);if(!A.length||!B.length)return{err:!A.length?a:b};let r=null;
  if(env==='air')r=arc(A[0],B[0]);else if(env==='ship'){r=sea(A,B);if(!r){const[,c]=city(P,clean(a)),[,d]=city(P,clean(b)),p=A[0]||c,q=B[0]||d;r=arc(p,q,{rough:1})}}else r=land(env,A,B,min);
  if(!r&&A[0]&&B[0]&&km(A[0],B[0])>1)r=arc(A[0],B[0],{rough:1});if(!r)return{err:b};r.env=env;poi(r);return r}
// 道のそばの駅・IC・SA
function poi(r){if(r.env!=='train'&&r.env!=='bus'||r.rough)return;const L=r.env==='train'?D.st:D.ic,lim=r.env==='train'?.45:.55,[x0,y0,x1,y1]=r.box,g=new Map,C=150;for(let i=0;i<r.x.length;i++){const n=i?Math.ceil(Math.hypot(r.x[i]-r.x[i-1],r.y[i]-r.y[i-1])/60):1;for(let j=1;j<=n;j++){const f=j/n,a=i?i-1:0,x=r.x[a]+(r.x[i]-r.x[a])*f,y=r.y[a]+(r.y[i]-r.y[a])*f,k=(x/C|0)+','+(y/C|0),v=[x,y,r.k[a]+(r.k[i]-r.k[a])*f,r.nm[i]];g.has(k)?g.get(k).push(v):g.set(k,[v])}}
  for(const s of L){if(s.x<x0-90||s.x>x1+90||s.y<y0-90||s.y>y1+90)continue;let b=null,bd=1e9;for(let u=-1;u<2;u++)for(let v=-1;v<2;v++)for(const p of g.get(((s.x/C|0)+u)+','+((s.y/C|0)+v))||[]){const d=Math.hypot(p[0]-s.x,p[1]-s.y);if(d<bd){bd=d;b=p}}
    if(!b||bd*kmu(s.y)>lim)continue;if(r.env==='train'){if(/新幹線/.test(b[3])&&s.k!==0)continue;const N=D.rail,z=nears(N,s)[0];if(r.nd&&!r.nd.has(z)&&!N.ad[z].some(e=>N.E[e].k===4&&r.nd.has(N.E[e].a===z?N.E[e].z:N.E[e].a)))continue}if(r.env==='bus'&&(!b[3]||/^国道/.test(b[3])))continue;r.poi.push({n:s.n,k:b[2]})}
  r.poi.sort((a,b)=>a.k-b.k)}
const at=(r,k)=>{k=Math.max(0,Math.min(r.km,k));let a=0,b=r.k.length-1;while(b-a>1){const m=a+b>>1;r.k[m]<=k?a=m:b=m}const f=(k-r.k[a])/(r.k[b]-r.k[a]||1);return{x:r.x[a]+(r.x[b]-r.x[a])*f,y:r.y[a]+(r.y[b]-r.y[a])*f,i:b,k}};
// 時間の割合(0から1)を、道のりの位置へ。両端はゆっくり
const prog=(r,f)=>{f=Math.max(0,Math.min(1,f));const e=.03,v=1/(1-e);f=f<e?f*f/(2*e)*v:f>1-e?1-(1-f)*(1-f)/(2*e)*v:(f-e/2)*v;const T=f*r.T;let a=0,b=r.t.length-1;while(b-a>1){const m=a+b>>1;r.t[m]<=T?a=m:b=m}return r.k[a]+(r.k[b]-r.k[a])*((T-r.t[a])/(r.t[b]-r.t[a]||1))};
// GPSの位置に一番近い道の上の点
const snap=(r,la,lo)=>{const x=X(lo),y=Y(la);let b=0,bd=1e18;for(let i=1;i<r.x.length;i++){const ux=r.x[i]-r.x[i-1],uy=r.y[i]-r.y[i-1],l=ux*ux+uy*uy,f=l?Math.max(0,Math.min(1,((x-r.x[i-1])*ux+(y-r.y[i-1])*uy)/l)):0,d=Math.hypot(r.x[i-1]+ux*f-x,r.y[i-1]+uy*f-y);if(d<bd){bd=d;b=r.k[i-1]+(r.k[i]-r.k[i-1])*f}}return{k:b,d:bd*kmu(y)}};

// ---- 描く ----
const COL={sea:'#06133f',land:'#1c2c62',edge:'#8ea2e2',pref:'#53659f'};
const EM={bus:[1,.35],train:[.3,1],ship:[.35,.3],air:[.3,.25]};
function View(el,o={}){
  const cv=document.createElement('canvas'),cx=cv.getContext('2d'),bc=document.createElement('canvas'),bx=bc.getContext('2d');el.append(cv);
  const v={x:X(139),y:Y(37.5),s:.004,r:null,env:'bus',km:0,follow:true,free:null,cities:[],zoomed:0};let w=0,h=0,dp=1,base=null,dirty=true,raf=0,on=true,lt=0;
  const size=()=>{const r=el.getBoundingClientRect();if(!r.width||!r.height)return false;const d=Math.min(2.5,devicePixelRatio||1);if(r.width!==w||r.height!==h||d!==dp){w=r.width;h=r.height;dp=d;cv.width=w*dp;cv.height=h*dp;base=null}return true};
  const PAD=.3;
  function drawBase(){const W=w*(1+2*PAD),H=h*(1+2*PAD);if(bc.width!==Math.round(W*dp)||bc.height!==Math.round(H*dp)){bc.width=Math.round(W*dp);bc.height=Math.round(H*dp)}
    const s=v.s,ox=v.x-W/2/s,oy=v.y-H/2/s,g=bx;base={x:v.x,y:v.y,s,W,H,env:v.env};g.setTransform(dp,0,0,dp,0,0);
    const gr=g.createLinearGradient(0,0,0,H);gr.addColorStop(0,'#0a1a52');gr.addColorStop(1,'#040d30');g.fillStyle=gr;g.fillRect(0,0,W,H);if(!D)return;
    const x1=ox+W/s,y1=oy+H/s,vis=b=>b[2]>ox&&b[0]<x1&&b[3]>oy&&b[1]<y1,skip=1.1/s;
    const tr=(l,min=skip)=>{const p=l.p,n=p.length;let a=p[0],b=p[1];g.moveTo((a-ox)*s,(b-oy)*s);for(let i=2;i<n;i+=2){const x=p[i],y=p[i+1];if(i<n-2&&Math.abs(x-a)<min&&Math.abs(y-b)<min)continue;a=x;b=y;g.lineTo((x-ox)*s,(y-oy)*s)}};
    g.lineJoin=g.lineCap='round';const L=[...D.world,...D.land].filter(l=>vis(l.b)&&Math.max(l.b[2]-l.b[0],l.b[3]-l.b[1])*s>1);
    g.beginPath();for(const l of L){tr(l);g.closePath()}for(const[lw,c]of[[22,'#5f86e010'],[12,'#6d94ea16'],[5,'#86a8f424']]){g.lineWidth=lw;g.strokeStyle=c;g.stroke()}g.fillStyle=COL.land;g.fill('evenodd');g.lineWidth=.9;g.strokeStyle=COL.edge;g.stroke();if(vis(D.lake.b)){g.beginPath();tr(D.lake);g.closePath();g.fillStyle='#0a1a52';g.fill();g.stroke()}
    if(s>.004){g.beginPath();D.pref.forEach(l=>vis(l.b)&&tr(l));g.setLineDash([2,4]);g.strokeStyle=COL.pref;g.lineWidth=.9;g.stroke();g.setLineDash([])}
    const z=Math.max(.6,Math.min(2.2,.55+s*14)),[rd,rl]=EM[v.env]||[1,1];
    const st=(net,f,c,lw,al,dash)=>{g.beginPath();for(const e of net.E)if(f(e)&&vis(e.b))tr(e);g.globalAlpha=al;g.strokeStyle=c;g.lineWidth=lw;if(dash)g.setLineDash(dash);g.stroke();g.setLineDash([]);g.globalAlpha=1};
    if(s>.0045){st(D.road,e=>e.k===1,'#7286c8',z*.7,.25+.4*rd)}
    if(s>.0012)st(D.road,e=>e.k===0,'#5fb8b0',z*(s>.02?1.6:1),.35+.5*rd);if(s>.02)st(D.road,e=>e.k===0,'#0f3a55',z*.5,.5+.4*rd);
    if(s>.012)st(D.rail,e=>e.k===2,'#a9a2dd',z*.7,.2+.55*rl);
    if(s>.0035){st(D.rail,e=>e.k===1,'#c2cbee',z*(s>.012?1.3:.7),.22+.6*rl);if(s>.012)st(D.rail,e=>e.k===1,'#1c2c62',z*.75,.3+.7*rl,[5,5])}
    if(s>.0012)st(D.rail,e=>e.k===0,'#9fd0ff',z*(s>.012?1.7:1.1),.35+.6*rl);
    if(v.env==='ship'||s>.006){g.beginPath();for(const r of D.sea)for(const l of r.L)if((r.lf||s>.004)&&vis(l.b))tr(l);g.globalAlpha=v.env==='ship'?.75:.3;g.strokeStyle='#8fc3ff';g.lineWidth=1.1;g.setLineDash([1,5]);g.stroke();g.setLineDash([]);g.globalAlpha=1}
    // 名前: 大事な順に、重ならないものだけ
    const used=[],seen=new Set(v.r?[v.r.a.n,v.r.b.n]:[]),lab=(p,fs,c,dot,pri)=>{if(seen.has(p.n))return;const x=(p.x-ox)*s,y=(p.y-oy)*s;if(x<-20||y<-10||x>W+20||y>H+10)return;const tw=p.n.length*fs*1.02,b=[x-4,y-fs*.75,x+tw+9,y+fs*.75];if(used.some(u=>b[0]<u[2]&&b[2]>u[0]&&b[1]<u[3]&&b[3]>u[1]))return;used.push(b);seen.add(p.n);if(dot){g.beginPath();g.arc(x,y,dot,0,7);g.fillStyle=c;g.fill();g.lineWidth=1.2;g.strokeStyle='#0b1746';g.stroke()}g.font=`${pri?600:500} ${fs}px "Noto Sans JP",system-ui,sans-serif`;g.textBaseline='middle';g.lineWidth=3;g.strokeStyle='#0b1746d0';g.strokeText(p.n,x+7,y);g.fillStyle=c;g.fillText(p.n,x+7,y)};
    if(v.r)for(const p of[v.r.a,v.r.b])used.push([(p.x-ox)*s-10,(p.y-oy)*s-12,(p.x-ox)*s+p.n.length*14+16,(p.y-oy)*s+12]);
    if(v.env==='air')D.air.forEach(a=>(a.k||s<.004)&&lab(a,12,'#ffe9b8',2.4));
    if(v.env==='ship')D.sea.forEach(r=>(r.lf||s>.008)&&r.po.forEach(p=>lab(p,12,'#bfe0ff',2.4)));
    if(v.env==='train'&&s>.006)D.st.forEach(p=>p.k===0&&lab(p,12,'#cfe6ff',2.8,1));
    if(s>.0016)v.cities.forEach(c=>(c.big||s>.004)&&lab(c,c.big?13:12,'#f2f0ea',1.8,c.big));
    if(s>.02&&v.env!=='air')D.st.forEach(p=>{if(s<.05&&p.m<2&&p.k||p.k===2&&s<.09&&p.m<2)return;lab(p,11,v.env==='train'?'#e6ebff':'#aab6e2',2)});
    if(s>.016&&v.env==='bus')D.ic.forEach(p=>lab(p,11,p.k===2?'#ffdca0':'#a9ded8',2))}
  function veh(k){const r=v.r,S=q=>[(q.x-v.x)*v.s+w/2,(q.y-v.y)*v.s+h/2],p=at(r,k),[x,y]=S(p),u=kmu(p.y)/v.s;// 1pxが何kmか
    const dir=(a,b)=>{const m=at(r,a),n=at(r,b);return Math.atan2(n.y-m.y,n.x-m.x)},g=cx,e=v.env;g.save();
    const gl=g.createRadialGradient(x,y,2,x,y,46);gl.addColorStop(0,'#ffe6a870');gl.addColorStop(1,'#ffe6a800');g.fillStyle=gl;g.beginPath();g.arc(x,y,46,0,7);g.fill();g.shadowColor='#0009';
    const rr=(a,b,c,d,q)=>{g.beginPath();g.roundRect?g.roundRect(a,b,c,d,q):g.rect(a,b,c,d)};
    if(e==='train'){const hs=/新幹線/.test(r.nm[p.i]),n=hs?6:4,L=17,G=2;for(let i=n-1;i>=0;i--){const c=k-(i-(n-1)/2)*(L+G)*u,f=c-L/2*u,b=c+L/2*u;if(b<0||f>r.km)continue;const q=at(r,c),[cx0,cy0]=S(q);g.save();g.translate(cx0,cy0);g.rotate(dir(f,b));g.shadowBlur=5;
        const lead=i===0,tail=i===n-1;g.fillStyle=hs?'#f4f7ff':'#dfe6f4';g.beginPath();const hw=5.2;if(lead){g.moveTo(-L/2,-hw);g.lineTo(L/2-(hs?9:3),-hw);g.quadraticCurveTo(L/2+(hs?5:1),-hw*.6,L/2+(hs?6:1),0);g.quadraticCurveTo(L/2+(hs?5:1),hw*.6,L/2-(hs?9:3),hw);g.lineTo(-L/2,hw)}else if(tail){g.moveTo(L/2,-hw);g.lineTo(-L/2+(hs?9:3),-hw);g.quadraticCurveTo(-L/2-(hs?5:1),-hw*.6,-L/2-(hs?6:1),0);g.quadraticCurveTo(-L/2-(hs?5:1),hw*.6,-L/2+(hs?9:3),hw);g.lineTo(L/2,hw)}else rr(-L/2,-hw,L,hw*2,1.5);g.closePath();g.fill();g.shadowBlur=0;
        g.fillStyle=hs?'#1f8a70':'#e08a3c';g.fillRect(-L/2+(tail?5:0),-hw,L-(lead||tail?5:0),1.5);g.fillRect(-L/2+(tail?5:0),hw-1.5,L-(lead||tail?5:0),1.5);g.fillStyle='#9aa8c4';rr(-4,-2.4,8,4.8,1);g.fill();if(lead){g.fillStyle='#1b2a55';rr(L/2-(hs?5:3.6),-2.6,hs?3.4:2.6,5.2,1.2);g.fill()}g.restore()}}
    else{const f=e==='ship'?16*u:9*u;g.translate(x,y);g.rotate(dir(Math.max(0,k-Math.max(f,.01)),Math.min(r.km,k+Math.max(f,.01))));
      if(e==='bus'){const lg=g.createLinearGradient(16,0,62,0);lg.addColorStop(0,'#fff2c08a');lg.addColorStop(1,'#fff2c000');g.fillStyle=lg;g.beginPath();g.moveTo(17,-5);g.lineTo(62,-19);g.lineTo(62,19);g.lineTo(17,5);g.fill();g.shadowBlur=6;g.fillStyle='#f5f1e8';rr(-20,-7.5,39,15,3.5);g.fill();g.shadowBlur=0;g.fillStyle='#c9425a';g.fillRect(-18,-7.5,34,1.8);g.fillRect(-18,5.7,34,1.8);g.fillStyle='#14224c';rr(13.6,-6,3.8,12,1.6);g.fill();g.fillStyle='#d9d3c4';rr(-10,-3.6,9,7.2,1.5);g.fill();rr(3,-2.6,6,5.2,1.5);g.fill();g.fillStyle='#ffe9a8';g.fillRect(18.2,-6.4,1.6,3);g.fillRect(18.2,3.4,1.6,3);g.fillStyle='#ff5a4a';g.fillRect(-20.4,-6.2,1.4,2.8);g.fillRect(-20.4,3.4,1.4,2.8);g.fillStyle='#14224c';g.fillRect(12,-9.6,1.6,2.2);g.fillRect(12,7.4,1.6,2.2)}
      if(e==='ship'){const t=performance.now()/900;g.strokeStyle='#dcecff70';g.lineWidth=1.3;for(const d of[-1,1])for(let i=0;i<3;i++){const q=(i+t%1)/3;g.globalAlpha=.8*(1-q);g.beginPath();g.moveTo(14-q*44,d*(4+q*15));g.quadraticCurveTo(4-q*46,d*(9+q*17),-14-q*52,d*(11+q*21));g.stroke()}g.globalAlpha=1;const wk=g.createLinearGradient(-20,0,-74,0);wk.addColorStop(0,'#eaf4ff90');wk.addColorStop(1,'#eaf4ff00');g.fillStyle=wk;g.beginPath();g.moveTo(-18,-4);g.lineTo(-74,-9);g.lineTo(-74,9);g.lineTo(-18,4);g.fill();
        g.shadowBlur=6;g.fillStyle='#f3f5fb';g.beginPath();g.moveTo(-22,-7);g.lineTo(8,-8);g.quadraticCurveTo(19,-7,26,0);g.quadraticCurveTo(19,7,8,8);g.lineTo(-22,7);g.quadraticCurveTo(-24,0,-22,-7);g.fill();g.shadowBlur=0;g.strokeStyle='#24468f';g.lineWidth=1.3;g.stroke();g.fillStyle='#d5dcec';rr(-17,-5,25,10,2);g.fill();g.fillStyle='#24346c';rr(6,-5.6,3,11.2,1);g.fill();g.fillStyle='#d8563f';rr(-9,-2.4,6,4.8,1.5);g.fill();g.fillStyle='#fff';g.fillRect(-14,-3.8,3,7.6)}
      if(e==='air'){const tr=g.createLinearGradient(-18,0,-96,0);tr.addColorStop(0,'#ffffff70');tr.addColorStop(1,'#ffffff00');g.fillStyle=tr;g.fillRect(-96,-5.6,82,1.8);g.fillRect(-96,3.8,82,1.8);g.shadowBlur=8;g.shadowOffsetY=6;g.fillStyle='#f4f7ff';g.beginPath();g.moveTo(24,0);g.quadraticCurveTo(20,-3,14,-3);g.lineTo(6,-3);g.lineTo(-8,-23);g.lineTo(-13,-23);g.lineTo(-5,-3);g.lineTo(-15,-2.4);g.lineTo(-21,-9);g.lineTo(-25,-9);g.lineTo(-21,0);g.lineTo(-25,9);g.lineTo(-21,9);g.lineTo(-15,2.4);g.lineTo(-5,3);g.lineTo(-13,23);g.lineTo(-8,23);g.lineTo(6,3);g.lineTo(14,3);g.quadraticCurveTo(20,3,24,0);g.fill();g.shadowBlur=g.shadowOffsetY=0;g.fillStyle='#b9c6e4';rr(-1,-11.5,7,3,1.5);g.fill();rr(-1,8.5,7,3,1.5);g.fill();g.fillStyle='#2f62b8';rr(-22,-1,10,2,1);g.fill();g.fillStyle='#1b2a55';rr(16,-1.7,3.4,3.4,1);g.fill();g.fillStyle='#ff6a5a';g.fillRect(-12,-24,3,2);g.fillStyle='#6affb0';g.fillRect(-12,22,3,2)}}
    g.restore()}
  function draw(){raf=0;if(!size())return;const g=cx;let mv=!base||base.env!==v.env;
    if(v.follow&&v.r){const p=v.off||at(v.r,v.km);v.x=p.x;v.y=p.y}
    if(!mv){const q=v.s/base.s,dx=Math.abs(v.x-base.x)*v.s,dy=Math.abs(v.y-base.y)*v.s,room=(base.W*q-w)/2,rh=(base.H*q-h)/2;if(dx>room-2||dy>rh-2||(q!==1&&performance.now()-lt>160)||q>1.6||q<.66)mv=true}
    if(mv||dirty){drawBase();dirty=false;lt=performance.now()}
    const q=v.s/base.s;g.setTransform(dp,0,0,dp,0,0);g.imageSmoothingQuality='high';g.drawImage(bc,(base.x-v.x)*v.s+w/2-base.W*q/2,(base.y-v.y)*v.s+h/2-base.H*q/2,base.W*q,base.H*q);
    if(q!==1)setTimeout(ask,170);const r=v.r;if(!r)return;
    const line=(a,b)=>{const A=at(r,a),B=at(r,b),SX=x=>(x-v.x)*v.s+w/2,SY=y=>(y-v.y)*v.s+h/2,m=.9/v.s;g.beginPath();g.moveTo(SX(A.x),SY(A.y));let lx=A.x,ly=A.y;for(let i=A.i;i<B.i;i++){if(Math.abs(r.x[i]-lx)<m&&Math.abs(r.y[i]-ly)<m)continue;lx=r.x[i];ly=r.y[i];g.lineTo(SX(lx),SY(ly))}g.lineTo(SX(B.x),SY(B.y))};
    g.lineJoin=g.lineCap='round';const dsh=r.rough||v.env==='air';line(0,r.km);g.strokeStyle='#f8d89026';g.lineWidth=13;g.stroke();if(dsh)g.setLineDash([3,7]);g.strokeStyle='#f2d9a0b8';g.lineWidth=dsh?2.2:3.6;g.stroke();g.setLineDash([]);if(v.km>0){line(0,v.km);g.strokeStyle='#ffcf6a';g.lineWidth=4.4;g.stroke()}
    [[r.a,'#dfe8ff'],[r.b,'#ffe39a']].forEach(([p,c],i)=>{const x=(p.x-v.x)*v.s+w/2,y=(p.y-v.y)*v.s+h/2;g.beginPath();g.arc(x,y,i?7:5.5,0,7);g.fillStyle=c;g.fill();g.lineWidth=2.4;g.strokeStyle='#0b1746';g.stroke();g.font='700 14px "Noto Sans JP",system-ui,sans-serif';g.textBaseline='middle';const R0=x+14+p.n.length*14>w-6&&x>w/2;g.textAlign=R0?'right':'left';const tx=R0?x-12:x+12;g.lineWidth=4;g.strokeStyle='#0b1746e0';g.strokeText(p.n,tx,y);g.fillStyle=c;g.fillText(p.n,tx,y);g.textAlign='left'});
    if(!v.off)veh(v.km);else{const x=(v.off.x-v.x)*v.s+w/2,y=(v.off.y-v.y)*v.s+h/2;for(const[q,c]of[[26,'#f8d89030'],[15,'#f8d89055'],[8,'#ffeab8']]){g.beginPath();g.arc(x,y,q,0,7);g.fillStyle=c;g.fill()}g.lineWidth=2.4;g.strokeStyle='#0b1746';g.stroke()}}
  const ask=()=>{if(!raf)raf=requestAnimationFrame(draw)};
  const lim=s=>Math.max(v.env==='air'?.00008:.0009,Math.min(1.1,s));
  v.zoom=(f,px=w/2,py=h/2)=>{const s=lim(v.s*f);if(!v.follow){v.x+=(px-w/2)*(1/v.s-1/s);v.y+=(py-h/2)*(1/v.s-1/s)}v.s=s;v.zoomed=1;ask()};
  v.fit=()=>{const r=v.r;if(!r||!size())return;const b=r.box;v.x=(b[0]+b[2])/2;v.y=(b[1]+b[3])/2;v.s=lim(Math.min((w-130)/Math.max(b[2]-b[0],60),(h-150)/Math.max(b[3]-b[1],60)));v.y+=26/v.s;v.x+=12/v.s;v.follow=false;ask();o.on&&o.on()};
  // 追いかけるときの倍率: 道のりに合わせて、曲がり具合が見える大きさ
  v.near=()=>{if(!size())return;v.follow=true;if(v.r)v.s=lim(Math.min(w,h)/Math.max(180,Math.min(v.env==='air'?9e4:3600,v.r.km/kmu(v.r.a.y)*.22)));ask();o.on&&o.on()};
  v.set=(r,env)=>{v.r=r;v.env=env;v.km=0;dirty=true;ask()};v.move=(k,o)=>{v.km=k;v.off=o?{x:X(o[1]),y:Y(o[0])}:null;ask()};v.ask=()=>{dirty=true;ask()};v.at=()=>v.off||v.r&&at(v.r,v.km);
  // 指の操作。カードの中では1本指は画面のスクロール、2本指で地図。全画面では1本指でも動かせる
  const P=new Map;let last=null;el.addEventListener('pointerdown',e=>{if(e.target!==cv)return;P.set(e.pointerId,[e.offsetX,e.offsetY]);last=null;v.tap=[e.offsetX,e.offsetY,Date.now()];if(e.pointerType==='mouse'||v.full)cv.setPointerCapture(e.pointerId)});
  el.addEventListener('pointermove',e=>{if(!P.has(e.pointerId))return;const o0=P.get(e.pointerId),r=cv.getBoundingClientRect(),n=[e.clientX-r.left,e.clientY-r.top];P.set(e.pointerId,n);if(P.size===1){if(e.pointerType!=='mouse'&&!v.full)return;const dx=n[0]-o0[0],dy=n[1]-o0[1];if(v.follow&&Math.hypot(n[0]-v.tap[0],n[1]-v.tap[1])<6)return;v.follow=false;v.x-=dx/v.s;v.y-=dy/v.s;ask();o.on&&o.on()}
    else{const[a,b]=[...P.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]),m=[(a[0]+b[0])/2,(a[1]+b[1])/2];if(last){if(Math.hypot(m[0]-last[1][0],m[1]-last[1][1])>1.5){v.follow=false;o.on&&o.on()}if(!v.follow){v.x-=(m[0]-last[1][0])/v.s;v.y-=(m[1]-last[1][1])/v.s}v.zoom(d/last[0],...m)}last=[d,m]}});
  const up=e=>{P.delete(e.pointerId);last=null};['pointerup','pointercancel','lostpointercapture'].forEach(t=>el.addEventListener(t,up));
  el.addEventListener('wheel',e=>{if(!v.full&&!e.ctrlKey)return;e.preventDefault();v.zoom(Math.exp(-e.deltaY*.0016),e.offsetX,e.offsetY)},{passive:false});
  cv.addEventListener('dblclick',e=>v.zoom(1.8,e.offsetX,e.offsetY));
  if(window.ResizeObserver)new ResizeObserver(()=>{base=null;ask()}).observe(el);return v}
const ps=P=>Object.entries(P).map(([n,p])=>({n:n.split('・')[0],x:X(p[1]),y:Y(p[0])}));
return{load,route,alts,poi,View,prog,snap,at,cities:ps,get ok(){return!!D},ll:p=>[LA(p.y),LO(p.x)]}})();
