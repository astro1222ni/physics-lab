/* 114 學測第 22 題：飛到火星的平均速率（單選 C，答對率 61%）。內容由 compose.py 和 tracks 合併。 */
(() => {
  const S=String.raw, K=ExamScene.kit, {T,sci,label,line,arrow,box,mark,seg,sciText,sciHTML}=K, C=K.colors, P=ExamPhysics;
  Exam114.add(22,{
    lab:'doppler',labName:['都卜勒效應（下一題用到）','Doppler effect (used in question 23)'],
    group:['第 22–23 題題組','Passage for questions 22–23'],open:true,
    passage:Exam114.questions[23].passage,
    ask:[S`假設太空船飛行的距離與從火星傳訊到地球的距離大致相同，則該太空船的平均飛行速率約為多少？（真空中的光速約為 \(3\times10^{8}\ \mathrm{m/s}\)）`,S`Assume the distance the spacecraft flies is about the same as the distance a signal travels from Mars to Earth. About what is the spacecraft’s average speed? (Speed of light in vacuum \(\approx3\times10^{8}\ \mathrm{m/s}\).)`],
    choices:['10','10^{2}','10^{4}','10^{6}','10^{8}'].map(v=>[S`\(`+v+S`\ \mathrm{m/s}\)`,S`\(`+v+S`\ \mathrm{m/s}\)`]),
    key:'C',rate:61,shares:[3,9,61,18,9],
    hint:['距離：電磁波跑 10 分鐘的路。時間：200 天。兩個時間都要換成「秒」。','Distance: how far light goes in 10 minutes. Time: 200 days. Put both times in seconds.'],
    hands:['換算天數與光分鐘','Days and light-minutes'],mid:'path',
    caption:['電磁波 10 分鐘的路，太空船飛 200 天','Light covers it in 10 minutes; the spacecraft takes 200 days'],
    focus:/分鐘|秒|60 倍|光速|距離|平均速率|路徑長|位移|子彈|3 萬倍|數量級|86400|minutes?|seconds?|60 times|speed of light|distance|average speed|path length|displacement|bullet|30,000|order of magnitude/i,
    groups:{wrong:['只換到分鐘','Stopped at minutes'],solve:['距離與時間','Distance and time'],path:['速率還是速度','Speed or velocity'],feel:['這有多快','How fast is that'],trick:['一天約 8.64 萬秒','A day is 86,400 s']},
    board:{wrong:S`200\times24\times60=2.88\times10^{5}\;?`,solve:S`d=ct,\quad v=\dfrac{d}{t}`,path:S`\dfrac{s}{\Delta t}\ \ge\ \dfrac{|\Delta\vec x|}{\Delta t}`,feel:S`v\approx1\times10^{4}\ \mathrm{m/s}`,trick:S`86400\ \mathrm s\approx10^{5}\ \mathrm s`},
    specific:{Q22_10:S`\dfrac{1.8\times10^{11}}{2.88\times10^{5}}\approx6\times10^{5}\to10^{6}\;(\mathrm D)`,Q22_12:S`d=3\times10^{8}\times600=1.8\times10^{11}\ \mathrm m`,Q22_13:S`t=200\times24\times3600\approx1.7\times10^{7}\ \mathrm s`,Q22_14:S`v=\dfrac{1.8\times10^{11}}{1.7\times10^{7}}\approx1\times10^{4}\ \mathrm{m/s}\quad\boxed{C}`,Q22_24:S`200\times10^{5}\ \mathrm s=2\times10^{7}\ \mathrm s`}
  });
  function mars(g,x,y,r){
    g.save();
    const glow=g.createRadialGradient(x,y,r*.8,x,y,r*1.4);
    glow.addColorStop(0,'rgba(255,138,101,0.34)');glow.addColorStop(1,'rgba(255,138,101,0)');
    g.fillStyle=glow;g.beginPath();g.arc(x,y,r*1.4,0,Math.PI*2);g.fill();
    const grad=g.createRadialGradient(x-r*.38,y-r*.4,r*.08,x,y,r);
    grad.addColorStop(0,'#ffd0b3');grad.addColorStop(.48,'#d96040');grad.addColorStop(1,'#4d160e');
    g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=grad;g.fill();
    g.strokeStyle='rgba(255,196,168,0.55)';g.lineWidth=1;g.stroke();
    g.restore();
  }
  function signal(g,x0,x1,y,t,color=C.teal){
    g.save();g.shadowColor=color;g.shadowBlur=7;
    g.beginPath();for(let x=x0;x<=x1;x+=2){const yy=y+Math.sin((x-t*60)/7)*4.2;x===x0?g.moveTo(x,yy):g.lineTo(x,yy);}g.strokeStyle=color;g.lineWidth=2;g.stroke();
    g.restore();
  }
  function paint(g,s){
    const r=s.row,k=s.part,id=s.id;
    if(s.hands)return hands(g,s);
    if(r==='wrong'){
      label(g,T('選 D 的算法','How choice D happens'),20,34,C.red,17);
      sci(g,T('200 天 × 24 × 60 = 2.88×10^{5} 分','200 d × 24 × 60 = 2.88×10^{5} min'),26,82,C.white,19);
      if(id==='Q22_09'&&k>.45||id==='Q22_10'){label(g,T('忘了再 × 60 變成秒','forgot × 60 to get seconds'),26,120,C.red,18);}
      if(id==='Q22_10'){sci(g,'v = 1.8×10^{11} ÷ 2.88×10^{5} ≈ 6×10^{5}',26,170,C.gold,18);if(k>.4){sci(g,T('→ 10^{6}（D），大了 60 倍','→ 10^{6} (D), 60 times too big'),26,210,C.red,18);mark(g,360,204,false,10);}}
      return;
    }
    if(r==='solve'){
      K.earth(g,38,58,20);mars(g,422,58,14);signal(g,62,404,58,s.t,C.teal);
      label(g,T('地球','Earth'),38,100,C.faint,13,'center');label(g,T('火星','Mars'),422,100,C.faint,13,'center');
      label(g,T('10 分鐘 = 600 s','10 min = 600 s'),230,40,C.teal,15,'center');
      if(id==='Q22_11'){label(g,T('先算距離','Distance first'),230,160,C.gold,24,'center');return;}
      sci(g,'d = c t = 3×10^{8} × 600',24,140,C.white,18);sci(g,'= 1.8×10^{11} m',60,170,id==='Q22_12'?C.gold:C.white,19);
      if(id==='Q22_12')return;
      sci(g,T('t = 200×24×3600 ≈ 1.7×10^{7} s','t = 200×24×3600 ≈ 1.7×10^{7} s'),24,206,id==='Q22_13'?C.gold:C.white,17);
      if(id==='Q22_13')return;
      sci(g,'v = d ÷ t ≈ 1×10^{4} m/s',24,240,C.green,19);if(k>.6){label(g,T('答案 C','Answer C'),330,240,C.green,18);mark(g,422,234,true,10);}
      return;
    }
    if(r==='path'){
      K.earth(g,60,170,20);mars(g,400,90,14);
      line(g,60,170,400,90,C.faint,2,[6,4]);label(g,T('位移','displacement'),236,152,C.faint,15,'center');
      const t=id==='Q22_15'?0:id==='Q22_16'?seg(k,0,.8):1;
      g.beginPath();for(let i=0;i<=60*t;i++){const u=i/60,x=60+340*u,y=170-80*u-Math.sin(Math.PI*u)*95;i?g.lineTo(x,y):g.moveTo(x,y);}g.strokeStyle=C.gold;g.lineWidth=3;g.stroke();
      if(t>.98)label(g,T('路徑長','path length'),230,92,C.gold,17,'center');
      if(id!=='Q22_15')sci(g,T('路徑長 ≥ |位移|','path ≥ |displacement|'),20,232,C.white,17);
      if(id==='Q22_17'){sci(g,T('速率 = 路徑長 ÷ t','speed = path ÷ t'),250,214,C.gold,15);sci(g,T('速度 = 位移 ÷ t','velocity = displacement ÷ t'),250,240,C.faint,15);}
      return;
    }
    if(r==='feel'){
      const X=v=>30+(Math.log10(v)-2)*58;line(g,X(100),196,X(1e9),196,C.white,2);
      for(let e=2;e<=9;e++){line(g,X(10**e),190,X(10**e),202,C.white,1.5);sci(g,'10^{'+e+'}',X(10**e),222,C.faint,13,'center');}
      label(g,'m/s',448,244,C.faint,13,'right');
      for(const [v,zh,en,c,y] of [[1e3,'步槍子彈','rifle bullet',C.faint,150],[1.04e4,'太空船','spacecraft',C.gold,110],[3e8,'光','light',C.teal,150]]){line(g,X(v),y+8,X(v),190,c,1.5,[3,3]);K.dot(g,X(v),196,6,c);label(g,T(zh,en),X(v),y,c,16,'center');}
      if(k>.3&&id==='Q22_20'){label(g,'× 10',(X(1e3)+X(1.04e4))/2,180,C.gold,14,'center');label(g,T('÷ 3 萬','÷ 30,000'),(X(1.04e4)+X(3e8))/2,180,C.teal,14,'center');}
      if(id==='Q22_21'){box(g,X(1.04e4)-24,36,190,40,10,'#ffd17e22','#ffd17e');label(g,T('我真的盡力了……','I really tried…'),X(1.04e4)-12,62,C.gold,17);}
      return;
    }
    if(r==='trick'){
      label(g,T('秒殺：估數量級','Shortcut for orders of magnitude'),20,34,C.gold,18);
      sci(g,T('1 天 = 86400 s ≈ 10^{5} s','1 day = 86400 s ≈ 10^{5} s'),26,86,C.white,22);
      if(id!=='Q22_23')sci(g,T('200 天 ≈ 2×10^{7} s','200 days ≈ 2×10^{7} s'),26,130,C.white,22);
      if(id==='Q22_25'){box(g,20,160,420,62,10,'#ff8a8022','#ff8a80');label(g,T('只能估數量級！','Only for orders of magnitude!'),34,186,C.red,17);label(g,T('要兩位有效數字 → 乘 86400','Need 2 sig. figs → use 86400'),34,212,C.white,16);}
      return;
    }
  }
  // 能動手的圖（2D 退路，含窄螢幕單行大字分層拆解）
  const L=(zh,en)=>window.LabSettings&&LabSettings.lang==='en'?en:T(zh,en);
  function speedScaleRatios(v){
    const bRaw=v/1000;
    const bStr=bRaw>=10?String(Math.round(bRaw)):String(+bRaw.toFixed(1));
    const cRaw=3e8/Math.max(1,v);
    const cNum=cRaw>=10000?Math.round(cRaw/100)*100:cRaw>=1000?Math.round(cRaw/10)*10:Math.max(1,Math.round(cRaw));
    return {bStr,cStr:String(cNum)};
  }
  function handsExploded2D(g,s,ez){
    const {distance,time,speed}=P.trip(s.lm,s.days),v=s.minutes?speed*60:speed,mag=P.magnitude(v);
    const narrow=!!s.narrow2d,scx=narrow?.80:1,cx=narrow?84:104;
    const lerp=(a,b)=>a+(b-a)*ez;
    const y1=lerp(66,28),y2=lerp(96,76),y3=lerp(126,125),y4=lerp(156,174),y5=lerp(192,222);

    g.save();g.globalAlpha=.34*ez;
    line(g,cx,y1+12,cx,y5-12,s.minutes?C.red:'#7ef3df',1.3,[4,3]);
    g.restore();

    g.save();
    if(narrow){g.translate(cx,0);g.scale(scx,1);g.translate(-cx,0);}
    // 1. 光速傳訊定距離
    K.earth(g,cx-62,y1,11);mars(g,cx+62,y1,8);signal(g,cx-47,cx+50,y1,0,C.teal);
    // 2. 時間換算閘門
    box(g,cx-66,y2-12,132,24,5,s.minutes?'#2c1218ee':'#0b2830ee',s.minutes?C.red:C.teal,1.4);
    label(g,s.minutes?'×24×60 (min)':'×24×60×60 (s)',cx,y2+4,s.minutes?C.red:C.white,11,'center');
    // 3. 彎曲路徑長 vs 直線位移
    line(g,cx-60,y3+7,cx+60,y3+7,C.faint,1.4,[4,3]);
    g.beginPath();for(let i=0;i<=24;i++){const u=i/24;const px=cx-60+120*u,py=y3+7-Math.sin(Math.PI*u)*18;i?g.lineTo(px,py):g.moveTo(px,py);}
    g.strokeStyle=C.gold;g.lineWidth=2.2;g.stroke();
    K.spacecraft(g,cx+6,y3-10);
    // 4. 平均速率判讀框
    box(g,cx-64,y4-12,128,24,5,'#091a26ee',s.minutes?C.red:C.green,1.4);
    sci(g,'10^{'+mag+'} m/s',cx,y4+5,s.minutes?C.red:C.green,12.5,'center');
    // 5. 對數速率尺 10^2..10^9
    const X=e=>cx-68+(e-2)*19.4;
    line(g,X(2),y5,X(9),y5,C.white,1.6);
    for(const e of [3,4,6,8])line(g,X(e),y5-4,X(e),y5+4,C.faint,1.2);
    K.dot(g,X(3),y5,3.2,C.faint);K.dot(g,X(8.48),y5,3.2,C.teal);
    K.dot(g,X(K.clamp(Math.log10(v),2,9)),y5,4.6,s.minutes?C.red:C.gold);
    g.restore();

    g.save();g.globalAlpha=ez;
    const bx=narrow?174:208,bw=narrow?278:244,bh=narrow?34:34,fsz=narrow?14.4:12.6;
    const tag=!s.minutes&&mag===4?L('（正解 C）',' (choice C)'):s.minutes&&mag===6?L('（錯選 D）',' (trap D)'):'';
    const {bStr:b2,cStr:c2}=speedScaleRatios(v);
    const rows=[
      [y1,cx+72*scx,C.teal,L('1. 距離 d = '+sciText(distance)+' m','1. Dist d = '+sciText(distance)+' m')],
      [y2,cx+70*scx,s.minutes?C.red:C.teal,s.minutes?L('2. 陷阱：停在分鐘（漏 ×60）','2. Trap: min only (no ×60)'):L('2. 時間 t = '+sciText(time)+' s','2. Time t = '+sciText(time)+' s')],
      [y3,cx+66*scx,C.gold,L('3. 速率 = 路徑長 ÷ 時間','3. Speed = path ÷ time')],
      [y4,cx+68*scx,s.minutes?C.red:C.green,L('4. v ≈ '+sciText(v)+' → 10^{'+mag+'}'+tag,'4. v ≈ '+sciText(v)+' → 10^{'+mag+'}'+tag)],
      [y5,cx+72*scx,C.faint,s.minutes?L('5. 少除 60 → 暴增 60 倍','5. Forgot ×60 → 60× too big'):L('5. 約子彈 '+b2+' 倍、光速 1/'+c2,'5. ≈'+b2+'× bullet, c/'+c2)]
    ];
    rows.forEach(([ry,x0,col,txt],idx)=>{
      line(g,x0,ry,bx-3,ry,col,1.2,[3,2]);
      box(g,bx,ry-bh/2,bw,bh,6,idx===3?'#0b2630f0':'#081724eb',col,idx===3?1.5:1.1);
      sci(g,txt,bx+8,ry+5,col,fsz);
    });
    g.restore();
  }

  function hands(g,s){
    if(g&&g.canvas&&g.canvas.hidden)return;
    const ez=s.explodeK||0;
    if(ez>.001)return handsExploded2D(g,s,ez);
    const {distance,time,speed}=P.trip(s.lm,s.days),v=s.minutes?speed*60:speed;
    K.earth(g,32,52,16);mars(g,250,52,11);signal(g,52,236,52,s.phase,C.teal);label(g,s.lm+T(' 光分鐘',' light-min'),144,30,C.teal,14,'center');
    line(g,270,16,270,234,'#35505f');
    sci(g,'d = '+sciText(distance)+' m',20,104,C.white,16);
    sci(g,'t = '+(s.minutes?sciText(s.days*1440)+T(' 分（錯）',' min (wrong)'):sciText(time)+' s'),20,136,s.minutes?C.red:C.white,16);
    sci(g,'v = '+sciText(v)+' m/s',20,176,C.gold,20);
    sci(g,T('數量級 10^{','order 10^{')+P.magnitude(v)+'}',20,212,P.magnitude(v)===4?C.green:C.red,17);
    const X=e=>284+(e-2)*22;line(g,X(2),200,X(9),200,C.faint,1.5);for(let e=2;e<=9;e++){line(g,X(e),195,X(e),205,C.faint,1);sci(g,'10^{'+e+'}',X(e),222,C.faint,10,'center');}
    K.dot(g,X(Math.log10(v)),200,6,C.gold);label(g,T('子彈','bullet'),X(3),182,C.faint,11,'center');label(g,T('光','light'),X(8.48),182,C.teal,11,'center');
  }

  // =========================================================================
  // Three.js 真 3D 360° 旋轉與五層空間拆解舞台（支援 114-q22.glb 與 ?glb=0 程序幾何退路）
  // =========================================================================
  function buildProceduralQ22Parts(THREE, disposable){
    const mk=(geo,mat)=>{if(geo)disposable.push(geo);if(mat)disposable.push(mat);return new THREE.Mesh(geo,mat);};
    const earthMat=new THREE.MeshStandardMaterial({color:0x2478b8,roughness:0.32,metalness:0.12});
    const marsMat=new THREE.MeshStandardMaterial({color:0xd45834,roughness:0.52,metalness:0.08});
    const goldMat=new THREE.MeshStandardMaterial({color:0xebb83d,roughness:0.25,metalness:0.86});
    const solarMat=new THREE.MeshStandardMaterial({color:0x1b4fb0,roughness:0.22,metalness:0.60});
    const silverMat=new THREE.MeshStandardMaterial({color:0xc4d2de,roughness:0.26,metalness:0.84});
    const cyanMat=new THREE.MeshStandardMaterial({color:0x5ce8f5,roughness:0.18,metalness:0.25});
    const slateMat=new THREE.MeshStandardMaterial({color:0x1b2b3a,roughness:0.38,metalness:0.62});
    const greenMat=new THREE.MeshStandardMaterial({color:0x48d694,roughness:0.28,metalness:0.45});
    disposable.push(earthMat,marsMat,goldMat,solarMat,silverMat,cyanMat,slateMat,greenMat);

    const earth=new THREE.Group();
    earth.add(mk(new THREE.SphereGeometry(0.34,24,16),earthMat));
    const eqG=new THREE.TorusGeometry(0.41,0.009,6,28);eqG.rotateX(1.3);earth.add(mk(eqG,cyanMat));

    const marsG=new THREE.Group();
    marsG.add(mk(new THREE.SphereGeometry(0.25,22,14),marsMat));

    const probe=new THREE.Group();
    const busG=new THREE.CylinderGeometry(0.11,0.11,0.26,6);busG.rotateZ(Math.PI/2);probe.add(mk(busG,goldMat));
    const noseG=new THREE.ConeGeometry(0.10,0.13,12);noseG.rotateZ(-Math.PI/2);noseG.translate(0.19,0,0);probe.add(mk(noseG,silverMat));
    const wingL=new THREE.BoxGeometry(0.16,0.015,0.36);wingL.translate(-0.01,0,-0.32);probe.add(mk(wingL,solarMat));
    const wingR=new THREE.BoxGeometry(0.16,0.015,0.36);wingR.translate(-0.01,0,0.32);probe.add(mk(wingR,solarMat));

    const beam=new THREE.Group();
    const bCore=new THREE.CylinderGeometry(0.014,0.014,1.0,10);bCore.rotateZ(Math.PI/2);beam.add(mk(bCore,cyanMat));
    [-0.32,-0.10,0.12,0.34].forEach(px=>{
      const rg=new THREE.TorusGeometry(0.05,0.009,6,16);rg.rotateY(Math.PI/2);rg.translate(px,0,0);beam.add(mk(rg,cyanMat));
    });

    const scaleObj=new THREE.Group();
    const railG=new THREE.BoxGeometry(3.04,0.075,0.34);railG.translate(0,-0.02,0);scaleObj.add(mk(railG,slateMat));
    for(let e=2;e<=9;e++){
      const tx=-1.40+(e-2)*0.40;
      const tk=new THREE.BoxGeometry(0.022,0.026,0.24);tk.translate(tx,0.028,0);
      scaleObj.add(mk(tk,e===4?greenMat:silverMat));
    }
    const bulG=new THREE.ConeGeometry(0.032,0.16,10);bulG.rotateZ(-Math.PI/2);bulG.translate(-1.00,0.10,-0.05);scaleObj.add(mk(bulG,goldMat));
    const lgtG=new THREE.ConeGeometry(0.05,0.20,8);lgtG.translate(1.19,0.12,-0.05);scaleObj.add(mk(lgtG,cyanMat));

    return {EarthGlobe:earth,MarsGlobe:marsG,MarsProbe:probe,SignalBeam:beam,SpeedScale:scaleObj};
  }

  function buildQ22Scene3D(ctx,s,trFn){
    const THREE=ctx.THREE,scene=ctx.scene,camera=ctx.camera,orbit=ctx.orbit,clamp=K.clamp;
    const disposable=[];
    const track=(geo,mat)=>{if(geo)disposable.push(geo);if(mat)disposable.push(mat);return new THREE.Mesh(geo,mat);};

    const srcParts=(!ctx.isFallback&&ctx.parts&&ctx.parts.EarthGlobe&&ctx.parts.MarsGlobe&&ctx.parts.MarsProbe&&ctx.parts.SignalBeam&&ctx.parts.SpeedScale)
      ?ctx.parts
      :buildProceduralQ22Parts(THREE,disposable);
    const clonePart=p=>ctx.isFallback?p.clone(true):p.clone(true);

    // ── 主行星與航線組（組裝態呈現完整地火航線；拆解態縮尺升至第 1 層「光速定距離」） ──
    const layer1=new THREE.Group();
    const earthMain=clonePart(srcParts.EarthGlobe);
    const marsMain=clonePart(srcParts.MarsGlobe);
    const signalMain=clonePart(srcParts.SignalBeam);
    layer1.add(earthMain,marsMain,signalMain);
    scene.add(layer1);

    // 組裝態彎曲霍曼轉移金色航線與探測船（拆解時平滑移至第 3 層「路徑長 vs 位移」）
    const layer3=new THREE.Group();
    const arcMat=new THREE.MeshBasicMaterial({color:0xffd17e});disposable.push(arcMat);
    const arcSegs=28,arcPts=[];
    for(let i=0;i<=arcSegs;i++){
      const u=i/arcSegs;
      arcPts.push(new THREE.Vector3(-1+2*u,Math.sin(Math.PI*u)*0.52,-Math.sin(Math.PI*u)*0.22));
    }
    const arcCurve=new THREE.CatmullRomCurve3(arcPts);
    const arcGeo=new THREE.TubeGeometry(arcCurve,32,0.018,8,false);
    const arcMesh=track(arcGeo,arcMat);
    const probeMain=clonePart(srcParts.MarsProbe);

    // 拆解態第 3 層專屬：下方直線位移對照虛線桿與箭頭
    const dispGroup=new THREE.Group();
    const dispMat=new THREE.MeshBasicMaterial({color:0x8fa8b8,transparent:true,opacity:0.75});disposable.push(dispMat);
    const segGeo=new THREE.CylinderGeometry(0.010,0.010,0.13,6);segGeo.rotateZ(Math.PI/2);disposable.push(segGeo);
    for(let dx=-0.82;dx<=0.76;dx+=0.22){
      const dash=new THREE.Mesh(segGeo,dispMat);dash.position.set(dx,0,0);dispGroup.add(dash);
    }
    const dispTip=track(new THREE.ConeGeometry(0.036,0.10,10),dispMat);
    dispTip.rotation.z=-Math.PI/2;dispTip.position.set(0.94,0,0);
    dispGroup.add(dispTip);

    layer3.add(arcMesh,probeMain,dispGroup);
    scene.add(layer3);

    // ── 拆解專屬層組（ez > 0.01 時顯示） ──
    const explodeOnly=new THREE.Group();
    scene.add(explodeOnly);

    // 第 2 層：飛行時間換算閘門（Days → ×24 h → ×60 min → ×60 s）
    const layer2=new THREE.Group();
    const gateBase=track(new THREE.BoxGeometry(2.06,0.08,0.44),new THREE.MeshStandardMaterial({color:0x122433,roughness:0.38,metalness:0.62}));
    gateBase.position.y=-0.05;
    layer2.add(gateBase);
    const blockGeo=new THREE.BoxGeometry(0.46,0.16,0.28);disposable.push(blockGeo);
    const okBlockMat=new THREE.MeshStandardMaterial({color:0x1c6b64,roughness:0.30,metalness:0.48});
    const secBlockMat=new THREE.MeshStandardMaterial({color:0x228b7d,roughness:0.28,metalness:0.52});
    disposable.push(okBlockMat,secBlockMat);
    const blkDay=new THREE.Mesh(blockGeo,okBlockMat);blkDay.position.set(-0.66,0.07,0);
    const blkMin=new THREE.Mesh(blockGeo,okBlockMat);blkMin.position.set(0,0.07,0);
    const blkSec=new THREE.Mesh(blockGeo,secBlockMat);blkSec.position.set(0.66,0.07,0);
    // 選 D 陷阱紅色禁止斜槓環
    const trapRingGrp=new THREE.Group();
    const trapMat=new THREE.MeshBasicMaterial({color:0xff756b});disposable.push(trapMat);
    const trapTorus=track(new THREE.TorusGeometry(0.20,0.024,8,24),trapMat);
    const trapSlash=track(new THREE.CylinderGeometry(0.020,0.020,0.38,8),trapMat);
    trapSlash.rotation.z=Math.PI/4;
    trapRingGrp.add(trapTorus,trapSlash);
    trapRingGrp.position.set(0.66,0.12,0.16);
    layer2.add(blkDay,blkMin,blkSec,trapRingGrp);
    explodeOnly.add(layer2);

    // 第 4 層：平均速率與 √10 數量級判讀儀
    const layer4=new THREE.Group();
    const judgePlate=track(new THREE.CylinderGeometry(0.76,0.82,0.08,32),new THREE.MeshStandardMaterial({color:0x102230,roughness:0.36,metalness:0.58}));
    const judgeRingMat=new THREE.MeshBasicMaterial({color:0x4ade80});
    const judgeRing=track(new THREE.TorusGeometry(0.62,0.022,8,36),judgeRingMat);
    judgeRing.rotation.x=Math.PI/2;judgeRing.position.y=0.045;
    const speedPillarMat=new THREE.MeshStandardMaterial({color:0xffd17e,roughness:0.25,metalness:0.75});
    const speedPillar=track(new THREE.CylinderGeometry(0.16,0.18,0.28,20),speedPillarMat);
    speedPillar.position.y=0.18;
    layer4.add(judgePlate,judgeRing,speedPillar);
    explodeOnly.add(layer4);

    // 第 5 層：立體宇宙速率對數尺 SpeedScale（10^2..10^9 m/s）＋動態速率游標球
    const layer5=new THREE.Group();
    const scaleModel=clonePart(srcParts.SpeedScale);
    const cursorMat=new THREE.MeshBasicMaterial({color:0xffd17e});
    const cursorBall=track(new THREE.SphereGeometry(0.088,16,12),cursorMat);
    const cursorStem=track(new THREE.CylinderGeometry(0.016,0.016,0.18,8),cursorMat);
    const cursorGrp=new THREE.Group();
    cursorBall.position.y=0.22;cursorStem.position.y=0.11;
    cursorGrp.add(cursorBall,cursorStem);
    layer5.add(scaleModel,cursorGrp);
    explodeOnly.add(layer5);

    // 貫穿五層的推導主軸細光線
    const spineMat=new THREE.MeshBasicMaterial({color:0x7ef3df,transparent:true,opacity:0});
    const spine=track(new THREE.CylinderGeometry(0.012,0.012,3.42,8),spineMat);
    spine.position.set(0,1.15,0);
    explodeOnly.add(spine);

    // 將探測船精確定位在曲線 u=0.54 處並讓 +X 船頭嚴格對齊飛行切線朝向火星
    const uProbe=0.54;
    const ptProbe=arcCurve.getPoint(uProbe);
    const tanProbe=arcCurve.getTangent(uProbe).normalize();
    const probeQuat=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1,0,0),tanProbe);

    let lastEz=-1,lastWide=null;

    function calcTrip(){
      const {distance,time,speed}=P.trip(s.lm,s.days);
      const shownT=s.minutes?s.days*1440:time;
      const v=s.minutes?speed*60:speed;
      const mag=P.magnitude(v);
      return {distance,time,shownT,speed,v,mag};
    }

    function updateScene(u){
      const ez=clamp(u&&typeof u.ez==='number'?u.ez:(s.explodeK||0),0,1);
      const wideNow=!(u&&u.wide===false);
      const m=calcTrip();

      // 組裝態行星半跨距隨光分鐘數 (3..22) 動態微伸縮；拆解態固定緊湊跨距 1.02
      const halfSpanAssembled=0.92+(s.lm-3)*0.032;
      const halfSpan=halfSpanAssembled*(1-ez)+0.96*ez;

      // 第 1 層（組裝主行星與光速束 ↔ 拆解頂層 y=2.84）
      const yL1=0.0*(1-ez)+2.84*ez;
      const planetScale=1.0*(1-ez)+0.66*ez;
      layer1.position.set(0,yL1,0);
      earthMain.position.set(-halfSpan,0,0);
      earthMain.scale.setScalar(planetScale);
      marsMain.position.set(halfSpan,0,0);
      marsMain.scale.setScalar(planetScale);

      const beamLen=Math.max(0.4,halfSpan*2-(0.56*planetScale));
      signalMain.position.set(0,-0.04*(1-ez),0.06*(1-ez));
      signalMain.scale.set(beamLen,1,1);

      // 第 3 層（組裝態彎曲轉移航線與探測船 ↔ 拆解第 3 層 y=1.16）
      const yL3=0.04*(1-ez)+1.16*ez;
      const arcSpan=halfSpan*(1-ez)+0.96*ez;
      layer3.position.set(0,yL3,0);
      arcMesh.scale.set(arcSpan,1.0*(1-ez)+0.78*ez,1.0*(1-ez)+0.72*ez);
      probeMain.position.set(ptProbe.x*arcSpan,ptProbe.y*(1.0*(1-ez)+0.78*ez),ptProbe.z*(1.0*(1-ez)+0.72*ez));
      probeMain.quaternion.copy(probeQuat);
      probeMain.scale.setScalar(0.95*(1-ez)+0.82*ez);
      dispGroup.visible=ez>0.18;

      // 拆解專屬層（第 2、4、5 層）
      explodeOnly.visible=ez>0.01;
      if(ez>0.01){
        const us=0.40+0.60*ez;
        layer2.position.set(0,2.00*ez,0);layer2.scale.setScalar(us);
        layer4.position.set(0,0.32*ez,0);layer4.scale.setScalar(us);
        layer5.position.set(0,-0.58*ez,0);layer5.scale.setScalar(us);

        // 第 2 層：分鐘陷阱時第 3 級 ×60 秒模塊彈開歪斜並顯示紅色禁止環
        if(s.minutes){
          blkSec.position.set(0.76,0.18,0.06);
          blkSec.rotation.set(0.18,0,-0.38);
          secBlockMat.color.setHex(0x6e242a);
          trapRingGrp.visible=true;
        }else{
          blkSec.position.set(0.66,0.07,0);
          blkSec.rotation.set(0,0,0);
          secBlockMat.color.setHex(0x228b7d);
          trapRingGrp.visible=false;
        }

        // 第 4 層：數量級判讀柱高度與綠／紅燈環
        const okC=!s.minutes&&m.mag===4;
        judgeRingMat.color.setHex(s.minutes?0xff756b:(okC?0x4ade80:0x7ef3df));
        speedPillarMat.color.setHex(s.minutes?0xff756b:0xffd17e);
        speedPillar.scale.y=s.minutes?1.55:0.95;
        speedPillar.position.y=0.04+0.14*speedPillar.scale.y;

        // 第 5 層：對數尺動態游標位置 x = -1.40 + (log10(v) - 2) * 0.40
        const logV=clamp(Math.log10(Math.max(100,m.v)),2,9);
        cursorGrp.position.set(-1.40+(logV-2)*0.40,0,0.06);
        cursorMat.color.setHex(s.minutes?0xff756b:(okC?0x4ade80:0xffd17e));

        spineMat.color.setHex(s.minutes?0xff8a80:0x7ef3df);
        spineMat.opacity=0.28*ez;
      }

      // 隨拆解進度與寬窄螢幕自動拉近／調整鏡頭（窄螢幕適度拉近並完整框入頂層地球與底層對數尺）
      if(orbit&&camera&&(Math.abs(ez-lastEz)>0.002||lastWide!==wideNow)){
        lastEz=ez;lastWide=wideNow;
        const tgtX=wideNow?0:-0.24*ez;
        const tgtY=0.14*(1-ez)+(wideNow?1.15:1.42)*ez;
        const baseDist=wideNow?(5.65*(1-ez)+7.85*ez):(4.55*(1-ez)+7.45*ez);
        const dir=camera.position.clone().sub(orbit.target);
        if(dir.lengthSq()<1e-4)dir.set(0,1.8,5.6);
        dir.normalize().multiplyScalar(baseDist);
        orbit.target.set(tgtX,tgtY,0);
        camera.position.copy(orbit.target).add(dir);
        orbit.update();
      }
    }

    function buildCallouts(u){
      const ez=clamp(u&&typeof u.ez==='number'?u.ez:(s.explodeK||0),0,1);
      const m=calcTrip();
      const [dM,dE]=K.sciParts(m.distance,1);
      const [tM,tE]=K.sciParts(m.shownT,1);
      const [vM,vE]=K.sciParts(m.v,1);
      const halfSpan=0.92+(s.lm-3)*0.032;

      // 組裝態：上下兩張單行對稱浮標（上方探測船速率、下方光速傳訊距離，零交叉、零折行）
      if(ez<0.12){
        const tagC=!s.minutes&&m.mag===4?trFn('正解 C','Choice C'):trFn('路徑速率','Path speed');
        const tagD=s.minutes&&m.mag===6?trFn('錯選 D','Trap D'):trFn('大 60 倍','60× big');
        return [
          {
            pos:[ptProbe.x*halfSpan+0.12,0.52,0],
            color:s.minutes?'#ff8a80':'#ffd97d',
            highlight:true,
            title:s.minutes
              ?trFn('陷阱：只換成分鐘（'+s.days+' 天）','Trap: minutes only ('+s.days+' d)')
              :trFn('太空船飛行（'+s.days+' 天）','Spacecraft flight ('+s.days+' d)'),
            formula:'v\\approx'+vM+'\\times10^{'+vE+'}\\Rightarrow10^{'+m.mag+'}\\ \\mathrm{m/s}',
            sub:s.minutes?tagD:tagC
          },
          {
            pos:[halfSpan*0.48,-0.06,0.06],
            color:'#7ef3df',
            title:trFn('電磁波傳訊（'+s.lm+' 光分鐘）','Radio signal ('+s.lm+' light-min)'),
            formula:'d=ct\\approx'+dM+'\\times10^{'+dE+'}\\ \\mathrm{m}',
            sub:trFn('光速跑 '+(s.lm*60)+' s','Light × '+(s.lm*60)+' s')
          }
        ];
      }

      // 拆解態：五層距離、時間閘門、路徑vs位移、數量級與對數尺銳利浮標（全單行零孤字換行）
      const okC=!s.minutes&&m.mag===4;
      const logV=clamp(Math.log10(Math.max(100,m.v)),2,9);
      const xCursor=-1.40+(logV-2)*0.40;
      const {bStr,cStr}=speedScaleRatios(m.v);
      return [
        {
          onlyExploded:true,
          pos:[0.88,2.84,0],
          color:'#7ef3df',
          title:trFn('光速傳訊定距離（'+s.lm+' 分鐘）','Distance via light ('+s.lm+' min)'),
          formula:'d=ct\\approx'+dM+'\\times10^{'+dE+'}\\ \\mathrm{m}',
          sub:trFn('光速 × '+(s.lm*60)+' s','c × '+(s.lm*60)+' s')
        },
        {
          onlyExploded:true,
          pos:[0.86,2.04,0],
          color:s.minutes?'#ff8a80':'#5ef2cd',
          highlight:s.minutes,
          title:s.minutes
            ?trFn('陷阱：只換到分鐘（漏 ×60）','Trap: minutes only (no ×60)')
            :trFn('飛行時間換成秒（'+s.days+' 天）','Flight time in s ('+s.days+' d)'),
          formula:s.minutes
            ?'t_{\\rm min}\\approx'+tM+'\\times10^{'+tE+'}\\ \\mathrm{min}'
            :'t\\approx'+tM+'\\times10^{'+tE+'}\\ \\mathrm{s}',
          sub:s.minutes
            ?trFn('分母少 60 倍！','60× too small!')
            :trFn('1 天 ≈ 10^5 s','1 d ≈ 10^5 s')
        },
        {
          onlyExploded:true,
          pos:[0.84,1.22,0],
          color:'#ffd97d',
          title:trFn('路徑長 vs 直線位移','Path length vs displacement'),
          formula:'v=\\Delta s/\\Delta t\\ge|\\Delta\\vec{x}|/\\Delta t',
          sub:trFn('速率用路徑長','Use path length')
        },
        {
          onlyExploded:true,
          pos:[0.72,0.38,0],
          color:s.minutes?'#ff8a80':(okC?'#6fe0a8':'#7ef3df'),
          highlight:s.minutes||okC,
          title:s.minutes
            ?trFn('誤除分鐘：暴增 60 倍','Divided by min: 60× too big')
            :trFn('平均速率數量級判讀','Average speed magnitude'),
          formula:'v\\approx'+vM+'\\times10^{'+vE+'}\\Rightarrow10^{'+m.mag+'}\\ \\mathrm{m/s}',
          sub:s.minutes
            ?(m.mag===6?trFn('落入錯選 D！','Lands on trap D!'):trFn('偏大 60 倍！','Off by 60×!'))
            :(okC?trFn('正解 C','Choice C'):trFn('對應數量級','Order of magnitude'))
        },
        {
          onlyExploded:true,
          pos:[Math.max(0.45,xCursor), -0.48, 0.06],
          color:s.minutes?'#ff8a80':'#9cb6c2',
          title:trFn('宇宙速率對數尺（m/s）','Cosmic speed log scale (m/s)'),
          sub:s.minutes
            ?trFn('假速率飆至子彈 '+bStr+' 倍！','Fake v ≈ '+bStr+'× bullet!')
            :trFn('約子彈 '+bStr+' 倍快、光速 1/'+cStr,'≈ '+bStr+'× bullet, 1/'+cStr+' of c')
        }
      ];
    }

    return {
      update:updateScene,
      getCallouts:buildCallouts,
      dispose(){
        disposable.forEach(d=>{if(d&&typeof d.dispose==='function')d.dispose();});
      }
    };
  }

  ExamScene.add(22,{
    state:()=>({row:'',id:'',part:0,t:0,hands:false,lm:10,days:200,minutes:false,phase:0,seen:false,exploded:false,explodeK:0,narrow2d:false}),
    paint,
    preview(g){
      K.stars(g);K.earth(g,60,106,40);mars(g,402,106,26);signal(g,106,372,106,0,C.teal);
      g.save();g.translate(190,162);g.scale(1.4,1.4);g.translate(-190,-162);K.spacecraft(g,190,162);g.restore();arrow(g,222,162,318,162,C.gold,2.5,11);
      label(g,T('電磁波約 10 分鐘','Signal ≈ 10 minutes'),238,72,C.teal,21,'center');label(g,T('太空船約 200 天','Spacecraft ≈ 200 days'),238,208,C.gold,21,'center');
      sci(g,'c ≈ 3×10^{8} m/s',238,240,C.faint,18,'center');
    },
    lesson(s,p,part,t){s.row=p.row;s.id=p.id;s.part=part;s.t=t;},
    interactive({s,canvas,controls,range,toggle,btn,complete,render,root}){
      s.hands=true;let stage3d=null;
      const zhConv=str=>window.LabSettings&&LabSettings.lang==='zh-Hans'&&LabSettings.toHans?LabSettings.toHans(str):str;
      const tr2=(z,e)=>window.LabSettings&&LabSettings.lang==='en'?e:zhConv(z);
      const syncNarrow=()=>{if(canvas){const w=canvas.getBoundingClientRect().width;s.narrow2d=w>0&&w<500;}};
      const renderAll=()=>{
        syncNarrow();
        render();
        if(stage3d&&stage3d.isWebGL())stage3d.requestRender();
      };

      const force2D=typeof location!=='undefined'&&/[?&]webgl=0(?:&|$)/.test(location.search||'');
      const hasMount3D=!force2D&&!!(window.ExamExplodeKit&&typeof ExamExplodeKit.mount3DStage==='function');
      const expLabels=hasMount3D
        ?{off:['拆解 3D 距離與速率鏈','Explode 3D speed chain','拆解 3D 距离与速率链'],on:['組回 3D 地火航線','Reassemble 3D route','组回 3D 地火航线']}
        :{off:['拆解距離與速率鏈','Explode speed chain','拆解距离与速率链'],on:['組回地火航線','Reassemble route','组回地火航线']};
      const styleBtn=b=>{b.style.minHeight='44px';b.style.minWidth='44px';b.style.padding='6px 14px';};

      const exploder=window.ExamExplodeKit&&typeof ExamExplodeKit.bindExploder==='function'
        ?ExamExplodeKit.bindExploder({
            s:s,
            btn:btn,
            T:tr2,
            root:root,
            id:'q22-explode',
            labels:expLabels,
            render:renderAll
          })
        :null;
      const expBtn=exploder?exploder.button:btn(tr2(expLabels.off[0],expLabels.off[1]),b=>{
        s.exploded=!s.exploded;s.explodeK=s.exploded?1:0;
        b.setAttribute('aria-pressed',String(s.exploded));
        b.textContent=s.exploded?tr2(expLabels.on[0],expLabels.on[1]):tr2(expLabels.off[0],expLabels.off[1]);
        renderAll();
      });
      if(expBtn){expBtn.id='q22-explode';styleBtn(expBtn);expBtn.style.fontWeight='700';}

      const check=()=>{if(s.seen&&!s.minutes&&P.magnitude(P.trip(s.lm,s.days).speed)===4)complete();};
      const lmCtl=range(tr2('傳訊時間（光分鐘）','Signal time (light-minutes)'),3,22,10,v=>{
        s.lm=v;check();
        if(stage3d&&stage3d.isWebGL())stage3d.requestRender();
      });
      const dayCtl=range(tr2('飛行天數','Flight days'),100,400,200,v=>{
        s.days=v;check();
        if(stage3d&&stage3d.isWebGL())stage3d.requestRender();
      });
      const minBtn=toggle('只換成分鐘（選 D）','Minutes only (choice D)',v=>{
        s.minutes=v;if(v)s.seen=true;check();renderAll();
      });
      styleBtn(minBtn);

      const syncFallback2D=()=>{
        expLabels.off=['拆解距離與速率鏈','Explode speed chain','拆解距离与速率链'];
        expLabels.on=['組回地火航線','Reassemble route','组回地火航线'];
        if(expBtn)expBtn.textContent=s.exploded?tr2(expLabels.on[0],expLabels.on[1]):tr2(expLabels.off[0],expLabels.off[1]);
        syncNarrow();
        render();
      };

      const syncLang=()=>{
        const is3dOn=!!(stage3d&&stage3d.isWebGL());
        if(is3dOn){
          expLabels.off=['拆解 3D 距離與速率鏈','Explode 3D speed chain','拆解 3D 距离与速率链'];
          expLabels.on=['組回 3D 地火航線','Reassemble 3D route','组回 3D 地火航线'];
        }else{
          expLabels.off=['拆解距離與速率鏈','Explode speed chain','拆解距离与速率链'];
          expLabels.on=['組回地火航線','Reassemble route','组回地火航线'];
        }
        if(expBtn)expBtn.textContent=s.exploded?tr2(expLabels.on[0],expLabels.on[1]):tr2(expLabels.off[0],expLabels.off[1]);
        minBtn.textContent=tr2('只換成分鐘（選 D）','Minutes only (choice D)');
        const setRng=(ctl,txt)=>{
          const sp=ctl.input.parentElement&&ctl.input.parentElement.querySelector('span');
          if(sp)sp.textContent=txt;
          ctl.input.setAttribute('aria-label',txt);
        };
        setRng(lmCtl,tr2('傳訊時間（光分鐘）','Signal time (light-minutes)'));
        setRng(dayCtl,tr2('飛行天數','Flight days'));
        if(canvas)canvas.setAttribute('aria-label',tr2('換算天數與光分鐘','Days and light-minutes'));
        renderAll();
      };

      if(hasMount3D){
        stage3d=ExamExplodeKit.mount3DStage({
          root:root,
          canvas2D:canvas,
          controls:controls,
          state:s,
          T:tr2,
          id:'q22-3d',
          glbUrl:'assets/models/exam/114-q22.glb',
          camera:{pos:[0,1.75,5.65],narrowPos:[-0.28,2.05,5.85],narrowTarget:[-0.28,0.52,0],target:[0,0.14,0],fov:36},
          explodeBtn:expBtn,
          explodeLabels:expLabels,
          onFallbackRender:syncFallback2D,
          buildScene:ctx=>buildQ22Scene3D(ctx,s,tr2)
        });
      }
      if(!stage3d)syncFallback2D();

      addEventListener('lab:langchange',syncLang);
      addEventListener('lab:settingschange',syncLang);
      addEventListener('lab:themechange',renderAll);
      addEventListener('resize',syncNarrow);
      syncNarrow();
      return {};
    },
    read(s,output){
      const {distance,time,speed}=P.trip(s.lm,s.days);
      const v=s.minutes?speed*60:speed,mag=P.magnitude(v);
      const base='v = d ÷ t = '+sciHTML(distance)+' m ÷ '+(s.minutes?sciHTML(s.days*1440)+' min':sciHTML(time)+' s')+' = <b>'+sciHTML(v)+(s.minutes?'':' m/s')+'</b>　'+L('數量級','Order')+' 10<sup>'+mag+'</sup>'+(s.minutes?'　<b>'+L('（忘了再 × 60 換成秒）','(forgot × 60 for seconds)')+'</b>':'');
      let exp='';
      if(s.exploded){
        if(s.minutes){
          const dTag=mag===6?L('（錯選 D）',' (trap D)'):'';
          exp='<br>'+L(
            '分層拆解：電磁波 '+s.lm+' 分鐘跑出距離 d ≈ '+sciHTML(distance)+' m；若將 '+s.days+' 天只換成分鐘（'+sciHTML(s.days*1440)+' min）而漏乘 60 秒，分母少算 60 倍，除得數值暴增 60 倍至 '+sciHTML(v)+'，數量級落入 10<sup>'+mag+'</sup>'+dTag+'！',
            'Exploded chain: light covers d ≈ '+sciHTML(distance)+' m in '+s.lm+' min; stopping at minutes ('+sciHTML(s.days*1440)+' min) instead of seconds makes the denominator 60× too small, inflating the quotient 60× to '+sciHTML(v)+' and order 10<sup>'+mag+'</sup>'+dTag+'!'
          );
        }else{
          const cTag=mag===4?L('（正解 C）',' (choice C)'):'';
          const {bStr:br,cStr:cr}=speedScaleRatios(v);
          exp='<br>'+L(
            '分層拆解：先由光速定出距離 d = ct ≈ '+sciHTML(distance)+' m，再將 '+s.days+' 天完整換成 t ≈ '+sciHTML(time)+' s，路徑長除以時間得平均速率 v ≈ '+sciHTML(v)+' m/s，數量級為 10<sup>'+mag+'</sup> m/s'+cTag+'（約步槍子彈的 '+br+' 倍快、光速的 1/'+cr+'）。',
            'Exploded chain: light sets the distance d = ct ≈ '+sciHTML(distance)+' m, and '+s.days+' days converts to t ≈ '+sciHTML(time)+' s; dividing path length by time gives v ≈ '+sciHTML(v)+' m/s, order 10<sup>'+mag+'</sup> m/s'+cTag+' (≈ '+br+'× a rifle bullet, 1/'+cr+' of light speed).'
          );
        }
      }
      if(output._lastHtml!==base+exp){output._lastHtml=base+exp;output.innerHTML=base+exp;}
    }
  });
})();
/* tracks:start（build_tracks.py 產生，勿手改） */
ExamTracks.Q22=[
 {
  "id": "Q22_09",
  "row": "wrong",
  "duration": 5.86,
  "disp": "選 D 的人，常常是把 200 天換成分鐘就停了，忘了再乘 60 變成秒。",
  "en": "Those who chose D often turned 200 days into minutes and stopped, forgetting to multiply by 60 for seconds."
 },
 {
  "id": "Q22_10",
  "row": "wrong",
  "duration": 5.43,
  "disp": "分鐘拿來除，答案就大了 60 倍，剛好跑到 \\(10^{6}\\)。",
  "en": "Divide by minutes and the answer is 60 times too big, landing right on \\(10^{6}\\)."
 },
 {
  "id": "Q22_11",
  "row": "solve",
  "duration": 1.17,
  "disp": "先算距離。",
  "en": "First, the distance."
 },
 {
  "id": "Q22_12",
  "row": "solve",
  "duration": 10.94,
  "disp": "因為電磁波在真空中跑光速，所以距離等於光速乘以時間：\\(3\\times10^{8}\\)，乘以 600 秒，等於 \\(1.8\\times10^{11}\\) 公尺。",
  "en": "Electromagnetic waves travel at light speed in a vacuum, so distance is light speed times time: \\(3\\times10^{8}\\) × 600 s = \\(1.8\\times10^{11}\\) m."
 },
 {
  "id": "Q22_13",
  "row": "solve",
  "duration": 7.51,
  "disp": "再算時間：200 天，每天 24 小時、每小時 3600 秒，大約 \\(1.7\\times10^{7}\\) 秒。",
  "en": "Then the time: 200 days, 24 hours a day, 3,600 seconds an hour, about \\(1.7\\times10^{7}\\) seconds."
 },
 {
  "id": "Q22_14",
  "row": "solve",
  "duration": 6.55,
  "disp": "平均速率等於路徑長除以時間：大約 \\(1\\times10^{4}\\) 公尺每秒，答案 C。",
  "en": "Average speed is path length over time: about \\(1\\times10^{4}\\) m/s. The answer is C."
 },
 {
  "id": "Q22_15",
  "row": "path",
  "duration": 1.58,
  "disp": "這裡用詞要小心。",
  "en": "Careful with the wording here."
 },
 {
  "id": "Q22_16",
  "row": "path",
  "duration": 4.41,
  "disp": "第 14 課我講過，路徑長一定大於等於位移的量值。",
  "en": "In lesson 14 I said: path length is always greater than or equal to the magnitude of displacement."
 },
 {
  "id": "Q22_17",
  "row": "path",
  "duration": 9.07,
  "disp": "平均速率用路徑長除以時間，平均速度用位移除以時間；題目問的是速率，所以用太空船實際飛過的距離。",
  "en": "Average speed is path length over time; average velocity is displacement over time. It asks for speed, so use the distance the spacecraft actually flew."
 },
 {
  "id": "Q22_20",
  "row": "feel",
  "duration": 6.61,
  "disp": "每秒 1 萬公尺，大概是步槍子彈的 10 倍快；可是跟光比，還是慢了 3 萬倍。",
  "en": "10,000 m/s is about 10 times as fast as a rifle bullet; next to light, it's still 30,000 times slower."
 },
 {
  "id": "Q22_21",
  "row": "feel",
  "duration": 2.21,
  "disp": "太空船表示：我真的盡力了。",
  "en": "The spacecraft says: I really did my best."
 },
 {
  "id": "Q22_23",
  "row": "trick",
  "duration": 5.34,
  "disp": "秒殺：一天大約 8 萬 6 千秒，估數量級就當成 \\(10^{5}\\)。",
  "en": "The shortcut: a day is about 86,400 seconds; for an order-of-magnitude estimate, call it \\(10^{5}\\)."
 },
 {
  "id": "Q22_24",
  "row": "trick",
  "duration": 4.57,
  "disp": "200 天就是 \\(2\\times10^{7}\\) 秒，一除就出來。",
  "en": "200 days is then \\(2\\times10^{7}\\) seconds; one division and you're done."
 },
 {
  "id": "Q22_25",
  "row": "trick",
  "duration": 7.67,
  "disp": "注意喔，這是估數量級才能這樣抄；題目要兩位有效數字，就要乘實在的 86400。",
  "en": "Careful: this shortcut is only for estimating orders of magnitude; if the question wants 2 significant figures, multiply by the real 86,400."
 }
];
/* tracks:end */
