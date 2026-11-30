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
    if(s.hands)return orbitHands(g,s);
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
  // ── 114-Q19 動手驗證區專屬升級（標竿 114-Q27 同級五層拆解與立體軌道力學，絕不影響詳解錄影與題面圖） ──
  function fitSci(g,s,x,y,maxW,color=white,size=13,align='left',weight=600){
    const parts=[],re=/([\^_])(\{[^}]*\}|[A-Za-z0-9]+)/g;let last=0,m;
    while((m=re.exec(s))){if(m.index>last)parts.push([s.slice(last,m.index),0]);parts.push([m[2].replace(/^\{|\}$/g,''),m[1]==='^'?-1:1]);last=re.lastIndex;}
    if(last<s.length)parts.push([s.slice(last),0]);
    const measureAt=sz=>{
      const fn=k=>weight+' '+(k?sz*.64:sz)+'px system-ui,sans-serif';
      return parts.reduce((sum,[t,k])=>{g.font=fn(k);return sum+g.measureText(t).width;},0);
    };
    let useSize=size*textBoost;
    const w0=measureAt(useSize);
    if(maxW>0&&w0>maxW)useSize=Math.max(8.5,useSize*(maxW/w0));
    const fn=k=>weight+' '+(k?useSize*.64:useSize)+'px system-ui,sans-serif';
    const widths=parts.map(([t,k])=>{g.font=fn(k);return g.measureText(t).width;}),total=widths.reduce((a,b)=>a+b,0);
    let pos=x-(align==='right'?total:align==='center'?total/2:0);g.textAlign='left';g.fillStyle=color;
    parts.forEach(([t,k],i)=>{g.font=fn(k);g.fillText(t,pos,y+(k<0?-useSize*.38:k>0?useSize*.24:0));pos+=widths[i];});
    return total;
  }
  function earthRich(g,x,y,r){
    g.save();
    const outer=g.createRadialGradient(x,y,r*.78,x,y,r*1.62);
    outer.addColorStop(0,'rgba(126,243,223,0.42)');outer.addColorStop(.45,'rgba(56,189,248,0.18)');outer.addColorStop(1,'rgba(56,189,248,0)');
    g.fillStyle=outer;g.beginPath();g.arc(x,y,r*1.62,0,Math.PI*2);g.fill();
    g.translate(x,y);g.scale(r,r);g.beginPath();g.arc(0,0,1,0,Math.PI*2);g.clip();
    const ocean=g.createRadialGradient(-.38,-.42,.04,.2,.22,1.25);
    ocean.addColorStop(0,'#cffafe');ocean.addColorStop(.36,'#3898c8');ocean.addColorStop(.78,'#0d4a73');ocean.addColorStop(1,'#041527');
    g.fillStyle=ocean;g.fillRect(-1,-1,2,2);
    for(const shape of [[[-.98,-.52],[-.63,-.77],[-.39,-.7],[-.23,-.48],[-.42,-.37],[-.46,-.19],[-.64,-.18],[-.58,.02],[-.74,-.08]],[[-.57,.01],[-.34,.08],[-.17,.26],[-.31,.48],[-.52,.79],[-.5,.44]],[[.04,-.44],[.3,-.75],[.7,-.61],[.98,-.46],[.93,-.14],[.64,-.19],[.49,.03],[.3,-.15],[.13,-.08],[.35,.19],[.16,.56],[-.02,.34],[-.13,-.14]]]){
      g.beginPath();shape.forEach(([a,b],i)=>i?g.lineTo(a,b):g.moveTo(a,b));g.closePath();g.fillStyle='#68c698';g.fill();
    }
    g.strokeStyle='rgba(255,255,255,0.34)';g.lineWidth=.09;g.lineCap='round';
    g.beginPath();g.arc(-.12,-.18,.58,-.4,1.15);g.stroke();
    g.beginPath();g.arc(.18,.22,.48,1.8,3.1);g.stroke();
    const term=g.createLinearGradient(-.85,-.65,.92,.72);
    term.addColorStop(0,'rgba(255,255,255,0.28)');term.addColorStop(.46,'rgba(8,36,56,0)');term.addColorStop(.72,'rgba(3,14,28,0.68)');term.addColorStop(1,'rgba(2,8,18,0.92)');
    g.fillStyle=term;g.fillRect(-1,-1,2,2);
    g.restore();
    g.save();g.strokeStyle='#a5f3fc';g.lineWidth=Math.max(1,r*.075);g.shadowColor='#67e8f9';g.shadowBlur=6;
    g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.stroke();g.restore();
  }
  function issCraft(g,px,py,rot,sc=1){
    g.save();g.translate(px,py);g.rotate(rot);g.scale(sc,sc);
    g.fillStyle='rgba(126,243,223,0.22)';g.beginPath();g.arc(0,0,13,0,Math.PI*2);g.fill();
    // 橫向主桁架與中央加壓實驗艙
    line(g,-15,0,15,0,'#dbeafe',2.1);
    const wingG=g.createLinearGradient(0,-11,0,11);
    wingG.addColorStop(0,'#38bdf8');wingG.addColorStop(.5,'#1d4ed8');wingG.addColorStop(1,'#1e3a8a');
    for(const wx of [-12.5,-7.2,7.2,12.5]){
      g.fillStyle=wingG;g.strokeStyle='#7ef3df';g.lineWidth=.85;
      g.fillRect(wx-2.1,-10.5,4.2,8.2);g.strokeRect(wx-2.1,-10.5,4.2,8.2);
      g.fillRect(wx-2.1,2.3,4.2,8.2);g.strokeRect(wx-2.1,2.3,4.2,8.2);
      line(g,wx,-10.2,wx,-2.5,'rgba(224,242,254,0.55)',.6);
      line(g,wx,2.5,wx,10.2,'rgba(224,242,254,0.55)',.6);
    }
    const modG=g.createLinearGradient(-4,-5,4,5);
    modG.addColorStop(0,'#ffffff');modG.addColorStop(.55,'#cbd5e1');modG.addColorStop(1,'#64748b');
    box(g,-3.4,-5.4,6.8,10.8,2,modG,'#e2e8f0',.9);
    box(g,-5.2,-2.2,10.4,4.4,1.5,modG,'#94a3b8',.8);
    dot(g,0,0,2.2,teal);
    g.restore();
  }
  function geoSatCraft(g,px,py,toEarthAngle,sc=1){
    g.save();g.translate(px,py);g.rotate(toEarthAngle);g.scale(sc,sc);
    g.fillStyle='rgba(255,217,125,0.22)';g.beginPath();g.arc(0,0,13,0,Math.PI*2);g.fill();
    // 上下太陽能翼（垂直於對地指向軸）
    const pG=g.createLinearGradient(-4,-14,4,14);
    pG.addColorStop(0,'#2563eb');pG.addColorStop(.5,'#60a5fa');pG.addColorStop(1,'#1e3a8a');
    g.fillStyle=pG;g.strokeStyle=gold;g.lineWidth=.9;
    g.fillRect(-2.8,-14.5,5.6,8.8);g.strokeRect(-2.8,-14.5,5.6,8.8);
    g.fillRect(-2.8,5.7,5.6,8.8);g.strokeRect(-2.8,5.7,5.6,8.8);
    line(g,0,-14.5,0,14.5,'#fde68a',1.1);
    // 金色多層隔熱箔（MLI）主艙體
    const foil=g.createLinearGradient(-5,-4.5,5,4.5);
    foil.addColorStop(0,'#fef08a');foil.addColorStop(.48,'#f59e0b');foil.addColorStop(1,'#92400e');
    box(g,-5.2,-4.6,9.2,9.2,2.2,foil,'#fde68a',1);
    // 朝向 +X（指向地心）的高增益拋物面碟形天線與饋源
    g.beginPath();g.arc(4.8,0,6.2,-Math.PI*.44,Math.PI*.44);
    g.strokeStyle='#f8fafc';g.lineWidth=2;g.stroke();
    line(g,4.8,0,9.6,0,'#cbd5e1',1.1);
    dot(g,9.8,0,1.7,gold);
    g.restore();
  }
  function earthCoreCutaway(g,cx,cy,r){
    g.save();
    // 向上連結高軌與低軌的發光萬有引力場線
    for(const dx of [-46,-23,0,23,46]){
      const topY=38, botY=cy-r*.55;
      line(g,cx+dx*1.12,topY,cx+dx*.42,botY,'rgba(126,243,223,0.20)',1.1,[3,3]);
      arrow(g,cx+dx*.62,cy-r-15,cx+dx*.46,cy-r-3,'rgba(126,243,223,0.68)',1.5,5.5);
    }
    const glow=g.createRadialGradient(cx,cy+4,r*.3,cx,cy+4,r*2.1);
    glow.addColorStop(0,'rgba(56,189,248,0.34)');glow.addColorStop(1,'rgba(56,189,248,0)');
    g.fillStyle=glow;g.beginPath();g.arc(cx,cy+4,r*2.1,Math.PI,Math.PI*2);g.fill();
    // 地球半剖面：外殼海洋、地函、外核、熾亮內核
    for(const [rk,c0,c1] of [[1,'#38bdf8','#0c4a6e'],[.78,'#f97316','#9a3412'],[.48,'#fbbf24','#d97706'],[.24,'#fef9c3','#fde047']]){
      const gr=g.createRadialGradient(cx,cy+4,1,cx,cy+4,r*rk);
      gr.addColorStop(0,c0);gr.addColorStop(1,c1);
      g.fillStyle=gr;g.beginPath();g.arc(cx,cy+6,r*rk,Math.PI*1.04,Math.PI*1.96);g.closePath();g.fill();
    }
    g.strokeStyle='#a5f3fc';g.lineWidth=1.4;g.beginPath();g.arc(cx,cy+6,r,Math.PI*1.04,Math.PI*1.96);g.stroke();
    line(g,cx-r*.99,cy+6,cx+r*.99,cy+6,'rgba(254,240,138,0.55)',1.1);
    g.restore();
  }
  function orbitHandsExploded(g,s,ez){
    stars(g);
    const cur=C.orbit(s.height,s.mass), geo=C.orbit(35800,s.mass);
    const sameR=Math.abs(cur.radius-geo.radius)<80000;
    const lerp=(a,b)=>a+(b-a)*ez, cx=102;
    const y1=lerp(72,27), y2=lerp(100,75), y3=124, y4=lerp(154,173), y5=lerp(196,219);
    const vLen=clamp(26*(cur.speed/geo.speed),24,64);
    const aLen=clamp(9+8.5*Math.log10(Math.max(1,cur.acceleration/geo.acceleration)),9,18);

    // 第 5 層（底）：地心萬有引力源（地球剖面與引力場線）
    g.save();g.globalAlpha=.35+.65*ez;
    earthCoreCutaway(g,cx,y5,24);
    fitSci(g,'M_E , R_E = 6,371 km',cx,y5+21,170,white,10.5,'center',700);
    g.restore();

    // 第 1 層（頂）：高軌同步衛星（T_2 = 24 h）
    g.save();
    g.strokeStyle='rgba(255,217,125,0.65)';g.lineWidth=1.6;g.setLineDash([5,4]);
    g.beginPath();g.arc(cx,y1+130,132,-Math.PI*.67,-Math.PI*.33);g.stroke();g.setLineDash([]);
    geoSatCraft(g,cx-18,y1,Math.PI*.5,.92);
    arrow(g,cx-4,y1,cx+26,y1,gold,2.1,6.5);
    fitSci(g,'v_2',cx+11,y1-8,40,gold,11,'center',700);
    arrow(g,cx-18,y1+8,cx-18,y1+19,'#fb923c',1.8,5.5);
    fitSci(g,'a_2',cx-11,y1+19,40,'#fb923c',10.5,'left',700);
    g.restore();

    // 第 2 層：低軌 ISS／可調衛星（當前 h 與 r_1）
    g.save();
    g.strokeStyle='rgba(126,243,223,0.82)';g.lineWidth=1.9;
    g.beginPath();g.arc(cx,y2+96,98,-Math.PI*.70,-Math.PI*.30);g.stroke();
    issCraft(g,cx-22,y2,0,.92);
    arrow(g,cx-6,y2,cx-6+vLen,y2,teal,2.4,7.5);
    fitSci(g,'v_1',cx-6+vLen*.52,y2-8,44,teal,11.5,'center',700);
    arrow(g,cx-22,y2+8,cx-22,y2+8+aLen,'#ff8a80',2.2,6);
    fitSci(g,'a_1',cx-14,y2+20,40,'#ff8a80',10.8,'left',700);
    g.restore();

    // 第 3 層：克卜勒與運動學耦合層（m 消去，尺度對照條）
    g.save();g.globalAlpha=ez;
    box(g,12,y3-17,182,34,7,'#071c28ee','rgba(111,224,168,0.65)',1.2);
    // 左側 m 約掉徽章（動態精確置中刪除小寫 m）
    box(g,18,y3-13,58,26,5,'#0d2d3a','#6fe0a8',1);
    const wTop=fitSci(g,'GMm/r^2',47,y3-2,52,white,9.5,'center',600);
    g.font='600 '+(9.5*textBoost)+'px system-ui,sans-serif';
    const mx1=(47-wTop/2)+g.measureText('GM').width+g.measureText('m').width/2;
    const wBot=fitSci(g,'= ma',47,y3+10,52,'#6fe0a8',10,'center',700);
    g.font='700 '+(10*textBoost)+'px system-ui,sans-serif';
    const mx2=(47-wBot/2)+g.measureText('= ').width+g.measureText('m').width/2;
    line(g,mx1-3.6,y3-9.5,mx1+3.6,y3-1,'#ff8a80',1.6);
    line(g,mx2-3.6,y3+2.5,mx2+3.6,y3+11,'#ff8a80',1.6);
    // 右側 v 與 a 即時尺度條（標註長度為示意）
    const barW=86, bx0=100;
    const vRatio=clamp(cur.speed/7900,0.18,1), vGeoR=clamp(geo.speed/7900,0.18,1);
    const aRatio=clamp(Math.sqrt(cur.acceleration/9.0),0.14,1), aGeoR=clamp(Math.sqrt(geo.acceleration/9.0),0.14,1);
    fitSci(g,'v',bx0-12,y3-5,16,teal,10.5,'left',700);
    box(g,bx0,y3-12,barW*vRatio,4.5,2,teal);
    box(g,bx0,y3-6.5,barW*vGeoR,3.5,1.8,gold);
    fitSci(g,'a',bx0-12,y3+7,16,'#ff8a80',10.5,'left',700);
    box(g,bx0,y3+0.5,barW*aRatio,4.5,2,'#ff8a80');
    box(g,bx0,y3+6,barW*aGeoR,3.5,1.8,'#fb923c');
    fitSci(g,T('長度為示意','Illustrative scale'),bx0+barW,y3+15,92,faint,7.8,'right',600);
    g.restore();

    // 第 4 層：重力位能井與 2K = -U 能量天平層（質量陷阱關鍵！）
    g.save();g.globalAlpha=ez;
    box(g,12,y4-17,182,34,7,'#091826ee',s.different?'#ff8a80':'#7fb6ff',1.2);
    // 左半：負位能井曲線 U(r) < 0
    line(g,20,y4-10,78,y4-10,'#547488',1,[2,2]);
    fitSci(g,'0',16,y4-7,10,faint,9,'left');
    g.beginPath();
    for(let i=0;i<=24;i++){
      const u=i/24, px=24+u*52, py=y4-9+22*Math.pow(1-u*.78,2.1);
      i?g.lineTo(px,py):g.moveTo(px,py);
    }
    g.strokeStyle='#7fb6ff';g.lineWidth=1.8;g.stroke();
    const u1x=24+clamp((cur.radius-6791e3)/(geo.radius-6791e3),0,1)*44;
    const u1y=y4-9+22*Math.pow(1-clamp((cur.radius-6791e3)/(geo.radius-6791e3),0,1)*.78,2.1);
    dot(g,u1x,u1y,3.2,teal);dot(g,68,y4-9+22*Math.pow(1-.78,2.1),3.2,gold);
    // 右半：兩顆衛星質量砝碼與能量天平（小 2：等質量時左端低軌負得更多下沉；質量未知時虛線橫桿＋輕微上下不定擺動，絕不停在 0 水平）
    const tx=138;
    const tilt=s.different?(Math.sin((s.wobbleT===undefined?0.62:s.wobbleT)*2.6)*5.4):(sameR?0:-4.8);
    line(g,tx,y4+12,tx,y4-2,'#94a3b8',1.6);
    line(g,tx-30,y4+2-tilt,tx+30,y4+2+tilt,s.different?'#ff8a80':'#cbd5e1',1.8,s.different?[4,3]:[]);
    box(g,tx-40,y4-12-tilt,22,13,3,s.different?'#4c1d24':'#133a42',teal,1.1);
    fitSci(g,s.different?'m_1?':'m',tx-29,y4-2-tilt,20,s.different?'#ff8a80':teal,9.5,'center',700);
    box(g,tx+18,y4-14+tilt,s.different?26:22,s.different?15:13,3,s.different?'#4c1d24':'#3b2f14',gold,1.1);
    fitSci(g,s.different?'m_2?':'m',tx+(s.different?31:29),y4-3+tilt,24,s.different?'#ffd97d':gold,9.5,'center',700);
    if(s.different)fitSci(g,'↕?',tx,y4-4,22,'#ff8a80',11.5,'center',800);
    g.restore();

    // 右側 5 層高對比磨砂資訊卡與虛線引線（x = 210..454，嚴格防超界且動態無矛盾）
    g.save();g.globalAlpha=ez;
    const curName=s.height===420?T('2. ISS 低軌','2. ISS low orbit'):T('2. 可調軌道','2. Variable orbit');
    const hStr=Math.round(s.height).toLocaleString('en-US'), r1Str=Math.round(cur.radius/1000).toLocaleString('en-US');
    const t1Str=cur.period<7200?Math.round(cur.period/60)+' min':(cur.period/3600).toFixed(1)+' h';
    const row3Col=sameR?gold:'#6fe0a8';
    const row3L1=sameR
      ?T('3. 與質量 m 無關：目前已調至 r_1 = r_2','3. Mass m cancels: now at r_1 = r_2')
      :T('3. 與質量 m 無關：T_1 < T_2 ⇒ r_1 < r_2','3. Mass m cancels: T_1 < T_2 ⇒ r_1 < r_2');
    // 小 1：中英對稱一致同時寫出 v=√(GM/r) 與 a=GM/r^2
    const row3L2=sameR
      ?T('同軌道 T_1 = T_2 ⇒ v_1 = v_2 · a_1 = a_2','Same orbit T_1 = T_2 ⇒ v_1 = v_2 · a_1 = a_2')
      :T('v=√(GM/r)、a=GM/r^2 ⇒ v_1>v_2 (D✓)、a_1>a_2 (E✓)','v=√(GM/r), a=GM/r^2 ⇒ v_1>v_2 (D✓), a_1>a_2 (E✓)');
    const row4Col=s.different?'#ff8a80':'#7fb6ff';
    const row4L1=s.different
      ?T('4. 質量未知 m_1 ≠ m_2：B、C 無法比較','4. Unknown m_1 ≠ m_2: cannot rank B, C')
      :(sameR
        ?T('4. 等質量 m_1 = m_2 且同軌道 r_1 = r_2','4. Equal m_1 = m_2 at same radius r_1 = r_2')
        :T('4. 等質量 m_1 = m_2：2K = −U ⇒ E = U/2 < 0','4. Equal m_1 = m_2: 2K = −U ⇒ E = U/2 < 0'));
    const row4L2=s.different
      ?T('U = −GMm/r 與 E = −GMm/(2r) 皆乘上 m','Both U = −GMm/r & E = −GMm/(2r) scale with m')
      :(sameR
        ?T('同質量同半徑 ⇒ U_1 = U_2、E_1 = E_2','Same m & r ⇒ U_1 = U_2, E_1 = E_2')
        :T('r_1 < r_2 負得更多 ⇒ U_1 < U_2、E_1 < E_2','Lower r is more negative ⇒ U_1 < U_2, E_1 < E_2'));

    const cards=[
      [y1,cx+31,gold,T('1. 同步高軌','1. Sync high orbit')+' (T_2 = 24 h, r_2 = 42,171 km)','v_2 = '+(geo.speed/1000).toFixed(2)+' km/s · a_2 = '+geo.acceleration.toFixed(2)+' m/s^2'],
      [y2,cx-1+vLen,teal,curName+' (h = '+hStr+' km, r_1 = '+r1Str+' km)','T_1 = '+t1Str+' · v_1 = '+(cur.speed/1000).toFixed(2)+' km/s · a_1 = '+cur.acceleration.toFixed(2)+' m/s^2'],
      [y3,195,row3Col,row3L1,row3L2],
      [y4,195,row4Col,row4L1,row4L2],
      [y5,cx+30,faint,T('5. 地心引力源（R_E = 6,371 km）','5. Earth gravity source (R_E = 6,371 km)'),T('同一地球 GM 固定，決定所有圓軌道運動','Shared Earth GM governs every circular orbit')]
    ];
    const bx=210, bw=244, bh=39, maxTxtW=bw-14;
    cards.forEach(([ry,x0,cCol,l1,l2],idx)=>{
      const by=clamp(ry-bh/2,3,247-bh);
      line(g,x0,ry,bx-3,ry,cCol,1.15,[3,2]);
      box(g,bx,by,bw,bh,6,idx===2?'#0a2834f2':(idx===3&&s.different?'#2a121bf0':'#081622ee'),cCol,idx===2||idx===3?1.45:1.05);
      fitSci(g,l1,bx+7,by+15,maxTxtW,cCol,11.6,'left',700);
      fitSci(g,l2,bx+7,by+31.5,maxTxtW,white,10.8,'left',600);
    });
    g.restore();
  }
  function orbitHands(g,s){
    const ez=s.explodeK||0;
    if(ez>.001)return orbitHandsExploded(g,s,ez);
    stars(g);
    const current=C.orbit(s.height,s.mass), geo=C.orbit(35800,s.mass);
    const sameR=Math.abs(current.radius-geo.radius)<80000;
    const scale=104*s.zoom/geo.radius, cx=132, cy=125;

    g.save();g.beginPath();g.rect(0,0,264,250);g.clip();
    for(const [r,col,dash] of [[geo.radius,gold,[5,4]],[current.radius,teal,[]]]){
      g.save();g.shadowColor=col;g.shadowBlur=dash.length?7:11;
      g.beginPath();g.setLineDash(dash);g.strokeStyle=col;g.lineWidth=1.9;g.arc(cx,cy,r*scale,0,Math.PI*2);g.stroke();
      g.restore();
    }
    g.setLineDash([]);
    earthRich(g,cx,cy,Math.max(6,C.earthRadius*scale));

    // 同步衛星（逆時針繞行：畫面 y 向下，逆時針為角度遞減，切線方向 (sin a, -cos a)）
    const aGeo=1.02-(s.orbAngle||0)*(current.period/geo.period), rGeoPx=geo.radius*scale;
    const gx=cx+rGeoPx*Math.cos(aGeo), gy=cy+rGeoPx*Math.sin(aGeo);
    if(gx>-30&&gx<290&&gy>-30&&gy<280){
      const v2Len=clamp(24*(geo.speed/7660),10,28), a2Len=8;
      arrow(g,gx,gy,gx+Math.sin(aGeo)*v2Len,gy-Math.cos(aGeo)*v2Len,gold,1.9,6);
      arrow(g,gx,gy,gx-Math.cos(aGeo)*a2Len,gy-Math.sin(aGeo)*a2Len,'#fb923c',1.7,5);
      geoSatCraft(g,gx,gy,aGeo+Math.PI,.86);
    }

    // 近地 ISS／可調衛星與即時切線速度 v_1、向心加速度 a_1 向量
    const aCur=-.73-(s.orbAngle||0), rCurPx=current.radius*scale;
    const ix=cx+rCurPx*Math.cos(aCur), iy=cy+rCurPx*Math.sin(aCur);
    const v1Len=clamp(24*(current.speed/7660)*1.35,10,34);
    const a1Len=clamp(8+14*Math.sqrt(current.acceleration/9.0),8,23);
    arrow(g,ix,iy,ix+Math.sin(aCur)*v1Len,iy-Math.cos(aCur)*v1Len,teal,2.2,7);
    arrow(g,ix,iy,ix-Math.cos(aCur)*a1Len,iy-Math.sin(aCur)*a1Len,'#ff8a80',2.1,6.5);
    issCraft(g,ix,iy,aCur+Math.PI*.5,.88);

    // 左下向量小圖例膠囊
    box(g,8,220,248,24,6,'rgba(6,18,28,0.84)','rgba(126,243,223,0.28)',1);
    arrow(g,16,232,32,232,teal,2,5.5);
    fitSci(g,T('切線速率 v','Speed v'),36,236,88,white,11,'left',600);
    arrow(g,132,232,148,232,'#ff8a80',2,5.5);
    fitSci(g,T('向心加速度 a','Centripetal a'),152,236,100,white,11,'left',600);
    g.restore();

    line(g,266,18,266,232,'#35505f');
    const rx=274, rw=180;
    // 右側即時雙衛星數值對照卡
    box(g,rx,14,rw,94,7,'#081926dd',teal,1.2);
    fitSci(g,s.height===420?'ISS (h = 420 km)':T('可調衛星','Variable sat.')+' (h = '+Math.round(s.height).toLocaleString('en-US')+' km)',rx+8,33,rw-16,teal,12.5,'left',700);
    fitSci(g,'r_1 = '+Math.round(current.radius/1000).toLocaleString('en-US')+' km',rx+8,54,rw-16,white,12.5,'left',600);
    fitSci(g,'v_1 = '+(current.speed/1000).toFixed(2)+' km/s',rx+8,74,rw-16,white,12.5,'left',600);
    fitSci(g,'a_1 = '+current.acceleration.toFixed(2)+' m/s^2',rx+8,94,rw-16,'#ff8a80',12.5,'left',600);

    box(g,rx,116,rw,88,7,'#081926dd',gold,1.1);
    fitSci(g,T('同步衛星 (h = 35,800 km)','Sync sat. (h = 35,800 km)'),rx+8,134,rw-16,gold,12,'left',700);
    fitSci(g,'r_2 = 42,171 km · T_2 = 24 h',rx+8,154,rw-16,white,11.8,'left',600);
    fitSci(g,'v_2 = '+(geo.speed/1000).toFixed(2)+' km/s · a_2 = '+geo.acceleration.toFixed(2)+' m/s^2',rx+8,174,rw-16,faint,11.2,'left',600);
    fitSci(g,sameR?T('同軌道：v_1 = v_2 , a_1 = a_2','Same orbit: v_1 = v_2 , a_1 = a_2'):T('必成立：v_1 > v_2 (D) · a_1 > a_2 (E)','Always: v_1 > v_2 (D) · a_1 > a_2 (E)'),rx+8,195,rw-16,sameR?gold:'#6fe0a8',11.2,'left',700);

    fitSci(g,s.different?T('質量不同：U、E 隨 m 而異，無法比','Different m: U, E cannot be ranked'):T('軌道同尺度・點下方按鈕拆解五層機制','To scale · Click below to explode layers'),rx+2,226,rw-4,s.different?'#ff8a80':faint,11.2,'left',600);
  }
  // ── 114-Q19 真 3D 旋轉拆解舞台（Blender 5.3 烘焙 114-q19.glb + Three.js r160 + KaTeX 銳利浮標 + ?glb=0 幾何退路） ──
  function buildQ19Scene3D(ctx,s,exploder,onStepRender){
    const THREE=ctx.THREE, scene=ctx.scene;
    const disposables=[], track=o=>{if(o)disposables.push(o);return o;};
    const clonePart=name=>{
      if(ctx.isFallback)return null;
      let src=(ctx.parts&&ctx.parts[name])||null;
      if(!src&&ctx.glb){const rootObj=ctx.glb.scene||ctx.glb;if(rootObj&&typeof rootObj.getObjectByName==='function')src=rootObj.getObjectByName(name);}
      if(!src)return null;
      const c=src.clone(true);
      c.traverse(n=>{
        if(n.isMesh&&n.material){
          n.material=Array.isArray(n.material)?n.material.map(m=>track(m.clone())):track(n.material.clone());
          if(ctx.studioEnv&&!scene.environment)n.material.envMapIntensity=1.15;
        }
      });
      c.position.set(0,0,0);c.rotation.set(0,0,0);c.scale.set(1,1,1);
      return c;
    };
    const setGroupOpacity=(obj,alpha)=>{
      if(!obj)return;
      obj.visible=alpha>0.015;
      if(!obj.visible)return;
      obj.traverse(n=>{
        if(n.isMesh&&n.material){
          const mats=Array.isArray(n.material)?n.material:[n.material];
          mats.forEach(m=>{
            if(m.userData&&m.userData.baseOpacity!==undefined){
              m.transparent=true;m.opacity=m.userData.baseOpacity*alpha;
            }else if(alpha<0.995){
              m.transparent=true;m.opacity=alpha;
            }else{
              m.opacity=1;m.transparent=!!(m.userData&&m.userData.keepTransparent);
            }
          });
        }
      });
    };

    // 攝影棚燈光補充（搭配 PMREM 環境反光凸顯太陽能板、金色隔熱箔與地球晨昏立體感）
    if(ctx.studioEnv&&!scene.environment)scene.environment=ctx.studioEnv;
    const hemi=new THREE.HemisphereLight(0xdbeafe,0x091526,0.85);
    const sun=new THREE.DirectionalLight(0xfffbeb,2.1);sun.position.set(7.5,6.2,5.8);
    const rim=new THREE.DirectionalLight(0x38bdf8,0.95);rim.position.set(-6.5,-2.5,-5.0);
    scene.add(hemi,sun,rim);

    // 太空星點背景環
    const starGeo=track(new THREE.BufferGeometry());
    const starPos=new Float32Array(240*3);
    for(let i=0;i<240;i++){
      const th=i*2.39996, ph=Math.acos(1-2*((i+0.5)/240)), sr=16+((i*7)%9);
      starPos[i*3]=sr*Math.sin(ph)*Math.cos(th);
      starPos[i*3+1]=sr*Math.cos(ph);
      starPos[i*3+2]=sr*Math.sin(ph)*Math.sin(th);
    }
    starGeo.setAttribute('position',new THREE.BufferAttribute(starPos,3));
    const starMat=track(new THREE.PointsMaterial({color:0xbfe8ff,size:0.09,transparent:true,opacity:0.65}));
    const starPts=new THREE.Points(starGeo,starMat);
    scene.add(starPts);

    // 建立或載入五大核心模型（含 ?glb=0 基本幾何體退路）
    let earthObj=clonePart('EarthSphere');
    if(!earthObj){
      earthObj=new THREE.Group();
      const eg=track(new THREE.SphereGeometry(1,32,20));
      const em=track(new THREE.MeshStandardMaterial({color:0x1d70a2,roughness:0.38,metalness:0.08}));
      const landG=track(new THREE.TorusGeometry(0.68,0.18,10,24));
      const landM=track(new THREE.MeshStandardMaterial({color:0x4da876,roughness:0.55}));
      const landMesh=new THREE.Mesh(landG,landM);landMesh.rotation.x=0.9;landMesh.scale.set(1,1,0.55);
      earthObj.add(new THREE.Mesh(eg,em),landMesh);
    }
    // 地球大氣外層柔和淡青光暈殼
    const atmoGeo=track(new THREE.SphereGeometry(1.07,28,18));
    const atmoMat=track(new THREE.MeshBasicMaterial({color:0x67e8f9,transparent:true,opacity:0.16,side:THREE.BackSide}));
    atmoMat.userData={baseOpacity:0.16,keepTransparent:true};
    earthObj.add(new THREE.Mesh(atmoGeo,atmoMat));

    let cutawayObj=clonePart('EarthCoreCutaway');
    if(!cutawayObj){
      cutawayObj=new THREE.Group();
      const shell=(r,col,yOff)=>{
        const g0=track(new THREE.SphereGeometry(r,28,14,0,Math.PI*2,Math.PI*0.5,Math.PI*0.5));
        const m0=track(new THREE.MeshStandardMaterial({color:col,roughness:0.4,side:THREE.DoubleSide}));
        const ms=new THREE.Mesh(g0,m0);ms.position.y=yOff;
        const capG=track(new THREE.CircleGeometry(r,28));
        const capM=track(new THREE.MeshStandardMaterial({color:col,roughness:0.35}));
        const cap=new THREE.Mesh(capG,capM);cap.rotation.x=-Math.PI/2;cap.position.y=yOff;
        const grp=new THREE.Group();grp.add(ms,cap);return grp;
      };
      const icG=track(new THREE.SphereGeometry(0.25,20,14));
      const icM=track(new THREE.MeshStandardMaterial({color:0xfef08a,emissive:0xf59e0b,emissiveIntensity:0.45,roughness:0.25}));
      const ic=new THREE.Mesh(icG,icM);ic.position.y=0.14;
      cutawayObj.add(shell(1.0,0x1e88b8,0),shell(0.84,0xea580c,0.04),shell(0.52,0xfbbf24,0.08),ic);
    }

    let issObj=clonePart('ISS');
    if(!issObj){
      issObj=new THREE.Group();
      const trM=track(new THREE.MeshStandardMaterial({color:0xcbd5e1,metalness:0.7,roughness:0.3}));
      const mdM=track(new THREE.MeshStandardMaterial({color:0xf1f5f9,metalness:0.55,roughness:0.32}));
      const pvM=track(new THREE.MeshStandardMaterial({color:0x1d4ed8,metalness:0.45,roughness:0.22}));
      const gdM=track(new THREE.MeshStandardMaterial({color:0xf59e0b,metalness:0.8,roughness:0.28}));
      const trG=track(new THREE.BoxGeometry(1.82,0.07,0.07));
      const md1=new THREE.Mesh(track(new THREE.CylinderGeometry(0.08,0.08,0.82,14)),mdM);md1.rotation.x=Math.PI/2;
      const md2=new THREE.Mesh(track(new THREE.CylinderGeometry(0.065,0.065,0.52,12)),mdM);md2.rotation.z=Math.PI/2;md2.position.z=0.2;
      issObj.add(new THREE.Mesh(trG,trM),md1,md2);
      for(const wx of [-0.82,-0.55,0.55,0.82]){
        for(const sz of [-0.46,0.46]){
          const w1=new THREE.Mesh(track(new THREE.BoxGeometry(0.16,0.018,0.64)),pvM);
          const wf=new THREE.Mesh(track(new THREE.BoxGeometry(0.18,0.012,0.68)),gdM);
          w1.position.set(wx,0.03,sz);wf.position.set(wx,0.03,sz);
          issObj.add(wf,w1);
        }
      }
    }

    let geoObj=clonePart('GeoSat');
    if(!geoObj){
      geoObj=new THREE.Group();
      const busM=track(new THREE.MeshStandardMaterial({color:0xf59e0b,metalness:0.82,roughness:0.26}));
      const dshM=track(new THREE.MeshStandardMaterial({color:0xf8fafc,roughness:0.3,side:THREE.DoubleSide}));
      const pvM=track(new THREE.MeshStandardMaterial({color:0x1e40af,metalness:0.45,roughness:0.22}));
      const bus=new THREE.Mesh(track(new THREE.BoxGeometry(0.34,0.36,0.34)),busM);bus.position.x=0.04;
      const dish=new THREE.Mesh(track(new THREE.SphereGeometry(0.26,20,10,0,Math.PI*2,0,Math.PI*0.42)),dshM);
      dish.rotation.z=Math.PI/2;dish.position.x=-0.16;
      const wTop=new THREE.Mesh(track(new THREE.BoxGeometry(0.02,0.66,0.24)),pvM);wTop.position.set(0.04,0.6,0);
      const wBot=new THREE.Mesh(track(new THREE.BoxGeometry(0.02,0.66,0.24)),pvM);wBot.position.set(0.04,-0.6,0);
      geoObj.add(bus,dish,wTop,wBot);
    }

    let wellObj=clonePart('GravityWell');
    if(!wellObj){
      const pts=[];
      for(let i=0;i<=18;i++){
        const u=i/18, r=0.24+(1.55-0.24)*Math.pow(u,1.35);
        const y=-0.84*(0.24/r)+0.84*(0.24/1.55);
        pts.push(new THREE.Vector2(r,y));
      }
      const wg=track(new THREE.LatheGeometry(pts,32));
      const wm=track(new THREE.MeshStandardMaterial({color:0x38bdf8,emissive:0x1d4ed8,emissiveIntensity:0.28,roughness:0.32,transparent:true,opacity:0.72,side:THREE.DoubleSide}));
      wm.userData={baseOpacity:0.72,keepTransparent:true};
      wellObj=new THREE.Mesh(wg,wm);
    }else{
      wellObj.traverse(n=>{
        if(n.isMesh&&n.material){
          const mats=Array.isArray(n.material)?n.material:[n.material];
          mats.forEach(m=>{m.transparent=true;m.opacity=0.78;m.side=THREE.DoubleSide;m.userData={baseOpacity:0.78,keepTransparent:true};});
        }
      });
    }

    // 3D 立體向量箭頭建構器（高飽和發光圓柱桿 + 圓錐箭頭尖，避免 ACES 曝光沖白）
    const upAxis=new THREE.Vector3(0,1,0), tmpDir=new THREE.Vector3(), tmpQuat=new THREE.Quaternion();
    const shaftBaseGeo=track(new THREE.CylinderGeometry(0.036,0.036,1,10));
    const headBaseGeo=track(new THREE.ConeGeometry(0.095,0.24,12));
    function makeArrow3D(hex,emHex){
      const mat=track(new THREE.MeshStandardMaterial({color:hex,emissive:emHex||hex,emissiveIntensity:0.22,roughness:0.35,metalness:0.15}));
      const grp=new THREE.Group();
      const shaft=new THREE.Mesh(shaftBaseGeo,mat);
      const head=new THREE.Mesh(headBaseGeo,mat);
      grp.add(shaft,head);
      grp.userData.setVec=(ox,oy,oz,dx,dy,dz,len)=>{
        if(len<=0.02){grp.visible=false;return;}
        grp.visible=true;
        grp.position.set(ox,oy,oz);
        tmpDir.set(dx,dy,dz).normalize();
        tmpQuat.setFromUnitVectors(upAxis,tmpDir);
        grp.quaternion.copy(tmpQuat);
        const headL=Math.min(0.24,len*0.42), shaftL=Math.max(0.02,len-headL);
        shaft.scale.set(1,shaftL,1);shaft.position.set(0,shaftL*0.5,0);
        head.scale.set(1,headL/0.24,1);head.position.set(0,shaftL+headL*0.5,0);
      };
      return grp;
    }

    // 舞台主群組
    const worldGrp=new THREE.Group();
    scene.add(worldGrp);

    // 組裝態雙圓軌道環（外圈金色同步軌道 + 內圈青色可調軌道）
    const R_GEO_3D=4.35, R_MIN_3D=1.12, R_EARTH_3D=0.76;
    earthObj.scale.setScalar(R_EARTH_3D);
    worldGrp.add(earthObj);

    const makeOrbitRing=(radius,hex,dashed)=>{
      if(dashed){
        const pts=[];
        for(let i=0;i<=128;i++){const a=i/128*Math.PI*2;pts.push(new THREE.Vector3(Math.cos(a)*radius,0,Math.sin(a)*radius));}
        const lg=track(new THREE.BufferGeometry().setFromPoints(pts));
        const lm=track(new THREE.LineDashedMaterial({color:hex,dashSize:0.22,gapSize:0.14,transparent:true,opacity:0.85}));
        lm.userData={baseOpacity:0.85,keepTransparent:true};
        const ln=new THREE.Line(lg,lm);ln.computeLineDistances();
        return ln;
      }
      const tg=track(new THREE.TorusGeometry(radius,0.024,10,96));
      const tm=track(new THREE.MeshBasicMaterial({color:hex,transparent:true,opacity:0.88}));
      tm.userData={baseOpacity:0.88,keepTransparent:true};
      const mesh=new THREE.Mesh(tg,tm);mesh.rotation.x=Math.PI/2;
      return mesh;
    };
    const geoOrbitRing=makeOrbitRing(R_GEO_3D,0xffd97d,true);
    const curOrbitRing=makeOrbitRing(1.0,0x7ef3df,false);
    worldGrp.add(geoOrbitRing,curOrbitRing,issObj,geoObj);

    const v1Arrow=makeArrow3D(0x14b8a6,0x0d9488), a1Arrow=makeArrow3D(0xef4444,0xdc2626);
    const v2Arrow=makeArrow3D(0xf59e0b,0xd97706), a2Arrow=makeArrow3D(0xf97316,0xea580c);
    worldGrp.add(v1Arrow,a1Arrow,v2Arrow,a2Arrow);

    // ── 五層拆解專屬立體結構（ez > 0 時平滑展開淡入） ──
    const expRoot=new THREE.Group();
    worldGrp.add(expRoot);

    // 貫穿五層的中央萬有引力對齊光柱
    const spineMat=track(new THREE.MeshBasicMaterial({color:0x7ef3df,transparent:true,opacity:0.22}));
    spineMat.userData={baseOpacity:0.22,keepTransparent:true};
    const spineMesh=new THREE.Mesh(track(new THREE.CylinderGeometry(0.018,0.018,6.4,10)),spineMat);
    expRoot.add(spineMesh);

    // 第 1、2 層局部軌道弧段
    const makeArcTube=(rArc,hex)=>{
      const tg=track(new THREE.TorusGeometry(rArc,0.022,8,40,Math.PI*0.62));
      const tm=track(new THREE.MeshBasicMaterial({color:hex,transparent:true,opacity:0.75}));
      tm.userData={baseOpacity:0.75,keepTransparent:true};
      const m=new THREE.Mesh(tg,tm);m.rotation.set(Math.PI/2,0,Math.PI*0.19);
      return m;
    };
    const layer1Arc=makeArcTube(1.65,0xffd97d);
    const layer2Arc=makeArcTube(1.35,0x7ef3df);
    expRoot.add(layer1Arc,layer2Arc);

    // 第 3 層：克卜勒與向心力質量消去耦合環 + 3D 速率／加速度對照圓柱條
    const layer3Grp=new THREE.Group();
    const ring3Mat=track(new THREE.MeshStandardMaterial({color:0x6fe0a8,emissive:0x10b981,emissiveIntensity:0.25,roughness:0.32,transparent:true,opacity:0.85}));
    ring3Mat.userData={baseOpacity:0.85,keepTransparent:true};
    const ring3=new THREE.Mesh(track(new THREE.TorusGeometry(1.18,0.026,10,64)),ring3Mat);
    ring3.rotation.x=Math.PI/2;
    // 左側一大一小兩顆同軌測試質量球（表現 m 消去，任何質量皆同速率同加速度）
    const mBig=new THREE.Mesh(track(new THREE.SphereGeometry(0.16,18,14)),track(new THREE.MeshStandardMaterial({color:0x7ef3df,metalness:0.45,roughness:0.25})));
    const mSmall=new THREE.Mesh(track(new THREE.SphereGeometry(0.085,16,12)),track(new THREE.MeshStandardMaterial({color:0xffd97d,metalness:0.55,roughness:0.25})));
    mBig.position.set(-0.88,0.08,0.22);mSmall.position.set(-0.56,0.08,0.34);
    const cancelBar1=new THREE.Mesh(track(new THREE.BoxGeometry(0.42,0.035,0.035)),track(new THREE.MeshBasicMaterial({color:0xff8a80})));
    cancelBar1.position.set(-0.72,0.08,0.44);cancelBar1.rotation.z=0.58;
    // 右側四支 3D 橫向比例圓柱（v1, v2, a1, a2）
    const makeBar3D=(hex,yOff,zOff)=>{
      const bm=track(new THREE.MeshStandardMaterial({color:hex,emissive:hex,emissiveIntensity:0.3,roughness:0.3}));
      const b=new THREE.Mesh(track(new THREE.CylinderGeometry(0.042,0.042,1,12)),bm);
      b.rotation.z=-Math.PI/2;
      b.userData.setLen=len=>{b.scale.set(1,Math.max(0.08,len),1);b.position.set(-0.22+Math.max(0.08,len)*0.5,yOff,zOff);};
      return b;
    };
    const barV1=makeBar3D(0x7ef3df,0.13,0.18), barV2=makeBar3D(0xffd97d,0.04,0.18);
    const barA1=makeBar3D(0xff8a80,-0.06,0.18), barA2=makeBar3D(0xfb923c,-0.15,0.18);
    layer3Grp.add(ring3,mBig,mSmall,cancelBar1,barV1,barV2,barA1,barA2);
    expRoot.add(layer3Grp);

    // 第 4 層：左側 GravityWell 重力位能漏斗井 + 右側 3D 立體能量天平桿（含小 2 未知質量不定擺動！）
    const layer4Grp=new THREE.Group();
    const wellWrap=new THREE.Group();
    wellObj.scale.setScalar(0.56);
    wellWrap.position.set(-0.78,0.16,0.05);
    wellWrap.add(wellObj);
    // 漏斗井壁上的兩顆軌道能階發光珠（低軌青珠隨高度滑動，同步金珠位於井口外圈）
    const orbBead1=new THREE.Mesh(track(new THREE.SphereGeometry(0.075,16,12)),track(new THREE.MeshStandardMaterial({color:0x7ef3df,emissive:0x7ef3df,emissiveIntensity:0.65})));
    const orbBead2=new THREE.Mesh(track(new THREE.SphereGeometry(0.072,16,12)),track(new THREE.MeshStandardMaterial({color:0xffd97d,emissive:0xffd97d,emissiveIntensity:0.6})));
    const yWellAt=rNorm=>(-0.84*(0.24/rNorm)+0.84*(0.24/1.55))*0.56;
    orbBead2.position.set(1.38*0.56,yWellAt(1.38),0);
    wellWrap.add(orbBead1,orbBead2);

    // 右側 3D 能量天平（支點立柱 + 實心樑／未知虛線斷續樑 + 左右衛星砝碼）
    const scaleWrap=new THREE.Group();
    scaleWrap.position.set(0.62,-0.18,0.08);
    const pillarMat=track(new THREE.MeshStandardMaterial({color:0x94a3b8,metalness:0.7,roughness:0.32}));
    const baseDisc=new THREE.Mesh(track(new THREE.CylinderGeometry(0.24,0.28,0.05,20)),pillarMat);
    baseDisc.position.y=-0.22;
    const fulcrum=new THREE.Mesh(track(new THREE.ConeGeometry(0.09,0.34,16)),pillarMat);
    fulcrum.position.y=-0.03;
    const beamPivot=new THREE.Group();
    beamPivot.position.y=0.14;
    const solidBeamMat=track(new THREE.MeshStandardMaterial({color:0xe2e8f0,metalness:0.65,roughness:0.28}));
    const solidBeam=new THREE.Mesh(track(new THREE.CylinderGeometry(0.026,0.026,1.24,12)),solidBeamMat);
    solidBeam.rotation.z=Math.PI/2;
    // 未知質量時的紅色斷續虛線橫樑段
    const dashBeamGrp=new THREE.Group();
    const dashBeamMat=track(new THREE.MeshStandardMaterial({color:0xff8a80,emissive:0xff5252,emissiveIntensity:0.35,roughness:0.3}));
    for(let k=-2;k<=2;k++){
      const segM=new THREE.Mesh(track(new THREE.BoxGeometry(0.16,0.045,0.045)),dashBeamMat);
      segM.position.x=k*0.24;
      dashBeamGrp.add(segM);
    }
    const weight1=new THREE.Mesh(track(new THREE.BoxGeometry(0.22,0.18,0.22)),track(new THREE.MeshStandardMaterial({color:0x14b8a6,metalness:0.45,roughness:0.3})));
    weight1.position.set(-0.52,0.12,0);
    const weight2=new THREE.Mesh(track(new THREE.BoxGeometry(0.22,0.18,0.22)),track(new THREE.MeshStandardMaterial({color:0xf59e0b,metalness:0.55,roughness:0.28})));
    weight2.position.set(0.52,0.12,0);
    beamPivot.add(solidBeam,dashBeamGrp,weight1,weight2);
    // 支點上方不定狀態警示雙環（僅 s.different 時顯示）
    const uncertainRing=new THREE.Mesh(track(new THREE.TorusGeometry(0.13,0.022,8,24)),dashBeamMat);
    uncertainRing.position.set(0,0.36,0);
    scaleWrap.add(baseDisc,fulcrum,beamPivot,uncertainRing);
    layer4Grp.add(wellWrap,scaleWrap);
    expRoot.add(layer4Grp);

    // 第 5 層（底）：地球內部四層剖面半球引力源
    const layer5Grp=new THREE.Group();
    cutawayObj.scale.setScalar(1.06);
    cutawayObj.rotation.set(0.22,0.35,0);
    layer5Grp.add(cutawayObj);
    expRoot.add(layer5Grp);

    let simTime=0, zoomLerp=1;
    const baseCamDist=Math.hypot(0,4.2,11.2);

    function updateScene(u){
      const dt=u&&u.dt>0?Math.min(0.1,u.dt):0;
      const movingExp=exploder&&typeof exploder.step==='function'?exploder.step(dt):false;
      const ez=clamp(s.explodeK||0,0,1);
      const reduced=typeof window!=='undefined'&&window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if(!reduced)simTime+=dt;
      if(movingExp&&typeof onStepRender==='function')onStepRender();

      const cur=C.orbit(s.height,s.mass), geo=C.orbit(35800,s.mass);
      const sameR=Math.abs(cur.radius-geo.radius)<80000;
      const uNorm=clamp((cur.radius-6791e3)/(geo.radius-6791e3),0,1);
      const rCur3D=R_MIN_3D+(R_GEO_3D-R_MIN_3D)*uNorm;

      // 推進軌道角（組裝態動態繞轉）
      if(!reduced&&ez<0.995&&dt>0){
        const rate=0.62*Math.pow(6791e3/cur.radius,1.5);
        s.orbAngle=(s.orbAngle||0)+dt*Math.max(0.10,rate);
      }
      const aCur=-0.75-(s.orbAngle||0);
      const aGeo=0.95-(s.orbAngle||0)*(cur.period/geo.period);

      // 「放大近地軌道」在組裝態平滑放大整個舞台中心，拆解時自動歸回 1.0 全景比例
      const targetZoom=(s.zoom>1&&ez<0.5)?2.25:1.0;
      zoomLerp=reduced?targetZoom:(zoomLerp+(targetZoom-zoomLerp)*Math.min(1,dt*7+0.12));
      const worldScale=1+(zoomLerp-1)*(1-ez);
      worldGrp.scale.setScalar(worldScale);

      // 組裝態軌道環與完整地球淡出控制
      curOrbitRing.scale.set(rCur3D,rCur3D,1);
      const asmAlpha=clamp(1-ez*1.45,0,1);
      setGroupOpacity(geoOrbitRing,asmAlpha);
      setGroupOpacity(curOrbitRing,asmAlpha);
      earthObj.position.set(0,-2.62*ez,0);
      earthObj.rotation.y=0.45+simTime*0.14;
      setGroupOpacity(earthObj,clamp(1-ez*1.35,0,1));

      // 五層鉛直爆炸高度座標（嚴格落在 fov=36° 視野 [-3.5, +3.5] 安全區內）
      const y1=2.62*ez, y2=1.32*ez, y3=0.04*ez, y4=-1.28*ez, y5=-2.62*ez;

      // 1. GeoSat 位置與姿態：組裝軌道 <-> 第 1 層高軌展示位
      const gx0=R_GEO_3D*Math.cos(aGeo), gz0=R_GEO_3D*Math.sin(aGeo);
      const gx1=-0.52, gz1=0.20;
      const gx=gx0+(gx1-gx0)*ez, gy=y1, gz=gz0+(gz1-gz0)*ez;
      geoObj.position.set(gx,gy,gz);
      const geoScale=0.56+0.22*ez;
      geoObj.scale.setScalar(geoScale);
      // 組裝態局部 -X 天線精準對準地心 (0,0,0)：rotation.y = -aGeo；拆解態轉為斜朝前下方展示碟盤
      geoObj.rotation.set(0.18*ez,(-aGeo)*(1-ez)+(-0.65)*ez,-0.22*ez);

      // GeoSat 3D 速度與向心加速度向量
      const v2OrbitTx=Math.sin(aGeo), v2OrbitTz=-Math.cos(aGeo);
      const v2Dx=v2OrbitTx*(1-ez)+1.0*ez, v2Dz=v2OrbitTz*(1-ez);
      const a2Dx=(-Math.cos(aGeo))*(1-ez), a2Dy=-1.0*ez, a2Dz=(-Math.sin(aGeo))*(1-ez);
      v2Arrow.userData.setVec(gx,gy+0.04*ez,gz,v2Dx,0,v2Dz,0.60+0.10*ez);
      a2Arrow.userData.setVec(gx,gy-0.06*ez,gz,a2Dx,a2Dy,a2Dz,0.32+0.08*ez);

      // 2. ISS 位置與姿態：組裝近地軌道 <-> 第 2 層低軌展示位
      const ix0=rCur3D*Math.cos(aCur), iz0=rCur3D*Math.sin(aCur);
      const ix1=-0.52, iz1=0.20;
      const ix=ix0+(ix1-ix0)*ez, iy=y2, iz=iz0+(iz1-iz0)*ez;
      issObj.position.set(ix,iy,iz);
      const issScale=0.45+0.30*ez;
      issObj.scale.setScalar(issScale);
      issObj.rotation.set(0.24*ez,(-aCur+Math.PI*0.5)*(1-ez)+0.32*ez,0.10*ez);

      const v1Len=clamp(0.60*(cur.speed/geo.speed),0.56,1.48);
      const a1Len=clamp(0.34+0.32*Math.log10(Math.max(1,cur.acceleration/geo.acceleration)),0.34,0.86);
      const v1Dx=Math.sin(aCur)*(1-ez)+1.0*ez, v1Dz=(-Math.cos(aCur))*(1-ez);
      const a1Dx=(-Math.cos(aCur))*(1-ez), a1Dy=-1.0*ez, a1Dz=(-Math.sin(aCur))*(1-ez);
      v1Arrow.userData.setVec(ix,iy+0.05*ez,iz,v1Dx,0,v1Dz,v1Len);
      a1Arrow.userData.setVec(ix,iy-0.06*ez,iz,a1Dx,a1Dy,a1Dz,a1Len);

      // 3. 五層拆解結構透明度與動態幾何更新
      const expAlpha=clamp((ez-0.08)/0.82,0,1);
      expRoot.visible=expAlpha>0.015;
      if(expRoot.visible){
        setGroupOpacity(expRoot,expAlpha);
        spineMesh.scale.set(1,0.82,1);
        layer1Arc.position.set(-0.50,y1,-0.92);
        layer2Arc.position.set(-0.50,y2,-0.72);
        layer3Grp.position.set(0,y3,0);
        layer4Grp.position.set(0,y4,0);
        layer5Grp.position.set(-0.12,y5,0);

        // 第 3 層比例尺條更新（與衛星質量滑桿完全無關！）
        barV1.userData.setLen(1.28*clamp(cur.speed/7900,0.18,1));
        barV2.userData.setLen(1.28*clamp(geo.speed/7900,0.18,1));
        barA1.userData.setLen(1.28*clamp(Math.sqrt(cur.acceleration/9.0),0.14,1));
        barA2.userData.setLen(1.28*clamp(Math.sqrt(geo.acceleration/9.0),0.14,1));

        // 第 4 層位能井能階球與 3D 立體天平更新（修妥小 2：未知質量時天平持續輕微上下不定擺動＋斷續紅樑！）
        const rWell1=0.30+(1.38-0.30)*uNorm;
        orbBead1.position.set(-rWell1*0.56,yWellAt(rWell1),0.12);
        solidBeam.visible=!s.different;
        dashBeamGrp.visible=!!s.different;
        uncertainRing.visible=!!s.different;
        if(s.different){
          const wob=reduced?-0.22:(Math.sin((simTime||0.65)*2.6)*0.24);
          beamPivot.rotation.z=wob;
          weight2.scale.set(1.22,1.28,1.22);
          uncertainRing.rotation.y=simTime*1.8;
        }else{
          // 等質量時：左端低軌衛星 (weight1) 位能更負（U1 < U2, E1 < E2），明確向左下沉 (+0.26 rad)
          beamPivot.rotation.z=sameR?0:0.26;
          weight2.scale.set(1,1,1);
        }
      }

      // 若處於拆解過渡、動態繞轉或「兩顆質量不同」天平不定擺動狀態，請求下一幀重繪
      if(movingExp||(!reduced&&(ez<0.995||(s.different&&ez>0.02)))){
        if(typeof ctx.requestRender==='function')ctx.requestRender();
      }
      return baseCamDist;
    }

    function getCallouts(u){
      const ez=clamp(s.explodeK||0,0,1);
      const cur=C.orbit(s.height,s.mass), geo=C.orbit(35800,s.mass);
      const sameR=Math.abs(cur.radius-geo.radius)<80000;
      const hStr=Math.round(s.height).toLocaleString('en-US'), r1Str=Math.round(cur.radius/1000).toLocaleString('en-US');
      const t1Str=cur.period<7200?Math.round(cur.period/60)+'\\text{ min}':(cur.period/3600).toFixed(1)+'\\text{ h}';

      // 組裝態（ez <= 0.04）：右側呈現 2 張即時追蹤繞轉衛星的精簡 KaTeX 對照卡
      if(ez<=0.04){
        const uNorm=clamp((cur.radius-6791e3)/(geo.radius-6791e3),0,1);
        const rCur3D=R_MIN_3D+(R_GEO_3D-R_MIN_3D)*uNorm;
        const aCur=-0.75-(s.orbAngle||0), aGeo=0.95-(s.orbAngle||0)*(cur.period/geo.period);
        const ws=worldGrp.scale.x||1;
        const pIss=[rCur3D*Math.cos(aCur)*ws,0.12,rCur3D*Math.sin(aCur)*ws];
        const pGeo=[R_GEO_3D*Math.cos(aGeo)*ws,-0.08,R_GEO_3D*Math.sin(aGeo)*ws];
        const n1=s.height===420?T('ISS 低軌 h=420 km','ISS orbit h=420 km'):T('可調衛星 h='+hStr+' km','Var. sat. h='+hStr+' km');
        return [
          {
            id:'q19-asm-1',pos:pIss,color:teal,highlight:true,
            title:n1+' · r_{1}='+r1Str+' km',
            formula:'v_1='+(cur.speed/1000).toFixed(2)+'\\text{ km/s},\\; a_1='+cur.acceleration.toFixed(2)+'\\text{ m/s}^2'
          },
          {
            id:'q19-asm-2',pos:pGeo,color:gold,
            title:T('同步衛星 h=35,800 km (T_{2}=24 h)','Sync sat. h=35,800 km (T_{2}=24 h)'),
            formula:sameR
              ?'r_1=r_2 \\Rightarrow v_1=v_2,\\; a_1=a_2'
              :'v_2='+(geo.speed/1000).toFixed(2)+'\\text{ km/s},\\; a_2='+geo.acceleration.toFixed(2)+'\\text{ m/s}^2'
          }
        ];
      }

      const y1=2.62*ez, y2=1.32*ez, y3=0.04*ez, y4=-1.28*ez, y5=-2.62*ez;
      const v1End=-0.52+clamp(0.60*(cur.speed/geo.speed),0.56,1.48);

      // 控制每張卡片 title 與 formula+sub 在寬版 246px 內皆為精準單行（零換行裁切），且下標一律包 {} 避免誤吞標點
      const c1Title=T('同步高軌 r_{2}=42,171 km','Sync orbit r_{2}=42,171 km');
      const c1Formula='T_2=24\\text{h},\\; v_2='+(geo.speed/1000).toFixed(2)+'\\text{km/s},\\; a_2='+geo.acceleration.toFixed(2)+'\\text{m/s}^2';

      const c2Name=s.height===420?T('ISS 低軌','ISS orbit'):T('可調軌道','Var. orbit');
      const c2Title=c2Name+' h='+hStr+' km (r_{1}='+r1Str+' km)';
      const c2Formula='T_1='+t1Str+',\\; v_1='+(cur.speed/1000).toFixed(2)+'\\text{km/s},\\; a_1='+cur.acceleration.toFixed(2)+'\\text{m/s}^2';

      // 小 1：中英文對稱一致呈現 m 消去、v = √(GM/r)、a = GM/r^2 與 v1>v2 (D✓)、a1>a2 (E✓) 及比例示意
      const c3Title=sameR
        ?T('m 消去：同軌 v_{1}=v_{2}、a_{1}=a_{2}','m cancels: same r, v_{1}=v_{2}, a_{1}=a_{2}')
        :T('m 消去：v_{1}>v_{2}(D✓)、a_{1}>a_{2}(E✓)','m cancels: v_{1}>v_{2}(D✓), a_{1}>a_{2}(E✓)');
      const c3Formula='v=\\sqrt{GM/r},\\; a=GM/r^2';
      const c3Sub=T('柱長示意','illustrative');

      // 小 2：等質量低軌負得更多 vs 質量未知天平不定擺動
      const c4Title=s.different
        ?T('m_{1}≠m_{2} 天平不定：B、C 無法比','Unknown m_{1}≠m_{2}: cannot rank B, C')
        :(sameR
          ?T('等質量同半徑：U_{1}=U_{2}、E_{1}=E_{2}','Equal m, same r: U_{1}=U_{2}, E_{1}=E_{2}')
          :T('等質量低軌負更多：U_{1}<U_{2}、E_{1}<E_{2}','Equal m: U_{1}<U_{2}, E_{1}<E_{2} (B,C✕)'));
      const c4Formula=s.different
        ?'U=-GMm/r,\\; E=-GMm/(2r) \\propto m'
        :'2K=-U \\Rightarrow E=-K=U/2 < 0';

      const c5Title=T('地心引力源 (M_{E}, R_{E}=6,371 km)','Gravity source (M_{E}, R_{E}=6,371 km)');
      const c5Formula='GM_E m/r^2 = ma';
      const c5Sub=T('同一 GM_{E} 定軌道','shared GM_{E}');

      return [
        {id:'q19-c1',pos:[0.18,y1,0.2],color:gold,title:c1Title,formula:c1Formula,onlyExploded:true},
        {id:'q19-c2',pos:[Math.min(1.12,v1End),y2,0.2],color:teal,title:c2Title,formula:c2Formula,onlyExploded:true},
        {id:'q19-c3',pos:[1.15,y3,0.1],color:sameR?gold:'#6fe0a8',highlight:true,title:c3Title,formula:c3Formula,sub:c3Sub,onlyExploded:true},
        {id:'q19-c4',pos:[1.18,y4,0.1],color:s.different?'#ff8a80':'#7fb6ff',highlight:true,title:c4Title,formula:c4Formula,onlyExploded:true},
        {id:'q19-c5',pos:[0.86,y5+0.05,0.1],color:faint,title:c5Title,formula:c5Formula,sub:c5Sub,onlyExploded:true}
      ];
    }

    updateScene({dt:0,explodeK:s.explodeK||0});
    return {
      update:updateScene,
      getCallouts:getCallouts,
      dispose(){
        disposables.forEach(d=>{if(d&&typeof d.dispose==='function')try{d.dispose();}catch(e){}});
        disposables.length=0;
      }
    };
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
      s.hands=true;s.exploded=false;s.explodeK=0;s.orbAngle=0;s.wobbleT=0.62;
      const reduced=()=>window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const hasKit=()=>typeof window!=='undefined'&&window.ExamExplodeKit;
      let stage3DCtl=null;
      const is3DActive=()=>!!(stage3DCtl&&typeof stage3DCtl.isWebGL==='function'&&stage3DCtl.isWebGL());
      const notifyStage=()=>{
        if(stage3DCtl&&typeof stage3DCtl.requestRender==='function')stage3DCtl.requestRender();
        if(stage3DCtl&&typeof stage3DCtl.syncCallouts==='function')stage3DCtl.syncCallouts();
      };

      // 以 ExamExplodeKit.bindExploder 統一管理 #q19-explode 雙態緩動（3D 與 ?webgl=0 2D 退路無縫共用！）
      const exploder=(hasKit()&&typeof window.ExamExplodeKit.bindExploder==='function')
        ?window.ExamExplodeKit.bindExploder({
          s:s,
          root:root,
          id:'q19-explode',
          T:T,
          labels:{
            off:['拆解 3D 軌道與力學','Explode 3D orbit','拆解 3D 轨道与力学'],
            on:['組回 3D 軌道全景','Reassemble 3D orbit','组回 3D 轨道全景']
          },
          btn:btn,
          onToggle:()=>{if(!is3DActive())startQ19Loop();notifyStage();},
          render:()=>{render();notifyStage();}
        })
        :null;
      const expBtn=exploder&&exploder.button?exploder.button:btn(T('拆解軌道與力學機制','Explode orbital mechanics'),b=>{
        s.exploded=!s.exploded;s.explodeK=s.exploded?1:0;
        b.setAttribute('aria-pressed',String(s.exploded));
      });
      expBtn.id='q19-explode';

      let q19Frame=0, q19Prev;
      function startQ19Loop(){
        if(is3DActive()||q19Frame)return;
        q19Prev=undefined;
        q19Frame=requestAnimationFrame(tickQ19);
      }
      function stopQ19Loop(){
        if(q19Frame){cancelAnimationFrame(q19Frame);q19Frame=0;}
        q19Prev=undefined;
      }
      function tickQ19(now){
        q19Frame=0;
        if(is3DActive())return;
        const details=root.closest('details');
        if(!details||!details.open||document.hidden){q19Prev=undefined;return;}
        const dt=q19Prev===undefined?0:Math.min(.1,(now-q19Prev)/1000);q19Prev=now;
        const movingExp=exploder?exploder.step(dt):false;
        if(!reduced()){
          if(s.explodeK<.999){
            const rate=.55*Math.pow(6791e3/C.orbit(s.height).radius,1.5);
            s.orbAngle=(s.orbAngle||0)+dt*Math.max(.08,rate);
          }
          if(s.different&&s.explodeK>.01){
            s.wobbleT=(s.wobbleT||0)+dt;
          }
        }
        render();
        const needKeep=!reduced()&&(s.explodeK<.999||(s.different&&s.explodeK>.01));
        if(movingExp||needKeep)q19Frame=requestAnimationFrame(tickQ19);
      }

      const altCtl=range(T('高度 (km)','Altitude (km)'),420,35800,420,v=>{s.height=v;if(Math.abs(C.orbit(v).period/86400-1)<=.01)complete();notifyStage();});
      const massCtl=range(T('衛星質量 (kg)','Satellite mass (kg)'),1,100,1,v=>{s.mass=v;notifyStage();});
      const diffBtn=toggle('兩顆質量不同','Different masses',v=>{s.different=v;if(!is3DActive()&&v)startQ19Loop();notifyStage();});
      const zoomBtn=toggle('放大近地軌道','Zoom near Earth',v=>{s.zoom=v?3:1;notifyStage();});
      const energy=document.createElement('p'),note=document.createElement('small');
      note.textContent=T('題幹週期取 90 分鐘。模擬以地球平均半徑 6371 km 與指定高度計算圓軌道。','The question rounds the period to 90 minutes. The model uses a mean Earth radius of 6371 km and the selected altitude.');
      readings.append(energy,note);
      additions=(o,geo)=>{
        energy.classList.toggle('uncertain',s.different);
        const sameR=Math.abs(o.radius-geo.radius)<80000;
        const baseHTML=s.different
          ?T('U、E：兩顆衛星質量未知（m<sub>1</sub> ≠ m<sub>2</sub>），U = −GMm/r 與 E = −GMm/(2r) 皆與 m 成正比，無法定出大小。','U and E: with unknown satellite masses (m<sub>1</sub> ≠ m<sub>2</sub>), both U = −GMm/r and E = −GMm/(2r) scale with m and cannot be ranked.')
          :T('兩顆等質量','Equal masses')+' · U = '+(o.potential/1e6).toFixed(2)+' MJ · E = '+(o.energy/1e6).toFixed(2)+' MJ　'+T('同步軌道','Synchronous')+' U = '+(geo.potential/1e6).toFixed(2)+' MJ · E = '+(geo.energy/1e6).toFixed(2)+' MJ';
        let expHTML='';
        if(s.exploded){
          if(s.different){
            expHTML=sameR
              ?T('分層拆解：目前已調至同步軌道高度（r<sub>1</sub> ≈ r<sub>2</sub>），T、v、a 與同步衛星相同；但兩顆衛星質量未知，重力位能 U 與總力學能 E 仍隨各自的 m 而異，無法比較。','Exploded view: at synchronous altitude (r<sub>1</sub> ≈ r<sub>2</sub>), T, v and a match the synchronous satellite; however, with unknown masses, U and E still scale with each satellite’s mass m and cannot be ranked.')
              :T('分層拆解：萬有引力提供向心力時兩邊衛星質量 m 消去，故 T<sub>1</sub> &lt; T<sub>2</sub> 必得 r<sub>1</sub> &lt; r<sub>2</sub>、v<sub>1</sub> &gt; v<sub>2</sub>（D 對）、a<sub>1</sub> &gt; a<sub>2</sub>（E 對）；但 U = −GMm/r 與 E = −GMm/(2r) 皆乘上未知質量 m，B、C 無法比較。','Exploded view: satellite mass m cancels in circular orbital motion, so T<sub>1</sub> &lt; T<sub>2</sub> guarantees r<sub>1</sub> &lt; r<sub>2</sub>, v<sub>1</sub> &gt; v<sub>2</sub> (choice D) and a<sub>1</sub> &gt; a<sub>2</sub> (choice E); however, U = −GMm/r and E = −GMm/(2r) depend on the unknown mass m, so B and C cannot be ranked.');
          }else{
            expHTML=sameR
              ?T('分層拆解：等質量（m<sub>1</sub> = m<sub>2</sub>）且調至同步軌道高度（r<sub>1</sub> ≈ r<sub>2</sub>）時，兩顆衛星的 T、v、a、U 與 E 皆相同；將高度調低即可觀察 r<sub>1</sub> &lt; r<sub>2</sub> 時 v<sub>1</sub> &gt; v<sub>2</sub>、a<sub>1</sub> &gt; a<sub>2</sub> 與負位能更深的變化。','Exploded view: with equal masses (m<sub>1</sub> = m<sub>2</sub>) at synchronous altitude (r<sub>1</sub> ≈ r<sub>2</sub>), T, v, a, U and E all match; lower the altitude to observe v<sub>1</sub> &gt; v<sub>2</sub>, a<sub>1</sub> &gt; a<sub>2</sub> and deeper negative potential energy.')
              :T('分層拆解：等質量（m<sub>1</sub> = m<sub>2</sub>）下，由 T<sub>1</sub> &lt; T<sub>2</sub> 得 r<sub>1</sub> &lt; r<sub>2</sub>、v<sub>1</sub> &gt; v<sub>2</sub>（D 對）、a<sub>1</sub> &gt; a<sub>2</sub>（E 對）；且由 2K = −U 得 E = −K = U/2 &lt; 0，軌道越低負得越多，故 U<sub>1</sub> &lt; U<sub>2</sub>、E<sub>1</sub> &lt; E<sub>2</sub>（B、C 皆錯）。','Exploded view: with equal masses (m<sub>1</sub> = m<sub>2</sub>), T<sub>1</sub> &lt; T<sub>2</sub> gives r<sub>1</sub> &lt; r<sub>2</sub>, v<sub>1</sub> &gt; v<sub>2</sub> (choice D) and a<sub>1</sub> &gt; a<sub>2</sub> (choice E); since 2K = −U gives E = −K = U/2 &lt; 0, the lower orbit is more negative, so U<sub>1</sub> &lt; U<sub>2</sub> and E<sub>1</sub> &lt; E<sub>2</sub> (B and C are false).');
          }
        }
        energy.innerHTML=baseHTML+(expHTML?'<br>'+expHTML:'');
      };

      // 優先升級掛載真 3D 旋轉拆解舞台（當 ?webgl=0 或 WebGL 不可用時自動保留上方 2D 退路）
      if(hasKit()&&typeof window.ExamExplodeKit.mount3DStage==='function'){
        stage3DCtl=window.ExamExplodeKit.mount3DStage({
          root:root,
          canvas2D:canvas,
          controls:controls,
          state:s,
          T:T,
          id:'q19-3d',
          glbUrl:'assets/models/exam/114-q19.glb',
          camera:{pos:[0,4.2,11.2],target:[0,0,0],fov:36,minDistance:3.2,maxDistance:22},
          explodeBtn:exploder||expBtn,
          onFallbackRender:()=>{startQ19Loop();render();},
          buildScene:ctx=>{
            stopQ19Loop();
            return buildQ19Scene3D(ctx,s,exploder,()=>render());
          }
        });
      }

      const setRangeLabel=(ctl,txt)=>{
        const sp=ctl.input.parentElement&&ctl.input.parentElement.querySelector('span');
        if(sp)sp.textContent=txt;
        ctl.input.setAttribute('aria-label',txt);
      };
      const syncLang=()=>{
        canvas.setAttribute('aria-label',T(...ExamPaper.question.hands));
        setRangeLabel(altCtl,T('高度 (km)','Altitude (km)'));
        setRangeLabel(massCtl,T('衛星質量 (kg)','Satellite mass (kg)'));
        diffBtn.textContent=T('兩顆質量不同','Different masses');
        zoomBtn.textContent=T('放大近地軌道','Zoom near Earth');
        note.textContent=T('題幹週期取 90 分鐘。模擬以地球平均半徑 6371 km 與指定高度計算圓軌道。','The question rounds the period to 90 minutes. The model uses a mean Earth radius of 6371 km and the selected altitude.');
        notifyStage();
        render();
      };
      addEventListener('lab:langchange',syncLang);
      addEventListener('lab:themechange',()=>{notifyStage();render();});
      const detailsEl=root.closest('details');
      if(detailsEl)detailsEl.addEventListener('toggle',()=>{if(detailsEl.open){if(!is3DActive())startQ19Loop();notifyStage();}else stopQ19Loop();});
      document.addEventListener('visibilitychange',()=>{if(document.hidden)stopQ19Loop();else{if(!is3DActive())startQ19Loop();notifyStage();}});
      addEventListener('pagehide',stopQ19Loop);
      startQ19Loop();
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
