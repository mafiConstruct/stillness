import Phaser from 'phaser';
const W=480,H=320;
let seed=12345;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
const NIGHTS=[{len:45,quota:14,spawn:4.2,sp:38},{len:55,quota:17,spawn:3.4,sp:46},{len:65,quota:20,spawn:3.0,sp:50}];
// ---- pixel art: tiny sprite maps -> textures
const PAL={'.':null,k:'#0b0716',w:'#ffffff',o:'#ff8a3d',y:'#ffe08a',p:'#6b4fa0',P:'#4b3d6e',r:'#ff3b3b',g:'#2a2340',b:'#1b1230',l:'#c9b6ff',m:'#8f74d6'};
const ART={
 hero:['..oo....','.oyyo...','..ll....','.llll...','lllwll..','llllll..','.mmmm...','.mmmm...','.m..m...','mm..mm..'],
 shadow:['..bbbbbb..','.bbbbbbbb.','bbbbbbbbbb','bbrbbbbrbb','bbbbbbbbbb','bbbbbbbbbb','bbbbbbbbbb','b.bb.bb.bb','b..b..b..b','..........'],
 shadowLit:['..PPPPPP..','.PPPPPPPP.','PPPPPPPPPP','PPwPPPPwPP','PPPPPPPPPP','PPPPPPPPPP','PPPPPPPPPP','P.PP.PP.PP','P..P..P..P','..........'],
 ember:['..o..','.oyo.','oyyyo','.oyo.','..o..'],
 star:['w'],
};
function bake(scene,key,rows,scale=2){const h=rows.length,w=Math.max(...rows.map(r=>r.length));const c=scene.textures.createCanvas(key,w*scale,h*scale);const x=c.getContext();
  rows.forEach((r,j)=>[...r].forEach((ch,i)=>{const col=PAL[ch];if(col){x.fillStyle=col;x.fillRect(i*scale,j*scale,scale,scale);}}));c.refresh();}

