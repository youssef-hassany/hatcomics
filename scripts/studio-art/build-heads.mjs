// Lorelei heads + Notionists hands (both CC0) → layered parts. Output: tmp/heads.json, hands-raw.json
import {createRequire} from 'node:module';import fs from 'node:fs';import zlib from 'node:zlib';import {pathToFileURL} from 'node:url';
const require=createRequire(import.meta.url);const {flatten,sharp,TMP,SHEETS,MODULES}=require('./lib.cjs');
// The parts only use one helper of @dicebear/core, so it's swapped for a stand-in instead of installed.
const get=async(pkg,f)=>{const dir=`${TMP}/parts/${pkg}`,to=`${dir}/${f}.mjs`;fs.mkdirSync(dir,{recursive:true});
  fs.writeFileSync(to,fs.readFileSync(`${MODULES}/@dicebear/${pkg}/lib/components/${f}.js`,'utf8').replace(/import \{ escape \} from '@dicebear\/core';/,'const escape={xml:(s)=>s};'));
  return Object.values(await import(pathToFileURL(to)))[0]};
const L={};for(const f of ['hair','head','eyes','eyebrows','mouth','nose','beard','glasses','freckles','earrings','hairAccessories'])L[f]=await get('lorelei',f);
const MARK=n=>`<!--${n}-->`;const comps=new Proxy({},{get:(_,k)=>({name:String(k),value:()=>MARK(String(k))})});
const COL={skin:'#e8b48c',hair:'#7a4a21',eyes:'#111111',eyebrows:'#111111',mouth:'#111111',nose:'#111111',freckles:'#111111',glasses:'#111111',earrings:'#111111',hairAccessories:'#222222',beard:'#7a4a21'};
const colors=new Proxy({},{get:(_,k)=>COL[k]||'#111111'});
const id=v=>v.replace('variant','').replace(/^0/,'');
const ops=(svg)=>flatten(svg,0,0,0).map(p=>({d:p.d,f:p.fill,...(p.rule==='evenodd'?{eo:1}:{})}));
const slot={'#e8b48c':'skin','#7a4a21':'hair','#111111':'ink','#000':'ink','#000000':'ink','#fff':'white','#ffffff':'white','#222222':'accent','#222':'accent','#111':'ink'};
const layers=svg=>ops(svg).map(({f,...o})=>({s:slot[f.toLowerCase()]||f,...o}));
const out={size:980,offset:[10,-60],hair:{},heads:{},eyes:{},brows:{},mouth:{},nose:{},beard:{},glasses:{},freckles:{},earrings:{},flower:{}};
for(const [k,fn] of Object.entries(L.hair)){const [back,front]=fn(comps,colors).split(MARK('head'));out.hair[id(k)]={back:back.trim()?layers(back):[],front:front&&front.trim()?layers(front):[]}}
for(const [k,fn] of Object.entries(L.head)){const m=fn(comps,colors);const first=m.indexOf('<!--');out.heads[id(k)]=layers(m.slice(0,first))}
for(const [from,to] of [['eyes','eyes'],['eyebrows','brows'],['mouth','mouth'],['nose','nose'],['beard','beard'],['glasses','glasses'],['freckles','freckles'],['earrings','earrings'],['hairAccessories','flower']])for(const [k,fn] of Object.entries(L[from]))out[to][id(k)]=layers(fn(comps,colors));
const json=JSON.stringify(out);fs.writeFileSync(TMP+'/heads.json',json);console.log('heads KB',json.length/1024|0,'gz',zlib.gzipSync(json).length/1024|0);
const G=await get('notionists','gesture');const hands={};for(const [k,fn] of Object.entries(G))hands[k]=flatten(fn({},{}),0,0,0).map(p=>({s:/^#f/i.test(p.fill)?'skin':'ink',d:p.d,...(p.rule==='evenodd'?{eo:1}:{})}));
fs.writeFileSync(TMP+'/hands-raw.json',JSON.stringify(hands));console.log('hands KB',JSON.stringify(hands).length/1024|0,Object.entries(hands).map(([k,v])=>k+':'+v.length).join(' '));
// preview: hair gets an ink outline drawn first
const C={skin:'#f0c29b',hair:'#8a5a2b',ink:'#111',white:'#fff',accent:'#e4572e'};
const draw=(ls,c,o=0)=>ls.map(l=>{const f=c[l.s]||l.s;return o&&l.s==='hair'?`<path d="${l.d}" fill="${f}" stroke="#111" stroke-width="${o}" stroke-linejoin="round" paint-order="stroke"${l.eo?' fill-rule="evenodd"':''}/>`:`<path d="${l.d}" fill="${f}"${l.eo?' fill-rule="evenodd"':''}/>`}).join('');
const K=o=>Object.keys(o);const at=(o,i)=>o[K(o)[i%K(o).length]];
const head=(h,i,c,o)=>`<g transform="translate(10 -60)">${draw(out.hair[h].back,c,o)}${draw(at(out.heads,i),c)}${draw(at(out.eyes,i*7),c)}${draw(at(out.brows,i*5),c)}${draw(at(out.nose,i),c)}${draw(at(out.mouth,i*4+1),c)}${draw(out.hair[h].front,c,o)}</g>`;
const HR=['#1d1a1a','#8a4b20','#c0392b','#f2c14e','#5b5f97','#b8bcc2'],SK=['#fbd7b5','#e8b48c','#c98a5b','#8d5524','#5c3521'];
const sheet=async(name,items,cols,cw,ch,vb)=>{const rows=Math.ceil(items.length/cols);await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${cols*cw}" height="${rows*ch}"><rect width="100%" height="100%" fill="#cfe3ee"/>${items.map(([n,s],i)=>`<svg x="${(i%cols)*cw}" y="${Math.floor(i/cols)*ch}" width="${cw}" height="${ch-14}" viewBox="${vb}">${s}</svg><text x="${(i%cols)*cw+4}" y="${Math.floor(i/cols)*ch+ch-3}" font-size="11" fill="#c00">${n}</text>`).join('')}</svg>`),{unlimited:true}).png().toFile(SHEETS+'/'+name)};
await Promise.all([sheet('h-color.png',K(out.hair).map((h,i)=>[h,head(h,i,{...C,hair:HR[i%6],skin:SK[i%5]},14)]),12,125,135,'0 0 980 980'),
 sheet('h-parts.png',[...K(out.eyes).map((e,i)=>['eyes '+e,`<g transform="translate(10 -60)">${draw(at(out.heads,3),C)}${draw(out.eyes[e],C)}${draw(at(out.brows,0),C)}${draw(at(out.nose,0),C)}${draw(at(out.mouth,0),C)}</g>`]),...K(out.mouth).map((e,i)=>['mouth '+e,`<g transform="translate(10 -60)">${draw(at(out.heads,3),C)}${draw(at(out.eyes,1),C)}${draw(at(out.brows,0),C)}${draw(at(out.nose,0),C)}${draw(out.mouth[e],C)}</g>`]),...K(out.brows).map((e,i)=>['brows '+e,`<g transform="translate(10 -60)">${draw(at(out.heads,3),C)}${draw(at(out.eyes,1),C)}${draw(out.brows[e],C)}${draw(at(out.nose,0),C)}</g>`]),...K(out.heads).map(e=>['head '+e,`<g transform="translate(10 -60)">${draw(out.heads[e],C)}${draw(at(out.eyes,1),C)}</g>`]),...K(out.nose).map(e=>['nose '+e,`<g transform="translate(10 -60)">${draw(at(out.heads,3),C)}${draw(out.nose[e],C)}</g>`]),...K(out.beard).map(e=>['beard '+e,`<g transform="translate(10 -60)">${draw(at(out.heads,3),C)}${draw(out.beard[e],C)}</g>`]),...K(out.glasses).map(e=>['glasses '+e,`<g transform="translate(10 -60)">${draw(at(out.heads,3),C)}${draw(at(out.eyes,1),C)}${draw(out.glasses[e],C)}</g>`]),...K(out.earrings).map(e=>['ear '+e,`<g transform="translate(10 -60)">${draw(at(out.heads,3),C)}${draw(out.earrings[e],C)}</g>`]),['freckles',`<g transform="translate(10 -60)">${draw(at(out.heads,3),C)}${draw(at(out.freckles,0),C)}</g>`],['flower',`<g transform="translate(10 -60)">${draw(at(out.heads,3),C)}${draw(at(out.flower,0),C)}</g>`]],14,110,118,'200 200 600 600'),
 sheet('hands.png',Object.entries(hands).map(([k,v])=>[k,draw(v,{...C})]),5,280,200,'0 0 1744 1200')]);
