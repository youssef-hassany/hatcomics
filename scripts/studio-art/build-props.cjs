// Noto Emoji v1 (Apache 2.0) → flat colour paths; the app draws the ink outline. Output: tmp/props-all.json
// The first pass loses the crops (clip paths) some drawings need; `build-props.cjs crops` keeps
// them, in tmp/props-crops.json, and fix-crops.mjs puts them into the finished files.
const {TMP,SHEETS,MODULES,tools,sharp}=require('./lib.cjs');const path=require('path'),fs=require('fs'),zlib=require('zlib');const {optimize}=tools('svgo');
const J=require(MODULES+'/@iconify-json/noto-v1/icons.json');const body=n=>J.icons[n]?.body||(J.aliases?.[n]&&J.icons[J.aliases[n].parent]?.body);
const CATS={
 hero:`dagger crossed-swords shield bomb pistol bow-and-arrow trident-emblem hammer pick chains crystal-ball crown gem-stone ring key old-key locked rocket police-car-light skull skull-and-crossbones coffin military-medal trophy magnifying-glass-tilted-left flashlight candle kitchen-knife boxing-glove performing-arts scroll direct-hit satellite-antenna megaphone`,
 vehicles:`automobile sport-utility-vehicle taxi police-car ambulance fire-engine bus delivery-truck tractor motorcycle motor-scooter bicycle airplane small-airplane helicopter sailboat motor-boat ship speedboat canoe locomotive metro tram racing-car vertical-traffic-light stop-sign bus-stop fuel-pump anchor`,
 places:`house house-with-garden derelict-house office-building hospital bank hotel school factory castle mosque church stadium classical-building convenience-store department-store tent ferris-wheel fountain tokyo-tower statue-of-liberty circus-tent moai`,
 nature:`deciduous-tree evergreen-tree palm-tree cactus rose sunflower tulip hibiscus bouquet seedling four-leaf-clover maple-leaf mushroom snow-capped-mountain volcano desert-island sun sun-with-face crescent-moon full-moon star glowing-star cloud cloud-with-rain cloud-with-lightning tornado rainbow snowflake snowman water-wave comet globe-showing-europe-africa fire`,
 animals:`cat cat-face dog dog-face horse lion tiger eagle dove owl bat wolf fox bear monkey gorilla elephant camel cow ram pig rabbit mouse frog snake turtle lizard crocodile fish tropical-fish shark whale dolphin octopus crab spider spider-web butterfly honeybee scorpion snail rooster baby-chick duck penguin unicorn dragon dragon-face paw-prints`,
 creatures:`ghost alien alien-monster robot ogre goblin jack-o-lantern clown-face pile-of-poo`,
 food:`hot-beverage teacup-without-handle tropical-drink pizza hamburger french-fries hot-dog taco stuffed-flatbread doughnut cookie chocolate-bar candy lollipop ice-cream soft-ice-cream birthday-cake popcorn banana red-apple watermelon strawberry grapes carrot ear-of-corn bread cheese-wedge cooking poultry-leg meat-on-bone spaghetti sushi steaming-bowl fork-and-knife-with-plate`,
 things:`mobile-phone telephone laptop desktop-computer television camera movie-camera clapper-board radio studio-microphone microphone headphone video-game joystick light-bulb alarm-clock stopwatch watch hourglass-done open-book closed-book books newspaper memo pencil paintbrush artist-palette scissors envelope love-letter package wrapped-gift shopping-cart shopping-bags briefcase backpack handbag money-bag dollar-banknote credit-card umbrella closed-umbrella glasses sunglasses top-hat necktie t-shirt dress high-heeled-shoe running-shoe door bed couch-and-lamp toilet bathtub wastebasket wrench gear microscope telescope alembic syringe pill bell balloon party-popper soccer-ball basketball tennis american-football game-die guitar violin trumpet saxophone drum musical-keyboard`,
 emotes:`red-heart broken-heart sparkles zzz anger-symbol sweat-droplets dashing-away dizzy collision musical-note musical-notes hundred-points exclamation-mark question-mark high-voltage droplet`,
 hands:`waving-hand raised-hand hand-with-fingers-splayed ok-hand victory-hand crossed-fingers call-me-hand sign-of-the-horns backhand-index-pointing-left backhand-index-pointing-right backhand-index-pointing-up index-pointing-up thumbs-up thumbs-down raised-fist oncoming-fist clapping-hands open-hands folded-hands handshake writing-hand flexed-biceps ear eye mouth nose footprints`,
};
const CROPS=process.argv[2]==='crops';
const hex=c=>{c=c.trim().toLowerCase();if(/^#[0-9a-f]{3}$/.test(c))return'#'+[...c.slice(1)].map(x=>x+x).join('');return c};
const avg=cs=>{const v=cs.map(c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)));return'#'+[0,1,2].map(i=>Math.round(v.reduce((a,b)=>a+b[i],0)/v.length).toString(16).padStart(2,'0')).join('')};
function flat(name){let b=body(name);if(!b)return{err:'missing'};
  // gradients → their average colour
  const grads={};for(const m of b.matchAll(/<(linear|radial)Gradient[^>]*id="([^"]+)"[^>]*>([\s\S]*?)<\/\1Gradient>/g)){const cs=[...m[3].matchAll(/stop-color="([^"]+)"/g)].map(x=>hex(x[1])).filter(c=>/^#[0-9a-f]{6}$/.test(c));if(cs.length)grads[m[2]]=avg(cs)}
  for(const m of b.matchAll(/<(linear|radial)Gradient[^>]*id="([^"]+)"[^>]*href="#([^"]+)"[^>]*\/?>/g))if(!grads[m[2]]&&grads[m[3]])grads[m[2]]=grads[m[3]];
  b=b.replace(/<(linear|radial)Gradient[\s\S]*?<\/\1Gradient>/g,'').replace(/<(linear|radial)Gradient[^>]*\/>/g,'').replace(/(clip-path=")?url\(#([^)]+)\)/g,(m,c,g)=>c&&CROPS?m:(c||'')+(grads[g]||'#888888'));
  // <use href="#x"> inside clip paths → the shape itself
  const defs={};for(const m of b.matchAll(/<(path|circle|ellipse|rect|polygon)\b[^>]*\bid="([^"]+)"[^>]*\/>/g))defs[m[2]]=m[0].replace(/ id="[^"]*"/,'');
  b=b.replace(/<use\b([^>]*?)href="#([^"]+)"([^>]*?)\/?>(?:<\/use>)?/g,(m,a1,id,a2)=>{const el=defs[id];if(!el)return'';const extra=(a1+a2).replace(/\s(xlink:|id="[^"]*"|overflow="[^"]*")/g,' ').replace(/\sxlink:\s*$/,' ');const names=[...extra.matchAll(/([\w-]+)="/g)].map(x=>x[1]);let e=el;for(const n of names)e=e.replace(new RegExp(`\\s${n}="[^"]*"`),'');return e.replace(/\/>$/,' '+extra.trim()+'/>')});
  b=b.replace(/<defs>([\s\S]*?)<\/defs>/g,(m,x)=>[...x.matchAll(/<(clipPath|mask)\b[\s\S]*?<\/\1>/g)].map(c=>c[0]).join(''));
  if(/<mask/.test(b))return{err:'mask'};if(/<image|filter=|<text/.test(b))return{err:'image/filter'};
  const clips={};for(const m of b.matchAll(/<clipPath\b[^>]*id="([^"]+)"[^>]*>([\s\S]*?)<\/clipPath>/g))clips[m[1]]=m[2];
  b=b.replace(/<clipPath\b[\s\S]*?<\/clipPath>/g,'');
  // carry the clip as a marker attribute svgo leaves alone
  const norm=x=>optimize(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">${x}</svg>`,{multipass:true,floatPrecision:1,plugins:[{name:'preset-default',params:{overrides:{mergePaths:false,removeUnknownsAndDefaults:false,removeUselessStrokeAndFill:false,removeHiddenElems:false,cleanupIds:false,collapseGroups:false,moveElemsAttrsToGroup:false,moveGroupAttrsToElems:true,convertColors:{names2hex:true,rgb2hex:true,shorthex:false,shortname:false}}}},{name:'convertShapeToPath',params:{convertArcs:true}}]}).data;
  const clipD={};for(const [k,v] of Object.entries(clips)){const d=[...norm(v).matchAll(/ d="([^"]*)"/g)].map(x=>x[1]).join('');clipD[k]=d}
  const out=norm(b.replace(/clip-path="url\(#([^)]+)\)"/g,'data-k="$1"').replace(/clip-path="#888888"/g,''));
  const ops=[];const stack=[{}];
  const whole=d=>{const n=(d.match(/-?\d*\.?\d+/g)||[]).map(Number);return /^M0 0h128v128H0z?$|^M0 0h128v128H0V0z?$|^M0 128h128V0H0z?$/i.test(d.replace(/,/g,' '))||(!/[csqa]/i.test(d)&&n.some(v=>Math.abs(v)>=126)&&d.length<30)};
  for(const m of out.matchAll(/<(\/?)(g|path|svg)\b([^>]*?)(\/?)>/g)){const [,close,tag,attrs,self]=m;if(tag==='svg')continue;if(close){stack.pop();continue}
    const at=n=>(attrs.match(new RegExp(`(?:^|\\s)${n}="([^"]*)"`))||[])[1];const top=stack[stack.length-1];
    const cur={fill:at('fill')??top.fill,op:(top.op??1)*(at('opacity')!==undefined?+at('opacity'):1),fop:at('fill-opacity')??top.fop,rule:at('fill-rule')??top.rule,tr:[top.tr,at('transform')].filter(Boolean).join(' '),stroke:at('stroke')??top.stroke,sw:at('stroke-width')??top.sw,k:at('data-k')??top.k};
    if(tag==='g'){if(!self)stack.push(cur);continue}
    const d=at('d');if(!d)continue;const fill=hex(cur.fill||'#000000'),o=+(cur.op*(cur.fop!==undefined?+cur.fop:1)).toFixed(2);if(cur.tr)return{err:'transform '+cur.tr};if(o<.03)continue;
    const k=cur.k&&clipD[cur.k]&&!whole(clipD[cur.k])?{k:clipD[cur.k]}:{};
    if(cur.stroke&&cur.stroke!=='none')ops.push({d,...(fill!=='none'?{f:fill}:{}),s:hex(cur.stroke),w:+(cur.sw||1),...(o<1?{o}:{}),...(cur.rule==='evenodd'?{eo:1}:{}),...k});
    else if(fill!=='none')ops.push({d,f:fill,...(o<1?{o}:{}),...(cur.rule==='evenodd'?{eo:1}:{}),...k})}
  return{ops}}
const out={},bad=[];for(const [c,names] of Object.entries(CATS))for(const n of names.split(/\s+/)){const r=flat(n);if(r.err)bad.push(n+' ('+r.err+')');else out[n]={c,p:r.ops}}
const json=JSON.stringify(out);fs.writeFileSync(TMP+(CROPS?'/props-crops.json':'/props-all.json'),json);console.log(Object.keys(out).length,'props',json.length/1024|0,'KB gz',zlib.gzipSync(json).length/1024|0);console.log('skipped:',bad.join(', '));
console.log('largest:',Object.entries(out).map(([k,v])=>[k,JSON.stringify(v).length]).sort((a,b)=>b[1]-a[1]).slice(0,24).map(([k,n])=>k+' '+(n/1024).toFixed(1)).join(', '));
if(CROPS)process.exit(0); // no contact sheet from this pass
let uid=0;const draw=ps=>{const under=ps.filter(p=>(p.o??1)>.5).map(p=>`<path d="${p.k||p.d}" fill="${p.f?'#111':'none'}" stroke="#111" stroke-width="${9+(p.f?0:p.w||0)}" stroke-linejoin="round"/>`).join('');let kn=0;return under+ps.map(p=>(p.k?`<clipPath id="c${++uid}"><path d="${p.k}"/></clipPath><g clip-path="url(#c${uid})">`:'')+`<path d="${p.d}" fill="${p.f||'none'}"${p.s?` stroke="${p.s}" stroke-width="${p.w}"`:''}${p.o?` opacity="${p.o}"`:''}${p.eo?' fill-rule="evenodd"':''}/>`+(p.k?'</g>':'')).join('')};
const keys=Object.keys(out),half=Math.ceil(keys.length/2),cols=20,c=78;
Promise.all([keys.slice(0,half),keys.slice(half)].map((ks,k)=>sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${cols*c}" height="${Math.ceil(ks.length/cols)*(c+10)}"><rect width="100%" height="100%" fill="#fff"/>${ks.map((n,i)=>`<svg x="${(i%cols)*c+4}" y="${Math.floor(i/cols)*(c+10)+2}" width="${c-8}" height="${c-8}" viewBox="-6 -6 140 140">${draw(out[n].p)}</svg><text x="${(i%cols)*c+2}" y="${Math.floor(i/cols)*(c+10)+c+4}" font-size="8" fill="#c00">${n.slice(0,18)}</text>`).join('')}</svg>`),{unlimited:true}).png().toFile(SHEETS+`/props-${k+1}.png`)));
