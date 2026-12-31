// Contact sheets of the converted people, to check them by eye.
const fs=require('fs'),{TMP,SHEETS,sharp}=require('./lib.cjs');const J=JSON.parse(fs.readFileSync(TMP+'/peeps.json'));
const C={skin:'#e8b48c',hair:'#7a4a21',top:'#e4572e',inner:'#ffd23f',bottom:'#2b59c3',shoes:'#f4f4f5',hat:'#17a398',prop:'#9ad1f5',white:'#fff',lens:'rgba(190,230,255,.45)'};
const layer=(p,c=C)=>(p.base?`<path d="${p.base}" fill="#fff"${p.beo?' fill-rule="evenodd"':''}/>`:'')+Object.entries(p.under||{}).map(([s,d])=>`<path d="${d}" fill="${c[s]}" fill-rule="evenodd"/>`).join('')+`<path d="${p.ink}" fill="#111"${p.eo?' fill-rule="evenodd"':''}/>`+Object.entries(p.over||{}).map(([s,d])=>`<path d="${d}" fill="${c[s]}" fill-rule="evenodd"/>`).join('');
const SK=['#fbd7b5','#e8b48c','#c98a5b','#8d5524','#5c3521'],HR=['#1d1a1a','#7a4a21','#c0392b','#e8b23a','#4a4e69','#9aa0a6'],TP=['#e4572e','#17a398','#ffd23f','#6c5ce7','#2ecc71','#f4f4f5','#34495e'],BT=['#2b59c3','#3d3d3d','#8e6e53','#556b2f'];
const pick=(a,i)=>a[i%a.length];
const person=(b,h,f,i,x={})=>{const c={...C,skin:pick(SK,i),hair:pick(HR,i*3+1),top:pick(TP,i*5+2),inner:pick(TP,i*2),bottom:pick(BT,i),shoes:pick(['#f4f4f5','#c0392b','#333'],i),hat:pick(TP,i+1)};return layer(J.bodies[b],c)+layer(J.hair[h],c)+(x.beard?layer(J.beards[x.beard],c):'')+layer(J.faces[f],c)+(x.glasses?layer(J.glasses[x.glasses],c):'')};
async function sheet(name,items,cols,cw,ch,vb){const rows=Math.ceil(items.length/cols);const cells=items.map(([n,s],i)=>`<svg x="${(i%cols)*cw}" y="${Math.floor(i/cols)*ch}" width="${cw}" height="${ch-16}" viewBox="${vb}">${s}</svg><text x="${(i%cols)*cw+4}" y="${Math.floor(i/cols)*ch+ch-4}" font-size="12" fill="#c00">${n}</text>`).join('');
  await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${cols*cw}" height="${rows*ch}"><rect width="100%" height="100%" fill="#cfe3ee"/>${cells}</svg>`),{unlimited:true}).png().toFile(SHEETS+'/'+name)}
const hk=Object.keys(J.hair),fk=Object.keys(J.faces),bk=Object.keys(J.beards),gk=Object.keys(J.glasses);
(async()=>{await Promise.all([
 sheet('c-bodies.png',Object.keys(J.bodies).filter(k=>!k.startsWith('bust')).map((k,i)=>[k,person(k,pick(hk,i*5+1),pick(fk,i),i)]),10,180,370,'-330 -60 1500 3050'),
 sheet('c-bust.png',Object.keys(J.bodies).filter(k=>k.startsWith('bust')).map((k,i)=>[k,person(k,pick(hk,i*7+3),pick(fk,i+3),i+1)]),8,190,250,'-60 -80 1000 1250'),
 sheet('c-hair.png',hk.map((k,i)=>[k,person('bust-tee',k,pick(fk,i),i)]),11,150,170,'130 -140 700 800'),
 sheet('c-face.png',[...fk.map((k,i)=>[k,person('bust-hoodie','bald',k,i)]),...bk.map((k,i)=>[k,person('bust-suit','short','smile',i,{beard:k})]),...gk.map((k,i)=>[k,person('bust-suit','bob','calm',i,{glasses:k})])],11,150,170,'130 -60 700 800')])})();
