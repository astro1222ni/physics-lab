/* 114 學測第 27 題：手機無線充電（單選 D，答對率 83%）。內容由 compose.py 和 tracks 合併。 */
(() => {
  const S=String.raw, K=ExamScene.kit, {T,sci,label,line,arrow,box,mark,seg}=K, C=K.colors, P=ExamPhysics;
  Exam114.add(27,{
    lab:'faraday',labName:['法拉第定律與冷次定律','Faraday’s law and Lenz’s law'],
    phoneArt:true,figs:'fig5',
    stem:['如圖 5 所示，目前許多手機可以進行無線充電。充電時，手機和充電器上各自的線圈系統對齊靠近、靜止置放，而充電器上的線圈電流會隨時間快速變化。','As shown in figure 5, many phones can be charged wirelessly. While charging, the coil systems in the phone and the charger are aligned, close together and at rest, and the current in the charger’s coil changes rapidly with time.'],
    ask:['在充電的過程中，下列敘述何者正確？','During charging, which statement is correct?'],
    choices:[['電流經由導線從充電器流向手機','Current flows through a wire from the charger to the phone.'],
      ['手機上之線圈系統四周的磁場始終保持不變','The magnetic field around the phone’s coil system stays constant.'],
      ['手機電池所獲得的能量等於充電器所輸出的能量','The energy gained by the phone battery equals the energy output by the charger.'],
      ['手機和充電器上的兩個線圈系統之間會有磁力線通過','Magnetic field lines pass between the two coil systems.'],
      ['充電器上的線圈會隨時間漸漸發熱，手機上的線圈不會','The charger’s coil gradually warms up, but the phone’s coil does not.']],
    key:'D',rate:83,shares:[6,3,5,83,2],
    hint:['充電器的電流一直在變，它的磁場會怎樣？手機的線圈要靠什麼才會有電流？','The charger’s current keeps changing. What happens to its magnetic field? What makes a current flow in the phone’s coil?'],
    hands:['交流與直流比一比','AC versus DC'],mid:'solve',
    caption:['圖 5　手機與充電器的線圈對齊、靜止放置','Figure 5 · The phone and charger coils aligned and at rest'],
    focus:/電磁感應|磁場|磁力線|磁通量|感應出?電流|熱效應|發熱|交流電|線圈|有變化|變動|electromagnetic induction|magnetic field|field lines|magnetic flux|induced current|heating effect|heat\w*|alternating current|coils?|chang\w*/i,
    groups:{wrong:['無線還有導線？','A wire in wireless?'],solve:['電磁感應','Electromagnetic induction'],others:['其他選項','The other choices'],life:['你每天都在用','You use it every day'],trick:['有變化，才有感應','Only change induces']},
    board:{solve:S`\varepsilon=-\dfrac{\Delta\Phi_B}{\Delta t}`,others:[S`E_{\text{充電器輸出}}=E_{\text{電池}}+Q_{\text{熱}}`,S`E_{\rm out}=E_{\rm battery}+Q_{\rm heat}`],life:S`\Delta I\neq0\ \Rightarrow\ \varepsilon\neq0`,trick:S`\Delta\Phi_B=0\ \Rightarrow\ \varepsilon=0`},
    specific:{Q27_17:S`\varepsilon=-\dfrac{\Delta\Phi_B}{\Delta t}`,Q27_18:S`\Delta I\Rightarrow\Delta B\Rightarrow\Delta\Phi_B\Rightarrow\varepsilon`,Q27_19:S`\boxed{D}`,Q27_24:S`\boxed{D}`}
  });
  const copper='#d98a4e';
  // 側視：充電座在下、手機在上；I＝充電座電流（−1..1），e＝手機感應電動勢（−1..1）
  function rig(g,cx,y1,y2,I,e,{field=true,heat=0,cable=false}={}){
    // 磁力線：立體藍青光暈磁通量環
    if(field&&Math.abs(I)>.02){g.save();g.globalAlpha=Math.min(1,Math.abs(I)*1.12);
      g.shadowColor='#7cc4ff';g.shadowBlur=8;
      for(const sgn of [-1,1])for(let j=0;j<3;j++){const w=34+j*20;g.beginPath();g.moveTo(cx+sgn*(8+j*7),y1);g.bezierCurveTo(cx+sgn*(8+j*7),y2-50-j*14,cx+sgn*w*1.6,y2-60-j*18,cx+sgn*w*1.7,(y1+y2)/2);g.bezierCurveTo(cx+sgn*w*1.8,y1+30+j*10,cx+sgn*(8+j*7),y1+44+j*10,cx+sgn*(8+j*7),y1);
        g.strokeStyle='#88ccff';g.lineWidth=1.8;g.stroke();}
      g.shadowBlur=0;
      const dir=I>0?-1:1;for(const sgn of [-1,1])arrow(g,cx+sgn*8,(y1+y2)/2+dir*6,cx+sgn*8,(y1+y2)/2-dir*8,'#88ccff',2.2,8);
      g.restore();}
    // 充電座：接觸陰影＋金屬拉絲盤＋呼吸燈環
    g.save();
    g.fillStyle='rgba(0,0,0,0.45)';g.beginPath();g.ellipse(cx,y1+17,104,21,0,0,Math.PI*2);g.fill();
    g.beginPath();g.ellipse(cx,y1+12,100,20,0,0,Math.PI*2);g.fillStyle='#19242e';g.fill();
    g.strokeStyle=Math.abs(I)>.05?'rgba(94,242,205,0.65)':'rgba(120,160,180,0.28)';g.lineWidth=2;g.stroke();
    const padG=g.createLinearGradient(cx-100,y1-16,cx+100,y1+16);
    padG.addColorStop(0,heat?'rgb('+(82+heat*95)+',68,72)':'#4a5c6b');
    padG.addColorStop(.5,heat?'rgb('+(64+heat*90)+',54,60)':'#2d3b47');
    padG.addColorStop(1,'#1c2630');
    g.beginPath();g.ellipse(cx,y1,100,20,0,0,Math.PI*2);g.fillStyle=padG;g.fill();
    g.strokeStyle='rgba(255,255,255,0.24)';g.lineWidth=1.1;g.stroke();
    for(let r=18;r<=70;r+=13){g.beginPath();g.ellipse(cx,y1,r,r*.2,0,0,Math.PI*2);g.strokeStyle='#f09f60';g.lineWidth=2.3;g.globalAlpha=.58+.42*Math.abs(I);g.stroke();g.globalAlpha=1;}
    g.restore();
    // 手機：鈦金屬邊框玻璃機身＋感應紫銅線圈
    const phFill=heat?'rgb('+(52+heat*92)+',46,54)':'#1c2a36';
    box(g,cx-118,y2-14,236,21,8,phFill,'#88a4b8',1.4);
    line(g,cx-108,y2-12,cx+108,y2-12,'rgba(255,255,255,0.38)',1.2);
    for(let r=18;r<=60;r+=14){g.beginPath();g.ellipse(cx,y2+8,r,r*.16,0,0,Math.PI*2);g.strokeStyle='#f09f60';g.lineWidth=2.1;g.stroke();}
    if(Math.abs(e)>.05){g.save();g.globalAlpha=Math.min(1,Math.abs(e));const d=e>0?1:-1;arrow(g,cx-d*28,y2+16,cx+d*28,y2+16,'#ffd97d',2.6,9);g.restore();}
    if(heat){g.strokeStyle='#ff9f5a';g.lineWidth=2.2;for(const [x,y] of [[cx-60,y2-20],[cx+60,y2-20],[cx-70,y1-26],[cx+70,y1-26]]){g.globalAlpha=heat;g.beginPath();g.moveTo(x,y);g.bezierCurveTo(x+6,y-8,x-6,y-14,x,y-22);g.stroke();}g.globalAlpha=1;}
    if(cable){g.beginPath();g.moveTo(cx+100,y1+6);g.bezierCurveTo(cx+160,y1+10,cx+170,y2-40,cx+118,y2-4);g.strokeStyle='#e2ecef';g.lineWidth=3.2;g.stroke();}
  }
  function scope(g,x,y,w,h,t,{freq=1,ac=true,showE=true}={}){
    box(g,x,y,w,h,7,'#051018','#466b7d');
    for(let gx=x+24;gx<x+w-6;gx+=24)line(g,gx,y+4,gx,y+h-4,'rgba(126,243,223,0.08)',1);
    line(g,x+4,y+h/2,x+w-4,y+h/2,'#3c5c6e',1);
    for(const [key,c] of [['current','#f59e56'],...(showE?[['emf','#ffd97d']]:[])]){
      g.save();g.shadowColor=c;g.shadowBlur=6;
      g.beginPath();for(let i=0;i<=80;i++){const tt=t-2+2*i/80,v=P.induction(tt,{freq,ac})[key]/(key==='emf'?2*Math.PI*freq:1);const px=x+4+(w-8)*i/80,py=y+h/2-v*(h/2-6);i?g.lineTo(px,py):g.moveTo(px,py);}g.strokeStyle=c;g.lineWidth=2.2;g.stroke();
      g.restore();
    }
    label(g,'I',x+8,y+16,'#f59e56',13);if(showE)label(g,'ε',x+22,y+16,'#ffd97d',13);
  }
  function paint(g,s){
    const r=s.row,k=s.part,id=s.id,t=s.t,{current:I,emf}=P.induction(t,{freq:.7}),e=emf/(2*Math.PI*.7);
    if(s.hands)return hands(g,s);
    if(r==='wrong'){rig(g,150,196,96,0,0,{field:false,cable:true});label(g,T('A：靠導線？','A: through a wire?'),300,56,C.red,18);
      if(id==='Q27_09'){mark(g,330,150,false,16);label(g,T('那就不叫無線充電','that would not be wireless'),300,210,C.white,15);}return;}
    if(r==='solve'){
      rig(g,150,200,92,id==='Q27_17'?0:I,id==='Q27_17'?0:e);
      if(id==='Q27_17'){label(g,T('電磁感應','Electromagnetic induction'),300,60,C.gold,20);return;}
      const steps=[T('電流變','I changes'),T('磁場變','B changes'),T('磁通量變','Φ changes'),T('感應電流','induced I')];
      const n=id==='Q27_18'?Math.min(4,Math.floor(k*5)):4;steps.slice(0,n).forEach((t2,i)=>{label(g,(i?'→ ':'')+t2,310,40+i*28,i===3?C.gold:C.white,16);});
      scope(g,300,160,150,72,t,{freq:.7});
      if(id==='Q27_19'){box(g,10,10,226,58,8,'#0b2233ee','#7fb6ff',1.5);label(g,T('磁力線穿過兩個線圈','field lines pass through both'),20,32,'#7fb6ff',15);label(g,T('D 對','D is right'),20,56,C.green,18);mark(g,80,50,true,9);}
      return;
    }
    if(r==='others'){
      if(id==='Q27_20'){rig(g,150,200,92,.8,0,{});label(g,T('B：磁場不變','B: constant field'),300,50,C.white,16);sci(g,'ΔΦ = 0 → ε = 0',300,84,C.gold,17);label(g,T('沒有感應電流','no induced current'),300,114,C.red,15);mark(g,420,150,false,12);return;}
      if(id==='Q27_21'){label(g,T('C：能量全部到手機？','C: all the energy reaches the phone?'),20,40,C.white,16);
        box(g,30,70,400,26,6,'#ffd17e44','#ffd17e');label(g,T('充電器輸出','charger output'),40,89,C.gold,14);
        box(g,30,110,300,26,6,'#6fe0a855','#6fe0a8');label(g,T('電池得到','battery gains'),40,129,C.green,14);box(g,330,110,100,26,6,'#ff9f5a44','#ff9f5a');label(g,T('變成熱','heat'),340,129,'#ff9f5a',14);
        label(g,T('一定比較少','always less'),30,180,C.red,17);mark(g,150,174,false,10);return;}
      rig(g,150,200,92,I,e,{heat:id==='Q27_22'?.4+.6*seg(k,0,.6):1});
      label(g,T('E：兩邊都有電流','E: both coils carry current'),300,50,C.white,15);label(g,T('→ 兩邊都會熱','→ both get warm'),300,80,'#ff9f5a',16);
      if(id>='Q27_23'){mark(g,420,130,false,12);}
      if(id==='Q27_24'){label(g,T('答案 D','Answer D'),300,200,C.green,24);mark(g,410,192,true,10);}
      return;
    }
    if(r==='life'){
      if(id==='Q27_25'){label(g,T('同樣的原理，你每天都在用','The same idea, every day'),230,124,C.gold,20,'center');return;}
      if(id==='Q27_26'){// 電磁爐
        box(g,60,170,300,28,8,'#1d2830','#5b6d78');for(let r2=20;r2<=90;r2+=14){g.beginPath();g.ellipse(210,184,r2,r2*.12,0,0,Math.PI*2);g.strokeStyle=copper;g.globalAlpha=.4+.6*Math.abs(I);g.stroke();g.globalAlpha=1;}
        const glow=Math.abs(e);box(g,120,110,180,58,10,'rgb('+(90+glow*120)+',80,70)','#b0bcc2');g.fillStyle='#b0bcc2';g.fillRect(110,106,200,8);
        g.save();g.globalAlpha=glow;for(let r2=16;r2<=60;r2+=14){g.beginPath();g.ellipse(210,164,r2,r2*.14,0,0,Math.PI*2);g.strokeStyle='#ffd17e';g.lineWidth=2;g.stroke();}g.restore();
        label(g,T('鍋底感應出電流 → 發熱','induced current in the pot → heat'),230,40,C.white,16,'center');label(g,T('一定要用交流電','must be AC'),230,68,C.gold,16,'center');scope(g,330,90,120,60,t,{freq:.7,showE:false});return;}
      // 悠遊卡
      box(g,80,120,140,90,10,'#1f6f66','#8ae6d7');label(g,T('讀卡機','reader'),150,232,C.faint,13,'center');
      g.save();g.translate(250,80);g.rotate(-.15);box(g,0,0,140,86,10,'#e8f0f2');for(let r2=10;r2<=34;r2+=8){g.strokeStyle=copper;g.lineWidth=1.5;g.strokeRect(70-r2*1.6,43-r2,r2*3.2,r2*2);}g.restore();
      label(g,T('嗶！','Beep!'),330,60,C.gold,20);label(g,T('卡片線圈感應到電','the card’s coil is induced'),20,40,C.white,15);return;
    }
    if(r==='trick'){
      label(g,T('有變化，才有感應','Only change induces'),230,40,C.gold,22,'center');
      scope(g,20,70,200,110,t,{freq:.7});label(g,T('交流：一直變','AC: always changing'),120,206,C.green,15,'center');
      box(g,240,70,200,110,6,'#081621','#35505f');line(g,244,100,436,100,'#d98a4e',2);line(g,244,125,436,125,'#ffd17e',2);label(g,'I',250,92,'#d98a4e',13);label(g,'ε = 0',250,145,'#ffd17e',13);
      label(g,T('直流：不變','DC: steady'),340,206,C.red,15,'center');
      if(id==='Q27_29')label(g,T('動磁生電的「動」＝變動','“moving” = changing'),230,236,C.white,15,'center');
      return;
    }
  }
  const L=(zh,en)=>window.LabSettings&&LabSettings.lang==='en'?en:T(zh,en);
  function handsExploded(g,s,ez){
    const {current:I,emf}=P.induction(s.time,{freq:s.freq,ac:s.ac});
    const curI=s.ac?I:.9, e=s.ac?Math.max(-1,Math.min(1,emf/(2*Math.PI*1.5))):0;
    const narrow=!!s.narrow2d, scx=narrow?.80:1;
    const lerp=(a,b)=>a+(b-a)*ez, cx=narrow?86:108;
    const y1=lerp(92,34), y2=lerp(104,82), y4=lerp(198,178), y5=lerp(208,224), ym=(y2+y4)/2;
    // 鉛直對齊虛線軸（表現「對齊靠近」）
    g.save();g.globalAlpha=.35*ez;line(g,cx,y1+12,cx,y5-10,'#7ef3df',1.2,[4,4]);g.restore();

    g.save();
    if(narrow){g.translate(cx,0);g.scale(scx,1);g.translate(-cx,0);}
    // 第 5 層：無線充電盤鋁合金底座＋電源輸入線
    g.save();
    line(g,16,y5+2,cx-78,y5+2,'#263442',4);line(g,16,y5+.8,cx-78,y5+.8,'#647c90',1.1);
    g.fillStyle='rgba(0,0,0,0.42)';g.beginPath();g.ellipse(cx,y5+10,84,15,0,0,Math.PI*2);g.fill();
    const baseG=g.createLinearGradient(cx-82,y5-10,cx+82,y5+10);
    baseG.addColorStop(0,'#607588');baseG.addColorStop(.5,'#2b3946');baseG.addColorStop(1,'#18222b');
    g.fillStyle=baseG;g.beginPath();g.ellipse(cx,y5+3,80,14,0,0,Math.PI*2);g.fill();
    g.beginPath();g.ellipse(cx,y5-1,78,13,0,0,Math.PI*2);g.fillStyle='#1d2a35';g.fill();
    g.strokeStyle='rgba(148,184,208,0.55)';g.lineWidth=1.2;g.stroke();
    box(g,cx-28,y5-6,56,9,3,'#175c4c','#6fe0a8',1);
    g.restore();
    // 第 4 層：充電座發射銅線圈＋導磁片
    g.save();
    g.beginPath();g.ellipse(cx,y4+3,68,12,0,0,Math.PI*2);g.fillStyle='#2a333c';g.fill();
    g.strokeStyle='rgba(180,200,215,0.35)';g.lineWidth=1;g.stroke();
    for(let r=16;r<=58;r+=10.5){
      g.beginPath();g.ellipse(cx,y4,r,r*.19,0,0,Math.PI*2);
      g.strokeStyle='#f09f60';g.lineWidth=2.2;g.globalAlpha=.55+.45*Math.abs(curI);g.stroke();
    }
    g.globalAlpha=1;
    if(Math.abs(curI)>.05){const d=curI>0?1:-1;arrow(g,cx-d*24,y4+9,cx+d*24,y4+9,'#f59e56',2.2,7);}
    g.restore();
    // 第 3 層：穿過兩線圈系統之間的磁力線
    if(Math.abs(curI)>.02){
      g.save();
      g.globalAlpha=s.ac?Math.min(1,.22+Math.abs(curI)*.95):.72;
      if(s.ac){g.shadowColor='#7cc4ff';g.shadowBlur=8;}
      for(const sgn of [-1,1])for(let j=0;j<3;j++){
        const xIn=cx+sgn*(9+j*9), xOut=cx+sgn*(34+j*18);
        g.beginPath();
        if(!s.ac)g.setLineDash([4,3]);
        g.moveTo(xIn,y4-3);
        g.bezierCurveTo(xIn,ym+14,xOut,ym+18,xOut,ym);
        g.bezierCurveTo(xOut,ym-18,xIn,ym-14,xIn,y2+3);
        g.strokeStyle=s.ac?'#88ccff':'#6fa3c7';g.lineWidth=1.75;g.stroke();
        g.setLineDash([]);
      }
      g.shadowBlur=0;
      const dir=curI>0?-1:1;
      for(const sgn of [-1,1])arrow(g,cx+sgn*9,ym+dir*9,cx+sgn*9,ym-dir*9,s.ac?'#88ccff':'#6fa3c7',2.2,7.5);
      g.restore();
    }
    // 第 2 層：手機感應接收銅線圈＋隔磁片
    g.save();
    g.beginPath();g.ellipse(cx,y2-3,62,10.5,0,0,Math.PI*2);g.fillStyle='#2a333c';g.fill();
    g.strokeStyle='rgba(180,200,215,0.35)';g.lineWidth=1;g.stroke();
    for(let r=15;r<=52;r+=12){
      g.beginPath();g.ellipse(cx,y2,r,r*.18,0,0,Math.PI*2);
      g.strokeStyle='#f09f60';g.lineWidth=2.1;g.stroke();
    }
    if(Math.abs(e)>.05){g.globalAlpha=Math.min(1,.3+Math.abs(e));const d=e>0?1:-1;arrow(g,cx-d*22,y2+9,cx+d*22,y2+9,'#ffd97d',2.4,8);g.globalAlpha=1;}
    g.restore();
    // 第 1 層：手機外殼背蓋＋內建鋰電池模組
    g.save();
    box(g,cx-86,y1-12,172,22,7,'#1a2836','#94b2c7',1.5);
    line(g,cx-76,y1-10,cx+76,y1-10,'rgba(255,255,255,0.36)',1.1);
    box(g,cx-38,y1-8,70,14,3,'#091520','#cde3ee',1.2);
    g.fillStyle='#cde3ee';g.fillRect(cx+32,y1-4,3.5,6);
    box(g,cx-36,y1-6,Math.max(2,66*s.battery/100),10,2,s.battery>=100?C.green:'#5eead4aa');
    label(g,Math.round(s.battery)+'%',cx-1,y1+3,C.white,11,'center');
    g.restore();
    g.restore(); // end narrow scale

    // 右側 5 層構造引線與三語標示（窄螢幕 <500px 自動放大單行字級）
    g.save();g.globalAlpha=ez;
    const batPct=Math.round(s.battery)+'%';
    const rows=[
      [y1,cx+88*scx,C.white,L('1. 手機殼與電池（'+batPct+'）','1. Phone & battery ('+batPct+')')],
      [y2,cx+65*scx,s.ac?C.gold:C.red,s.ac?L('2. 接收線圈（感應電流）','2. Receiver coil (induced I)'):L('2. 接收線圈（ε = 0）','2. Receiver coil (ε = 0)')],
      [ym,cx+58*scx,s.ac?'#7ef3df':C.red,s.ac?L('3. 交變磁力線（正解 D）','3. AC B-lines (choice D)'):L('3. 直流磁場不變（ΔΦ = 0）','3. Steady DC (ΔΦ = 0)')],
      [y4,cx+70*scx,'#f59e56',s.ac?L('4. 發射線圈（電流隨時間變）','4. Charger coil (AC current)'):L('4. 發射線圈（直流不變）','4. Charger coil (steady DC)')],
      [y5,cx+82*scx,C.faint,L('5. 充電盤底座（電源輸入）','5. Charger base (power in)')]
    ];
    const bx=narrow?178:214, bw=narrow?274:238, bh=narrow?34:32, fsz=narrow?14.6:13.2;
    rows.forEach(([ry,x0,col,txt],idx)=>{
      const by=ry-bh/2;
      line(g,x0,ry,bx-3,ry,col,1.2,[3,2]);
      box(g,bx,by,bw,bh,6,idx===2&&s.ac?'#0c2a38f0':'#081622e8',col,idx===2?1.6:1.1);
      label(g,txt,bx+8,ry+5,col,fsz,'left');
    });
    g.restore();
  }
  function hands(g,s){
    if(g&&g.canvas&&g.canvas.hidden)return;
    const ez=s.explodeK||0;
    if(ez>.001)return handsExploded(g,s,ez);
    const {current:I,emf}=P.induction(s.time,{freq:s.freq,ac:s.ac}),e=Math.max(-1,Math.min(1,emf/(2*Math.PI*1.5)));
    rig(g,130,204,96,s.ac?I:.9,e);
    scope(g,272,24,176,90,s.time,{freq:s.freq,ac:s.ac});
    // 手機電量
    box(g,290,140,120,40,6,null,C.white,2);g.fillStyle=C.white;g.fillRect(410,152,6,16);box(g,294,144,112*s.battery/100,32,4,s.battery>=100?C.green:'#6fe0a888');
    label(g,Math.round(s.battery)+'%',350,166,C.white,16,'center');
    label(g,s.ac?T('交流 ','AC ')+s.freq.toFixed(1)+' Hz':T('直流：磁場不變','DC: steady field'),272,206,s.ac?C.green:C.red,15);
    label(g,s.ac?(s.battery>=100?T('充飽了','fully charged'):T('充電中','charging')):T('ε = 0，充不了電','ε = 0, no charging'),272,232,s.ac?C.white:C.red,14);
  }

  // =========================================================================
  // Three.js 真 3D 360° 旋轉與五層爆炸拆解舞台（支援 114-q27.glb 與 ?glb=0 程序幾何退路）
  // =========================================================================
  function buildProceduralQ27Parts(THREE, disposable){
    const mk=(geo,mat)=>{if(geo)disposable.push(geo);if(mat)disposable.push(mat);return new THREE.Mesh(geo,mat);};
    const tiMat=new THREE.MeshStandardMaterial({color:0x8ea0b0,metalness:0.84,roughness:0.24});
    const glassMat=new THREE.MeshStandardMaterial({color:0x1a2838,metalness:0.35,roughness:0.16,transparent:true,opacity:0.86});
    const wellMat=new THREE.MeshStandardMaterial({color:0x0a131c,metalness:0.20,roughness:0.50});
    const copMat=new THREE.MeshStandardMaterial({color:0xe08242,metalness:0.88,roughness:0.22});
    const ferMat=new THREE.MeshStandardMaterial({color:0x272e36,metalness:0.38,roughness:0.46});
    const fluxMat=new THREE.MeshStandardMaterial({color:0x78dcff,metalness:0.20,roughness:0.18,transparent:true,opacity:0.75});
    const padAlu=new THREE.MeshStandardMaterial({color:0x9eb0bf,metalness:0.84,roughness:0.26});
    const padTop=new THREE.MeshStandardMaterial({color:0x161d26,metalness:0.12,roughness:0.68});
    disposable.push(tiMat,glassMat,wellMat,copMat,ferMat,fluxMat,padAlu,padTop);

    // 1. PhoneShell 程序幾何
    const phone=new THREE.Group();
    const bodyG=new THREE.BoxGeometry(1.90,0.088,0.92);phone.add(mk(bodyG,glassMat));
    const rimL=new THREE.BoxGeometry(1.92,0.09,0.04);rimL.translate(0,0,-0.45);phone.add(mk(rimL,tiMat));
    const rimR=new THREE.BoxGeometry(1.92,0.09,0.04);rimR.translate(0,0,0.45);phone.add(mk(rimR,tiMat));
    const wellG=new THREE.BoxGeometry(0.88,0.02,0.36);wellG.translate(0.08,0.048,0);phone.add(mk(wellG,wellMat));
    const capG=new THREE.BoxGeometry(0.045,0.02,0.16);capG.translate(0.58,0.048,0);phone.add(mk(capG,tiMat));

    // 2. ReceiverCoil 程序幾何
    const rxCoil=new THREE.Group();
    const rxSh=new THREE.CylinderGeometry(0.58,0.58,0.026,32);rxSh.translate(0,0.021,0);rxCoil.add(mk(rxSh,ferMat));
    [0.18,0.29,0.40,0.51].forEach(r=>{
      const tg=new THREE.TorusGeometry(r,0.023,8,32);tg.rotateX(Math.PI/2);tg.translate(0,-0.010,0);rxCoil.add(mk(tg,copMat));
    });

    // 3. FluxCage 程序幾何（6 瓣閉合磁通橢圓環）
    const flux=new THREE.Group();
    for(let i=0;i<6;i++){
      const ang=(Math.PI*2*i)/6;
      const lp=new THREE.TorusGeometry(0.28,0.015,6,24);
      lp.scale(0.95,1.48,1);
      lp.translate(0.40,0,0);
      lp.rotateY(ang);
      flux.add(mk(lp,fluxMat));
    }

    // 4. TransmitterCoil 程序幾何
    const txCoil=new THREE.Group();
    const txSh=new THREE.CylinderGeometry(0.70,0.70,0.026,32);txSh.translate(0,-0.020,0);txCoil.add(mk(txSh,ferMat));
    [0.18,0.29,0.40,0.51,0.62].forEach(r=>{
      const tg=new THREE.TorusGeometry(r,0.026,8,32);tg.rotateX(Math.PI/2);tg.translate(0,0.012,0);txCoil.add(mk(tg,copMat));
    });

    // 5. ChargerPad 程序幾何
    const pad=new THREE.Group();
    const pBody=new THREE.CylinderGeometry(1.12,1.02,0.11,36);pBody.translate(0,-0.055,0);pad.add(mk(pBody,padAlu));
    const pMatte=new THREE.CylinderGeometry(1.02,1.02,0.014,36);pMatte.translate(0,0.001,0);pad.add(mk(pMatte,padTop));
    const cordG=new THREE.CylinderGeometry(0.022,0.022,0.82,10);cordG.rotateZ(Math.PI/2);cordG.translate(-1.52,-0.06,0);pad.add(mk(cordG,padTop));

    return {PhoneShell:phone,ReceiverCoil:rxCoil,FluxCage:flux,TransmitterCoil:txCoil,ChargerPad:pad};
  }

  function buildQ27Scene3D(ctx,s,trFn){
    const THREE=ctx.THREE,scene=ctx.scene,camera=ctx.camera,orbit=ctx.orbit,clamp=K.clamp;
    const disposable=[];
    const track=(geo,mat)=>{if(geo)disposable.push(geo);if(mat)disposable.push(mat);return new THREE.Mesh(geo,mat);};

    const srcParts=(!ctx.isFallback&&ctx.parts&&ctx.parts.PhoneShell&&ctx.parts.ChargerPad)
      ?ctx.parts
      :buildProceduralQ27Parts(THREE,disposable);
    const clonePart=p=>ctx.isFallback?p:p.clone(true);

    // ── 第 1 層：智慧型手機外殼＋內嵌動態發光電量進度條 BatteryFill ──
    const layer1=new THREE.Group();
    const phoneObj=clonePart(srcParts.PhoneShell);
    phoneObj.traverse(n=>{
      if(n.isMesh&&n.material&&!ctx.isFallback){
        const m=n.material.clone();
        m.transparent=true;m.opacity=0.90;
        disposable.push(m);n.material=m;
      }
    });
    layer1.add(phoneObj);

    const batFillMat=new THREE.MeshBasicMaterial({color:0x5ef2cd});
    const batFillGeo=new THREE.BoxGeometry(1,0.022,0.31);
    batFillGeo.translate(0.5,0,0); // 左端固定於 x=0，隨 scale.x 往右填充
    const batFill=track(batFillGeo,batFillMat);
    batFill.position.set(-0.34,0.056,0);
    layer1.add(batFill);
    scene.add(layer1);

    // ── 第 2 層：手機接收端紫銅線圈＋鐵氧體背磁片＋感應電流金黃發光指示環箭頭 ──
    const layer2=new THREE.Group();
    layer2.add(clonePart(srcParts.ReceiverCoil));
    const rxGlowGrp=new THREE.Group();
    const rxGlowMat=new THREE.MeshBasicMaterial({color:0xffd97d,transparent:true,opacity:0.85});
    const rxGlowRing=track(new THREE.TorusGeometry(0.56,0.013,8,36),rxGlowMat);
    rxGlowRing.rotation.x=Math.PI/2;rxGlowRing.position.y=-0.012;
    const rxArrowCone=track(new THREE.ConeGeometry(0.048,0.13,12),rxGlowMat);
    rxArrowCone.position.set(0,-0.012,0.56);
    rxGlowGrp.add(rxGlowRing,rxArrowCone);
    layer2.add(rxGlowGrp);
    scene.add(layer2);

    // ── 第 3 層：穿過兩線圈之間的立體磁力線束環＋軸向磁通方向圓錐箭頭群 ──
    const layer3=new THREE.Group();
    const fluxObj=clonePart(srcParts.FluxCage);
    const fluxMats=[];
    fluxObj.traverse(n=>{
      if(n.isMesh&&n.material){
        const m=ctx.isFallback?n.material:n.material.clone();
        m.transparent=true;m.opacity=0.72;m.depthWrite=false;
        if(m.emissive)m.emissive.setHex(0x2898d8);
        if(!ctx.isFallback){disposable.push(m);n.material=m;}
        fluxMats.push(m);
      }
    });
    layer3.add(fluxObj);

    const fluxConeGeo=new THREE.ConeGeometry(0.044,0.12,10);disposable.push(fluxConeGeo);
    const fluxConeMat=new THREE.MeshBasicMaterial({color:0x88dcff,transparent:true,opacity:0.9});disposable.push(fluxConeMat);
    const innerCones=[],outerCones=[];
    for(let i=0;i<6;i++){
      const ang=(Math.PI*2*i)/6;
      const ic=new THREE.Mesh(fluxConeGeo,fluxConeMat);
      ic.position.set(Math.cos(ang)*0.14,0,Math.sin(ang)*0.14);
      layer3.add(ic);innerCones.push(ic);
      if(i%2===0){
        const oc=new THREE.Mesh(fluxConeGeo,fluxConeMat);
        oc.position.set(Math.cos(ang)*0.68,0,Math.sin(ang)*0.68);
        layer3.add(oc);outerCones.push(oc);
      }
    }
    scene.add(layer3);

    // ── 第 4 層：充電座發射端紫銅線圈＋導磁片＋發射電流方向橘銅光環箭頭 ──
    const layer4=new THREE.Group();
    layer4.add(clonePart(srcParts.TransmitterCoil));
    const txGlowGrp=new THREE.Group();
    const txGlowMat=new THREE.MeshBasicMaterial({color:0xf59e56,transparent:true,opacity:0.85});
    const txGlowRing=track(new THREE.TorusGeometry(0.67,0.014,8,36),txGlowMat);
    txGlowRing.rotation.x=Math.PI/2;txGlowRing.position.y=0.015;
    const txArrowCone=track(new THREE.ConeGeometry(0.052,0.14,12),txGlowMat);
    txArrowCone.position.set(0,0.015,0.67);
    txGlowGrp.add(txGlowRing,txArrowCone);
    layer4.add(txGlowGrp);
    scene.add(layer4);

    // ── 第 5 層：無線充電盤鋁合金底座＋外圍狀態呼吸燈環 ──
    const layer5=new THREE.Group();
    layer5.add(clonePart(srcParts.ChargerPad));
    const padLedMat=new THREE.MeshBasicMaterial({color:0x5ef2cd,transparent:true,opacity:0.78});
    const padLedRing=track(new THREE.TorusGeometry(1.06,0.016,8,44),padLedMat);
    padLedRing.rotation.x=Math.PI/2;padLedRing.position.y=0.008;
    layer5.add(padLedRing);
    scene.add(layer5);

    // ── 貫穿五層的鉛直同軸對齊導線（拆解時淡入，呼應題幹「線圈系統對齊靠近、靜止置放」） ──
    const spineMat=new THREE.MeshBasicMaterial({color:0x7ef3df,transparent:true,opacity:0});
    const spine=track(new THREE.CylinderGeometry(0.012,0.012,3.25,8),spineMat);
    spine.position.set(0,1.52,0);
    scene.add(spine);

    let lastEz=-1;

    function evalPhysics(){
      const {current:I,emf}=P.induction(s.time,{freq:s.freq,ac:s.ac});
      const curI=s.ac?I:0.9;
      const normE=s.ac?clamp(emf/(2*Math.PI*1.5),-1,1):0;
      return {curI,normE};
    }

    function updateScene(u){
      const ez=clamp(u&&typeof u.ez==='number'?u.ez:(s.explodeK||0),0,1);
      const {curI,normE}=evalPhysics();
      const absI=Math.abs(curI),absE=Math.abs(normE);

      // 1. 五層鉛直座標插值（未拆解時緊密貼合平置如原卷圖 5；拆解時沿 y 軸等距展開）
      layer5.position.set(0,0.00*(1-ez)+(-0.12)*ez,0);
      layer4.position.set(0,0.02*(1-ez)+0.66*ez,0);
      layer3.position.set(0,0.07*(1-ez)+1.50*ez,0);
      layer2.position.set(0,0.11*(1-ez)+2.34*ez,0);
      layer1.position.set(0,0.16*(1-ez)+3.08*ez,0);

      // 手機未拆解時微斜擺放於圓盤上展現原卷圖 5 實感，拆解時平滑回正對齊線圈軸
      layer1.rotation.y=-0.20*(1-ez);

      // 2. 鋰電池充電進度條（0%..100%）
      const pct=clamp(s.battery/100,0,1);
      batFill.scale.x=Math.max(0.025,0.84*pct);
      batFillMat.color.setHex(s.battery>=100?0x4ade80:(s.ac?0x5ef2cd:0x94a3b8));

      // 3. 發射線圈電流指示環與切線箭頭（交流正負交替 vs 穩定直流單向恆定）
      txGlowGrp.visible=absI>0.03;
      txGlowMat.color.setHex(s.ac?0xf59e56:0xd98a4e);
      txGlowMat.opacity=s.ac?(0.30+0.68*absI):0.78;
      txArrowCone.rotation.set(0,0,curI>=0?-Math.PI/2:Math.PI/2);

      // 4. 穿過兩線圈間的立體磁力線束與軸向方向箭頭
      const fluxScaleY=0.16*(1-ez)+0.92*ez;
      const fluxPulse=s.ac?(0.94+0.10*absI):1.0;
      layer3.scale.set(fluxPulse,fluxScaleY,fluxPulse);
      const fluxCol=s.ac?0x7ee8ff:0x6a95b5;
      const fluxOp=s.ac?(0.18+0.74*absI)*(0.55+0.45*ez):(0.48*(0.55+0.45*ez));
      fluxMats.forEach(m=>{
        m.color.setHex(fluxCol);
        if(m.emissive){m.emissive.setHex(s.ac?0x2290d0:0x102838);m.emissiveIntensity=s.ac?(0.25+0.55*absI):0.15;}
        m.opacity=fluxOp;
      });
      fluxConeMat.color.setHex(s.ac?0x8cecff:0x7aa4c2);
      fluxConeMat.opacity=ez>0.18?(s.ac?0.25+0.72*absI:0.58):0;
      const upDir=curI>=0;
      innerCones.forEach(c=>{c.visible=ez>0.18&&absI>0.04;c.rotation.x=upDir?0:Math.PI;});
      outerCones.forEach(c=>{c.visible=ez>0.18&&absI>0.04;c.rotation.x=upDir?Math.PI:0;});

      // 5. 手機接收線圈感應電流環（交流有感應電流閃耀金光；穩定直流 ΔΦ=0 完全熄滅！）
      rxGlowGrp.visible=s.ac&&absE>0.04;
      if(s.ac){
        rxGlowMat.opacity=0.28+0.70*absE;
        rxArrowCone.rotation.set(0,0,normE>=0?Math.PI/2:-Math.PI/2);
      }

      // 6. 底座狀態燈環與對齊軸線
      padLedMat.color.setHex(s.ac?(s.battery>=100?0x4ade80:0x5ef2cd):0xff756b);
      padLedMat.opacity=s.ac?(0.45+0.45*absI):0.72;
      spine.visible=ez>0.02;
      spineMat.color.setHex(s.ac?0x7ef3df:0xff8a80);
      spineMat.opacity=0.30*ez;

      // 7. 隨拆解進度平順微調相機目標高度與距離（保留使用者自由旋轉視角）
      if(orbit&&camera&&Math.abs(ez-lastEz)>0.002){
        lastEz=ez;
        const tgtY=0.14*(1-ez)+1.48*ez;
        const dir=camera.position.clone().sub(orbit.target);
        const curDist=dir.length()||6.2;
        const wantDist=5.35*(1-ez)+7.85*ez;
        if(Math.abs(curDist-wantDist)>0.02){
          dir.normalize().multiplyScalar(curDist+(wantDist-curDist)*0.32);
        }
        orbit.target.set(0,tgtY,0);
        camera.position.copy(orbit.target).add(dir);
        orbit.update();
      }
    }

    function buildCallouts(u){
      const ez=clamp(u&&typeof u.ez==='number'?u.ez:(s.explodeK||0),0,1);
      const batPct=Math.round(s.battery)+'%';
      const fStr=s.freq.toFixed(1);

      // 未拆解態：上下兩張對稱浮標（上方手機與電量、下方充電盤供電狀態，引線高低分明零交叉）
      if(ez<0.12){
        return [
          {
            pos:[0.72,0.22,0.12],
            color:s.ac?'#6fe0a8':'#ff8a80',
            highlight:!s.ac,
            title:trFn('手機與鋰電池（電量 '+batPct+'）','Phone & battery ('+batPct+')'),
            formula:s.ac
              ?'\\varepsilon=-\\Delta\\Phi_B/\\Delta t\\neq 0'
              :'\\Delta\\Phi_B=0\\Rightarrow\\varepsilon=0',
            sub:s.ac
              ?(s.battery>=100?trFn('已充飽電（100%）','Fully charged (100%)'):trFn('感應電流充電中','Charging via induced I'))
              :trFn('磁通不變，無法充電','Steady flux: no charge')
          },
          {
            pos:[0.96,-0.03,0.18],
            color:s.ac?'#7ef3df':'#f59e56',
            title:s.ac
              ?trFn('無線充電盤（交流 '+fStr+' Hz）','Charger pad (AC '+fStr+' Hz)')
              :trFn('無線充電盤（穩定直流）','Charger pad (steady DC)'),
            sub:s.ac
              ?trFn('兩線圈靜止對齊，靠交變磁力線傳能','Aligned at rest; AC field links coils')
              :trFn('直流電流恆定，磁場固定不變','Steady DC creates a constant field')
          }
        ];
      }

      // 拆解態：五層電磁感應與能量傳遞銳利浮標（單行緊湊公式＋中英 100% 嚴格對稱，零折行零切邊）
      return [
        {
          onlyExploded:true,
          pos:[0.82,3.08,0],
          color:s.battery>=100?'#6fe0a8':'#e2f1f8',
          title:trFn('手機殼與鋰電池（'+batPct+'）','Phone & battery ('+batPct+')'),
          formula:'E_{\\rm out}=E_{\\rm bat}+Q_{\\rm heat}',
          sub:s.ac
            ?trFn('感應充電（含散熱）','Charging (+heat)')
            :trFn('電量停在 '+batPct,'Stays at '+batPct)
        },
        {
          onlyExploded:true,
          pos:[0.58,2.34,0],
          color:s.ac?'#ffd97d':'#ff8a80',
          highlight:!s.ac,
          title:s.ac
            ?trFn('手機接收線圈＋隔磁片','Phone receiver coil & shield')
            :trFn('手機接收線圈（無感應電流）','Phone receiver coil (no current)'),
          formula:s.ac
            ?'\\varepsilon=-\\Delta\\Phi_B/\\Delta t\\neq 0'
            :'\\Delta\\Phi_B=0\\Rightarrow\\varepsilon=0',
          sub:s.ac
            ?trFn('產生感應電流','Induced I')
            :trFn('無感應電動勢','Zero EMF')
        },
        {
          onlyExploded:true,
          pos:[0.66,1.50,0],
          color:s.ac?'#7ee8ff':'#ff8a80',
          highlight:s.ac,
          title:s.ac
            ?trFn('兩線圈間的交變磁力線','Alternating B-field lines')
            :trFn('兩線圈間的穩定磁力線','Steady DC B-field lines'),
          formula:s.ac
            ?'\\Delta B\\Rightarrow\\Delta\\Phi_B\\neq 0'
            :'B=\\mathrm{const}\\Rightarrow\\Delta\\Phi_B=0',
          sub:s.ac
            ?trFn('隔空傳能（正解 D）','Links coils (choice D)')
            :trFn('強弱方向不變','Never changes')
        },
        {
          onlyExploded:true,
          pos:[0.68,0.66,0],
          color:'#f59e56',
          title:s.ac
            ?trFn('充電座發射線圈＋導磁片','Charger transmitter coil')
            :trFn('充電座發射線圈（穩定直流）','Charger coil (steady DC)'),
          formula:s.ac
            ?'I(t)=I_0\\sin(2\\pi f t)'
            :'I=\\mathrm{const}\\;(\\Delta I=0)',
          sub:s.ac
            ?trFn('交流（示意 '+fStr+' Hz）','AC (illustrative '+fStr+' Hz)')
            :trFn('電流恆定不變','Constant I')
        },
        {
          onlyExploded:true,
          pos:[0.98,-0.12,0],
          color:'#9cb6c2',
          title:trFn('無線充電盤底座（外部供電）','Wireless charger base (power in)'),
          sub:trFn('左側接電源線，與手機無導線相連','Left power cord; no wire to phone')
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

  ExamScene.add(27,{
    state:()=>({row:'',id:'',part:0,t:0,hands:false,ac:true,freq:1,time:0,battery:0,dc:0,exploded:false,explodeK:0,narrow2d:false}),
    paint,
    preview(g){
      // 忠於大考中心原卷「圖 5」實照：手機直接平貼靜置於接電源線的圓形無線充電盤上（不懸空、不外露線圈或磁力線）
      g.save();
      // 1. 左側電源線與黑色插頭接進充電盤邊緣
      line(g,72,121,122,121,'#1a222b',4.2);
      line(g,72,119.6,122,119.6,'#556677',1.2);
      box(g,116,115,26,12.5,2.5,'#1f2833','#4d5e70',1);
      // 2. 圓形無線充電盤（桌面接觸陰影＋亮銀鋁合金底座＋深黑霧面盤面）
      g.fillStyle='rgba(0,0,0,0.46)';
      g.beginPath();g.ellipse(234,130,96,45,0,0,Math.PI*2);g.fill();
      const rimG=g.createLinearGradient(136,120,324,130);
      rimG.addColorStop(0,'#94a3b8');rimG.addColorStop(.28,'#e2e8f0');rimG.addColorStop(.65,'#64748b');rimG.addColorStop(1,'#cbd5e1');
      g.fillStyle=rimG;
      g.beginPath();g.ellipse(230,125,92,42,0,0,Math.PI*2);g.fill();
      const padG=g.createLinearGradient(142,88,318,158);
      padG.addColorStop(0,'#222b35');padG.addColorStop(.5,'#11161d');padG.addColorStop(1,'#1a222c');
      g.fillStyle=padG;
      g.beginPath();g.ellipse(230,118.5,89,40,0,0,Math.PI*2);g.fill();
      g.strokeStyle='rgba(226,232,240,0.55)';g.lineWidth=1.3;g.stroke();
      // 3. 手機直接平貼壓在充電盤正上方（左上頂端 9:41 → 右下充電孔，與原卷照片同方向零懸空）
      const rr=(x,y,w,h,r)=>{
        g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();
      };
      g.save();
      g.translate(230,112);
      g.transform(0.76,-0.33,0.62,0.48,0,0);
      // 緊貼盤面的薄接觸影
      g.fillStyle='rgba(0,0,0,0.55)';rr(-55,-105,114,216,18);g.fill();
      // 金屬機身側邊框厚度（貼合充電盤表面）
      const sideG=g.createLinearGradient(-56,108,56,108);
      sideG.addColorStop(0,'#64748b');sideG.addColorStop(.45,'#e2e8f0');sideG.addColorStop(1,'#475569');
      g.fillStyle=sideG;rr(-56,-102,112,216,18);g.fill();
      // 手機正面板外框
      g.fillStyle='#0d1218';rr(-56,-109,112,216,18);g.fill();
      g.strokeStyle='#cbd5e1';g.lineWidth=1.6;g.stroke();
      // 鎖定螢幕玻璃反光漸層
      const scrG=g.createLinearGradient(-50,-100,50,100);
      scrG.addColorStop(0,'#334155');scrG.addColorStop(.38,'#64748b');scrG.addColorStop(.62,'#cbd5e1');scrG.addColorStop(.82,'#94a3b8');scrG.addColorStop(1,'#475569');
      g.fillStyle=scrG;rr(-50,-101,100,200,14);g.fill();
      // 聽筒、9:41 時間與底部小圖示
      g.fillStyle='#1e293b';rr(-14,-97,28,3.6,1.8);g.fill();
      g.fillStyle='rgba(248,250,252,0.88)';g.font='600 22px system-ui, sans-serif';g.textAlign='center';
      g.fillText('9:41',0,-58);
      g.fillStyle='rgba(241,245,249,0.55)';
      g.beginPath();g.arc(-30,82,6,0,Math.PI*2);g.arc(30,82,6,0,Math.PI*2);g.fill();
      // 底部側框充電孔與喇叭孔細節
      g.fillStyle='#1e293b';rr(-8,109.5,16,2.8,1.2);g.fill();
      for(const dx of [-26,-21,-16,16,21,26]){g.beginPath();g.arc(dx,111,1.1,0,Math.PI*2);g.fill();}
      g.restore();
      g.restore();
    },
    lesson(s,p,part,t){s.row=p.row;s.id=p.id;s.part=part;s.t=t;},
    interactive({s,canvas,controls,range,toggle,btn,complete,render,root}){
      s.hands=true;let stage3d=null,frame=0,prev,acIdleAfterFull=0,inViewport=true,io=null;
      const wakeAc=()=>{acIdleAfterFull=0;};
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
        ?{off:['拆解 3D 內部構造','Explode 3D layers','拆解 3D 内部构造'],on:['組回 3D 充電狀態','Reassemble 3D charger','组回 3D 充电状态']}
        :{off:['拆解內部構造','Explode layers','拆解内部构造'],on:['組回充電狀態','Reassemble','组回充电状态']};
      const styleBtn=b=>{b.style.minHeight='44px';b.style.minWidth='44px';b.style.padding='6px 14px';};

      const exploder=window.ExamExplodeKit&&typeof ExamExplodeKit.bindExploder==='function'
        ?ExamExplodeKit.bindExploder({
            s:s,
            btn:btn,
            T:tr2,
            root:root,
            id:'q27-explode',
            labels:expLabels,
            render:renderAll
          })
        :null;
      const expBtn=exploder?exploder.button:btn(tr2(expLabels.off[0],expLabels.off[1]),b=>{
        s.exploded=!s.exploded;s.explodeK=s.exploded?1:0;
        b.setAttribute('aria-pressed',String(s.exploded));
        b.textContent=s.exploded?tr2(expLabels.on[0],expLabels.on[1]):tr2(expLabels.off[0],expLabels.off[1]);
        wakeAc();renderAll();ensureLoop();
      });
      if(expBtn){
        expBtn.id='q27-explode';styleBtn(expBtn);expBtn.style.fontWeight='700';
        expBtn.addEventListener('click',()=>{wakeAc();ensureLoop();});
      }

      const dc=toggle('改成直流電','Switch to DC',v=>{s.ac=!v;wakeAc();renderAll();ensureLoop();});
      styleBtn(dc);
      const fq=range(tr2('交流頻率（示意 Hz）','AC frequency (illustrative Hz)'),2,30,10,v=>{
        s.freq=v/10;
        fq.val.textContent=s.freq.toFixed(1);
        wakeAc();
        renderAll();
        ensureLoop();
      });
      fq.val.textContent='1.0';
      const emptyBtn=btn(tr2('電量歸零','Empty the battery'),()=>{s.battery=0;s.dc=0;wakeAc();renderAll();ensureLoop();});
      styleBtn(emptyBtn);

      const syncFallback2D=()=>{
        expLabels.off=['拆解內部構造','Explode layers','拆解内部构造'];
        expLabels.on=['組回充電狀態','Reassemble','组回充电状态'];
        if(expBtn)expBtn.textContent=s.exploded?tr2(expLabels.on[0],expLabels.on[1]):tr2(expLabels.off[0],expLabels.off[1]);
        syncNarrow();
        render();
      };

      const syncLang=()=>{
        const is3dOn=!!(stage3d&&stage3d.isWebGL());
        if(is3dOn){
          expLabels.off=['拆解 3D 內部構造','Explode 3D layers','拆解 3D 内部构造'];
          expLabels.on=['組回 3D 充電狀態','Reassemble 3D charger','组回 3D 充电状态'];
        }else{
          expLabels.off=['拆解內部構造','Explode layers','拆解内部构造'];
          expLabels.on=['組回充電狀態','Reassemble','组回充电状态'];
        }
        if(expBtn)expBtn.textContent=s.exploded?tr2(expLabels.on[0],expLabels.on[1]):tr2(expLabels.off[0],expLabels.off[1]);
        dc.textContent=tr2('改成直流電','Switch to DC');
        const sp=fq.input.parentElement&&fq.input.parentElement.querySelector('span');
        if(sp){const lb=tr2('交流頻率（示意 Hz）','AC frequency (illustrative Hz)');sp.textContent=lb;fq.input.setAttribute('aria-label',lb);}
        emptyBtn.textContent=tr2('電量歸零','Empty the battery');
        if(canvas)canvas.setAttribute('aria-label',tr2('交流與直流比一比','AC versus DC'));
        renderAll();
      };

      if(hasMount3D){
        stage3d=ExamExplodeKit.mount3DStage({
          root:root,
          canvas2D:canvas,
          controls:controls,
          state:s,
          T:tr2,
          id:'q27-3d',
          glbUrl:'assets/models/exam/114-q27.glb',
          camera:{pos:[3.2,2.1,4.6],target:[0,0.14,0],fov:36},
          explodeBtn:expBtn,
          explodeLabels:expLabels,
          onFallbackRender:syncFallback2D,
          buildScene:ctx=>{
            if(ctx.orbit&&typeof ctx.orbit.addEventListener==='function'){
              ctx.orbit.addEventListener('start',()=>{wakeAc();ensureLoop();});
            }
            return buildQ27Scene3D(ctx,s,tr2);
          }
        });
      }
      if(!stage3d)syncFallback2D();

      const detailsEl=root&&root.closest?root.closest('details'):null;
      function stopLoop(){
        if(frame){cancelAnimationFrame(frame);frame=0;}
        prev=undefined;
      }
      function isStageVisible(){
        if(stage3d&&typeof stage3d.isVisible==='function')return stage3d.isVisible()&&inViewport;
        return inViewport;
      }
      function shouldRunLoop(){
        if(!isStageVisible()||document.hidden||(detailsEl&&!detailsEl.open))return false;
        if(s.ac){
          // 交流未充飽時持續充電；充飽 100% 後再運行 1.2 秒無互動即自動停幀省電（0 fps）
          return s.battery<100||acIdleAfterFull<1.2;
        }
        // 直流模式只需計時至 1.6s 完成判定後自動停幀省電（0 fps）
        return s.dc<1.6;
      }
      function tick(now){
        frame=0;
        if(!shouldRunLoop()){prev=undefined;return;}
        const dt=prev===undefined?0:Math.min(.1,(now-prev)/1000);prev=now;
        if(s.ac){
          s.time+=dt;
          const {emf}=P.induction(s.time,{freq:s.freq});
          s.battery=Math.min(100,s.battery+Math.abs(emf)/(2*Math.PI)*dt*25);
          if(s.battery>=100){
            acIdleAfterFull+=dt;
            if(acIdleAfterFull>=1.2){
              // 停幀前對齊電流與感應電動勢皆顯著之代表相位，保持畫面物理線索清晰
              s.time=1/(12*Math.max(0.1,s.freq));
            }
          }else{
            acIdleAfterFull=0;
          }
        }else{
          s.dc+=dt;
        }
        if(s.battery>=100&&s.dc>=1.5)complete();
        renderAll();
        if(shouldRunLoop())frame=requestAnimationFrame(tick);
        else prev=undefined;
      }
      function ensureLoop(){
        if(!frame&&shouldRunLoop())frame=requestAnimationFrame(tick);
      }

      if(typeof IntersectionObserver==='function'&&root){
        io=new IntersectionObserver(entries=>{
          for(const ent of entries)inViewport=ent.isIntersecting;
          if(inViewport)ensureLoop();else stopLoop();
        },{threshold:0.02});
        io.observe(detailsEl||root);
      }
      if(detailsEl)detailsEl.addEventListener('toggle',()=>{if(detailsEl.open){renderAll();ensureLoop();}else stopLoop();});
      document.addEventListener('visibilitychange',()=>{if(document.hidden)stopLoop();else ensureLoop();});
      addEventListener('pagehide',()=>{stopLoop();if(io){io.disconnect();io=null;}});
      addEventListener('lab:langchange',syncLang);
      addEventListener('lab:settingschange',syncLang);
      addEventListener('lab:themechange',renderAll);
      addEventListener('resize',syncNarrow);
      syncNarrow();
      ensureLoop();
      return {};
    },
    read(s,output){
      const base=s.ac?T('交流：電流一直變 → 磁通量一直變 → 手機線圈有感應電流。','AC: the current keeps changing → flux changes → current is induced in the phone.'):T('直流：電流不變 → 磁通量不變 → ε = 0，電量不動。','DC: steady current → steady flux → ε = 0, the battery stays put.');
      const expTxt=s.ac
        ?T('分層拆解：兩線圈隔著外殼靜止對齊，無導線相連，靠穿過兩線圈的交變磁力線傳遞能量（正解 D）。','Exploded view: the two coils align without any wire; energy crosses the gap via alternating magnetic field lines linking both coils (choice D).')
        :T('分層拆解：接穩定直流時，充電座線圈的電流不變，磁場也不變，穿過手機線圈的磁通量維持固定，所以手機線圈沒有感應電動勢，無法充電。','Exploded view: with steady DC, the current and magnetic field of the charger coil stay constant, so the magnetic flux through the phone coil stays fixed and no EMF is induced to charge the phone.');
      const exp=s.exploded?'<br>'+expTxt:'';
      const html=base+exp+(s.dc>=1.5&&s.battery>=100?'<br><b>'+T('交流充飽、直流充不了：都看到了。','Seen both: AC charges, DC does not.')+'</b>':'');
      if(output._lastHtml!==html){output._lastHtml=html;output.innerHTML=html;}
    }
  });
})();
/* tracks:start（build_tracks.py 產生，勿手改） */
ExamTracks.Q27=[
 {
  "id": "Q27_08",
  "row": "wrong",
  "duration": 4.26,
  "disp": "A 說電流經由導線，從充電器流到手機。",
  "en": "A says current flows through a wire from the charger to the phone."
 },
 {
  "id": "Q27_09",
  "row": "wrong",
  "duration": 3.17,
  "disp": "要是真的有電線，那就不叫無線充電了。",
  "en": "If there were a wire, it wouldn't be called wireless charging."
 },
 {
  "id": "Q27_17",
  "row": "solve",
  "duration": 2.3,
  "disp": "無線充電靠的是電磁感應。",
  "en": "Wireless charging works by electromagnetic induction."
 },
 {
  "id": "Q27_18",
  "row": "solve",
  "duration": 12.49,
  "disp": "充電器的電流一直在變，它產生的磁場就一直在變；這些磁力線穿過手機的線圈，手機線圈的磁通量跟著變，就感應出電流，幫電池充電。",
  "en": "The charger's current keeps changing, so its magnetic field keeps changing; those field lines pass through the phone's coil, its flux changes, and that induces a current to charge the battery."
 },
 {
  "id": "Q27_19",
  "row": "solve",
  "duration": 3.76,
  "disp": "所以兩個線圈之間，一定有磁力線通過，D 對。",
  "en": "So magnetic field lines must pass between the two coils. D is right."
 },
 {
  "id": "Q27_20",
  "row": "others",
  "duration": 5.09,
  "disp": "B，磁場如果始終不變，磁通量不變，就不會有感應電流，錯。",
  "en": "B: if the magnetic field never changed, the flux wouldn't change, and there'd be no induced current. Wrong."
 },
 {
  "id": "Q27_21",
  "row": "others",
  "duration": 6.91,
  "disp": "C，能量在傳的過程中，有一部分變成熱散掉了，手機拿到的一定比充電器輸出的少，錯。",
  "en": "C: some energy is lost as heat along the way, so the phone always gets less than the charger puts out. Wrong."
 },
 {
  "id": "Q27_22",
  "row": "others",
  "duration": 8.99,
  "disp": "E，兩邊的線圈都有電流流過，電流的熱效應讓兩邊都會發熱；你充電充一陣子，手機背面是不是也熱熱的？",
  "en": "E: current flows in both coils, and its heating effect warms both sides; after charging a while, isn't the back of your phone warm too?"
 },
 {
  "id": "Q27_23",
  "row": "others",
  "duration": 0.47,
  "disp": "錯。",
  "en": "Wrong."
 },
 {
  "id": "Q27_24",
  "row": "others",
  "duration": 1.05,
  "disp": "答案 D。",
  "en": "The answer is D."
 },
 {
  "id": "Q27_25",
  "row": "life",
  "duration": 2.16,
  "disp": "同樣的原理，你每天都在用。",
  "en": "You use the same principle every day."
 },
 {
  "id": "Q27_26",
  "row": "life",
  "duration": 13.15,
  "disp": "去火鍋店，桌上那台電磁爐，磁場一直在變，不鏽鋼鍋底就感應出電流，電流在金屬裡流動就會發熱，這叫電流的熱效應；所以電磁爐一定要用交流電。",
  "en": "At a hot pot place, the induction cooker's field keeps changing, inducing current in the steel pot's base; current in metal heats it up, the heating effect of current. That's why induction cookers need AC."
 },
 {
  "id": "Q27_27",
  "row": "life",
  "duration": 5.46,
  "disp": "悠遊卡嗶一下，卡片裡的線圈從讀卡機感應到電，才有辦法回傳資料。",
  "en": "Tap your EasyCard, and its coil picks up power by induction from the reader, so it can send data back."
 },
 {
  "id": "Q27_28",
  "row": "trick",
  "duration": 2.81,
  "disp": "秒殺口訣：有變化，才有感應。",
  "en": "The shortcut: no change, no induction."
 },
 {
  "id": "Q27_29",
  "row": "trick",
  "duration": 7.21,
  "disp": "我上課講過，動磁生電的「動」，是變動、變化的意思；磁通量不變，什麼都不會發生。",
  "en": "As I said in class, the \"moving\" in \"a moving magnet makes electricity\" means changing; if the flux doesn't change, nothing happens."
 }
];
/* tracks:end */
