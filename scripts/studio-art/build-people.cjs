// Open Peeps (CC0) → recolourable layers. Output: tmp/peeps.json
const {TMP,tools,sharp,load,markup,flatten,mask,edt,BOX,grow,components}=require('./lib.cjs');const {analyse}=require('./regions.cjs');
const path=require('path'),fs=require('fs');const {Potrace}=tools('potrace');
const {optimize}=tools('svgo');
const r=(o,gap,x={})=>({slots:o,gap,...x});
const STANDING={
  blazer:['BlazerPantsWB','Blazer, hand on hip',r({top:[1,3,4,10,12],inner:[2],bottom:['k1'],skin:[5,8,9,11,13],shoes:[6,7]})],
  arms:['CrossedArmsWB','Arms crossed',r({top:[1,2,11],bottom:['k1'],skin:[3,6,7,8],shoes:[4,5]})],
  open:['EasingWB','Open shirt, relaxed',r({top:[1,3,8,10,17,18,19],inner:[2],skin:[4,5,9,12,14],bottom:['k1'],shoes:[6,7]})],
  point:['PointingFingerWB','Pointing',r({top:[1],skin:[2,3,4,7,8],bottom:['k1']})],
  dots:['PolkaDots','Polka dots',r({top:[2],bottom:[1],skin:[3,4,5,6,8],shoes:['k1','k2']},0,{below:{shoes:2535}})],
  pocket:['RestingWB','Hand in pocket',r({top:[1,9,10],skin:[2,5,6,7,8],bottom:['k1'],shoes:[3,4]})],
  offer:['RoboDanceOutline','Hand out',r({top:[1,11],skin:[6,7,8,9,10],bottom:[2,3],shoes:[4,5]})],
  shirt:['ShirtPantsWB','Button-up shirt',r({top:[1,2,7,8,13],skin:[5,6,9,10,11],bottom:['k1'],shoes:[3,4]})],
  walk:['WalkingWB','Walking',r({top:[1,8],skin:[2,5,6,7,11],bottom:['k1'],shoes:[3,4]})],
  legblazer:['BlazerWB','Blazer, prosthetic leg',r({top:[1,3,4,12,13],inner:[2],skin:[6,9,10,11],bottom:['k1'],shoes:[7,8]})],
  legshirt:['ShirtWB','Shirt, prosthetic leg',r({top:[1,2,9,10,17],skin:[3,7,8,13],bottom:['k1',11,14],shoes:[4,6]})],
  doctor:['Doc','Lab coat',r({top:[2,3],inner:[4],bottom:[1],skin:[7,8,9],shoes:[5,6]})],
  nurse:['DocStethoscope','Stethoscope',r({top:[2,4,10,14],inner:[3,9,13],bottom:[1,15],skin:[7,8,11],shoes:[5,6]})],
};
const SITTING={
  knees:['ClosedLegWB','Hugging knees',r({top:[1,2,4,8,10,16],inner:[9,11,12,13,14],skin:[3,6,15],bottom:['k1','k2'],shoes:[5,7]})],
  crossed:['CrossedLegs','Legs crossed',r({top:[1,3],skin:[4,5,7,8,9],bottom:['k1','k2'],shoes:[2,6]},6)],
  kneel:['HandsBackWB','Kneeling',r({top:[1],skin:[2,3,4],bottom:['k1'],shoes:[5]})],
  squat:['MediumWB','Squatting',r({top:[1],skin:[2,3,4,7,9],bottom:['k1'],shoes:[5,6]})],
  floor:['OneLegUpWB','On the floor',r({top:[1,7],skin:[2,3,4,9,11],bottom:['k1'],shoes:[5,6]})],
  wheelchair:['Wheelchair','Wheelchair, waving',r({top:[2,3],inner:['k2'],skin:[7,9,15,20,24],bottom:[1,4],shoes:[8,13]})],
};
const BUST={
  armsup:['ArmsCrossed','Arms crossed',r({top:['k1'],skin:[1,2,3,4]})],
  suit:['BlazerBlackTee','Blazer',r({top:[1,2,3,5],inner:['k1'],skin:[4]})],
  buttons:['ButtonShirt','Button-up shirt',r({top:[1,2,4,5],skin:[3]},8)],
  coffee:['Coffee','With a cup',r({top:[1,2,6,7],skin:[3,5],prop:[4]})],
  phone:['Device','With a phone',r({top:[1,2],skin:[3,4],prop:[5]})],
  pointing:['DotJacket','Pointing',r({top:[1],inner:['k1'],skin:[2,3,4,5]})],
  dress:['Dress','Dress',r({top:['k1',3,5],skin:[1,2,4]})],
  explain:['Explaining','Hand on heart',r({top:[3,4,5,6,8,9,10,11,12,13,14,15,16,17,18],skin:[1,2,7]})],
  fur:['FurJacket','Fur-collar jacket',r({top:['k1','k2'],inner:[1],skin:[3]},14)],
  gamer:['Gaming','With a controller',r({top:[1,2,5],skin:[3,4,6]})],
  laptop:['Geek','With a laptop',r({top:[1,3,7,11],skin:[4,5,6,8],prop:[2,9,12]})],
  hoodie:['Hoodie','Hoodie',r({top:[1,2,3,4,6],skin:[5]},10)],
  hips:['PocketShirt','Hands on hips',r({top:['k1'],skin:[1,2,3]})],
  idea:['PointingUp','Finger up',r({top:['k1'],skin:[1,2,16,17,20]})],
  polo:['PoloSweater','Sweater and collar',r({top:['k1'],inner:[2,3],skin:[1]},8)],
  tee:['ShirtFilled','T-shirt',r({top:['k1'],skin:[1,2,3]})],
  ringer:['SportyShirt','Ringer tee',r({top:['k1'],inner:[4,5,6],skin:[1,2,3]})],
  coat:['ShirtCoat','Coat, striped shirt',r({top:[1,2,3,18],inner:[5,6,7,8,9,10,11,12,13,14,15,16,17],skin:[4]})],
  stripes:['StripedShirt','Striped tee',r({top:[1,4,5,6,7,8,10,11,12,13,14,15],skin:[2,3,9]})],
  bolt:['Thunder','Lightning tee',r({top:['k1'],skin:[1,2,3]},0,{holes:'inner'})],
  turtleneck:['Turtleneck','Turtleneck',r({top:['k1'],skin:[1]})],
  shrug:['Whatever','Shrugging',r({top:['k1','k2'],skin:[1,2,3,4,5]})],
};
const H=(name,label,who,o={})=>[name,label,{who,...o}];
const HAIR={
  short:H('Short','Short','m'),volume:H('ShortVolumed','Short, full','m'),messy:H('ShortMessy','Messy','m'),curly:H('ShortCurly','Short curls','m'),
  crop:H('ShortScratch','Shaved part','m'),flattop:H('FlatTop','Flat top','m'),flattall:H('FlatTopLong','High flat top','m'),pomp:H('Pomp','Pompadour','m'),
  sides:H('ShavedSides','Shaved sides','m'),swept:H('ShavedRight','Side swept','m'),wild:H('ShavedWavy','Wild','m'),twists:H('Twists','Twists','m'),coils:H('TwistsVolumed','Coils','m'),
  sidepart:H('GrayShort','Combed back','m'),mohawk:H('Mohawk','Mohawk','m',{hair:[2,3]}),bald:H('Bald','Bald','m',{hair:[],black:false}),baldsides:H('BaldSides','Bald on top','m'),
  baldtop:H('BaldTop','Last few hairs','m',{hair:[]}),turban:H('Turban','Turban','m',{hat:[2]}),beanie:H('Beanie','Beanie','m',{hat:[2]}),hat:H('HatHip','Wide hat','m',{hat:['k1']}),
  afro:H('Afro','Afro','f'),long:H('Long','Long','f'),longbangs:H('LongBangs','Long with bangs','f'),longcurly:H('LongCurly','Long curls','f'),bigafro:H('LongAfro','Big afro','f'),
  pigtails:H('Medium','Low pigtails','f'),bob:H('MediumBangsFilled','Bob with bangs','f'),wavy:H('MediumLong','Shoulder length','f'),fringe:H('MediumShade','Fringe','f'),
  pixie:H('MediumShort','Short bob','f'),straight:H('MediumStraight','Straight','f'),blunt:H('BangsFilled','Blunt cut','f'),bun:H('Bun','Bun','f'),bunloose:H('BunCurly','Loose bun','f',{hat:[2]}),
  scarfbun:H('BunFancy','Bun and headband','f',{hat:[2,3,4,5]}),buns:H('Buns','Small buns','f'),topbun:H('GrayBun','Top knot','f'),lowbun:H('GrayMedium','Low bun','f'),
  hijab:H('Hijab','Hijab','f',{hat:['k1'],inner:[2,3]}),ponytail:H('CornRows','Braided ponytail','f'),braids:H('CornRowsFilled','Braids','f'),knots:H('BantuKnots','Bantu knots','f'),
};
const FACES={smile:['Smile','Smiling'],calm:['Calm','Content'],bigsmile:['SmileBig','Big grin'],lol:['SmileLol','Laughing to tears'],teeth:['SmileTeeth','Gap-tooth smile'],cute:['Cute','Shy'],cheeky:['Cheeky','Whistling'],
  love:['LoveGrin','In love'],loveteeth:['LoveGrinTeeth','Smitten'],eating:['EatingHappy','Tongue out'],awe:['Awe','Amazed'],explaining:['Explaining','Talking'],driven:['Driven','Determined'],serious:['Serious','Serious'],
  blank:['Blank','Unimpressed'],contempt:['Contempt','Smug'],closed:['EyesClosed','Eyes closed'],suspicious:['Suspicious','Suspicious'],tired:['Tired','Tired'],solemn:['Solemn','Sad'],
  concerned:['Concerned','Worried'],fear:['ConcernedFear','Uneasy'],scared:['Fear','Scared'],hectic:['Hectic','Panicking'],angry:['Angry','Annoyed'],veryangry:['VeryAngry','Angry'],rage:['Rage','Furious'],
  old:['OldAged','Elderly'],cyclops:['Cyclops','Cyclops'],monster:['Monster','Monster']};
