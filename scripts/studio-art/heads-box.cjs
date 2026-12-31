// Adds the size of every portrait part, so the app can frame a head without measuring it.
const {TMP,RESULT,sharp}=require('./lib.cjs');const fs=require('fs');const P=RESULT+'/heads.json';
const J=JSON.parse(fs.readFileSync(TMP+'/heads.json'));
const box=async(ls,pad)=>{if(!ls.length)return null;const v=[-100,-200,1200,1400],k=.5;const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${v[2]*k}" height="${v[3]*k}" viewBox="${v.join(' ')}"><g transform="translate(10 -60)">${ls.map(l=>`<path d="${l.d}" fill="#000" ${pad&&l.s==='hair'?`stroke="#000" stroke-width="${pad}"`:''}/>`).join('')}</g></svg>`;const {data,info}=await sharp(Buffer.from(svg)).ensureAlpha().raw().toBuffer({resolveWithObject:true});let a=1e9,b=1e9,c=-1,d=-1;for(let y=0;y<info.height;y++)for(let x=0;x<info.width;x++)if(data[(y*info.width+x)*4+3]>60){if(x<a)a=x;if(x>c)c=x;if(y<b)b=y;if(y>d)d=y}return[v[0]+a/k,v[1]+b/k,v[0]+(c+1)/k,v[1]+(d+1)/k].map(Math.round)};
(async()=>{const out={...J,hair:{},boxes:{}};for(const [k,h] of Object.entries(J.hair)){out.hair[k]=h;out.boxes['hair/'+k]=await box([...h.back,...h.front],14)}
for(const part of ['heads','beard','glasses','earrings','flower'])for(const [k,l] of Object.entries(J[part]))out.boxes[part+'/'+k]=await box(l,0);
console.log(out.boxes['heads/1'],out.boxes['heads/2'],out.boxes['heads/3'],out.boxes['heads/4'],out.boxes['hair/1'],out.boxes['hair/40'],out.boxes['beard/1']);
fs.writeFileSync(P,JSON.stringify(out));console.log((fs.statSync(P).size/1024|0)+'KB')})();
