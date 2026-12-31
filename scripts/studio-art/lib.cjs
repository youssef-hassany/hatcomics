// Shared helpers for turning the CC0 art into recolourable layers.
const path=require('path'),fs=require('fs');
const {TMP,RESULT,SHEETS,MODULES,site,tools}=require('./paths.cjs');
const sharp=site('sharp');
const {optimize}=tools('svgo');
const React=site('react');
const {renderToStaticMarkup}=site('react-dom/server');
const REACT=site.resolve('react');const Module=require('module');const orig=Module._resolveFilename;
Module._resolveFilename=function(r,...a){if(r==='react')return REACT;return orig.call(this,r,...a)};
const base=path.join(MODULES,'react-peeps/lib/peeps');
const load=d=>Object.fromEntries(fs.readdirSync(path.join(base,d)).filter(f=>f.endsWith('.js')&&!/index|z_options/.test(f)).map(f=>[f.replace('.js',''),Object.values(require(path.join(base,d,f)))[0]]));
const markup=C=>renderToStaticMarkup(React.createElement(C,{strokeColor:'#000000',backgroundColor:'#ffffff'}));
/** Flatten transforms and round: returns [{d, fill, rule}] in "peep space". */
function flatten(svgInner,tx=0,ty=0,precision=1){
  const out=optimize(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 4000 4000"><g transform="translate(${tx} ${ty})">${svgInner}</g></svg>`,{multipass:true,floatPrecision:precision,plugins:[
    {name:'preset-default',params:{overrides:{mergePaths:false,removeHiddenElems:false,convertColors:false,convertShapeToPath:true,cleanupIds:true}}},'convertShapeToPath','removeDimensions']}).data;
  if(/transform=/.test(out)) throw new Error('transform left: '+out.slice(0,200));
  const res=[];const gRule=/<g[^>]*fill-rule="evenodd"/.test(out);
  for(const m of out.matchAll(/<path([^>]*?)\/?>/g)){const a=m[1];const d=(a.match(/ d="([^"]+)"/)||[])[1];if(!d)continue;
    const fill=(a.match(/ fill="([^"]+)"/)||[])[1];const none=fill==='none';if(none)continue;
    res.push({d,fill:fill||'#000000',rule:gRule||/fill-rule="evenodd"/.test(a)?'evenodd':'nonzero'});}
  return res;
}
const BOX={x:-800,y:-300,w:2600,h:3400};
async function mask(paths,box=BOX){
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${box.w}" height="${box.h}" viewBox="${box.x} ${box.y} ${box.w} ${box.h}"><rect x="${box.x}" y="${box.y}" width="${box.w}" height="${box.h}" fill="#000"/>${paths.map(p=>`<path d="${p.d}" fill="#fff" fill-rule="${p.rule}"/>`).join('')}</svg>`;
  const {data}=await sharp(Buffer.from(svg),{unlimited:true}).greyscale().raw().toBuffer({resolveWithObject:true});
  return data;
}
function bbox(m,w,h,thr=128){let x0=w,y0=h,x1=-1,y1=-1;for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(m[y*w+x]>=thr){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}return x1<0?null:{x0,y0,x1:x1+1,y1:y1+1}}
function crop(m,w,b){const cw=b.x1-b.x0,ch=b.y1-b.y0,o=new Uint8Array(cw*ch);for(let y=0;y<ch;y++)o.set(m.subarray((b.y0+y)*w+b.x0,(b.y0+y)*w+b.x1),y*cw);return o}
/** Squared Euclidean distance from every pixel to the nearest pixel where on[i] is true. */
function edt(on,w,h){const INF=1e12,f=new Float64Array(w*h);for(let i=0;i<f.length;i++)f[i]=on[i]?0:INF;const n=Math.max(w,h),v=new Int32Array(n),z=new Float64Array(n+1),g=new Float64Array(n);
  const pass=(get,set,len)=>{for(let i=0;i<len;i++)g[i]=get(i);let k=0;v[0]=0;z[0]=-INF;z[1]=INF;for(let q=1;q<len;q++){let s;do{const r=v[k];s=(g[q]+q*q-(g[r]+r*r))/(2*q-2*r)}while(s<=z[k]&&--k>-1);k++;v[k]=q;z[k]=s;z[k+1]=INF}k=0;for(let q=0;q<len;q++){while(z[k+1]<q)k++;const r=v[k];set(q,(q-r)*(q-r)+g[r])}};
  for(let x=0;x<w;x++)pass(i=>f[i*w+x],(i,val)=>{f[i*w+x]=val},h);for(let y=0;y<h;y++){const o=y*w;pass(i=>f[o+i],(i,val)=>{f[o+i]=val},w)}return f}
function components(on,w,h,minArea){const lab=new Int32Array(w*h),st=new Int32Array(w*h);let n=0;const info=[null];for(let s=0;s<lab.length;s++){if(!on[s]||lab[s])continue;n++;let top=0,area=0,sx=0,sy=0,x0=w,y0=h,x1=0,y1=0;st[top++]=s;lab[s]=n;while(top){const i=st[--top],x=i%w,y=(i-x)/w;area++;sx+=x;sy+=y;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;if(x>0&&on[i-1]&&!lab[i-1]){lab[i-1]=n;st[top++]=i-1}if(x<w-1&&on[i+1]&&!lab[i+1]){lab[i+1]=n;st[top++]=i+1}if(y>0&&on[i-w]&&!lab[i-w]){lab[i-w]=n;st[top++]=i-w}if(y<h-1&&on[i+w]&&!lab[i+w]){lab[i+w]=n;st[top++]=i+w}}info.push({id:n,area,cx:sx/area,cy:sy/area,x0,y0,x1,y1})}
  // drop specks and renumber big → small
  const keep=info.slice(1).filter(c=>c.area>=minArea).sort((a,b)=>b.area-a.area);const map=new Int32Array(n+1);keep.forEach((c,i)=>{map[c.id]=i+1;c.id=i+1});for(let i=0;i<lab.length;i++)lab[i]=map[lab[i]];return{lab,info:keep}}
/** Spread labels over every pixel of `inside`, nearest label first. */
function grow(lab,inside,w,h){const out=Int32Array.from(lab);let q=[];for(let i=0;i<out.length;i++)if(out[i])q.push(i);while(q.length){const next=[];for(const i of q){const x=i%w,l=out[i];if(x>0&&inside[i-1]&&!out[i-1]){out[i-1]=l;next.push(i-1)}if(x<w-1&&inside[i+1]&&!out[i+1]){out[i+1]=l;next.push(i+1)}if(i>=w&&inside[i-w]&&!out[i-w]){out[i-w]=l;next.push(i-w)}if(i<out.length-w&&inside[i+w]&&!out[i+w]){out[i+w]=l;next.push(i+w)}}q=next}return out}
module.exports={TMP,RESULT,SHEETS,MODULES,tools,sharp,load,markup,flatten,mask,bbox,crop,edt,components,grow,BOX};
