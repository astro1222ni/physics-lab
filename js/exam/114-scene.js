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
    // 右半：兩顆衛星質量砝碼與能量天平（等質量時左端低軌負得更多下沉；質量未知時虛線橫桿＋明確傾斜不定態，靜止 0 fps）
    const tx=138;
    const tilt=s.different?5.0:(sameR?0:-4.8);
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
        :T('4. 等質量：2K = −U ⇒ E = U/2 < 0（B、C✕）','4. Equal m: 2K = −U ⇒ E = U/2 < 0 (B,C✕)'));
    const row4L2=s.different
      ?T('U = −GMm/r 與 E = −GMm/(2r) 皆乘上 m','Both U = −GMm/r & E = −GMm/(2r) scale with m')
      :(sameR
        ?T('同質量同半徑 ⇒ U_1 = U_2、E_1 = E_2','Same m & r ⇒ U_1 = U_2, E_1 = E_2')
        :T('下沉＝能量較低 ⇒ U_1 < U_2、E_1 < E_2','Lower side = lower E ⇒ U_1 < U_2, E_1 < E_2'));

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
  // ── 114-Q19 真 3D 旋轉拆解舞台（Blender 5.3 烘焙 114-q19.glb + Three.js r160 + KaTeX 銳利浮標 + 靜止 0 fps） ──
  function buildQ19Scene3D(ctx,s){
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

    const baseCamDist=Math.hypot(0,4.2,11.2);

    function updateScene(u){
      const ez=clamp(u&&typeof u.ez==='number'?u.ez:(s.explodeK||0),0,1);
      const cur=C.orbit(s.height,s.mass), geo=C.orbit(35800,s.mass);
      const sameR=Math.abs(cur.radius-geo.radius)<80000;
      const uNorm=clamp((cur.radius-6791e3)/(geo.radius-6791e3),0,1);
      const rCur3D=R_MIN_3D+(R_GEO_3D-R_MIN_3D)*uNorm;

      // 定格於清晰對照相位（按需渲染，靜置時 0 fps 零耗電）
      const aCur=-0.75-(s.orbAngle||0);
      const aGeo=0.95-(s.orbAngle||0)*(cur.period/geo.period);

      // 「放大近地軌道」在組裝態放大舞台中心，拆解時平滑歸回 1.0 全景比例
      const targetZoom=s.zoom>1?2.25:1.0;
      const worldScale=1+(targetZoom-1)*(1-ez);
      worldGrp.scale.setScalar(worldScale);

      // 組裝態軌道環與完整地球淡出控制
      curOrbitRing.scale.set(rCur3D,rCur3D,1);
      const asmAlpha=clamp(1-ez*1.45,0,1);
      setGroupOpacity(geoOrbitRing,asmAlpha);
      setGroupOpacity(curOrbitRing,asmAlpha);
      earthObj.position.set(0,-2.62*ez,0);
      earthObj.rotation.y=0.45;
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

        // 第 4 層位能井能階球與 3D 立體天平更新（未知質量時為明確傾斜之珊瑚紅斷續虛線橫樑＋警示環，靜止 0 fps）
        const rWell1=0.30+(1.38-0.30)*uNorm;
        orbBead1.position.set(-rWell1*0.56,yWellAt(rWell1),0.12);
        solidBeam.visible=!s.different;
        dashBeamGrp.visible=!!s.different;
        uncertainRing.visible=!!s.different;
        if(s.different){
          beamPivot.rotation.z=-0.22;
          weight2.scale.set(1.22,1.28,1.22);
          uncertainRing.rotation.y=0.45;
        }else{
          // 等質量時：左端低軌衛星 (weight1) 位能更負（U1 < U2, E1 < E2，能量較低），明確向左下沉 (+0.26 rad)
          beamPivot.rotation.z=sameR?0:0.26;
          weight2.scale.set(1,1,1);
        }
      }
      return baseCamDist;
    }

    function getCallouts(u){
      const ez=clamp(u&&typeof u.ez==='number'?u.ez:(s.explodeK||0),0,1);
      const cur=C.orbit(s.height,s.mass), geo=C.orbit(35800,s.mass);
      const sameR=Math.abs(cur.radius-geo.radius)<80000;
      const hStr=Math.round(s.height).toLocaleString('en-US'), r1Str=Math.round(cur.radius/1000).toLocaleString('en-US');
      const t1Str=cur.period<7200?Math.round(cur.period/60)+'\\text{ min}':(cur.period/3600).toFixed(1)+'\\text{ h}';

      // 組裝態（ez <= 0.04）：右側呈現 2 張精簡 KaTeX 對照卡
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

      // 中 2 對齊 + 順手項天平方向短說明（下沉＝能量較低）
      const c4Title=s.different
        ?T('m_{1}≠m_{2} 天平不定：B、C 無法比','Unknown m_{1}≠m_{2}: cannot rank B, C')
        :(sameR
          ?T('等質量同半徑：U_{1}=U_{2}、E_{1}=E_{2}','Equal m, same r: U_{1}=U_{2}, E_{1}=E_{2}')
          :T('等質量：U_{1}<U_{2}、E_{1}<E_{2}（B、C✕）','Equal m: U_{1}<U_{2}, E_{1}<E_{2} (B,C✕)'));
      const c4Formula=s.different
        ?'U=-GMm/r,\\; E=-GMm/(2r) \\propto m'
        :'E=-K=U/2<0';
      const c4Sub=s.different
        ?''
        :(sameR?'':T('下沉＝能量較低','lower side = lower E'));

      const c5Title=T('地心引力源 (M_{E}, R_{E}=6,371 km)','Gravity source (M_{E}, R_{E}=6,371 km)');
      const c5Formula='GM_E m/r^2 = ma';
      const c5Sub=T('同一 GM_{E} 定軌道','shared GM_{E}');

      return [
        {id:'q19-c1',pos:[0.18,y1,0.2],color:gold,title:c1Title,formula:c1Formula,onlyExploded:true},
        {id:'q19-c2',pos:[Math.min(1.12,v1End),y2,0.2],color:teal,title:c2Title,formula:c2Formula,onlyExploded:true},
        {id:'q19-c3',pos:[1.15,y3,0.1],color:sameR?gold:'#6fe0a8',highlight:true,title:c3Title,formula:c3Formula,sub:c3Sub,onlyExploded:true},
        {id:'q19-c4',pos:[1.18,y4,0.1],color:s.different?'#ff8a80':'#7fb6ff',highlight:true,title:c4Title,formula:c4Formula,sub:c4Sub,onlyExploded:true},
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
  // ── 114-Q23 動手驗證區專屬升級：?webgl=0 2D 分層拆解退路 ＋ Blender GLB 真 3D 旋轉拆解舞台（絕不影響詳解錄影與題面圖） ──
  function dopplerHandsExploded2D(g,s,ez){
    stars(g);
    const f=C.flight(s.t,s.real), maxB=s.real?0.0001:0.32, ramp=maxB>0?f.beta/maxB:0;
    const lerp=(a,b)=>a+(b-a)*ez;
    const y1=lerp(56,27), y2=lerp(92,75), y3=125, y4=lerp(158,174), y5=lerp(198,222);
    const hasKit=typeof window!=='undefined'&&window.ExamExplodeKit;
    if(hasKit&&typeof window.ExamExplodeKit.drawAxisGuide==='function'){
      window.ExamExplodeKit.drawAxisGuide(g,96,y1+12,y5-12,ez,teal);
    }

    // 第 1 層：都卜勒方向判準（地球接收站 ↔ 拉寬波前 ↔ 遠離探測船）
    g.save();
    earth(g,26,y1,12);
    const pX=132+f.distance*34;
    const stepW=16/Math.max(0.7,s.real?0.82:f.ratio);
    for(let xw=46;xw<pX-14;xw+=stepW){
      g.beginPath();g.moveTo(xw+3,y1-10);g.quadraticCurveTo(xw-4,y1,xw+3,y1+10);
      g.strokeStyle='#7ef3df';g.lineWidth=1.4;g.stroke();
    }
    g.save();g.translate(pX,y1);g.scale(0.72,0.72);g.translate(-pX,-y1);spacecraft(g,pX,y1);g.restore();
    arrow(g,pX+11,y1,pX+28,y1,gold,2,5.5);
    g.restore();

    // 第 2、3、4 層：加速、等速、減速三段局部曲線與速度方向示意
    const drawStageMini=(yc,idx,col,v1,v2,crossF0)=>{
      g.save();g.globalAlpha=ez;
      box(g,12,yc-15,176,30,6,'#071a27ee',col,idx===1?1.45:1.1);
      arrow(g,22,yc-3,22+v1,yc-3,gold,1.9,5);
      arrow(g,22,yc+7,22+v2,yc+7,gold,1.9,5);
      fitSci(g,'+v',72,yc+5,24,gold,9.5,'left',700);
      const gx0=96, gx1=180, gyTop=yc-9, gyBot=yc+9;
      line(g,gx0,gyTop,gx1,gyTop,gold,1.1,[3,2]);
      fitSci(g,'f_{0}',gx0-13,gyTop+3,14,gold,8.5,'left',600);
      g.beginPath();
      if(idx===0){g.moveTo(gx0,gyTop);g.lineTo(gx1,gyBot);}
      else if(idx===1){g.moveTo(gx0,gyBot);g.lineTo(gx1,gyBot);}
      else{g.moveTo(gx0,gyBot);g.lineTo(gx1,gyTop+1.5);}
      g.strokeStyle=col;g.lineWidth=2.2;g.stroke();
      if(crossF0){mark(g,(gx0+gx1)/2,gyTop,false,5.5);}
      g.restore();
    };
    drawStageMini(y2,0,teal,14,38,false);
    drawStageMini(y3,1,'#6fe0a8',34,34,true);
    drawStageMini(y4,2,'#7fb6ff',36,16,false);

    // 第 5 層：紅移光譜尺與 f-t 總覽縮圖
    g.save();g.globalAlpha=ez;
    box(g,12,y5-15,176,30,6,'#081826ee',gold,1.15);
    const sp=g.createLinearGradient(20,0,106,0);
    ['#6366f1','#38bdf8','#34d399','#facc15','#fb923c','#ef4444'].forEach((c,i)=>sp.addColorStop(i/5,c));
    g.fillStyle=sp;g.fillRect(20,y5-5,86,10);
    const xF0=48, xObs=48+12+26*(s.real?ramp:Math.max(0.25,ramp));
    line(g,xF0,y5-9,xF0,y5+9,white,1.8);
    line(g,xObs,y5-9,xObs,y5+9,'#ff8a80',2.2);
    arrow(g,xF0+2,y5,xObs-2,y5,gold,1.5,4.5);
    // 右側微縮三段凹槽全曲線
    line(g,116,y5-8,180,y5-8,gold,1,[2,2]);
    g.beginPath();g.moveTo(116,y5-8);g.lineTo(137,y5+8);g.lineTo(159,y5+8);g.lineTo(180,y5-8);
    g.strokeStyle=teal;g.lineWidth=1.9;g.stroke();
    dot(g,116+(s.t/3)*64,y5-8+(1-(s.real?(1-ramp*0.85):(f.ratio-0.717)/0.283))*16,3.2,gold);
    g.restore();

    const rows=[
      {
        y:y1,x0:pX+28,color:gold,highlight:true,
        text:T('1. 都卜勒判準：看靠近或遠離','1. Doppler rule: approach vs recede'),
        shortText:T('1. 遠離地球 ⇒ 波距拉長 f<f_{0}','1. Receding ⇒ f < f_{0}'),
        sub:T('v_{away} > 0 ⇒ 波峰間隔變寬 ⇒ f < f_{0}','v_{away} > 0 ⇒ wider crests ⇒ f < f_{0}')
      },
      {
        y:y2,x0:188,color:teal,
        text:T('2. 加速過程：遠離變快（A✓、B✕）','2. Accelerating: faster away (A✓, B✕)'),
        shortText:T('2. 加速遠離：f < f_{0}（A✓）','2. Accel. away: f < f_{0} (A✓)'),
        sub:T('速率漸增 v↑ ⇒ f/f_{0} 持續下降 < 1','Speed rises v↑ ⇒ f/f_{0} drops < 1')
      },
      {
        y:y3,x0:188,color:'#6fe0a8',highlight:true,
        text:T('3. 等速過程：仍在遠離（D✓、C✕）','3. Cruising: still receding (D✓, C✕)'),
        shortText:T('3. 等速仍遠離：f < f_{0}（D✓）','3. Cruise away: f < f_{0} (D✓)'),
        sub:T('v 定值 > 0 ⇒ f 維持低於 f_{0}（非 f=f_{0}）','Constant v > 0 ⇒ f stays < f_{0} (not f_{0})')
      },
      {
        y:y4,x0:188,color:'#7fb6ff',
        text:T('4. 減速過程：仍背離地球（E✕）','4. Slowing: still receding (E✕)'),
        shortText:T('4. 減速仍遠離：f < f_{0}（E✕）','4. Slowing away: f < f_{0} (E✕)'),
        sub:T('減速但未回頭 v↓ > 0 ⇒ f 回升仍 < f_{0}','Slowing away v↓ > 0 ⇒ f rises, stays < f_{0}')
      },
      {
        y:y5,x0:188,color:gold,highlight:true,
        text:T('5. 電磁波紅移與 f-t 圖（正解 AD）','5. EM redshift & f-t curve (key AD)'),
        shortText:T('5. 三段皆紅移 f<f_{0}（選 AD）','5. Redshift in all 3 (key AD)'),
        sub:T('三段全程遠離地球：波長拉長、頻率變低','Receding in all 3 stages: λ > λ_{0}, f < f_{0}')
      }
    ];
    if(hasKit&&typeof window.ExamExplodeKit.drawCalloutRows==='function'){
      window.ExamExplodeKit.drawCalloutRows(g,rows,ez,{bx:200,bw:254});
    }
  }

  function buildQ23Scene3D(ctx,s){
    const THREE=ctx.THREE, scene=ctx.scene;
    const disposables=[], track=o=>{if(o)disposables.push(o);return o;};
    const clonePart=name=>{
      if(ctx.isFallback)return null;
      let src=(ctx.parts&&ctx.parts[name])||null;
      if(!src&&ctx.glb){const rootObj=ctx.glb.scene||ctx.glb;if(rootObj&&typeof rootObj.getObjectByName==='function')src=rootObj.getObjectByName(name);}
      if(!src)return null;
      const c=src.clone(true);
      c.name=name;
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

    if(ctx.studioEnv&&!scene.environment)scene.environment=ctx.studioEnv;
    const hemi=new THREE.HemisphereLight(0xdbeafe,0x091526,0.85);
    const sun=new THREE.DirectionalLight(0xfffbeb,1.85);sun.position.set(6.5,7.2,6.0);
    const rim=new THREE.DirectionalLight(0x38bdf8,0.85);rim.position.set(-6.0,-2.0,-5.0);
    scene.add(hemi,sun,rim);

    // 深空星場背景
    const starGeo=track(new THREE.BufferGeometry());
    const starPos=new Float32Array(210*3);
    for(let i=0;i<210;i++){
      const th=i*2.39996, ph=Math.acos(1-2*((i+0.5)/210)), sr=15+((i*5)%8);
      starPos[i*3]=sr*Math.sin(ph)*Math.cos(th);
      starPos[i*3+1]=sr*Math.cos(ph);
      starPos[i*3+2]=sr*Math.sin(ph)*Math.sin(th);
    }
    starGeo.setAttribute('position',new THREE.BufferAttribute(starPos,3));
    scene.add(new THREE.Points(starGeo,track(new THREE.PointsMaterial({color:0xcbeafe,size:0.085,transparent:true,opacity:0.62}))));

    // ── 1. 載入或建立五大命名立體構件（含 ?glb=0 程序幾何退路） ──
    const makeEarthFallback=()=>{
      const grp=new THREE.Group();grp.name='EarthStation';
      const globe=new THREE.Mesh(track(new THREE.SphereGeometry(0.52,26,18)),track(new THREE.MeshStandardMaterial({color:0x1d70a2,roughness:0.42,metalness:0.08})));
      const dish=new THREE.Mesh(track(new THREE.ConeGeometry(0.20,0.12,18,1,true)),track(new THREE.MeshStandardMaterial({color:0xf8fafc,roughness:0.28,side:THREE.DoubleSide})));
      dish.rotation.z=Math.PI/2;dish.position.set(0.60,0.14,0);
      const feed=new THREE.Mesh(track(new THREE.SphereGeometry(0.038,12,8)),track(new THREE.MeshStandardMaterial({color:0x2dd4bf,emissive:0x14b8a6,emissiveIntensity:0.35})));
      feed.position.set(0.73,0.14,0);
      grp.add(globe,dish,feed);
      return grp;
    };
    let earthStation=clonePart('EarthStation')||makeEarthFallback();
    const atmoMat=track(new THREE.MeshBasicMaterial({color:0x67e8f9,transparent:true,opacity:0.15,side:THREE.BackSide}));
    atmoMat.userData={baseOpacity:0.15,keepTransparent:true};
    earthStation.add(new THREE.Mesh(track(new THREE.SphereGeometry(0.565,24,16)),atmoMat));

    const makeProbeFallback=()=>{
      const grp=new THREE.Group();grp.name='RecedingProbe';
      const bus=new THREE.Mesh(track(new THREE.CylinderGeometry(0.18,0.18,0.42,6)),track(new THREE.MeshStandardMaterial({color:0xf59e0b,metalness:0.8,roughness:0.26})));
      bus.rotation.z=Math.PI/2;
      const nose=new THREE.Mesh(track(new THREE.ConeGeometry(0.175,0.22,16)),track(new THREE.MeshStandardMaterial({color:0x475569,metalness:0.55,roughness:0.36})));
      nose.rotation.z=-Math.PI/2;nose.position.x=0.32;
      const dish=new THREE.Mesh(track(new THREE.ConeGeometry(0.25,0.11,20,1,true)),track(new THREE.MeshStandardMaterial({color:0xf8fafc,roughness:0.28,side:THREE.DoubleSide})));
      dish.rotation.z=-Math.PI/2;dish.position.x=-0.26;
      const wingM=track(new THREE.MeshStandardMaterial({color:0x1d4ed8,metalness:0.45,roughness:0.22}));
      const w1=new THREE.Mesh(track(new THREE.BoxGeometry(0.24,0.022,0.56)),wingM);w1.position.set(0.02,0,-0.52);
      const w2=new THREE.Mesh(track(new THREE.BoxGeometry(0.24,0.022,0.56)),wingM);w2.position.set(0.02,0,0.52);
      grp.add(bus,nose,dish,w1,w2);
      return grp;
    };
    let mainProbe=clonePart('RecedingProbe')||makeProbeFallback();

    // 探測船推進與制動光錐（加速段船尾藍青電漿噴流；等速段熄滅；減速段船首暖橙制動噴流）
    const ionConeMat=track(new THREE.MeshBasicMaterial({color:0x5eead4,transparent:true,opacity:0.72}));
    ionConeMat.userData={baseOpacity:0.72,keepTransparent:true};
    const ionPlume=new THREE.Group();
    for(const py of [-0.14,0.14]){
      const ic=new THREE.Mesh(track(new THREE.ConeGeometry(0.055,0.34,12)),ionConeMat);
      ic.rotation.z=Math.PI/2;ic.position.set(-0.40,py,0);
      ionPlume.add(ic);
    }
    const retroMat=track(new THREE.MeshBasicMaterial({color:0xfb923c,transparent:true,opacity:0.72}));
    retroMat.userData={baseOpacity:0.72,keepTransparent:true};
    const retroPlume=new THREE.Group();
    for(const py of [-0.12,0.12]){
      const rc=new THREE.Mesh(track(new THREE.ConeGeometry(0.045,0.26,12)),retroMat);
      rc.rotation.z=-Math.PI/2;rc.position.set(0.46,py,0);
      retroPlume.add(rc);
    }
    mainProbe.add(ionPlume,retroPlume);

    // 波前環共用幾何（優先取自 GLB WaveCrestRing）
    let baseCrest=clonePart('WaveCrestRing');
    let crestGeo=null;
    if(baseCrest){
      baseCrest.traverse(n=>{if(n.isMesh&&!crestGeo)crestGeo=n.geometry;});
    }
    if(!crestGeo){
      crestGeo=track(new THREE.TorusGeometry(0.32,0.026,10,28));
      crestGeo.rotateY(Math.PI/2);
    }

    let spectrumObj=clonePart('SpectrumBar');
    if(!spectrumObj){
      spectrumObj=new THREE.Group();spectrumObj.name='SpectrumBar';
      const tray=new THREE.Mesh(track(new THREE.BoxGeometry(2.10,0.14,0.40)),track(new THREE.MeshStandardMaterial({color:0x1e293b,metalness:0.65,roughness:0.35})));
      tray.position.y=-0.02;
      spectrumObj.add(tray);
      const cols=[0x6366f1,0x38bdf8,0x34d399,0xfacc15,0xfb923c,0xef4444];
      cols.forEach((cHex,idx)=>{
        const segM=new THREE.Mesh(track(new THREE.BoxGeometry(1.92/6,0.07,0.26)),track(new THREE.MeshStandardMaterial({color:cHex,roughness:0.28})));
        segM.position.set(-0.96+(idx+0.5)*(1.92/6),0.075,0);
        spectrumObj.add(segM);
      });
    }

    let graphObj=clonePart('FreqStageGraph');
    if(!graphObj){
      graphObj=new THREE.Group();graphObj.name='FreqStageGraph';
      const pl=new THREE.Mesh(track(new THREE.BoxGeometry(3.08,0.09,0.44)),track(new THREE.MeshStandardMaterial({color:0x1e293b,metalness:0.62,roughness:0.35})));
      pl.position.y=-0.045;
      const bar=new THREE.Mesh(track(new THREE.BoxGeometry(3.04,0.034,0.18)),track(new THREE.MeshStandardMaterial({color:0xfbbf24,metalness:0.8,roughness:0.24})));
      bar.position.set(0,0.86,-0.06);
      graphObj.add(pl,bar);
      for(const px of [-1.50,-0.50,0.50,1.50]){
        const post=new THREE.Mesh(track(new THREE.CylinderGeometry(0.022,0.022,0.88,10)),track(new THREE.MeshStandardMaterial({color:0x94a3b8,metalness:0.75,roughness:0.28})));
        post.position.set(px,0.44,-0.14);
        graphObj.add(post);
      }
    }

    // 立體向量箭頭建構器
    const upAxis=new THREE.Vector3(0,1,0), tmpDir=new THREE.Vector3(), tmpQuat=new THREE.Quaternion();
    const shaftGeo=track(new THREE.CylinderGeometry(0.034,0.034,1,10));
    const headGeo=track(new THREE.ConeGeometry(0.092,0.22,12));
    function makeArrow3D(hex,emHex){
      const mat=track(new THREE.MeshStandardMaterial({color:hex,emissive:emHex||hex,emissiveIntensity:0.28,roughness:0.32,metalness:0.2}));
      const grp=new THREE.Group();
      const shaft=new THREE.Mesh(shaftGeo,mat), head=new THREE.Mesh(headGeo,mat);
      grp.add(shaft,head);
      grp.userData.setVec=(ox,oy,oz,dx,dy,dz,len)=>{
        if(len<=0.02){grp.visible=false;return;}
        grp.visible=true;grp.position.set(ox,oy,oz);
        tmpDir.set(dx,dy,dz).normalize();
        tmpQuat.setFromUnitVectors(upAxis,tmpDir);
        grp.quaternion.copy(tmpQuat);
        const hL=Math.min(0.22,len*0.42), sL=Math.max(0.02,len-hL);
        shaft.scale.set(1,sL,1);shaft.position.set(0,sL*0.5,0);
        head.scale.set(1,hL/0.22,1);head.position.set(0,sL+hL*0.5,0);
      };
      return grp;
    }

    // 兩點間立體圓柱線段定位輔助
    function placeSegMesh(mesh,x0,y0,z0,x1,y1,z1){
      const dx=x1-x0, dy=y1-y0, dz=z1-z0;
      const len=Math.hypot(dx,dy,dz);
      if(len<1e-4){mesh.visible=false;return;}
      mesh.visible=true;
      mesh.position.set((x0+x1)*0.5,(y0+y1)*0.5,(z0+z1)*0.5);
      tmpDir.set(dx,dy,dz).divideScalar(len);
      tmpQuat.setFromUnitVectors(upAxis,tmpDir);
      mesh.quaternion.copy(tmpQuat);
      mesh.scale.set(1,len,1);
    }

    const worldGrp=new THREE.Group();
    scene.add(worldGrp);

    // ── 組裝態／拆解第 1 層共用飛行波列群組 ──
    const flightGrp=new THREE.Group();
    worldGrp.add(flightGrp);
    flightGrp.add(earthStation,mainProbe);

    const mainVelArrow=makeArrow3D(0xfbbf24,0xd97706);
    flightGrp.add(mainVelArrow);

    const crestMat=track(new THREE.MeshStandardMaterial({color:0x7ef3df,emissive:0x14b8a6,emissiveIntensity:0.35,roughness:0.22,metalness:0.15,transparent:true,opacity:0.86}));
    crestMat.userData={baseOpacity:0.86,keepTransparent:true};
    const crestPool=[];
    for(let i=0;i<16;i++){
      const cm=new THREE.Mesh(crestGeo,crestMat);
      cm.name=i===0?'WaveCrestRing':'WaveCrestRing_'+i;
      flightGrp.add(cm);
      crestPool.push(cm);
    }

    // ── 組裝態下方／拆解第 5 層右側：三階段 f/f0 - t 立體圖表群組 ──
    const graphWrap=new THREE.Group();
    worldGrp.add(graphWrap);
    graphWrap.add(graphObj);

    const segUnitGeo=track(new THREE.CylinderGeometry(0.032,0.032,1,10));
    const curveActiveMat=track(new THREE.MeshStandardMaterial({color:0x5eead4,emissive:0x14b8a6,emissiveIntensity:0.42,roughness:0.25}));
    const curveGuideMat=track(new THREE.MeshBasicMaterial({color:0x38bdf8,transparent:true,opacity:0.22}));
    curveGuideMat.userData={baseOpacity:0.22,keepTransparent:true};

    const SEG_PER_STAGE=14;
    const stageSegs=[[],[],[]], stageGuides=[[],[],[]];
    for(let st=0;st<3;st++){
      for(let k=0;k<SEG_PER_STAGE;k++){
        const sm=new THREE.Mesh(segUnitGeo,curveActiveMat);
        const gm=new THREE.Mesh(segUnitGeo,curveGuideMat);
        graphWrap.add(gm,sm);
        stageSegs[st].push(sm);
        stageGuides[st].push(gm);
      }
    }
    const curDot3D=new THREE.Mesh(track(new THREE.SphereGeometry(0.088,18,14)),track(new THREE.MeshStandardMaterial({color:0xfbbf24,emissive:0xf59e0b,emissiveIntensity:0.55,roughness:0.2})));
    const dropStickMat=track(new THREE.MeshBasicMaterial({color:0xff8a80,transparent:true,opacity:0.78}));
    dropStickMat.userData={baseOpacity:0.78,keepTransparent:true};
    const dropStick=new THREE.Mesh(track(new THREE.CylinderGeometry(0.018,0.018,1,8)),dropStickMat);
    graphWrap.add(dropStick,curDot3D);

    // ── 五層爆炸拆解專屬中間三層（第 2、3、4 層）與第 5 層左側紅移光譜尺 ──
    const expMidGrp=new THREE.Group();
    worldGrp.add(expMidGrp);

    const spineMat=track(new THREE.MeshBasicMaterial({color:0x7ef3df,transparent:true,opacity:0.22}));
    spineMat.userData={baseOpacity:0.22,keepTransparent:true};
    const spineMesh=new THREE.Mesh(track(new THREE.CylinderGeometry(0.018,0.018,5.4,10)),spineMat);
    expMidGrp.add(spineMesh);

    function makeStageDemoLayer(stageIdx,curveHex,crossOutF0){
      const grp=new THREE.Group();
      // 左側：微型探測船（皆朝 +X 遠離！）＋ 速度箭頭 ＋ 波前環示意
      const miniProbe=(clonePart('RecedingProbe')||makeProbeFallback());
      miniProbe.name='RecedingProbe_Stage'+(stageIdx+1);
      miniProbe.scale.setScalar(0.56);
      miniProbe.position.set(-0.62,0,0.06);
      grp.add(miniProbe);

      if(stageIdx===0){
        const pFlame=new THREE.Mesh(track(new THREE.ConeGeometry(0.05,0.22,10)),ionConeMat);
        pFlame.rotation.z=Math.PI/2;pFlame.position.set(-0.88,0,0.06);
        grp.add(pFlame);
      }else if(stageIdx===2){
        const rFlame=new THREE.Mesh(track(new THREE.ConeGeometry(0.045,0.18,10)),retroMat);
        rFlame.rotation.z=-Math.PI/2;rFlame.position.set(-0.34,0,0.06);
        grp.add(rFlame);
      }

      const vArrow=makeArrow3D(0xfbbf24,0xd97706);
      const vLen=stageIdx===0?0.62:(stageIdx===1?0.74:0.42);
      vArrow.userData.setVec(-0.38,0,0.06,1,0,0,vLen);
      grp.add(vArrow);

      // 左端局部疏波前環（加速段由左至右漸寬、等速段等寬疏距、減速段疏距）
      const ringXs=stageIdx===0?[-1.46,-1.28,-1.05]:(stageIdx===1?[-1.48,-1.22,-0.96]:[-1.46,-1.23,-1.02]);
      const miniRingMat=track(new THREE.MeshStandardMaterial({color:curveHex,emissive:curveHex,emissiveIntensity:0.28,roughness:0.25,transparent:true,opacity:0.82}));
      miniRingMat.userData={baseOpacity:0.82,keepTransparent:true};
      ringXs.forEach(rx=>{
        const rm=new THREE.Mesh(crestGeo,miniRingMat);
        rm.scale.setScalar(0.56);rm.position.set(rx,0,0.06);
        grp.add(rm);
      });

      // 右側：該階段專屬 f/f0 對比微縮展台（頂部金色 f0 基準樑 vs 下方實際曲線）
      const plate=new THREE.Mesh(track(new THREE.BoxGeometry(1.18,0.05,0.30)),track(new THREE.MeshStandardMaterial({color:0x0f2537,metalness:0.5,roughness:0.4})));
      plate.position.set(0.82,-0.24,0);
      const refBar=new THREE.Mesh(track(new THREE.BoxGeometry(1.08,0.026,0.08)),track(new THREE.MeshStandardMaterial({color:0xfbbf24,metalness:0.78,roughness:0.26})));
      refBar.position.set(0.82,0.22,-0.02);
      grp.add(plate,refBar);

      const cMat=track(new THREE.MeshStandardMaterial({color:curveHex,emissive:curveHex,emissiveIntensity:0.38,roughness:0.24}));
      const segM=new THREE.Mesh(segUnitGeo,cMat);
      if(stageIdx===0)placeSegMesh(segM,0.32,0.22,0.04,1.32,-0.14,0.04);
      else if(stageIdx===1)placeSegMesh(segM,0.32,-0.14,0.04,1.32,-0.14,0.04);
      else placeSegMesh(segM,0.32,-0.14,0.04,1.32,0.18,0.04);
      grp.add(segM);

      // 第 3 層（等速段）在頂部 f=f0 處打上醒目珊瑚紅立體 ✕ 破除常見錯選 C！
      if(crossOutF0){
        const xMat=track(new THREE.MeshStandardMaterial({color:0xff8a80,emissive:0xef4444,emissiveIntensity:0.45,roughness:0.28}));
        const b1=new THREE.Mesh(track(new THREE.BoxGeometry(0.26,0.042,0.042)),xMat);
        const b2=new THREE.Mesh(track(new THREE.BoxGeometry(0.26,0.042,0.042)),xMat);
        b1.position.set(0.82,0.22,0.06);b1.rotation.z=0.78;
        b2.position.set(0.82,0.22,0.06);b2.rotation.z=-0.78;
        grp.add(b1,b2);
      }
      return grp;
    }

    const layer2Grp=makeStageDemoLayer(0,0x7ef3df,false);
    const layer3Grp=makeStageDemoLayer(1,0x6fe0a8,true);
    const layer4Grp=makeStageDemoLayer(2,0x7fb6ff,false);
    expMidGrp.add(layer2Grp,layer3Grp,layer4Grp);

    // 第 5 層左側：SpectrumBar 紅移光譜尺與 f0 / 觀測紅移指針
    const specWrap=new THREE.Group();
    specWrap.add(spectrumObj);
    const f0Pin=new THREE.Mesh(track(new THREE.CylinderGeometry(0.024,0.024,0.30,10)),track(new THREE.MeshStandardMaterial({color:0xffffff,emissive:0xe2e8f0,emissiveIntensity:0.35})));
    f0Pin.position.set(-0.22,0.22,0.04);
    const obsPin=new THREE.Mesh(track(new THREE.CylinderGeometry(0.030,0.030,0.34,12)),track(new THREE.MeshStandardMaterial({color:0xff8a80,emissive:0xef4444,emissiveIntensity:0.5})));
    obsPin.position.set(0.32,0.24,0.06);
    const shiftArrow=makeArrow3D(0xfbbf24,0xd97706);
    specWrap.add(f0Pin,obsPin,shiftArrow);
    expMidGrp.add(specWrap);

    // 寬版與窄版（390px）自適應預設鏡頭拉近機制
    const WIDE_CAM=[0.08,1.25,9.0], NARROW_CAM=[0,0.25,8.2];
    let lastWide=null, userMovedCam=false, syncingCam=false;
    const isWideNow=u=>{
      if(u&&typeof u.wide==='boolean')return u.wide;
      const cw=ctx.container&&(ctx.container.clientWidth||(ctx.container.getBoundingClientRect&&ctx.container.getBoundingClientRect().width));
      return !(cw>0&&cw<540);
    };
    const applyPresetCam=wide=>{
      if(!ctx.camera||!ctx.orbit)return;
      syncingCam=true;
      const p=wide?WIDE_CAM:NARROW_CAM;
      ctx.orbit.target.set(0,wide?0:-0.08,0);
      ctx.camera.position.set(p[0],p[1],p[2]);
      ctx.orbit.update();
      syncingCam=false;
    };
    if(ctx.orbit&&typeof ctx.orbit.addEventListener==='function'){
      ctx.orbit.addEventListener('start',()=>{if(!syncingCam)userMovedCam=true;});
    }
    const rstBtn=ctx.container&&ctx.container.querySelector&&ctx.container.querySelector('.exam-3d-reset');
    if(rstBtn){
      rstBtn.addEventListener('click',()=>{
        userMovedCam=false;
        setTimeout(()=>{applyPresetCam(isWideNow());if(ctx.requestRender)ctx.requestRender();},0);
      });
    }

    const tmpCol=new THREE.Color();
    function updateScene(u){
      const ez=clamp(u&&typeof u.ez==='number'?u.ez:(s.explodeK||0),0,1);
      const wide=isWideNow(u);
      if(lastWide!==wide){
        lastWide=wide;
        if(!userMovedCam)applyPresetCam(wide);
      }

      const f=C.flight(s.t,s.real), maxB=s.real?0.0001:0.32, ramp=maxB>0?clamp(f.beta/maxB,0,1):0;
      const xCol=wide?-0.38:0.06;

      // 1. 更新飛行波列群組（組裝態位於上半部，拆解態移至第 1 層頂部 y1，避開左上重設鈕且不切頂邊）
      const y1=wide?2.16:1.54, y2=wide?1.08:0.74, y3=wide?0.00:-0.06, y4=wide?-1.08:-0.88, y5=wide?-2.20:-1.74;
      const flX=xCol+(wide?0:0.38*ez);
      const flY=(wide?0.86:0.76)*(1-ez)+y1*ez;
      const flS=(wide?1.0:0.90)*(1-ez)+(wide?0.70:0.68)*ez;
      flightGrp.position.set(flX,flY,0);
      flightGrp.scale.setScalar(flS);

      const earthX=-1.82;
      earthStation.position.set(earthX,0,0);
      earthStation.scale.setScalar(0.86);

      // 拆解態時若 s.t 為 0，第 1 層展示代表性遠離位置以便看清拉寬波列；組裝態嚴格跟隨 f.distance
      const effDist=ez>0.5&&s.t<=0.001?0.55:f.distance;
      const effRamp=ez>0.5&&s.t<=0.001?1.0:ramp;
      const probeX=-0.62+effDist*2.32;
      mainProbe.position.set(probeX,0,0);
      mainProbe.scale.setScalar(0.82);

      // 推進／制動尾焰與全程朝 +X 遠離之金色速度箭頭
      const inAccel=s.t>0.001&&s.t<=1.0;
      const inDecel=s.t>2.0&&s.t<2.999;
      ionPlume.visible=inAccel;
      retroPlume.visible=inDecel;
      const vArrowLen=effRamp>0.015?(0.24+0.66*effRamp):0;
      mainVelArrow.userData.setVec(probeX+0.36,0,0,1,0,0,vArrowLen);

      // 電磁波前環排列：間距嚴格隨 1 / ratio 拉寬，色彩隨紅移漸暖
      const effRatio=ez>0.5&&s.t<=0.001?C.frequencyRatio(maxB):f.ratio;
      const baseStep=0.25, waveSpacing=baseStep/Math.max(0.55,effRatio);
      const xStart=earthX+0.52, xEnd=probeX-0.36;
      const phaseOff=((s.phase||0)%1)*waveSpacing;
      const redFrac=s.real?effRamp*0.55:clamp((1-effRatio)/0.283,0,1);
      tmpCol.setRGB(0.37+0.60*redFrac,0.92-0.36*redFrac,0.84-0.56*redFrac);
      crestMat.color.copy(tmpCol);
      crestMat.emissive.copy(tmpCol).multiplyScalar(0.55);

      for(let i=0;i<crestPool.length;i++){
        const wx=xStart+i*waveSpacing-phaseOff;
        const ok=wx>=xStart-0.04&&wx<=xEnd;
        crestPool[i].visible=ok;
        if(ok){
          const uSpan=clamp((xEnd-wx)/Math.max(0.4,xEnd-xStart),0,1);
          crestPool[i].position.set(wx,0,0);
          crestPool[i].scale.setScalar(0.56+0.42*uSpan);
        }
      }

      // 2. 更新三階段 f/f0 - t 立體展台（組裝態位於下半部，拆解態縮移至第 5 層右半與光譜尺並排）
      const grX=xCol*(1-ez)+(xCol+(wide?0.72:0.66))*ez;
      const grY=(wide?-1.06:-0.98)*(1-ez)+(y5-0.24)*ez;
      const grS=(wide?0.94:0.88)*(1-ez)+(wide?0.46:0.48)*ez;
      graphWrap.position.set(grX,grY,0);
      graphWrap.scale.setScalar(grS);

      const lowR=C.frequencyRatio(maxB);
      const yFromR=rVal=>0.86-((1-rVal)/Math.max(1e-7,1-lowR))*0.68;
      const xFromT=tVal=>-1.46+(clamp(tVal,0,3)/3)*2.92;

      for(let st=0;st<3;st++){
        const ext=clamp(Math.max(s.extent[st]||0,s.scrub?clamp(s.t-st,0,1):0),0,1);
        for(let k=0;k<SEG_PER_STAGE;k++){
          const u0=k/SEG_PER_STAGE, u1=(k+1)/SEG_PER_STAGE;
          const t0=st+u0, t1=st+u1;
          const x0=xFromT(t0), y0=yFromR(C.flight(t0,s.real).ratio);
          const x1=xFromT(t1), y1p=yFromR(C.flight(t1,s.real).ratio);

          // 拆解態顯示全段淡青導引軌跡，讓未播放時也能看清三段凹槽走勢
          if(ez>0.15){
            placeSegMesh(stageGuides[st][k],x0,y0,0.03,x1,y1p,0.03);
          }else{
            stageGuides[st][k].visible=false;
          }

          if(ext>u0+1e-3){
            const uc=Math.min(u1,ext), tc=st+uc;
            placeSegMesh(stageSegs[st][k],x0,y0,0.06,xFromT(tc),yFromR(C.flight(tc,s.real).ratio),0.06);
          }else{
            stageSegs[st][k].visible=false;
          }
        }
      }

      const curX=xFromT(s.t), curY=yFromR(f.ratio);
      curDot3D.position.set(curX,curY,0.08);
      const dropLen=0.86-curY;
      if(dropLen>0.025){
        dropStick.visible=true;
        dropStick.scale.set(1,dropLen,1);
        dropStick.position.set(curX,curY+dropLen*0.5,0.07);
      }else{
        dropStick.visible=false;
      }

      // 3. 更新拆解態中間三層與第 5 層左側紅移光譜尺
      const midAlpha=clamp((ez-0.08)/0.82,0,1);
      expMidGrp.visible=midAlpha>0.015;
      if(expMidGrp.visible){
        setGroupOpacity(expMidGrp,midAlpha);
        const midS=wide?0.84:0.86;
        spineMesh.position.set(xCol,0,-0.18);
        spineMesh.scale.set(1,wide?0.84:0.68,1);

        layer2Grp.position.set(xCol,y2,0);layer2Grp.scale.setScalar(midS);
        layer3Grp.position.set(xCol,y3,0);layer3Grp.scale.setScalar(midS);
        layer4Grp.position.set(xCol,y4,0);layer4Grp.scale.setScalar(midS);

        specWrap.position.set(xCol-(wide?0.80:0.72),y5-0.04,0.06);
        specWrap.scale.setScalar(wide?0.55:0.54);
        const shiftDist=0.18+0.58*effRamp;
        obsPin.position.set(-0.22+shiftDist,0.24,0.06);
        shiftArrow.userData.setVec(-0.18,0.22,0.10,1,0,0,Math.max(0.12,shiftDist-0.08));
      }
    }

    function getCallouts(u){
      const ez=clamp(u&&typeof u.ez==='number'?u.ez:(s.explodeK||0),0,1);
      const wide=isWideNow(u);
      const f=C.flight(s.t,s.real);
      const xCol=wide?-0.38:0.06;

      // 組裝態（ez <= 0.04）：2 張精簡即時單行 KaTeX 浮標卡
      if(ez<=0.04){
        const probeX=xCol+(-0.62+f.distance*2.32)*(wide?1.0:0.92);
        const stName=s.t<=0.001
          ?T('出發前（地表相對靜止）','At rest on Earth')
          :(s.t<1
            ?T('第 1 段：加速遠離地球','Stage 1: Accelerating away')
            :(s.t<=2
              ?T('第 2 段：等速遠離地球','Stage 2: Cruising away')
              :(s.t<2.999
                ?T('第 3 段：減速但仍遠離','Stage 3: Slowing, still away')
                :T('抵達火星（相對靜止）','Arrived at Mars (at rest)'))));
        const moving=s.t>0.001&&s.t<2.999;
        return [
          {
            id:'q23-asm-1',pos:[Math.min(xCol+1.35,probeX),wide?1.02:0.94,0.1],color:gold,highlight:true,
            title:stName,
            formula:'v/c='+f.beta.toFixed(s.real?5:3),
            sub:moving?T('遠離地球 → f<f_{0}','receding → f<f_{0}'):T('靜止 → f=f_{0}','at rest → f=f_{0}')
          },
          {
            id:'q23-asm-2',pos:[xCol+0.62,wide?-0.60:-0.56,0.1],color:moving?teal:faint,
            title:moving?T('地球測得頻率變低（紅移）','Lower received f (redshift)'):T('地球接收基準頻率 f_{0}','Reference frequency f_{0}'),
            formula:'f/f_0='+f.ratio.toFixed(s.real?6:4),
            sub:T('波距 ','Crest ')+(1/f.ratio).toFixed(s.real?5:3)+' T_{0}'
          }
        ];
      }

      const y1=(wide?2.16:1.54)*ez, y2=(wide?1.08:0.74)*ez, y3=(wide?0.00:-0.06)*ez, y4=(wide?-1.08:-0.88)*ez, y5=(wide?-2.20:-1.74)*ez;

      // 拆解態：5 張單行零裁切 HTML+KaTeX 銳利浮標（嚴禁任何 Unicode 上下標字元）
      return [
        {
          id:'q23-c1',onlyExploded:true,pos:[xCol+(wide?0.92:1.10),y1,0.08],color:gold,highlight:true,
          title:T('都卜勒判準：看靠近或遠離','Doppler rule: approach vs recede'),
          formula:'v_{\\text{away}}>0 \\Rightarrow \\lambda>\\lambda_0 \\Rightarrow f<f_0'
        },
        {
          id:'q23-c2',onlyExploded:true,pos:[xCol+(wide?1.00:1.12),y2,0.08],color:teal,
          title:T('加速過程：遠離變快（A✓、B✕）','Accelerating: faster away (A✓, B✕)'),
          formula:'v\\uparrow\\;\\Rightarrow\\; f/f_0\\downarrow,\\; f<f_0'
        },
        {
          id:'q23-c3',onlyExploded:true,pos:[xCol+(wide?1.00:1.12),y3,0.08],color:'#6fe0a8',highlight:true,
          title:T('等速過程：仍在遠離（D✓、C✕）','Cruising: still receding (D✓, C✕)'),
          formula:'v=\\text{const}>0 \\Rightarrow f<f_0\\;(f\\neq f_0)'
        },
        {
          id:'q23-c4',onlyExploded:true,pos:[xCol+(wide?1.00:1.12),y4,0.08],color:'#7fb6ff',
          title:T('減速過程：仍背離地球（E✕）','Slowing: still receding (E✕)'),
          formula:'v\\downarrow>0 \\Rightarrow f<f_0',
          sub:T('回升但仍 < f_{0}','rises, still < f_{0}')
        },
        {
          id:'q23-c5',onlyExploded:true,pos:[xCol+(wide?1.04:1.14),y5,0.08],color:gold,highlight:true,
          title:T('電磁波紅移與 f-t 圖（正解 AD）','EM redshift & f-t curve (key AD)'),
          formula:'\\lambda_{\\text{obs}}>\\lambda_0',
          sub:T('三段皆遠離：f<f_{0}','receding in all 3: f<f_{0}')
        }
      ];
    }

    updateScene({ez:s.explodeK||0});
    return {
      update:updateScene,
      getCallouts:getCallouts,
      dispose(){
        disposables.forEach(d=>{if(d&&typeof d.dispose==='function')try{d.dispose();}catch(e){}});
        disposables.length=0;
      }
    };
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
    const redraw=surface(canvas,g=>q===23&&(s.explodeK||0)>0.001?dopplerHandsExploded2D(g,s,s.explodeK):(def?def.paint:painter[q])(g,s));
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
        additions(f);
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
      s.hands=true;s.exploded=false;s.explodeK=0;s.orbAngle=0;
      const hasKit=()=>typeof window!=='undefined'&&window.ExamExplodeKit;
      let stage3DCtl=null;
      let fallback2DMode=typeof location!=='undefined'&&(/[?&]webgl=0(?:&|$)/.test(location.search||'')||!!window.__LAB_DISABLE_WEBGL);
      const notifyStage=()=>{
        if(stage3DCtl&&stage3DCtl.isWebGL()){
          stage3DCtl.requestRender();
        }
      };
      const renderAll=()=>{
        render();
        notifyStage();
      };
      // 小 6：?webgl=0 或 WebGL 退回 2D 時自動去除按鈕上的「3D」字樣（中文不留多餘空格）
      const trBtn=(z,e)=>{
        const raw=T(z,e);
        if(!fallback2DMode)return raw;
        return /[\u4e00-\u9fff]/.test(raw)?raw.replace(/\s*3D\s*/g,''):raw.replace(/\s*3D\s*/g,' ').replace(/\s{2,}/g,' ').trim();
      };

      const exploder=(hasKit()&&typeof window.ExamExplodeKit.bindExploder==='function')
        ?window.ExamExplodeKit.bindExploder({
          s:s,
          root:root,
          id:'q19-explode',
          T:trBtn,
          labels:{
            off:['拆解 3D 軌道與力學','Explode 3D orbit'],
            on:['組回 3D 軌道全景','Reassemble 3D orbit']
          },
          btn:btn,
          render:renderAll
        })
        :null;
      const expBtn=exploder&&exploder.button?exploder.button:btn(trBtn('拆解 3D 軌道與力學','Explode 3D orbit'),b=>{
        s.exploded=!s.exploded;s.explodeK=s.exploded?1:0;
        b.setAttribute('aria-pressed',String(s.exploded));
        b.textContent=s.exploded?trBtn('組回 3D 軌道全景','Reassemble 3D orbit'):trBtn('拆解 3D 軌道與力學','Explode 3D orbit');
        renderAll();
      });
      expBtn.id='q19-explode';

      const altCtl=range(T('高度 (km)','Altitude (km)'),420,35800,420,v=>{s.height=v;if(Math.abs(C.orbit(v).period/86400-1)<=.01)complete();notifyStage();});
      const massCtl=range(T('衛星質量 (kg)','Satellite mass (kg)'),1,100,1,v=>{s.mass=v;notifyStage();});
      const diffBtn=toggle('兩顆質量不同','Different masses',v=>{s.different=v;notifyStage();});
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
              :T('分層拆解：等質量（m<sub>1</sub> = m<sub>2</sub>）下，由 T<sub>1</sub> &lt; T<sub>2</sub> 得 r<sub>1</sub> &lt; r<sub>2</sub>、v<sub>1</sub> &gt; v<sub>2</sub>（D 對）、a<sub>1</sub> &gt; a<sub>2</sub>（E 對）；且由 2K = −U 得 E = −K = U/2 &lt; 0，軌道越低負得越多（天平下沉代表能量較低），故 U<sub>1</sub> &lt; U<sub>2</sub>、E<sub>1</sub> &lt; E<sub>2</sub>（B、C 皆錯）。','Exploded view: with equal masses (m<sub>1</sub> = m<sub>2</sub>), T<sub>1</sub> &lt; T<sub>2</sub> gives r<sub>1</sub> &lt; r<sub>2</sub>, v<sub>1</sub> &gt; v<sub>2</sub> (choice D) and a<sub>1</sub> &gt; a<sub>2</sub> (choice E); since 2K = −U gives E = −K = U/2 &lt; 0, the lower orbit is more negative (lower side = lower energy), so U<sub>1</sub> &lt; U<sub>2</sub> and E<sub>1</sub> &lt; E<sub>2</sub> (B and C are false).');
          }
        }
        energy.innerHTML=baseHTML+(expHTML?'<br>'+expHTML:'');
      };

      const onFallback2D=()=>{
        fallback2DMode=true;
        if(exploder&&typeof exploder.relabel==='function')exploder.relabel();
        render();
      };

      // 優先升級掛載真 3D 旋轉拆解舞台（當 ?webgl=0 或 WebGL 不可用時自動保留上方 2D 退路，靜止皆 0 fps）
      if(!fallback2DMode&&hasKit()&&typeof window.ExamExplodeKit.mount3DStage==='function'){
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
          onFallbackRender:onFallback2D,
          buildScene:ctx=>buildQ19Scene3D(ctx,s)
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
        renderAll();
      };
      addEventListener('lab:langchange',syncLang);
      addEventListener('lab:themechange',renderAll);
    }
    let move, hit;
    if(def){const r=def.interactive({s,canvas,controls,readings,output,range,btn,toggle,complete,render:()=>render(),root})||{};hit=r.hit;move=r.move;}
    if(!def&&q===23){
      s.hands=true;s.exploded=false;s.explodeK=0;
      const hasKit=()=>typeof window!=='undefined'&&window.ExamExplodeKit;
      let stage3DCtl=null;
      let fallback2DMode=typeof location!=='undefined'&&(/[?&]webgl=0(?:&|$)/.test(location.search||'')||!!window.__LAB_DISABLE_WEBGL);
      const notifyStage=()=>{
        if(stage3DCtl&&stage3DCtl.isWebGL()){
          stage3DCtl.requestRender();
        }
      };
      const renderAll=()=>{
        render();
        notifyStage();
      };
      const trBtn=(z,e)=>{
        const raw=T(z,e);
        if(!fallback2DMode)return raw;
        return /[\u4e00-\u9fff]/.test(raw)?raw.replace(/\s*3D\s*/g,''):raw.replace(/\s*3D\s*/g,' ').replace(/\s{2,}/g,' ').trim();
      };

      const exploder=(hasKit()&&typeof window.ExamExplodeKit.bindExploder==='function')
        ?window.ExamExplodeKit.bindExploder({
          s:s,
          root:root,
          id:'q23-explode',
          T:trBtn,
          labels:{
            off:['拆解 3D 都卜勒與三階段','Explode 3D Doppler stages'],
            on:['組回 3D 探測船訊號全景','Reassemble 3D spacecraft']
          },
          btn:btn,
          render:renderAll
        })
        :null;
      const expBtn=exploder&&exploder.button?exploder.button:btn(trBtn('拆解 3D 都卜勒與三階段','Explode 3D Doppler stages'),b=>{
        s.exploded=!s.exploded;s.explodeK=s.exploded?1:0;
        b.setAttribute('aria-pressed',String(s.exploded));
        b.textContent=s.exploded?trBtn('組回 3D 探測船訊號全景','Reassemble 3D spacecraft'):trBtn('拆解 3D 都卜勒與三階段','Explode 3D Doppler stages');
        renderAll();
      });
      expBtn.id='q23-explode';

      const stageButtons=[];let scrubControl;
      const stop=()=>{generation++;cancelAnimationFrame(frame);frame=0;};
      function stage(i){
        stop();const token=generation;let previous;
        s.scrub=false;s.t=i;stageButtons.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)));
        function tick(now){
          const det=root.closest('details');
          if(token!==generation||document.hidden||(det&&!det.open)){frame=0;return;}
          const dt=previous===undefined?0:Math.min(.1,(now-previous)/1000);previous=now;
          s.t=Math.min(i+1,s.t+dt/2);syncScrubber();s.phase+=dt*1.5;s.extent[i]=Math.max(s.extent[i],s.t-i);
          renderAll();
          if(s.t<i+1){
            frame=requestAnimationFrame(tick);
          }else{
            frame=0;
            if(s.extent.every(x=>x>=1))complete();
          }
        }
        frame=requestAnimationFrame(tick);
      }
      const stageLabels=[['加速','Accelerate'],['等速','Cruise'],['減速','Slow down']];
      stageLabels.forEach(([z,e],i)=>{
        const b=btn(T(z,e),()=>stage(i));
        b.setAttribute('aria-pressed','false');
        stageButtons.push(b);
      });
      function syncScrubber(){
        if(!scrubControl)return;
        const percent=Math.round(s.t*100/3);scrubControl.input.value=percent;scrubControl.val.textContent=percent+'%';
      }
      function scrub(t){
        stop();s.scrub=true;s.t=t;s.phase=t*2;syncScrubber();
        stageButtons.forEach(b=>b.setAttribute('aria-pressed','false'));
        notifyStage();
      }
      scrubControl=range(T('飛行進度','Flight progress'),0,100,0,v=>scrub(v*3/100));
      syncScrubber();
      const realBtn=toggle('真實比例','True speed scale',v=>{s.real=v;notifyStage();});

      const guide=document.createElement('small');
      const syncGuideText=()=>{
        guide.textContent=fallback2DMode
          ?T('按三段按鈕畫完整曲線，或拖太空船查看途中讀數。','Play each stage to trace its curve, or drag the spacecraft to inspect a moment.')
          :T('按三段按鈕描繪完整 f-t 曲線，或調整飛行進度觀察波峰間距與紅移。','Play each stage to trace the f-t curve, or scrub progress to inspect crest spacing and redshift.');
      };
      syncGuideText();
      controls.append(guide);

      const expDetail=document.createElement('p');
      expDetail.hidden=true;
      readings.append(expDetail);
      additions=()=>{
        if(!s.exploded){
          expDetail.hidden=true;
          expDetail.innerHTML='';
          return;
        }
        expDetail.hidden=false;
        expDetail.innerHTML=T(
          '分層拆解：都卜勒效應只看波源靠近或遠離接收者，不看加速度。加速、等速、減速三段太空船皆持續遠離地球（v<sub>away</sub> &gt; 0），波峰間隔皆被拉長，地球測得頻率全程滿足 f &lt; f<sub>0</sub>（紅移），故選 A、D（等速以為 f = f<sub>0</sub> 的 C 與減速以為 f &gt; f<sub>0</sub> 的 E 皆錯）。',
          'Exploded view: Doppler shift depends on approaching vs receding, not acceleration. Throughout accelerating, cruising and slowing down, the spacecraft keeps receding from Earth (v<sub>away</sub> &gt; 0), stretching crest spacing so f &lt; f<sub>0</sub> (redshift) in all three stages — choices A and D are correct (C and E are misconceptions).'
        );
      };

      const onFallback2D=()=>{
        fallback2DMode=true;
        if(exploder&&typeof exploder.relabel==='function')exploder.relabel();
        syncGuideText();
        render();
      };

      if(!fallback2DMode&&hasKit()&&typeof window.ExamExplodeKit.mount3DStage==='function'){
        if(typeof document!=='undefined'&&document.head&&!document.getElementById('q23-narrow-stage-css')){
          const st=document.createElement('style');
          st.id='q23-narrow-stage-css';
          st.textContent='#q23-3d[data-narrow="1"] .exam-3d-stage{height:316px}';
          document.head.appendChild(st);
        }
        stage3DCtl=window.ExamExplodeKit.mount3DStage({
          root:root,
          canvas2D:canvas,
          controls:controls,
          state:s,
          T:T,
          id:'q23-3d',
          glbUrl:'assets/models/exam/114-q23.glb',
          camera:{pos:[0.08,1.35,8.8],narrowPos:[0,1.15,6.2],target:[0,0,0],fov:36,minDistance:3.0,maxDistance:22},
          explodeBtn:exploder||expBtn,
          onFallbackRender:onFallback2D,
          buildScene:ctx=>buildQ23Scene3D(ctx,s)
        });
      }

      const syncLang23=()=>{
        canvas.setAttribute('aria-label',T(...ExamPaper.question.hands));
        stageLabels.forEach(([z,e],i)=>{if(stageButtons[i])stageButtons[i].textContent=T(z,e);});
        const sp=scrubControl&&scrubControl.input.parentElement&&scrubControl.input.parentElement.querySelector('span');
        if(sp){const lb=T('飛行進度','Flight progress');sp.textContent=lb;scrubControl.input.setAttribute('aria-label',lb);}
        if(realBtn)realBtn.textContent=T('真實比例','True speed scale');
        syncGuideText();
        renderAll();
      };
      addEventListener('lab:langchange',syncLang23);
      addEventListener('lab:settingschange',syncLang23);
      addEventListener('lab:themechange',renderAll);

      hit=(x,y)=>(s.explodeK||0)>0.05?null:(Math.hypot(x-(97+C.flight(s.t,s.real).distance*315),y-72)<32?0:null);
      move=(_,x)=>{const d=clamp((x-97)/315,0,1)*2;scrub(d<.5?Math.sqrt(2*d):d<1.5?d+.5:3-Math.sqrt(2*(2-d)));renderAll();};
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