function bakeGround(scene){
  if(scene.textures.exists('ground'))return;
  let sd=7;const r=()=>{sd=(sd*1103515245+12345)>>>0;return sd/4294967296;};
  const c=scene.textures.createCanvas('ground',W,H),x=c.getContext();
  x.fillStyle='#0f0a1e';x.fillRect(0,0,W,H);
  // ordered-dither noise in two violets
  const M=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
  for(let j=0;j<H;j+=2)for(let i=0;i<W;i+=2){const v=(Math.sin(i*0.021)+Math.cos(j*0.027)+Math.sin((i+j)*0.011))/3+0.5;if(v*16>M[(j/2%4)*4+(i/2%4)]+6){x.fillStyle='#161029';x.fillRect(i,j,2,2);}}
  // scattered stones, dead grass tufts, bones
  for(let n=0;n<70;n++){const i=Math.floor(r()*W/2)*2,j=Math.floor(r()*H/2)*2,t=r();
    if(t<0.4){x.fillStyle='#1d1536';x.fillRect(i,j,4,2);x.fillRect(i+2,j-2,2,2);}
    else if(t<0.8){x.fillStyle='#241a42';x.fillRect(i,j,2,6);x.fillRect(i-2,j+2,2,2);x.fillRect(i+2,j+2,2,2);}
    else {x.fillStyle='#3a2d5e';x.fillRect(i,j,6,2);x.fillRect(i,j-2,2,2);x.fillRect(i+4,j-2,2,2);}}
  // dead-tree silhouette border
  x.fillStyle='#07040f';
  for(let i=0;i<W;i+=26){const h=14+((i*7)%22);x.fillRect(i,0,4,h);x.fillRect(i-6,6+(i%9),8,2);x.fillRect(i+4,10+(i%7),8,2);x.fillRect(i-2,h,10,2);}
  c.refresh();
}
function bakeHearth(scene){
  const rows=['....y....','...yoy...','..yooy...','.yoooyy..','.yooooyy.','..yoooy..','.kkkkkkk.','kkgkkkgkk','.kkkkkkk.'];
  if(!scene.textures.exists('hearth'))bake(scene,'hearth',rows,3);
}
// ---- sound: generated chiptune-ish WebAudio (not listened to by the author)
class Snd{constructor(){this.ctx=null;this.on=true;this.muted=false;}
 toggle(){this.muted=!this.muted;this.on=!this.muted;if(this.dr)this.dr.g.gain.value=0;return this.muted;}
 init(){if(this.ctx)return;try{this.ctx=new (window.AudioContext||window.webkitAudioContext)();}catch(e){this.on=false;}}
 tone(f,d,type='square',v=0.05,f2){if(!this.ctx||!this.on)return;const t=this.ctx.currentTime,o=this.ctx.createOscillator(),g=this.ctx.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(0.0001,t+d);o.connect(g).connect(this.ctx.destination);o.start(t);o.stop(t+d);}
 pickup(n){[0,4,7].forEach((s,i)=>setTimeout(()=>this.tone(440*Math.pow(2,(s+n)/12),0.12,'square',0.05),i*55));}
 burn(){this.tone(900,0.18,'sawtooth',0.03,200);}
 hit(){this.tone(120,0.35,'sawtooth',0.09,40);}
 dawn(){[0,4,7,12,16].forEach((s,i)=>setTimeout(()=>this.tone(330*Math.pow(2,s/12),0.3,'triangle',0.07),i*140));}
 lose(){[7,3,0,-5].forEach((s,i)=>setTimeout(()=>this.tone(220*Math.pow(2,s/12),0.35,'square',0.06),i*180));}
 drone(light){if(!this.ctx||!this.on)return;if(!this.dr){const o=this.ctx.createOscillator(),g=this.ctx.createGain();o.type='triangle';o.frequency.value=55;g.gain.value=0;o.connect(g).connect(this.ctx.destination);o.start();this.dr={o,g};}this.dr.g.gain.setTargetAtTime(0.015+0.03*(light/110),this.ctx.currentTime,0.1);this.dr.o.frequency.setTargetAtTime(55+light*0.5,this.ctx.currentTime,0.1);}
}
const snd=new Snd();
class Title extends Phaser.Scene{
  create(){const t=this.add;t.rectangle(W/2,H/2,W,H,0x0b0716);
    for(let i=0;i<60;i++)t.rectangle(rnd()*W,rnd()*H,2,2,0x4b3d6e);
    t.text(W/2,70,'STILLNESS',{fontFamily:'monospace',fontSize:'40px',color:'#ffd27a'}).setOrigin(.5);
    t.text(W/2,108,'a game about standing still in the dark',{fontFamily:'monospace',fontSize:'12px',color:'#b79cff'}).setOrigin(.5);
    t.text(W/2,170,'Your light grows when you stand still.\nIt burns away when you move.\nShadows creep slowly inside it, fast outside.\nFeed the hearth with embers until dawn.',{fontFamily:'monospace',fontSize:'12px',color:'#ffffff',align:'center'}).setOrigin(.5);
    this.s=t.text(W/2,250,'PRESS SPACE',{fontFamily:'monospace',fontSize:'16px',color:'#ffe08a'}).setOrigin(.5);
    t.text(W/2,285,'ARROWS / WASD to move   R restart   M mute',{fontFamily:'monospace',fontSize:'11px',color:'#b79cff'}).setOrigin(.5);
    this.tweens.add({targets:this.s,alpha:.2,yoyo:true,repeat:-1,duration:600});
    this.input.keyboard.once('keydown-SPACE',()=>{snd.init();this.scene.start('Play',{night:0});});
    window.__title=true;}
}
class Play extends Phaser.Scene{
  constructor(){super('Play');}
  init(d){this.night=d?.night||0;}
  create(){
    for(const k of ['hero','shadow','shadowLit','ember'])if(!this.textures.exists(k))bake(this,k,ART[k],k==='ember'?3:2);
    if(!window.__keepSeed)seed=12345; this.stillT=0;
    this.cfg=NIGHTS[this.night]; this.p={x:W/2,y:H/2,vx:0,vy:0,face:1};
    this.light=60; this.score=0; this.hp=3; this.over=false; this.won=false; this.t=0; this.invul=0; this.kills=0; this.frozen=0;
    this.shadows=[]; this.embers=[]; this.parts=[]; this.collected=0; this.spawnT=1.5; this.emberT=0;
    bakeGround(this);bakeHearth(this);this.groundImg=this.add.image(0,0,'ground').setOrigin(0,0).setDepth(-2);this.hearth=this.add.image(W/2,40,'hearth').setOrigin(.5,1).setDepth(1);this.bg=this.add.graphics().setDepth(-3);this.panel=this.add.rectangle(W/2,H/2-60,W,110,0x07040f,0.82).setDepth(9).setVisible(false); this.gfx=this.add.graphics(); this.fg=this.add.graphics();
    this.stars=[];for(let i=0;i<50;i++)this.stars.push({x:rnd()*W,y:rnd()*H,b:rnd()});
    this.hero=this.add.image(0,0,'hero').setOrigin(.5,.8); this.sprites=[]; this.emSprites=[];
    this.keys=this.input.keyboard.addKeys('UP,DOWN,LEFT,RIGHT,W,A,S,D,R,SPACE');
    this.hint=this.add.text(6,H-14,'ARROWS/WASD move  |  stand still to grow your light  |  R restart  |  M sound',{fontFamily:'monospace',fontSize:'10px',color:'#8f74d6'}).setDepth(10).setVisible(!/clean=1/.test(location.search));
    this.lab=this.add.text(W-10,18,'',{fontFamily:'monospace',fontSize:'11px',color:'#ffe08a'}).setOrigin(1,0).setDepth(10);
    this.txt=this.add.text(6,4,'',{fontFamily:'monospace',fontSize:'12px',color:'#ffd27a'}).setDepth(10);
    this.banner=this.add.text(W/2,70,'',{fontFamily:'monospace',fontSize:'20px',color:'#ffd27a',align:'center'}).setOrigin(.5).setDepth(10);
    this.sp=false;this.rp=false;this.input.keyboard.on('keydown-SPACE',()=>{this.sp=true;});this.input.keyboard.on('keydown-R',()=>{this.rp=true;});this.input.keyboard.on('keydown-M',()=>{const m=snd.toggle();this.mt.setText(m?'SOUND OFF (M)':'');});this.mt=this.add.text(6,18,snd.muted?'SOUND OFF (M)':'',{fontFamily:'monospace',fontSize:'10px',color:'#8f74d6'}).setDepth(10);
    for(let i=0;i<3;i++)this.spawnEmber();
    const sc=this; this.nodraw=false;
    this.nightIntro=2.2; this.banner.setText(`NIGHT ${this.night+1}\nfeed the hearth: ${this.cfg.quota} embers`);
    window.__s={st:()=>({emb:sc.embers.map(e=>({x:e.x,y:e.y})),light:sc.light,score:sc.score,hp:sc.hp,over:sc.over,won:sc.won,n:sc.shadows.length,kills:sc.kills,coll:sc.collected,quota:sc.cfg.quota,night:sc.night,t:sc.t,frozen:sc.frozen,p:{x:sc.p.x,y:sc.p.y},parts:sc.parts.length}),force:null,scene:sc};
    window.__sim=(name,secs,sd,night=0)=>{
      seed=sd; window.__keepSeed=true; sc.night=night; sc.create(); sc.nodraw=true; sc.nightIntro=0;
      const toward=(s,t)=>{if(!t)return null;const dx=t.x-s.p.x,dy=t.y-s.p.y;return Math.abs(dx)>Math.abs(dy)?(dx>0?'R':'L'):(dy>0?'D':'U');};
      const nearest=s=>s.emb.slice().sort((a,c)=>Math.hypot(a.x-s.p.x,a.y-s.p.y)-Math.hypot(c.x-s.p.x,c.y-s.p.y))[0];
      let ph=0;
      const pols={greedy:s=>toward(s,nearest(s)),
       chargeDash:s=>{const t=nearest(s);if(ph===0){if(s.light>=95)ph=1;return null;}if(s.light<=40||!t)ph=0;return toward(s,t);},
       adaptive:s=>{const t=nearest(s);if(s.n>=3&&s.light<60)ph=0;if(ph===0){if(s.light>=85)ph=1;return null;}if(s.light<=35||!t)ph=0;return toward(s,t);},
       stillCorner:s=>null};
      const pol=pols[name];let t=0,res='timeout';
      while(t<secs){const s=window.__s.st();if(s.over){res='dead';break;}if(s.won){res='dawn';break;}
        if(Math.floor(t*12.5)!==Math.floor((t-0.016)*12.5))window.__s.force=pol(s);
        sc.update(0,16);t+=0.016;}
      const f=window.__s.st();window.__s.force=null;sc.nodraw=false;
      return {name,seed:sd,night,res,t:+t.toFixed(0),score:f.score,coll:f.coll,quota:f.quota,hp:f.hp};
    };
  }
  spawnEmber(){this.embers.push({x:70+rnd()*(W-140),y:60+rnd()*(H-120),ph:rnd()*6});}
  spawnShadow(){const e=Math.floor(rnd()*4);const x=e<2?(e?W:0):rnd()*W,y=e>=2?(e===2?0:H):rnd()*H;this.shadows.push({x,y,hit:0});}
  burst(x,y,col,n,sp){if(this.nodraw)return;for(let i=0;i<n;i++){const a=Math.random()*6.28,v=sp*(0.4+Math.random());this.parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,l:0.5+Math.random()*0.4,c:col});}}
  update(_,dtms){
    if(!this.nodraw&&this.rp){this.scene.start('Play',{night:0});return;}
    const dt=Math.min(dtms,50)/1000;
    if(this.over||this.won){
      if(!this.nodraw){this.draw();if(this.sp){if(this.won&&this.night<NIGHTS.length-1)this.scene.start('Play',{night:this.night+1});else this.scene.start('Play',{night:this.over?this.night:0});}}
      return;}
    if(this.nightIntro>0){this.nightIntro-=dt;if(this.nightIntro<=0)this.banner.setText('');}
    const k=this.keys,f=window.__s.force;let ax=0,ay=0;
    if(k.LEFT.isDown||k.A.isDown||f==='L')ax=-1; if(k.RIGHT.isDown||k.D.isDown||f==='R')ax=1;
    if(k.UP.isDown||k.W.isDown||f==='U')ay=-1; if(k.DOWN.isDown||k.S.isDown||f==='D')ay=1;
    const p=this.p,mv=ax||ay; p.vx=ax*110;p.vy=ay*110; if(ax&&ay){p.vx*=.707;p.vy*=.707;} if(ax)p.face=ax;
    p.x=Phaser.Math.Clamp(p.x+p.vx*dt,6,W-6);p.y=Phaser.Math.Clamp(p.y+p.vy*dt,10,H-6);
    this.stillT=mv?0:this.stillT+dt;this.burning=!!mv;
    this.light=Phaser.Math.Clamp(this.light+(mv?-26:(this.stillT>2.5?-12:30))*dt,18,110);
    this.t+=dt; this.invul=Math.max(0,this.invul-dt);
    const C=this.cfg;
    this.spawnT-=dt; if(this.spawnT<=0){this.spawnShadow();this.spawnT=Math.max(1.4,C.spawn-this.t*0.02);}
    this.emberT-=dt; if(this.emberT<=0&&this.embers.length<4){this.spawnEmber();this.emberT=2.2;}
    for(const e of this.embers.slice()){if(Math.hypot(e.x-p.x,e.y-p.y)<10){this.embers.splice(this.embers.indexOf(e),1);this.score++;this.collected++;this.light=Math.min(110,this.light+12);
      this.burst(e.x,e.y,0xffe08a,10,70);if(!this.nodraw)snd.pickup(this.collected);}}
    let fz=0;
    for(const s of this.shadows.slice()){
      const d=Math.hypot(p.x-s.x,p.y-s.y)||1, lit=d<this.light;
      const base=C.sp+this.t*0.3;
      if(lit){fz++;const sp=base*0.22;s.x+=(p.x-s.x)/d*sp*dt;s.y+=(p.y-s.y)/d*sp*dt;
        s.hit+=dt*(this.light>80?2.2:this.light>45?1.2:0.6);
        if(s.hit>=1+this.t/60){this.shadows.splice(this.shadows.indexOf(s),1);this.kills++;this.score+=2;this.burst(s.x,s.y,0xc0507a,14,90);if(!this.nodraw)snd.burn();continue;}
      } else {s.hit=Math.max(0,s.hit-dt*0.5);s.x+=(p.x-s.x)/d*base*dt;s.y+=(p.y-s.y)/d*base*dt;}
      if(d<9&&this.invul<=0){this.hp--;this.invul=1.2;this.light=Math.max(18,this.light-25);this.burst(p.x,p.y,0xff3b3b,16,110);
        if(!this.nodraw){this.cameras.main.shake(180,0.012);snd.hit();}
        this.shadows.splice(this.shadows.indexOf(s),1);if(this.hp<=0){this.over=true;if(!this.nodraw){snd.lose();}}}
    }
    this.frozen=fz;
    if(this.t>=C.len&&this.collected>=C.quota){this.won=true;if(!this.nodraw)snd.dawn();}
    else if(this.t>=C.len+15&&this.collected<C.quota){this.over=true;if(!this.nodraw)snd.lose();}
    for(const q of this.parts){q.x+=q.vx*dt;q.y+=q.vy*dt;q.l-=dt;q.vx*=0.94;q.vy*=0.94;} this.parts=this.parts.filter(q=>q.l>0);
    if(!this.nodraw){this.draw();snd.drone(this.light);}
  }
  draw(){
    const g=this.bg,p=this.p,gf=this.gfx,fg=this.fg;g.clear();gf.clear();fg.clear();
    const dawn=this.won?0.5:Math.max(0,(this.t-this.cfg.len*0.7)/(this.cfg.len*0.3))*0.4;
    g.fillStyle(Phaser.Display.Color.GetColor(11+dawn*90,7+dawn*45,22+dawn*30),1);g.fillRect(0,0,W,H);
    for(const s of this.stars){g.fillStyle(0x4b3d6e,0.4+0.6*Math.abs(Math.sin(this.t*1.5+s.b*6)));g.fillRect(s.x,s.y,2,2);}
    this.groundImg.setAlpha(1-dawn*0.9);
    const r=Math.round(this.light);
    gf.fillStyle(0x1f1836,1);gf.fillCircle(p.x,p.y,r);gf.fillStyle(0x2f2552,1);gf.fillCircle(p.x,p.y,r*0.75);gf.fillStyle(0x4b3d6e,1);gf.fillCircle(p.x,p.y,r*0.45);
    if(this.burning){gf.lineStyle(2,0xff8a3d,0.9);gf.strokeCircle(p.x,p.y,r);}
    const flick=Math.sin(this.t*30)*1.5;gf.fillStyle(0x6b4fa0,1);gf.fillCircle(p.x,p.y,Math.max(4,r*0.2+flick));
    while(this.emSprites.length<this.embers.length)this.emSprites.push(this.add.image(0,0,'ember'));
    this.emSprites.forEach((s,i)=>{const e=this.embers[i];s.setVisible(!!e);if(e){s.setPosition(e.x,e.y+Math.sin(this.t*4+e.ph)*2);s.setScale(1+0.15*Math.sin(this.t*6+e.ph));}});
    while(this.sprites.length<this.shadows.length)this.sprites.push(this.add.image(0,0,'shadow'));
    this.sprites.forEach((s,i)=>{const sh=this.shadows[i];s.setVisible(!!sh);if(sh){const lit=Math.hypot(p.x-sh.x,p.y-sh.y)<this.light;s.setTexture(lit?'shadowLit':'shadow');s.setPosition(sh.x+(lit?Math.sin(this.t*40)*1.5:0),sh.y);
      s.setDepth(2);}});
    for(const sh of this.shadows){if(sh.hit>0){fg.fillStyle(0xffe08a,1);fg.fillRect(sh.x-10,sh.y-16,20*Math.min(1,sh.hit/(1+this.t/60)),2);}}
    this.hero.setPosition(p.x,p.y+Math.sin(this.t*8)*0.5).setFlipX(p.face<0).setAlpha(this.invul>0&&Math.floor(this.t*20)%2?0.4:1).setDepth(3);
    for(const q of this.parts){fg.fillStyle(q.c,Math.min(1,q.l*2));fg.fillRect(q.x-1,q.y-1,3,3);}
    fg.setDepth(4);
    {const lf=Phaser.Math.Clamp((this.light-18)/(110-18),0,1);fg.fillStyle(0x1f1836,1);fg.fillStyle(0x6b5fa8,1);fg.fillRect(7,21,82,8);fg.fillStyle(0x120c22,1);fg.fillRect(8,22,80,6);fg.fillStyle(this.burning?0xff8a3d:0xc9bcff,1);fg.fillRect(8,22,Math.round(80*lf),6);}
    const bar=Math.min(1,this.collected/this.cfg.quota);this.hearth.setScale(0.7+0.9*bar+Math.sin(this.t*9)*0.04).setTint(bar>=1?0xffffff:0xb89a7a);fg.fillStyle(0xff8a3d,0.05+0.1*bar);fg.fillCircle(W/2,26,20+50*bar);fg.fillStyle(0xff8a3d,0.06+0.1*bar);fg.fillCircle(W/2,26,12+26*bar);fg.fillStyle(0x2f2552,1);fg.fillRect(W-110,6,100,8);fg.fillStyle(0xff8a3d,1);fg.fillRect(W-110,6,100*bar,8);
    const tl=Math.max(0,this.cfg.len-this.t);this.lab.setText(`HEARTH EMBERS ${this.collected}/${this.cfg.quota}`);
    this.panel.setVisible(this.over||this.won||this.nightIntro>0);this.banner.y=this.over||this.won?H/2-8:70;this.panel.y=this.over||this.won?H/2-8:64+6;this.panel.height=this.over||this.won?120:60;this.txt.setText(this.over?'':`NIGHT ${this.night+1}  HP ${'♥'.repeat(this.hp)}  DAWN ${tl.toFixed(0)}s`);
    if(this.over)this.banner.setText((this.collected>=this.cfg.quota?`YOU FELL BEFORE DAWN\nhearth fed ${this.collected}/${this.cfg.quota}\nSPACE to retry night ${this.night+1}`:`THE DARK TOOK THE HEARTH\nembers ${this.collected}/${this.cfg.quota}\nSPACE to retry night ${this.night+1}`));
    if(this.won)this.banner.setText(this.night>=NIGHTS.length-1?`DAWN.\nYou kept the light.\nSPACE to play again`:`DAWN ${this.night+1}\nSPACE for night ${this.night+2}`);
  }
}
new Phaser.Game({type:Phaser.WEBGL,width:W,height:H,parent:'game',pixelArt:true,backgroundColor:'#0b0716',scene:[Title,Play],scale:{mode:Phaser.Scale.FIT}});
