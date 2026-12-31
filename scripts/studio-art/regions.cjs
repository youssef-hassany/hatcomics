// Numbered region maps for one group of parts: node regions.cjs <group> <names,…> <cols>
const {SHEETS,sharp,load,markup,flatten,mask,bbox,crop,edt,components,grow,BOX}=require('./lib.cjs');const path=require('path');
const HUE=i=>`hsl(${(i*137.5)%360},75%,${i%2?62:48}%)`;
function hsl(i){const h=((i*137.5)%360)/60,l=(i%2?62:48)/100,s=.75,c=(1-Math.abs(2*l-1))*s,x=c*(1-Math.abs(h%2-1)),m=l-c/2;const [r,g,b]=h<1?[c,x,0]:h<2?[x,c,0]:h<3?[0,c,x]:h<4?[0,x,c]:h<5?[x,0,c]:[c,0,x];return[r+m,g+m,b+m].map(v=>Math.round(v*255))}
async function analyse(paths,{gap=3,minWhite=260,erode=8,minBlack=700}={}){
  const isBlack=f=>/^#0{3,6}$|^black$|^#0\d0\d0\d$/i.test(f);const ink=paths.filter(p=>isBlack(p.fill)),bg=paths.filter(p=>!isBlack(p.fill));
  const [B,I]=await Promise.all([mask(bg),mask(ink)]);const bb1=bbox(B,BOX.w,BOX.h)||{x0:1e9,y0:1e9,x1:0,y1:0},bb2=bbox(I,BOX.w,BOX.h);
  const bb={x0:Math.max(0,Math.min(bb1.x0,bb2.x0)-6),y0:Math.max(0,Math.min(bb1.y0,bb2.y0)-6),x1:Math.min(BOX.w,Math.max(bb1.x1,bb2.x1)+6),y1:Math.min(BOX.h,Math.max(bb1.y1,bb2.y1)+6)};
  const w=bb.x1-bb.x0,h=bb.y1-bb.y0,b=crop(B,BOX.w,bb),k=crop(I,BOX.w,bb),n=w*h;
  const isInk=new Uint8Array(n),notInk=new Uint8Array(n),inBg=new Uint8Array(n);for(let i=0;i<n;i++){isInk[i]=k[i]>=128?1:0;notInk[i]=1-isInk[i];inBg[i]=b[i]>=128?1:0}
  const toInk=edt(isInk,w,h),open=new Uint8Array(n);for(let i=0;i<n;i++)open[i]=inBg[i]&&!isInk[i]&&toInk[i]>gap*gap?1:0;
  const W=components(open,w,h,minWhite);const white=grow(W.lab,inBg,w,h);
  const free=new Uint8Array(n);for(let i=0;i<n;i++)free[i]=inBg[i]&&!isInk[i]?1:0;const F=components(free,w,h,1);const kept=new Uint8Array(F.info.length+1);for(let i=0;i<n;i++)if(W.lab[i])kept[F.lab[i]]=1;const speck=new Uint8Array(n);for(let i=0;i<n;i++)speck[i]=F.lab[i]&&!kept[F.lab[i]]?1:0;
  const toOut=edt(notInk,w,h),deep=new Uint8Array(n);for(let i=0;i<n;i++)deep[i]=isInk[i]&&toOut[i]>erode*erode?1:0;
  const K=components(deep,w,h,minBlack);{const shallow=new Uint8Array(n);for(let i=0;i<n;i++)shallow[i]=1-deep[i];const dd=edt(shallow,w,h);for(const k of K.info)k.deepest=0;for(let i=0;i<n;i++)if(K.lab[i]){const k=K.info[K.lab[i]-1];if(dd[i]>k.deepest)k.deepest=dd[i]}for(const k of K.info)k.deepest=Math.sqrt(k.deepest)}
  return{w,h,ox:BOX.x+bb.x0,oy:BOX.y+bb.y0,isInk,white,speck,whites:W.info,black:K.lab,blacks:K.info,deep};
}
module.exports={analyse,hsl};
if(require.main===module)(async()=>{
  const [,,group,names,cols='6',cellH='620',out]=process.argv;const L=load(group);const tr=/hair/.test(group)?[225,0]:[0,0];
  const list=names==='all'?Object.keys(L):names.split(',');
  const cells=await Promise.all(list.map(async n=>{const [nm,g]=n.split('@');const a=await analyse(flatten(markup(L[nm]),...tr),g?{gap:+g}:{});const rgb=Buffer.alloc(a.w*a.h*3,245);
    for(let i=0;i<a.w*a.h;i++){let c=null;if(a.black[i])c=hsl(a.black[i]+20).map(v=>v*.55|0);else if(a.isInk[i])c=[0,0,0];else if(a.white[i])c=hsl(a.white[i]);if(c)rgb.set(c,i*3)}
    const lab=[...a.whites.map(r=>`<text x="${r.cx}" y="${r.cy+14}" font-size="44" font-weight="bold" fill="#000" stroke="#fff" stroke-width="8" paint-order="stroke" text-anchor="middle">${r.id}</text>`),...a.blacks.map(r=>`<text x="${r.cx}" y="${r.cy+14}" font-size="44" font-weight="bold" fill="#ff0" stroke="#000" stroke-width="8" paint-order="stroke" text-anchor="middle">k${r.id}</text>`)].join('');
    const img=await sharp(rgb,{raw:{width:a.w,height:a.h,channels:3}}).composite([{input:Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${a.w}" height="${a.h}">${lab}</svg>`)}]).png().toBuffer();
    return{n,a,img:await sharp(img).resize({height:+cellH-20,width:Math.round((+cellH-20)*1.15),fit:'inside'}).png().toBuffer({resolveWithObject:true})}}));
  const cw=Math.max(...cells.map(c=>c.img.info.width))+10,rows=Math.ceil(cells.length/cols);
  await sharp({create:{width:cw*cols,height:rows*cellH,channels:3,background:'#fff'}}).composite(cells.flatMap((c,i)=>{const x=(i%cols)*cw,y=Math.floor(i/cols)*cellH;return[{input:c.img.data,left:x+4,top:y},{input:Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${cw}" height="18"><text x="4" y="14" font-size="15" fill="#c00">${c.n} (${c.a.whites.length}w ${c.a.blacks.length}k)</text></svg>`),left:x,top:y+cellH-19}]})).png().toFile(path.join(SHEETS,out||group.replace('/','-')+'.png'));
  console.log(group,cells.map(c=>`${c.n}:${c.a.whites.length}/${c.a.blacks.length}`).join(' '));
})();