const BEARDS={stubble:['Chin','Chin beard'],goatee:['Goatee','Goatee'],circle:['GoateeCircle','Circle beard'],full:['Full','Full beard'],medium:['FullMedium','Short beard'],majestic:['FullMajestic','Long beard'],thin:['MoustacheThin','Thin moustache'],
  dali:['Dali','Curled moustache'],handlebars:['Handlebars','Handlebar'],bighandlebars:['MajesticHandlebars','Big handlebar'],painter:['Painters','Painter’s brush'],imperial:['Imperial','Imperial'],yosemite:['Yosemite','Bushy moustache'],swash:['Swashbuckler','Swashbuckler']};
const GLASSES={round:['GlassRound','Round'],roundthick:['GlassRoundThick','Round, thick'],aviator:['GlassAviator','Aviators'],butterfly:['GlassButterfly','Cat-eye'],clubmaster:['GlassClubmaster','Browline'],sunclub:['SunglassClubmaster','Sunglasses'],wayfarer:['SunglassWayfarer','Wayfarers'],eyepatch:['Eyepatch','Eyepatch']};

function trace(on,w,h,opts){return new Promise(async(res,rej)=>{const pad=4,W=w+pad*2,Hh=h+pad*2,b=Buffer.alloc(W*Hh,255);let any=false;for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(on[y*w+x]){b[(y+pad)*W+x+pad]=0;any=true}if(!any)return res('');
  const png=await sharp(b,{raw:{width:W,height:Hh,channels:1}}).png().toBuffer();const t=new Potrace({turdSize:opts.turd??40,optTolerance:opts.tol??0.8,alphaMax:opts.alpha??1,threshold:128,blackOnWhite:true});
  t.loadImage(png,err=>{if(err)return rej(err);const tag=t.getPathTag();const d=(tag.match(/ d="([^"]*)"/)||[])[1]||'';res({d,pad})})})}
/** Move into part space, round, make relative. */
function place(tr,ox,oy,precision){if(!tr||!tr.d)return'';const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 4000 4000"><path transform="translate(${ox-tr.pad} ${oy-tr.pad})" d="${tr.d}"/></svg>`;
  const out=optimize(svg,{multipass:true,floatPrecision:precision,plugins:[{name:'preset-default',params:{overrides:{removeHiddenElems:false,mergePaths:false}}}]}).data;return(out.match(/ d="([^"]*)"/)||[])[1]||''}
const isBlack=f=>/^#0{3,6}$|^black$|^#000$/i.test(f);
async function piece(paths,labels,gap,{solids=true,below={},holes=null}={}){
  const a=await analyse(paths,gap?{gap}:{});const n=a.w*a.h;const under={},over={};
  for(const [slot,ids] of Object.entries(labels)){
    const w=new Set(ids.filter(i=>typeof i==='number')),k=new Set(ids.filter(i=>typeof i==='string').map(s=>+s.slice(1)));
    if(w.size){const on=new Uint8Array(n);for(let i=0;i<n;i++)on[i]=w.has(a.white[i])&&!a.speck[i]?1:0;const d=place(await trace(on,a.w,a.h,{tol:1.5,turd:60}),a.ox,a.oy,0);if(d)under[slot]=d}
    if(k.size&&solids){const on=new Uint8Array(n);const from=below[slot]!==undefined?(below[slot]-a.oy)*a.w:0;for(let i=0;i<n;i++)on[i]=k.has(a.black[i])&&i>=from?1:0;const d=place(await trace(on,a.w,a.h,{tol:0.4,turd:60}),a.ox,a.oy,1);if(d)over[slot]=d}
  }
  if(holes){const out=new Uint8Array(n),st=[0];out[0]=1;while(st.length){const i=st.pop(),x=i%a.w;for(const j of[x>0?i-1:-1,x<a.w-1?i+1:-1,i-a.w,i+a.w])if(j>=0&&j<n&&!out[j]&&!a.isInk[j]&&!a.white[j]){out[j]=1;st.push(j)}}
    const on=new Uint8Array(n);for(let i=0;i<n;i++)on[i]=!out[i]&&!a.isInk[i]&&!a.white[i]?1:0;const lab=components(on,a.w,a.h,2000);for(let i=0;i<n;i++)on[i]=lab.lab[i]?1:0;const wide=edt(on,a.w,a.h);for(let i=0;i<n;i++)on[i]=wide[i]<=9?1:0;under[holes]=place(await trace(on,a.w,a.h,{tol:1,turd:60}),a.ox,a.oy,0)}
  const ink=paths.filter(p=>isBlack(p.fill));const solid=new Uint8Array(n);for(let i=0;i<n;i++)solid[i]=a.white[i]||a.speck[i]?1:0;{const d=edt(solid,a.w,a.h);for(let i=0;i<n;i++)if(a.isInk[i]&&d[i]<=16)solid[i]=1}
  const bg=[{d:place(await trace(solid,a.w,a.h,{tol:1.5,turd:30}),a.ox,a.oy,0),rule:'evenodd'}].filter(p=>p.d);
  return{box:[a.ox,a.oy,a.ox+a.w,a.oy+a.h].map(Math.round),base:bg.map(p=>p.d).join(''),ink:ink.map(p=>p.d).join(''),rule:ink.some(p=>p.rule==='evenodd')?'evenodd':'nonzero',baseRule:bg.some(p=>p.rule==='evenodd')?'evenodd':'nonzero',under,over,a};
}
const clean=({a,rule,baseRule,...p})=>{const o={...p};if(rule==='evenodd')o.eo=1;if(baseRule==='evenodd')o.beo=1;for(const k of['under','over'])if(!Object.keys(o[k]).length)delete o[k];if(!o.base)delete o.base;return o};
module.exports={piece,clean,trace,place,flatten,isBlack};
if(require.main===module)(async()=>{const t0=Date.now();const part=process.argv[2]||'all';
  if(part==='merge'){const out={bodies:{},hair:{},faces:{},beards:{},glasses:{}};for(const f of fs.readdirSync(TMP).filter(f=>/^peeps\.\w+\.json$/.test(f)))for(const [b,v] of Object.entries(JSON.parse(fs.readFileSync(TMP+'/'+f))))Object.assign(out[b],v);
    const order={bodies:[...Object.keys(STANDING),...Object.keys(SITTING).map(k=>'sitting-'+k),...Object.keys(BUST).map(k=>'bust-'+k)],hair:Object.keys(HAIR)};for(const b in order)out[b]=Object.fromEntries(order[b].filter(k=>out[b][k]).map(k=>[k,out[b][k]]));
    const json=JSON.stringify(out);fs.writeFileSync(TMP+'/peeps.json',json);console.log('merged',Object.values(out).map(o=>Object.keys(o).length).join('/'),Math.round(json.length/1024)+'KB');return}
  const sets={standing:load('pose/standing'),sitting:load('pose/sitting'),bust:load('pose/bust')},hair=load('hair'),face=load('face'),fh=load('facialHair'),acc=load('accessories');
  const out={bodies:{},hair:{},faces:{},beards:{},glasses:{}};
  const jobs=[];let seq=0;const add=(bucket,id,fn)=>{const kind=bucket==='bodies'?'bodies'+(seq++%3):bucket==='hair'?'hair'+(seq++%2):'small';if(part!=='all'&&part!==kind&&part!==id)return;out[bucket][id]=null;jobs.push(async()=>{out[bucket][id]=await fn()})};
  for(const [group,table] of [['standing',STANDING],['sitting',SITTING],['bust',BUST]])for(const [id,[src,label,opt]] of Object.entries(table))add('bodies',(group==='standing'?'':group+'-')+id,async()=>({label,group,...clean(await piece(flatten(markup(sets[group][src])),opt.slots,opt.gap,opt))}));
  for(const [id,[src,label,o]] of Object.entries(HAIR))add('hair',id,async()=>{const paths=flatten(markup(hair[src]),225,0);const a=await analyse(paths);
    const used=new Set([...(o.hat||[]),...(o.inner||[])]);const labels={skin:[1]};
    labels.hair=(o.hair||a.whites.map(w=>w.id).filter(i=>i!==1)).filter(i=>!used.has(i));if(o.black!==false)labels.hair.push(...a.blacks.filter(k=>k.deepest>5).map(k=>'k'+k.id).filter(i=>!used.has(i)));
    if(o.hat)labels.hat=o.hat;if(o.inner)labels.inner=o.inner;if(!labels.hair.length)delete labels.hair;return{label,who:o.who,...clean(await piece(paths,labels))}});
  const inkOnly=async(paths,holeSlot,solidSlot)=>{ // faces, beards, glasses: colour what the ink encloses
    const ink=paths.filter(p=>isBlack(p.fill)),I=await mask(ink),w=BOX.w,h=BOX.h;let x0=w,y0=h,x1=0,y1=0;for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(I[y*w+x]>127){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
    x0-=6;y0-=6;x1+=7;y1+=7;const W=x1-x0,Hh=y1-y0,n=W*Hh,isInk=new Uint8Array(n),out=new Uint8Array(n);for(let y=0;y<Hh;y++)for(let x=0;x<W;x++)isInk[y*W+x]=I[(y+y0)*w+x+x0]>127?1:0;
    const st=[0];out[0]=1;while(st.length){const i=st.pop(),x=i%W;for(const j of[x>0?i-1:-1,x<W-1?i+1:-1,i-W,i+W])if(j>=0&&j<n&&!isInk[j]&&!out[j]){out[j]=1;st.push(j)}}
    const toOut=edt(out,W,Hh),holes=new Uint8Array(n);let area=0;for(let i=0;i<n;i++)if(!out[i]&&(!isInk[i]||toOut[i]>9)){holes[i]=1;if(!isInk[i])area++}
    const under={},over={};const ox=BOX.x+x0,oy=BOX.y+y0;if(holeSlot&&area>60){const d=place(await trace(holes,W,Hh,{tol:1,turd:30}),ox,oy,0);if(d)under[holeSlot]=d}
    if(solidSlot){const not=new Uint8Array(n);for(let i=0;i<n;i++)not[i]=1-isInk[i];const dd=edt(not,W,Hh),deep=new Uint8Array(n);let c=0;for(let i=0;i<n;i++)if(dd[i]>49){deep[i]=1;c++}if(c>400){const d=place(await trace(deep,W,Hh,{tol:.4,turd:120}),ox,oy,1);if(d)over[solidSlot]=d}}
    return clean({box:[ox,oy,ox+W,oy+Hh].map(Math.round),base:'',ink:ink.map(p=>p.d).join(''),rule:ink.some(p=>p.rule==='evenodd')?'evenodd':'nonzero',baseRule:'nonzero',under,over,a:0})};
  for(const [id,[src,label]] of Object.entries(FACES))add('faces',id,async()=>({label,...await inkOnly(flatten(markup(face[src]),225+159,186),'white',null)}));
  for(const [id,[src,label]] of Object.entries(BEARDS))add('beards',id,async()=>({label,...await inkOnly(flatten(markup(fh[src]),225+123,338),null,'hair')}));
  for(const [id,[src,label]] of Object.entries(GLASSES))add('glasses',id,async()=>({label,...await inkOnly(flatten(markup(acc[src]),225+47,241),'lens',null)}));
  let k=0;await Promise.all(Array.from({length:4},async()=>{while(k<jobs.length)await jobs[k++]()}));
  fs.mkdirSync(TMP,{recursive:true});const json=JSON.stringify(out);fs.writeFileSync(TMP+'/peeps'+(part==='all'?'':'.'+part)+'.json',json);
  const size=o=>Math.round(JSON.stringify(o).length/1024);console.log('bodies',size(out.bodies),'hair',size(out.hair),'faces',size(out.faces),'beards',size(out.beards),'glasses',size(out.glasses),'total KB',Math.round(json.length/1024),'gz',Math.round(require('zlib').gzipSync(json).length/1024),'in',(Date.now()-t0)/1000,'s');
})();
