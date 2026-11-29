/* All diagrams share the same physics functions, including the printed figure. */
window.ExamScene=(()=>{
  'use strict';
  const C=ExamPhysics, lineFit=C.fit(C.samples);
  const T=(zh,en)=>LabSettings.t(zh,en);
  const teal='#7ef3df', gold='#ffd97d', white='#f3f9fa', faint='#9cb6c2';
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  function hexShade(hex,k){
    const n=parseInt(hex.slice(1,7),16);
    const f=c=>clamp(Math.round(c+(k<0?c*k:(255-c)*k)),0,255);
    return '#'+[n>>16,(n>>8)&255,n&255].map(f).map(v=>v.toString(16).padStart(2,'0')).join('');
  }
  function surface(canvas,paint){
    function render(){
      const rect=canvas.getBoundingClientRect();
      if(!rect.width||!rect.height)return;
      const dpr=Math.min(devicePixelRatio||1,3);
      const w=Math.round(rect.width*dpr), h=Math.round(rect.height*dpr);
      if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
      const g=canvas.getContext('2d');
      g.setTransform(1,0,0,1,0,0);g.fillStyle='#050d14';g.fillRect(0,0,w,h);
      const scale=Math.min(w/460,h/250);
      g.setTransform(scale,0,0,scale,(w-460*scale)/2,(h-250*scale)/2);
      const bg=g.createLinearGradient(0,0,0,250);
      bg.addColorStop(0,'#0d2232');bg.addColorStop(.55,'#071420');bg.addColorStop(1,'#040b12');
      g.fillStyle=bg;g.fillRect(-460,-250,1380,750);
      const spot=g.createRadialGradient(230,-18,12,230,40,320);
      spot.addColorStop(0,'rgba(63,227,188,0.14)');spot.addColorStop(.55,'rgba(56,189,248,0.05)');spot.addColorStop(1,'rgba(4,11,18,0)');
      g.fillStyle=spot;g.fillRect(-120,-80,700,360);
      g.save();g.strokeStyle='rgba(120,215,205,0.045)';g.lineWidth=0.75;g.beginPath();
      for(let gx=0;gx<=460;gx+=23){g.moveTo(gx,0);g.lineTo(gx,250);}
      for(let gy=0;gy<=250;gy+=25){g.moveTo(0,gy);g.lineTo(460,gy);}
      g.stroke();g.restore();
      paint(g);
    }
    new ResizeObserver(render).observe(canvas);render();return render;
  }
  // 題目圖專用的字級倍率：kit.boost(1.5,()=>畫圖) 期間 label、sci 的字都乘上倍率（逐句動畫不受影響）
  let textBoost=1;
  function boost(k,fn){const o=textBoost;textBoost=k;try{fn();}finally{textBoost=o;}}
  function label(g,s,x,y,color=white,size=16,align='left'){
    size*=textBoost;
    g.font='600 '+size+'px system-ui,sans-serif';g.textAlign=align;g.fillStyle=color;const scripts={'\u2080':['0',1],'\u2081':['1',1],'\u2082':['2',1],'²':['2',-1]};
    if(!/[\u2080\u2081\u2082²]/.test(s)){g.fillText(s,x,y);return;}
    const parts=String(s).split(/([\u2080\u2081\u2082²])/).filter(Boolean);
    const font=g.font, metrics=parts.map(part=>{g.font=scripts[part]?'600 '+(size*.68)+'px system-ui,sans-serif':font;return g.measureText(scripts[part]?.[0]||part).width;});
    const width=metrics.reduce((a,b)=>a+b,0);let pos=x-(align==='right'?width:align==='center'?width/2:0);
    g.textAlign='left';parts.forEach((part,i)=>{const script=scripts[part];g.font=script?'600 '+(size*.68)+'px system-ui,sans-serif':font;g.fillText(script?.[0]||part,pos,y+(script?script[1]*size*.23:0));pos+=metrics[i];});
  }
  function line(g,x,y,X,Y,color,width=1,dash=[]){
    g.beginPath();g.setLineDash(dash);g.strokeStyle=color;g.lineWidth=width;g.moveTo(x,y);g.lineTo(X,Y);g.stroke();g.setLineDash([]);
  }
  function dot(g,x,y,r,color){
    if(typeof color==='string'&&/^#[0-9a-fA-F]{6}$/.test(color)&&r>=3){
      g.save();
      const gl=g.createRadialGradient(x,y,r*.2,x,y,r*2.15);
      gl.addColorStop(0,color+'48');gl.addColorStop(1,color+'00');
      g.fillStyle=gl;g.beginPath();g.arc(x,y,r*2.15,0,Math.PI*2);g.fill();
      const sp=g.createRadialGradient(x-r*.34,y-r*.36,r*.08,x,y,r);
      sp.addColorStop(0,'#ffffffe6');sp.addColorStop(.32,color);sp.addColorStop(1,hexShade(color,-.38));
      g.fillStyle=sp;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();
      g.restore();return;
    }
    g.beginPath();g.fillStyle=color;g.arc(x,y,r,0,2*Math.PI);g.fill();
  }
  function stars(g){
    for(let i=1;i<115;i++){
      const sx=(i*197+11)%459,sy=(i*i*13+i*7)%248;
      g.beginPath();g.fillStyle=i%11===0?'#ffe5a3cc':i%4?'#5d8094aa':'#d6eef4cc';
      g.arc(sx,sy,i%9===0?1.25:.65,0,Math.PI*2);g.fill();
    }
  }
  function earth(g,x,y,r){
    g.save();
    const atmo=g.createRadialGradient(x,y,r*.82,x,y,r*1.36);
    atmo.addColorStop(0,'rgba(110,235,245,0.34)');atmo.addColorStop(.55,'rgba(56,189,248,0.12)');atmo.addColorStop(1,'rgba(56,189,248,0)');
    g.fillStyle=atmo;g.beginPath();g.arc(x,y,r*1.36,0,Math.PI*2);g.fill();
    g.translate(x,y);g.scale(r,r);g.beginPath();g.arc(0,0,1,0,Math.PI*2);g.clip();
    const ocean=g.createRadialGradient(-.42,-.44,.05,.18,.19,1.22);
    ocean.addColorStop(0,'#b5f3f5');ocean.addColorStop(.45,'#2e88b8');ocean.addColorStop(1,'#071e33');
    g.fillStyle=ocean;g.fillRect(-1,-1,2,2);
    for(const shape of [[[-.98,-.52],[-.63,-.77],[-.39,-.7],[-.23,-.48],[-.42,-.37],[-.46,-.19],[-.64,-.18],[-.58,.02],[-.74,-.08]], [[-.57,.01],[-.34,.08],[-.17,.26],[-.31,.48],[-.52,.79],[-.5,.44]],[[.04,-.44],[.3,-.75],[.7,-.61],[.98,-.46],[.93,-.14],[.64,-.19],[.49,.03],[.3,-.15],[.13,-.08],[.35,.19],[.16,.56],[-.02,.34],[-.13,-.14]]]){
      g.beginPath();shape.forEach(([a,b],i)=>i?g.lineTo(a,b):g.moveTo(a,b));g.closePath();g.fillStyle='#72c49b';g.fill();
    }
    const shade=g.createLinearGradient(-1,-.45,1,.38);shade.addColorStop(0,'#ffffff26');shade.addColorStop(.48,'#06374c00');shade.addColorStop(1,'#020e1ce6');g.fillStyle=shade;g.fillRect(-1,-1,2,2);
    g.restore();g.strokeStyle='#9cf3fc';g.lineWidth=1.2;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.stroke();
  }
  function satIcon(g,px,py,a,color){
    g.save();g.translate(px,py);g.rotate(a+Math.PI/4);
    g.fillStyle=color+'38';g.beginPath();g.arc(0,0,9,0,Math.PI*2);g.fill();
    g.fillStyle='#29527a';g.strokeStyle=color;g.lineWidth=1;
    g.fillRect(-11,-2.6,7,5.2);g.strokeRect(-11,-2.6,7,5.2);
    g.fillRect(4,-2.6,7,5.2);g.strokeRect(4,-2.6,7,5.2);
    g.fillStyle='#eef7fa';g.fillRect(-3,-3.2,6,6.4);
    dot(g,0,0,2.6,color);g.restore();
  }
  function orbit(g,s){
    stars(g);const current=C.orbit(s.height),geo=C.orbit(35800), scale=108*s.zoom/geo.radius, x=133,y=126;
    g.save();g.beginPath();g.rect(0,0,265,250);g.clip();
    for(const [r,color,dash] of [[geo.radius,gold,[5,4]],[current.radius,teal,[]]]){
      g.save();g.shadowColor=color;g.shadowBlur=dash.length?6:10;
      g.beginPath();g.setLineDash(dash);g.strokeStyle=color;g.lineWidth=1.8;g.arc(x,y,r*scale,0,Math.PI*2);g.stroke();
      g.restore();
    }
    g.setLineDash([]);earth(g,x,y,C.earthRadius*scale);
    for(const [r,a,color] of [[geo.radius,1.02+s.angle*.06,gold],[current.radius,-.73+s.angle,teal]]){
      satIcon(g,x+r*scale*Math.cos(a),y+r*scale*Math.sin(a),a,color);
    }g.restore();
    line(g,266,30,266,220,'#35505f');
    if(s.energy){
      label(g,T('兩顆衛星','Two satellites'),282,48,gold,17);
      label(g,s.unknown?'m\u2081 ≠ m\u2082':'m\u2081 = m\u2082',282,95,white,22);
      label(g,s.unknown?'U\u2081 ? U\u2082':'U\u2081 < U\u2082',282,134,teal,22);
      label(g,s.unknown?'E\u2081 ? E\u2082':'E\u2081 < E\u2082',282,170,teal,22);
      label(g,T('1 近地  ·  2 同步','1 Low  ·  2 Sync'),282,215,faint,16);
      return;
    }
    if(s.radius){
      label(g,T('距地心  r = R + h','From center: r = R + h'),277,46,white,15);
      label(g,'ISS',282,91,teal,17);label(g,(current.radius/1000).toLocaleString('en-US')+' km',282,118,white,22);
      label(g,T('同步衛星','Synchronous'),282,168,gold,17);label(g,(geo.radius/1000).toLocaleString('en-US')+' km',282,196,white,22);
      return;
    }
    if(s.motion){
      label(g,T('近地軌道','Low Earth orbit'),282,51,teal,17);
      label(g,'v = '+(current.speed/1000).toFixed(2)+' km/s',282,95,white,18);
      label(g,'a = '+current.acceleration.toFixed(2)+' m/s²',282,125,white,18);
      label(g,T('同步軌道','Synchronous orbit'),282,171,gold,17);
      label(g,'v = '+(geo.speed/1000).toFixed(2)+' km/s',282,201,white,18);
      label(g,'a = '+geo.acceleration.toFixed(2)+' m/s²',282,226,white,18);
      return;
    }
    label(g,T('同步軌道','Synchronous orbit'),282,51,gold,17);
    label(g,'35,800 km',282,76,white,20);
    label(g,s.height===420?'ISS':T('可調軌道','Variable orbit'),282,120,teal,17);
    label(g,Math.round(s.height).toLocaleString('en-US')+' km',282,149,white,23);
    label(g,T('距地表的高度 h','Altitude above Earth'),282,176,faint,14);
    label(g,T('軌道半徑同尺度','Radii to scale'),282,219,faint,15);
  }
  function spacecraft(g,x,y){
    g.save();g.translate(x,y);g.rotate(-.14);
    const ion=g.createRadialGradient(-10,0,1,-18,0,14);
    ion.addColorStop(0,'rgba(126,243,223,0.75)');ion.addColorStop(1,'rgba(126,243,223,0)');
    g.fillStyle=ion;g.beginPath();g.arc(-13,0,12,0,Math.PI*2);g.fill();
    const wing=g.createLinearGradient(-15,-12,14,13);wing.addColorStop(0,'#2c5282');wing.addColorStop(.5,'#5a8fd8');wing.addColorStop(1,'#1e3a5f');
    g.fillStyle=wing;g.strokeStyle='#9bd0ff';g.lineWidth=.9;
    g.fillRect(-15,-13,14,7.5);g.strokeRect(-15,-13,14,7.5);
    g.fillRect(0,5.5,14,7.5);g.strokeRect(0,5.5,14,7.5);
    for(let i=0;i<3;i++){line(g,-12+i*4,-13,-12+i*4,-5.5,'#bfe3ff99',.8);line(g,3+i*4,5.5,3+i*4,13,'#bfe3ff99',.8);}
    line(g,-7,-7,7,9,'#d9eef2',2);
    const hull=g.createLinearGradient(-7,-5,-7,5);hull.addColorStop(0,'#ffe7b3');hull.addColorStop(.5,'#d9ad62');hull.addColorStop(1,'#8c6223');
    g.fillStyle=hull;g.fillRect(-7,-4.5,17,9);
    g.beginPath();g.arc(9,-3,8,Math.PI*.09,Math.PI*.99);
    const dish=g.createLinearGradient(2,-8,16,4);dish.addColorStop(0,'#ffffff');dish.addColorStop(1,'#9bb8c4');
    g.fillStyle=dish;g.fill();g.restore();
  }
  function doppler(g,s){
    stars(g);const {ratio,distance,beta}=C.flight(s.t,s.real),x=97+distance*315;
    label(g,T('地球接收站','Earth receiver'),13,27,teal,15);
    label(g,s.real?T('真實速度・縱軸放大','True speed · magnified f axis'):T('速度放大示意','Speed exaggerated'),447,27,gold,16,'right');
    earth(g,28,73,21);
    // Instantaneous receiver-side wave train: spacing scales as 1 / observed frequency.
    const spacing=24/ratio,offset=(s.phase%1)*spacing;
    g.save();g.beginPath();g.rect(50,42,Math.max(0,x-53),64);g.clip();
    for(let k=-1;k<20;k++){const p=51+k*spacing-offset;
      g.beginPath();g.moveTo(p+4,50);g.quadraticCurveTo(p-5,73,p+4,96);g.strokeStyle='#93dcd7';g.lineWidth=1.5;g.stroke();}
    g.restore();spacecraft(g,x,72);
    const arrow=20*beta/(s.real?.0001:.32);
    if(arrow>1){const end=x+14+arrow;line(g,x+14,72,end,72,gold,2);line(g,end,72,end-Math.min(5,arrow/2),69,gold,2);}
    if(s.redshift){
      const strip=g.createLinearGradient(198,0,409,0);
      ['#6762c1','#609ac8','#54bdb5','#e6d567','#ed9a5d','#df695b'].forEach((c,i)=>strip.addColorStop(i/5,c));
      g.fillStyle=strip;g.fillRect(198,103,211,9);
      const rest=287,observed=rest+68*(1/ratio-1);
      line(g,rest,100,rest,116,white,2);line(g,observed,100,observed,116,'#351917',3);
      label(g,T('紅移','Redshift'),140,113,gold,14);
    }
    const left=63,right=437,top=132,bottom=217;
    const low=C.frequencyRatio(s.real?.0001:.32),Y=r=>top+(1-r)/(1-low)*(bottom-top-8);
    line(g,left,top,right,top,faint,1,[5,4]);line(g,left,top-11,left,bottom,white);line(g,left,bottom,right,bottom,white);
    label(g,low.toFixed(s.real?5:2),left-4,bottom-4,faint,s.real?11:13,'right');
    label(g,'1.0',left-8,top+4,white,14,'right');label(g,'f / f\u2080',10,113,white,15);
    [0,1,2].forEach(i=>{
      const X=u=>left+(i+u)*(right-left)/3;
      if(i)line(g,X(0),top,X(0),bottom,'#476474',1,[3,4]);
      const extent=Math.max(s.extent[i],s.scrub?clamp(s.t-i,0,1):0);if(extent>0){g.beginPath();for(let j=0;j<=48;j++){
        const u=j*extent/48,y=Y(C.flight(i+u,s.real).ratio);if(!j)g.moveTo(X(u),y);else g.lineTo(X(u),y);
      }g.strokeStyle=teal;g.lineWidth=3;g.stroke();}
      label(g,[T('加速','Accelerate'),T('等速','Cruise'),T('減速','Slow down')][i],X(.5),239,faint,14,'center');
    });
    dot(g,left+s.t*(right-left)/3,Y(ratio),4,gold);label(g,'t',447,bottom+3,white,15);
  }
  const PX=v=>59+(v+100)*376/160,PY=i=>28+(.4-i)*181/1.6;
  function channel(g,s){
    for(let v=-100;v<=60;v+=20){
      line(g,PX(v),28,PX(v),209,'#4d6978',1,[3,4]);label(g,String(v),v===-100?PX(v)-8:PX(v),233,faint,16,v===-100?'left':'center'); // 試玩 B8：-100 和縱軸的 -1.2 錯開
    }
    for(let j=-3;j<=1;j++){const i=j*.4;line(g,59,PY(i),435,PY(i),i===0?white:'#4d6978',1,i===0?[]:[3,4]);label(g,i.toFixed(1),52,PY(i)+5,white,16,'right');}
    label(g,'I',64,19,white,19);label(g,'Na',70,24,white,12);label(g,'(mA)',88,19,white,17);
    label(g,'V (mV)',435,249,white,17,'right');
    const end=s.trace??60;line(g,PX(-100),PY(lineFit.current(-100)),PX(end),PY(lineFit.current(end)),teal,2);
    for(const [v,i] of C.samples)dot(g,PX(v),PY(i),4,white);
    if(s.triangle){
      const currents=s.approx||s.points.map(v=>lineFit.current(v));
      const [a,b]=s.points,[ax,bx]=s.points.map(PX),[ay,by]=currents.map(PY);
      if(s.approx)label(g,T('A、B 為旁白約讀值','A and B: approximate readings'),434,18,gold,14,'right');
      g.beginPath();g.moveTo(ax,ay);g.lineTo(bx,ay);g.lineTo(bx,by);g.closePath();g.fillStyle='#ffd17e24';g.fill();
      line(g,ax,ay,bx,ay,gold,2,[4,3]);line(g,bx,ay,bx,by,gold,2,[4,3]);
      if(Math.abs(b-a)>27){label(g,'ΔV',(ax+bx)/2,ay+17,gold,14,'center');const right=bx<418 && bx>ax;label(g,'ΔI',bx+(right?6:-6),(ay+by)/2+2,gold,14,right?'left':'right');}
      for(const [i,v] of s.points.entries()){
        const x=PX(v),y=PY(currents[i]);dot(g,x,y,7,gold);dot(g,x,y,3,'#253345');
        const shift=Math.abs(ax-bx)<22?(i?11:-11):0;label(g,i?'B':'A',x+shift,y-10,gold,15,'center');
      }
    }
    if(s.probe!=null){
      const x=PX(s.probe),y=PY(lineFit.current(s.probe));dot(g,x,y,7,'#8ae6d744');dot(g,x,y,3,teal);
    }
    if(s.battery!=null){
      g.strokeStyle=gold;g.lineWidth=1.5;g.strokeRect(361,6,54,14);g.fillStyle=gold;g.fillRect(416,10,3,6);
      for(let i=0;i<Math.ceil(5*(1-s.battery));i++)g.fillRect(364+10*i,9,7,8);
    }
    if(s.zero){const x=PX(lineFit.voltage),y=PY(0);dot(g,x,y,7,'#ff9c96');label(g,lineFit.voltage.toFixed(1)+' mV',x-9,y-12,'#ffb5ab',16,'right');}
  }
  const defaults=()=>({height:420,mass:1,zoom:1,angle:0,different:false,t:0,real:false,phase:0,extent:[0,0,0],points:[-80,-20],triangle:false,zero:false});
  const painter={19:orbit,23:doppler,49:channel}, extra={};
  // 其餘題目：ExamScene.add(N,{state(),paint(g,s),preview(g,s)?,lesson(s,p,part,t),interactive(api)})
  function add(q,def){extra[q]=def;}
  // ── 其餘 11 題共用的畫法（11/21）
  // sci：畫布上的數學字。^{…} 或 ^x 是上標、_{…} 或 _x 是下標（畫布不能用 KaTeX，也不准用 ⁴⁵ 這類字元）。
  function sci(g,s,x,y,color=white,size=16,align='left',weight=600){
    size*=textBoost;
    const parts=[],re=/([\^_])(\{[^}]*\}|[^\s×·÷/()=,，]+)/g;let last=0,m;
    while((m=re.exec(s))){if(m.index>last)parts.push([s.slice(last,m.index),0]);parts.push([m[2].replace(/^\{|\}$/g,''),m[1]==='^'?-1:1]);last=re.lastIndex;}
    if(last<s.length)parts.push([s.slice(last),0]);
    const font=k=>weight+' '+(k?size*.64:size)+'px system-ui,sans-serif';
    const widths=parts.map(([t,k])=>{g.font=font(k);return g.measureText(t).width;}),total=widths.reduce((a,b)=>a+b,0);
    let pos=x-(align==='right'?total:align==='center'?total/2:0);g.textAlign='left';g.fillStyle=color;
    parts.forEach(([t,k],i)=>{g.font=font(k);g.fillText(t,pos,y+(k<0?-size*.4:k>0?size*.24:0));pos+=widths[i];});
    return total;
  }
  function arrow(g,x,y,X,Y,color,width=2,head=8){
    const a=Math.atan2(Y-y,X-x);
    g.save();
    if(typeof color==='string'&&width>=2){g.shadowColor=color;g.shadowBlur=7;}
    line(g,x,y,X-Math.cos(a)*head*.58,Y-Math.sin(a)*head*.58,color,width);
    g.beginPath();g.moveTo(X,Y);g.lineTo(X-head*Math.cos(a-.42),Y-head*Math.sin(a-.42));g.lineTo(X-head*Math.cos(a+.42),Y-head*Math.sin(a+.42));g.closePath();g.fillStyle=color;g.fill();
    g.restore();
  }
  // 舊版瀏覽器缺少 Canvas roundRect 時自動退回標準 arcTo 圓角路徑，確保題圖與選項永不中斷
  function rrectPath(g,x,y,w,h,r){
    if(w<0){x+=w;w=-w;}
    if(h<0){y+=h;h=-h;}
    const raw=Array.isArray(r)?r[0]:r;
    const rad=Math.max(0,Math.min(+raw||0,w/2,h/2));
    g.beginPath();
    if(!rad){g.rect(x,y,w,h);return;}
    g.moveTo(x+rad,y);
    g.arcTo(x+w,y,x+w,y+h,rad);
    g.arcTo(x+w,y+h,x,y+h,rad);
    g.arcTo(x,y+h,x,y,rad);
    g.arcTo(x,y,x+w,y,rad);
    g.closePath();
  }
  if(typeof CanvasRenderingContext2D!=='undefined'&&CanvasRenderingContext2D.prototype&&typeof CanvasRenderingContext2D.prototype.roundRect!=='function'){
    CanvasRenderingContext2D.prototype.roundRect=function(x,y,w,h,r){
      if(w<0){x+=w;w=-w;}
      if(h<0){y+=h;h=-h;}
      const raw=Array.isArray(r)?r[0]:r;
      const rad=Math.max(0,Math.min(+raw||0,w/2,h/2));
      if(!rad){this.rect(x,y,w,h);return this;}
      this.moveTo(x+rad,y);
      this.arcTo(x+w,y,x+w,y+h,rad);
      this.arcTo(x+w,y+h,x,y+h,rad);
      this.arcTo(x,y+h,x,y,rad);
      this.arcTo(x,y,x+w,y,rad);
      this.closePath();
      return this;
    };
  }
  function box(g,x,y,w,h,r,fill,stroke,width=1.5){
    g.save();
    rrectPath(g,x,y,w,h,r);
    if(fill){
      g.shadowColor='rgba(0,0,0,0.36)';g.shadowBlur=10;g.shadowOffsetY=3;
      g.fillStyle=fill;g.fill();
      g.shadowColor='transparent';g.shadowBlur=0;g.shadowOffsetY=0;
      if(h>=14&&w>=18){
        const sh=g.createLinearGradient(0,y,0,y+h);
        sh.addColorStop(0,'rgba(255,255,255,0.11)');sh.addColorStop(.45,'rgba(255,255,255,0.01)');sh.addColorStop(1,'rgba(0,0,0,0.18)');
        g.fillStyle=sh;g.fill();
      }
    }
    if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke();}
    else if(fill&&h>=14&&w>=18){g.strokeStyle='rgba(255,255,255,0.18)';g.lineWidth=1;g.stroke();}
    g.restore();
  }
  // 打勾或打叉（立體光暈徽章）
  function mark(g,x,y,ok,size=12){
    const col=ok?'#5ef2cd':'#ff8a80';
    g.save();
    g.fillStyle=ok?'rgba(94,242,205,0.16)':'rgba(255,138,128,0.16)';
    g.beginPath();g.arc(x,y,size*1.32,0,Math.PI*2);g.fill();
    g.shadowColor=col;g.shadowBlur=9;
    g.lineCap='round';g.lineJoin='round';g.lineWidth=Math.max(2.4,size/3.6);g.strokeStyle=col;g.beginPath();
    if(ok){g.moveTo(x-size*.85,y);g.lineTo(x-size*.22,y+size*.65);g.lineTo(x+size*.9,y-size*.72);}else{g.moveTo(x-size*.72,y-size*.72);g.lineTo(x+size*.72,y+size*.72);g.moveTo(x+size*.72,y-size*.72);g.lineTo(x-size*.72,y+size*.72);}
    g.stroke();g.restore();
  }
  // 斜投影立體晶體立方體（冰塊、水塊）：含接觸陰影與折射漸層
  function cube(g,x,y,a,front,top,side,edge='#ffffff77'){
    const d=a*.42;
    g.save();
    g.fillStyle='rgba(0,0,0,0.34)';g.beginPath();g.ellipse(x+a*.56,y+3,a*.62,Math.max(3,a*.09),0,0,Math.PI*2);g.fill();
    g.beginPath();g.moveTo(x,y-a);g.lineTo(x+d,y-a-d*.7);g.lineTo(x+a+d,y-a-d*.7);g.lineTo(x+a,y-a);g.closePath();g.fillStyle=top;g.fill();g.strokeStyle=edge;g.lineWidth=.9;g.stroke();
    g.beginPath();g.moveTo(x+a,y);g.lineTo(x+a+d,y-d*.7);g.lineTo(x+a+d,y-a-d*.7);g.lineTo(x+a,y-a);g.closePath();g.fillStyle=side;g.fill();g.stroke();
    const fg=g.createLinearGradient(x,y-a,x+a,y);
    fg.addColorStop(0,typeof front==='string'&&/^#[0-9a-fA-F]{6}$/.test(front)?hexShade(front,.18):front);
    fg.addColorStop(1,typeof front==='string'&&/^#[0-9a-fA-F]{6}$/.test(front)?hexShade(front,-.14):front);
    g.fillStyle=fg;g.fillRect(x,y-a,a,a);g.strokeStyle=edge;g.lineWidth=1.1;g.strokeRect(x,y-a,a,a);
    g.restore();
  }
  const ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t), seg=(t,a,b)=>ease((t-a)/(b-a));
  // 科學記號：sciText 給畫布（^{}），sciHTML 給讀數（<sup>）
  const sciParts=(x,d=1)=>{if(!x)return ['0',0];let e=Math.floor(Math.log10(Math.abs(x))),m=(x/10**e).toFixed(d);if(Math.abs(+m)>=10){e++;m=(x/10**e).toFixed(d);}return [m,e];};
  const sciText=(x,d=1)=>{const [m,e]=sciParts(x,d);return e===0?m:m+'×10^{'+String(e).replace('-','−')+'}';};
  const sciHTML=(x,d=1)=>{const [m,e]=sciParts(x,d);return e===0?m:m+'×10<sup>'+String(e).replace('-','−')+'</sup>';};
  const kit={surface,boost,tb:()=>textBoost,label,line,dot,stars,earth,spacecraft,clamp,T,sci,arrow,box,mark,cube,ease,seg,sciParts,sciText,sciHTML,colors:{teal,gold,white,faint,red:'#ff8a80',green:'#6fe0a8',blue:'#7fb6ff',violet:'#c7a4ff'}};
  function lesson(canvas,q){
    if(extra[q]){const d=extra[q],s=d.state();const redraw=surface(canvas,g=>d.paint(g,s));
      return {colors:{},reset(){},render(p,t,tm){d.lesson(s,p,Math.min(1,t/tm.dur),t);redraw();}};}
    let s=defaults();const redraw=surface(canvas,g=>painter[q](g,s));
    return {colors:{},reset(){},render(p,t,tm){
      const part=Math.min(1,t/tm.dur);
      if(q===19){s.energy=['flip','flip2','alt'].includes(p.row);s.unknown=p.row==='flip2';s.motion=['solve','judge'].includes(p.row);s.radius=['radius','kepler'].includes(p.row);
        s.height=420;s.angle=.7*part;s.zoom=1;}
      if(q===23){s.redshift=p.row==='redshift';const stage=p.row==='wrong'?1:p.row==='judge'?(p.id.endsWith('21')?2:1):null;
        s.t=stage===null?3*part:stage+part;s.phase=t*1.5;s.extent=[0,1,2].map(i=>clamp(s.t-i,0,1));}
      if(q===49){s.battery=p.row==='joke'?part:null;s.probe=['solveA','solveB','alt','trick'].includes(p.row)?-80+part*(p.row==='solveA'?80+lineFit.voltage:140):null;
        s.trace=p.row==='wrong'?-60+120*part:60;s.triangle=['solveB','alt','trick'].includes(p.row);s.zero=['solveA','grade','trick'].includes(p.row);s.points=p.row==='alt'?[-60,60]:[-80,-20];s.approx=p.row==='alt'?[-.75,.07]:p.row==='solveB'?[-.9,-.5]:null;}
      redraw();
    }};
  }
  function interactive(root,q,complete){
    const def=extra[q], s=def?def.state():defaults(), canvas=document.createElement('canvas'), controls=document.createElement('div'), readings=document.createElement('div');
    canvas.className='exam-canvas';canvas.setAttribute('role','img');canvas.setAttribute('aria-label',T(...ExamPaper.question.hands));
    controls.className='sim-controls';readings.className='sim-readings';root.append(canvas,controls,readings);
    const redraw=surface(canvas,g=>(def?def.paint:painter[q])(g,s));
    const output=document.createElement('output');readings.append(output);
    let additions=()=>{}, frame=0, generation=0;
    function render(){
      redraw();
      if(def){def.read?.(s,output);}
      else if(q===19){
        const o=C.orbit(s.height,s.mass),geo=C.orbit(35800,s.mass);
        output.innerHTML='r = R + h = <b>'+(o.radius/1000).toLocaleString('en-US')+' km</b><br>T <b>'+(o.period/3600).toFixed(2)+' h</b> · v <b>'+(o.speed/1000).toFixed(2)+' km/s</b> · a <b>'+o.acceleration.toFixed(3)+' m/s<sup>2</sup></b>';
        additions(o,geo);
      }else if(q===23){
        const f=C.flight(s.t,s.real);
        output.innerHTML='v/c = '+f.beta.toFixed(5)+'　 f/f<sub>0</sub> = '+f.ratio.toFixed(6)+'　 '+T('波峰間隔','Crest interval')+' = '+(1/f.ratio).toFixed(6)+' T<sub>0</sub>';
      }else{
        const {voltage:dv,current:di,resistance}=C.measure(lineFit,...s.points);
        output.textContent='ΔV = '+dv+' mV　 ΔI = '+di.toFixed(3)+' mA　 ΔV/ΔI = '+(resistance===null?'—':resistance.toFixed(1)+' Ω');
      }
    }
    function range(name,min,max,value,change){
      const row=document.createElement('label'),span=document.createElement('span'),input=document.createElement('input'),val=document.createElement('output');
      row.className='sim-range';span.textContent=name;input.type='range';input.min=min;input.max=max;input.value=value;input.setAttribute('aria-label',name);
      val.textContent=value;input.oninput=()=>{val.textContent=input.value;change(+input.value);render();};
      row.append(span,input,val);controls.append(row);return {input,val};
    }
    function btn(name,click){const b=document.createElement('button');b.type='button';b.textContent=name;b.onclick=()=>{click(b);render();};controls.append(b);return b;}
    function toggle(z,e,cb){const b=btn(T(z,e),b=>{const on=b.getAttribute('aria-pressed')!=='true';b.setAttribute('aria-pressed',on);cb(on);});b.setAttribute('aria-pressed','false');return b;}
    if(!def&&q===19){
      range(T('高度 (km)','Altitude (km)'),420,35800,420,v=>{s.height=v;if(Math.abs(C.orbit(v).period/86400-1)<=.01)complete();});
      range(T('衛星質量 (kg)','Satellite mass (kg)'),1,100,1,v=>s.mass=v);
      toggle('兩顆質量不同','Different masses',v=>s.different=v);
      toggle('放大近地軌道','Zoom near Earth',v=>s.zoom=v?3:1);
      const energy=document.createElement('p'),note=document.createElement('small');
      note.textContent=T('題幹週期取 90 分鐘。模擬以地球平均半徑 6371 km 與指定高度計算圓軌道。','The question rounds the period to 90 minutes. The model uses a mean Earth radius of 6371 km and the selected altitude.');
      readings.append(energy,note);
      additions=(o,geo)=>{energy.classList.toggle('uncertain',s.different);
        energy.textContent=s.different?T('U、E：質量不知道，比不了','U and E: unknown masses prevent a ranking'):
          T('兩顆等質量','Equal masses')+' · U = '+(o.potential/1e6).toFixed(2)+' MJ · E = '+(o.energy/1e6).toFixed(2)+' MJ　'+T('同步軌道','Synchronous')+' U = '+(geo.potential/1e6).toFixed(2)+' MJ · E = '+(geo.energy/1e6).toFixed(2)+' MJ';};
    }
    let move, hit;
    if(def){const r=def.interactive({s,canvas,controls,readings,output,range,btn,toggle,complete,render:()=>render(),root})||{};hit=r.hit;move=r.move;}
    if(!def&&q===23){
      const stageButtons=[];let scrubControl;
      const stop=()=>{generation++;cancelAnimationFrame(frame);};
      function stage(i){
        stop();const token=generation;let previous;
        s.scrub=false;s.t=i;stageButtons.forEach((b,j)=>b.setAttribute('aria-pressed',j===i));
        function tick(now){
          if(token!==generation||document.hidden||!root.closest('details').open)return;
          const dt=previous===undefined?0:Math.min(.1,(now-previous)/1000);previous=now;
          s.t=Math.min(i+1,s.t+dt/2);syncScrubber();s.phase+=dt*1.5;s.extent[i]=Math.max(s.extent[i],s.t-i);render();
          if(s.t<i+1)frame=requestAnimationFrame(tick);else if(s.extent.every(x=>x>=1))complete();
        }frame=requestAnimationFrame(tick);
      }
      ['加速','等速','減速'].forEach((z,i)=>stageButtons.push(btn(T(z,['Accelerate','Cruise','Slow down'][i]),()=>stage(i))));
      function syncScrubber(){
        if(!scrubControl)return;
        const percent=Math.round(s.t*100/3);scrubControl.input.value=percent;scrubControl.val.textContent=percent+'%';
      }
      function scrub(t){
        stop();s.scrub=true;s.t=t;s.phase=t*2;syncScrubber();
        stageButtons.forEach(b=>b.setAttribute('aria-pressed','false'));
      }
      scrubControl=range(T('飛行進度','Flight progress'),0,100,0,v=>scrub(v*3/100));
      syncScrubber();
      toggle('真實比例','True speed scale',v=>s.real=v);
      const guide=document.createElement('small');guide.textContent=T('按三段按鈕畫完整曲線，或拖太空船查看途中讀數。','Play each stage to trace its curve, or drag the spacecraft to inspect a moment.');controls.append(guide);
      hit=(x,y)=>Math.hypot(x-(97+C.flight(s.t,s.real).distance*315),y-72)<32?0:null;
      move=(_,x)=>{const d=clamp((x-97)/315,0,1)*2;scrub(d<.5?Math.sqrt(2*d):d<1.5?d+.5:3-Math.sqrt(2*(2-d)));render();};
      addEventListener('pagehide',stop);document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
    }
    if(!def&&q===49){
      s.triangle=true;const touched=new Set(),ranges=[];
      function set(i,v){
        v=clamp(Math.round(v),-100,60);
        if(s.points[i]!==v)touched.add(i);
        s.points[i]=v;ranges[i].input.value=v;ranges[i].val.textContent=v;
        const {resistance}=C.measure(lineFit,...s.points);
        if(touched.size===2 && resistance>=125 && resistance<=175)complete();
      }
      ['A','B'].forEach((n,i)=>ranges.push(range(n+' (mV)',-100,60,s.points[i],v=>set(i,v))));
      const zero=toggle('點亮零電流交點','Mark zero current',v=>s.zero=v);
      hit=(x,y)=>{const ds=s.points.map(v=>Math.hypot(PX(v)-x,PY(lineFit.current(v))-y));if(Math.min(...ds)<=25)return ds.indexOf(Math.min(...ds));
        if(Math.hypot(x-PX(lineFit.voltage),y-PY(0))<20)zero.click();return null;};
      move=(i,x)=>{set(i,(x-59)*160/376-100);render();};
    }
    if(move){
      let active=null;
      const point=e=>{const r=canvas.getBoundingClientRect(),k=Math.min(r.width/460,r.height/250);return [(e.clientX-r.left-(r.width-460*k)/2)/k,(e.clientY-r.top-(r.height-250*k)/2)/k];};
      canvas.onpointerdown=e=>{active=hit(...point(e));if(active!==null){canvas.setPointerCapture(e.pointerId);e.preventDefault();}};
      canvas.onpointermove=e=>{if(active!==null)move(active,...point(e));};
      canvas.onlostpointercapture=()=>active=null;
    }
    render();return render;
  }
  function preview(canvas,q){
    if(extra[q]){const d=extra[q],s=d.state();return surface(canvas,g=>(d.preview||d.paint)(g,s));}
    const s=defaults();
    if(q===49)return surface(canvas,g=>channel(g,s));
    return surface(canvas,g=>{
      stars(g);earth(g,72,122,54);const en=LabSettings.lang==='en';
      if(q===19){
        label(g,T('已知的繞行週期','Given orbital periods'),150,50,white,24);
        label(g,'ISS',150,104,teal,26);label(g,'90 min',314,106,white,34);
        line(g,150,126,440,126,'#486372');
        label(g,T('同步衛星','Synchronous'),150,166,gold,en?22:26);label(g,'24 h',314,168,white,34);
        label(g,T('兩條軌道都近似圓形','Both orbits are nearly circular'),150,220,faint,en?18:20);
      }else{
        g.save();g.translate(330,100);g.scale(1.5,1.5);g.translate(-330,-100);spacecraft(g,330,100);g.restore();
        line(g,140,126,372,126,gold,3);line(g,372,126,360,118,gold,3);
        label(g,T('太空船持續遠離地球','The spacecraft keeps receding'),140,52,white,en?20:24);
        label(g,T('地球接收站','Earth receiver'),72,210,teal,en?18:20,'center');
        label(g,T('加速 → 等速 → 減速','Accelerate → Cruise → Slow down'),140,186,gold,en?19:24);
      }
    });
  }
  return {interactive,lesson,preview,add,kit};
})();
