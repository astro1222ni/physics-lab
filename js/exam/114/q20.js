/* 114 學測第 20 題：比特幣的電能融冰山（單選 B，答對率 63%）。內容由 compose.py 和 tracks 合併。 */
(() => {
  const S=String.raw, K=ExamScene.kit, {T,sci,label,line,arrow,box,mark,cube,seg,sciText,sciHTML}=K, C=K.colors, P=ExamPhysics;
  const ENERGY=4.3e17, ICE=917; // 冰的密度 917 kg/m³（只用來估冰山大小，題目沒給）
  Exam114.add(20,{
    lab:'specific-heat',labName:['比熱與熱平衡','Specific heat and thermal equilibrium'],
    group:['第 20–21 題題組','Passage for questions 20–21'],open:true,
    passage:[[S`比特幣是一種虛擬貨幣，運作時需消耗大量的電能。全球每年因比特幣運作所消耗的電能估計約達 \(1.2\times10^{11}\) 度（約 \(4.3\times10^{17}\ \mathrm J\)）。依據以上資料，回答下列問題。`,S`Bitcoin is a virtual currency whose operation uses a great deal of electrical energy. Worldwide, Bitcoin is estimated to use about \(1.2\times10^{11}\) kWh (about \(4.3\times10^{17}\ \mathrm J\)) per year. Use this information to answer the questions.`]],
    ask:[S`已知冰的融化熱為 \(80\ \mathrm{kcal/kg}\) 且 \(1\ \mathrm{kcal}\) 約為 \(4\ \mathrm{kJ}\)。全球比特幣一年運作所消耗的電能若完全轉換為熱能，約可融化多少公斤 \(0\ ^\circ\mathrm C\) 的冰山？`,S`The heat of fusion of ice is \(80\ \mathrm{kcal/kg}\), and \(1\ \mathrm{kcal}\) is about \(4\ \mathrm{kJ}\). If one year of Bitcoin’s electrical energy were converted entirely into heat, about how many kilograms of ice at \(0\ ^\circ\mathrm C\) could it melt?`],
    choices:['10','12','16','20','24'].map(e=>[S`\(10^{`+e+S`}\)`,S`\(10^{`+e+S`}\)`]),
    key:'B',rate:63,shares:[4,64,23,8,2],
    hint:['融化熱的單位是 kcal/kg，電能的單位是 J。先把兩個換成同一個單位，才能相除。','The heat of fusion is in kcal/kg, the energy in joules. Put them in the same unit before dividing.'],
    hands:['冰山有多大','How big is the iceberg'],mid:'feel',
    caption:['比特幣一年的電能，拿來融冰山','A year of Bitcoin’s electricity, used to melt ice'],
    focus:/融化熱|焦耳|大卡|kcal|數量級|根號 10|次方|臺北 101|heat of fusion|joules|order of magnitude|√10|powers? of 10|Taipei 101/i,
    groups:{wrong:['單位沒換','Units not converted'],solve:['Q = mL','Q = mL'],feel:['冰山有多大','How big is it'],trick:['數量級秒殺','Order-of-magnitude shortcut'],weight:['體重的數量級','Your weight’s order of magnitude']},
    board:{wrong:S`4.3\times10^{17}\div80\approx5\times10^{15}\;?`,solve:S`Q=mL\;\Rightarrow\;m=\dfrac{Q}{L}`,feel:S`V\approx1.5\ \mathrm{km^3},\quad a\approx1.1\ \mathrm{km}`,trick:S`10^{17}\div10^{5}=10^{12},\quad 1.3<\sqrt{10}\approx3.16`,weight:S`31.6\ \mathrm{kg}=\sqrt{10}\times10\ \mathrm{kg}`},
    specific:{Q20_12:S`L=80\times4\ \mathrm{kJ/kg}=3.2\times10^{5}\ \mathrm{J/kg}`,Q20_13:S`m=\dfrac{4.3\times10^{17}}{3.2\times10^{5}}\approx1.3\times10^{12}\ \mathrm{kg}\quad\boxed{B}`}
  });
  // 臺北 101 的立體玻璃帷幕模型：底座＋八節倒梯形竹節（左右受光面）＋塔尖，高 h（px）
  function tower(g,x,ground,h){
    const w=h*.12;
    g.save();
    g.fillStyle='rgba(0,0,0,0.38)';g.beginPath();g.ellipse(x,ground+1.5,w*.85,Math.max(2,h*.02),0,0,Math.PI*2);g.fill();
    const bg=g.createLinearGradient(x-w*.62,0,x+w*.62,0);bg.addColorStop(0,'#6ba5ad');bg.addColorStop(.5,'#4e838b');bg.addColorStop(1,'#315860');
    g.fillStyle=bg;g.fillRect(x-w*.62,ground-h*.16,w*1.24,h*.16);
    for(let i=0;i<8;i++){
      const y0=ground-h*.16-i*h*.083,y1=y0-h*.083;
      g.beginPath();g.moveTo(x-w*.42,y0);g.lineTo(x-w*.56,y1);g.lineTo(x,y1);g.lineTo(x,y0);g.closePath();
      g.fillStyle=i%2?'#82bcc0':'#73acb1';g.fill();
      g.beginPath();g.moveTo(x,y0);g.lineTo(x,y1);g.lineTo(x+w*.56,y1);g.lineTo(x+w*.42,y0);g.closePath();
      g.fillStyle=i%2?'#4c7f85':'#416f75';g.fill();
      line(g,x-w*.55,y1+.5,x+w*.55,y1+.5,'rgba(210,248,250,0.45)',1);
    }
    const top=ground-h*.83;g.fillStyle='#8ec5c8';g.fillRect(x-w*.22,top-h*.06,w*.44,h*.06);
    line(g,x,top-h*.06,x,ground-h,'#ccf2f2',1.6);
    K.dot(g,x,ground-h,Math.max(1.8,h*.015),'#8ae6d7');
    g.restore();
  }
  function ice(g,x,y,a,melt=0){
    const s=a*(1-melt*.35);
    if(melt){
      const wg=g.createRadialGradient(x+a*.45,y+3,2,x+a*.45,y+3,a*(.6+melt*.65));
      wg.addColorStop(0,'rgba(135,218,255,0.68)');wg.addColorStop(1,'rgba(45,138,196,0.12)');
      g.beginPath();g.ellipse(x+a*.45,y+3,a*(.58+melt*.62),5+melt*4.5,0,0,Math.PI*2);g.fillStyle=wg;g.fill();
    }
    cube(g,x,y,s,'#bfe9ff','#ecf9ff','#7ec0df','#ffffffbb');
    if(s>18){line(g,x+s*.18,y-s*.25,x+s*.52,y-s*.72,'rgba(255,255,255,0.42)',1.4);line(g,x+s*.36,y-s*.18,x+s*.58,y-s*.48,'rgba(255,255,255,0.28)',1);}
  }
  const seq=(id,list)=>list.indexOf(id);
  function paint(g,s){
    const r=s.row,k=s.part;
    if(s.hands)return hands(g,s);
    if(r==='wrong'){
      label(g,T('選 C 的算法','How choice C happens'),20,34,C.red,17);
      sci(g,'Q = 4.3×10^{17} J',36,82,C.white,21);sci(g,'L = 80 kcal/kg',36,122,C.white,21);
      if(s.id==='Q20_09'&&k>.35||s.id==='Q20_10'){g.beginPath();g.ellipse(138,115,32,16,0,0,Math.PI*2);g.strokeStyle=C.red;g.lineWidth=2.5;g.stroke();arrow(g,150,150,140,134,C.red,2,9);label(g,T('kcal 沒換成 J','kcal never became J'),120,168,C.red,17);}
      if(s.id==='Q20_10'){sci(g,'m = Q ÷ 80 ≈ 5×10^{15}',36,204,C.gold,21);if(k>.45){sci(g,T('→ 最接近 10^{16}（C）','→ nearest is 10^{16} (C)'),60,238,C.red,17);mark(g,300,232,false,10);}}
      ice(g,368,128,62);return;
    }
    if(r==='solve'){
      const i=seq(s.id,['Q20_11','Q20_12','Q20_13']);
      ice(g,30,200,96,i===2?seg(k,.3,1):0);
      if(i===0){arrow(g,4,112,44,136,'#ff9f5a',4,14);arrow(g,196,104,150,128,'#ff9f5a',4,14);label(g,T('每 1 kg 的冰','Each 1 kg of ice'),228,90,C.white,17);label(g,T('融化要吸 L 的熱','absorbs L to melt'),228,122,C.gold,19);sci(g,'Q = m L',228,176,C.teal,26);return;}
      if(i===1){sci(g,'L = 80 kcal/kg',214,62,C.white,19);sci(g,'× 4 kJ/kcal',232,98,C.white,19);
        if(k>.3)sci(g,'= 320 kJ/kg',214,138,C.white,19);if(k>.55)sci(g,'= 3.2×10^{5} J/kg',214,180,C.gold,22);return;}
      sci(g,'m = Q ÷ L',200,58,C.white,20);sci(g,'= 4.3×10^{17} ÷ 3.2×10^{5}',200,98,C.white,18);
      if(k>.45)sci(g,'≈ 1.3×10^{12} kg',200,144,C.gold,24);if(k>.75){label(g,T('答案 B','Answer B'),200,196,C.green,22);mark(g,300,190,true,12);}
      return;
    }
    if(r==='feel'){
      const ground=226,px=132/1136,a=1136*px*(s.id==='Q20_14'?seg(k,0,.5):1);
      line(g,10,ground,450,ground,'#5d7c88',1.5);
      tower(g,86,ground,508*px);tower(g,86,ground-508*px,508*px);
      label(g,T('臺北 101 × 2','Taipei 101 × 2'),86,ground+18,C.faint,13,'center');label(g,'1016 m',100,ground-1016*px+4,C.faint,13);
      if(a>2)ice(g,196,ground,a);
      if(a>100){label(g,T('邊長 ≈ 1.1 km','side ≈ 1.1 km'),196+a/2,ground-a/2+6,'#174a63',16,'center');sci(g,'m ≈ 1.3×10^{12} kg',16,38,C.gold,17);sci(g,'V ≈ 1.5 km^{3}',16,64,C.white,17);}
      if(s.id!=='Q20_14'){g.strokeStyle='#ffb17a';g.lineWidth=2;for(let j=0;j<4;j++){const x=222+j*34,o=(s.t*28+j*9)%22;g.beginPath();g.moveTo(x,76-o);g.bezierCurveTo(x+8,68-o,x-8,60-o,x,52-o);g.stroke();}
        label(g,s.id==='Q20_16'?'……':T('「挖礦」很熱門','“Mining” is hot'),444,36,s.id==='Q20_16'?C.faint:'#ffb17a',18,'right');}
      return;
    }
    if(r==='trick'){
      const i=seq(s.id,['Q20_19','Q20_20','Q20_21','Q20_22','Q20_23']);
      label(g,T('秒殺：先看 10 的次方','Shortcut: powers of 10 first'),20,34,C.gold,18);
      sci(g,'10^{17} ÷ 10^{5} = 10^{12}',36,86,i>=1?C.white:C.faint,24);
      if(i<2)return;
      sci(g,'4.3 ÷ 3.2 ≈ 1.3',36,128,C.white,20);
      const X=v=>40+Math.log10(v)*380;line(g,X(1),186,X(10),186,C.white,2);
      for(const v of [1,2,3,5,10]){line(g,X(v),180,X(v),192,C.white,1.5);label(g,String(v),X(v),210,C.faint,13,'center');}
      if(i>=3){line(g,X(Math.sqrt(10)),164,X(Math.sqrt(10)),198,C.gold,2.5);label(g,'√10 ≈ 3.16',X(Math.sqrt(10)),156,C.gold,15,'center');
        label(g,T('不進位','stay'),X(1.7),236,C.teal,14,'center');label(g,T('進位','round up'),X(5.6),236,C.red,14,'center');}
      if(i>=4){K.dot(g,X(1.34),186,7,C.teal);sci(g,'→ 10^{12}',X(1.34)+14,172,C.teal,17);}
      return;
    }
    if(r==='weight'){
      const X=v=>40+(Math.log10(v)-1)*190;line(g,X(10),170,X(1000),170,C.white,2);
      for(const [v,t] of [[10,'10'],[100,'100'],[1000,'1000']]){line(g,X(v),163,X(v),177,C.white,1.5);label(g,t+' kg',X(v),196,C.faint,13,'center');}
      g.fillStyle='#8ae6d726';g.fillRect(X(31.6),120,X(316)-X(31.6),62);sci(g,T('數量級都是 10^{2} kg','order of magnitude 10^{2} kg'),(X(31.6)+X(316))/2,234,C.teal,17,'center');
      const hl=s.id==='Q20_26';line(g,X(31.6),112,X(31.6),182,hl?C.gold:C.faint,hl?3:1.5,[4,3]);label(g,'31.6 kg',X(31.6),104,hl?C.gold:C.faint,hl?18:14,'center');
      line(g,X(316),112,X(316),182,C.faint,1.5,[4,3]);label(g,'316 kg',X(316),104,C.faint,14,'center');
      // 一個學生，約 60 kg
      const x=X(60);g.fillStyle=C.gold;g.beginPath();g.arc(x,52,8,0,Math.PI*2);g.fill();box(g,x-8,63,16,22,5,C.gold);g.fillRect(x-7,84,5,16);g.fillRect(x+2,84,5,16);label(g,'60 kg',x+16,64,C.gold,15);arrow(g,x,106,x,164,C.gold,2,9);
      return;
    }
  }
  // 分層拆解：1. 礦機電能 Q → 2. kcal↔J 單位閘門 → 3. 0 °C 潛熱融冰 → 4. √10 數量級天平 → 5. 101 尺度底座
  const L=(zh,en)=>window.LabSettings&&LabSettings.lang==='en'?en:T(zh,en);
  const kwhNote=kwh8=>window.LabSettings&&LabSettings.lang==='en'?sciText(kwh8*1e8)+' kWh':kwh8+L(' 億度','×10^{8} kWh');
  const kwhHTML=kwh8=>window.LabSettings&&LabSettings.lang==='en'?sciHTML(kwh8*1e8)+' kWh':kwh8+' '+L('億度','100M kWh');

  function handsExploded(g,s,ez){
    const {mass}=s.unitJ?P.melt(s.energy):{mass:s.energy/80},side=Math.cbrt(mass/ICE);
    const exp0=Math.floor(Math.log10(mass)),mant=mass/10**exp0,roundUp=mant>=Math.sqrt(10),mag=P.magnitude(mass);
    const narrow=!!s.narrow2d;
    const lerp=(a,b)=>a+(b-a)*ez,cx=narrow?84:102,bx=narrow?174:208,bw=narrow?278:244,bh=narrow?36:37;
    const scx=narrow?.82:1;
    const y1=lerp(96,28),y2=lerp(116,76),y3=lerp(136,125),y4=lerp(156,174),y5=lerp(182,222);
    // 鉛直能量流主軸與層間傳遞箭頭
    g.save();g.globalAlpha=.36*ez;
    line(g,cx,y1+14,cx,y5-12,s.unitJ?'#7ef3df':'#ff8a80',1.3,[4,3]);
    g.globalAlpha=.8*ez;
    arrow(g,cx,y1+14,cx,y2-14,'#ffb17a',1.8,6);
    arrow(g,cx,y2+14,cx,y3-14,s.unitJ?C.teal:C.red,1.8,6);
    arrow(g,cx,y3+14,cx,y4-14,C.gold,1.8,6);
    arrow(g,cx,y4+14,cx,y5-14,s.unitJ?C.teal:C.red,1.8,6);
    g.restore();

    // 左側五層物理構造（窄螢幕時自動適度等比收攏，騰出右側大字卡片空間）
    g.save();
    if(narrow){g.translate(cx,0);g.scale(scx,1);g.translate(-cx,0);}

    // 第 1 層：全球礦機機櫃陣列（電能輸入 Q）
    g.save();
    for(let i=-1;i<=1;i++){
      const rx=cx+i*46-18,ry=y1-13;
      g.beginPath();g.moveTo(rx,ry);g.lineTo(rx+6,ry-4);g.lineTo(rx+42,ry-4);g.lineTo(rx+36,ry);g.closePath();
      g.fillStyle='#3d566b';g.fill();
      box(g,rx,ry,36,24,3,'#162432','#6e8fa8',1.1);
      for(let r=0;r<3;r++){
        const sy=ry+4+r*6.5;
        line(g,rx+4,sy+2,rx+24,sy+2,'#345068',1.6);
        const blink=Math.sin((s.animT||0)*4+i*1.7+r)>.1;
        K.dot(g,rx+30,sy+2,1.8,blink?'#5ef2cd':'#ffb17a');
      }
      const ho=((s.animT||0)*14+i*5)%8;
      g.strokeStyle='rgba(255,177,122,0.65)';g.lineWidth=1.3;
      g.beginPath();g.moveTo(rx+18,ry-5-ho*.3);g.bezierCurveTo(rx+22,ry-9,rx+14,ry-12,rx+18,ry-15);g.stroke();
    }
    g.restore();

    // 第 2 層：kcal ↔ J 單位轉換閘門（關鍵陷阱層）
    g.save();
    const gateCol=s.unitJ?C.teal:C.red;
    box(g,cx-76,y2-13,152,26,6,s.unitJ?'#0b2c2ee8':'#2e1218e8',gateCol,1.5);
    label(g,'kcal',cx-66,y2+4,C.faint,11.5);
    label(g,'J',cx+62,y2+4,s.unitJ?C.teal:C.faint,12,'right');
    if(s.unitJ){
      line(g,cx-36,y2,cx+44,y2,C.teal,2.4);
      box(g,cx-26,y2-9,56,18,4,'#134e4a',C.teal,1.1);
      label(g,'× 4000',cx+2,y2+4,C.white,11.5,'center');
      mark(g,cx+44,y2,true,6.5);
    }else{
      line(g,cx-38,y2+2,cx-14,y2+2,C.red,2.2);
      line(g,cx-14,y2+2,cx+8,y2-9,C.red,2.2);
      line(g,cx+16,y2+2,cx+40,y2+2,'#6b4c52',1.8,[3,2]);
      label(g,'÷ 80 ?!',cx+2,y2+10,C.red,11,'center');
      mark(g,cx+45,y2,false,6.5);
    }
    g.restore();

    // 第 3 層：0 °C 冰晶潛熱融化層（m = Q ÷ L）
    g.save();
    box(g,cx-76,y3-13,152,26,6,'#0a1d2ce6','#5b8fb0',1.1);
    const ix=cx-48,iy=y3;
    g.strokeStyle='#bceaff';g.lineWidth=1.4;
    for(let a=0;a<3;a++){
      const th=a*Math.PI/3,dx=Math.cos(th)*9,dy=Math.sin(th)*9;
      line(g,ix-dx,iy-dy,ix+dx,iy+dy,'#bceaff',1.4);
    }
    cube(g,cx-26,y3+8,14,'#bfe9ff','#ecf9ff','#7ec0df','#ffffffaa');
    arrow(g,cx-4,y3,cx+18,y3,'#ffb17a',1.9,6.5);
    g.fillStyle='rgba(96,195,250,0.45)';g.beginPath();g.ellipse(cx+46,y3+5,22,6,0,0,Math.PI*2);g.fill();
    g.strokeStyle='#8ad8f8';g.lineWidth=1;g.stroke();
    label(g,'0 °C',cx+46,y3-2,'#bfe9ff',10.5,'center');
    g.restore();

    // 第 4 層：√10 ≈ 3.16 對數數量級天平
    g.save();
    box(g,cx-78,y4-14,156,28,6,'#071521f0','#48687a',1.1);
    const xL=cx-66,wL=132,xLog=v=>xL+Math.log10(Math.max(1,Math.min(10,v)))*wL;
    const xMid=xLog(Math.sqrt(10));
    g.fillStyle='rgba(94,242,205,0.14)';g.fillRect(xL,y4-10,xMid-xL,11);
    g.fillStyle='rgba(255,138,128,0.14)';g.fillRect(xMid,y4-10,xL+wL-xMid,11);
    line(g,xL,y4-2,xL+wL,y4-2,C.white,1.5);
    for(const v of [1,10]){line(g,xLog(v),y4-6,xLog(v),y4+2,C.faint,1.2);}
    line(g,xMid,y4-11,xMid,y4+3,C.gold,2);
    label(g,'1',xL+2,y4+11,C.faint,9.2,'left');
    label(g,'√10≈3.16',xMid,y4+11,C.gold,9.2,'center');
    label(g,'10',xL+wL-2,y4+11,C.faint,9.2,'right');
    K.dot(g,xLog(mant),y4-2,4.4,roundUp?C.red:C.teal);
    g.restore();

    // 第 5 層：臺北 101 實體立方體尺度底座
    g.save();
    const gy=y5+11;
    g.fillStyle='rgba(18,58,84,0.65)';g.beginPath();g.ellipse(cx,gy+1,78,10,0,0,Math.PI*2);g.fill();
    g.strokeStyle='#63a4c4';g.lineWidth=1.1;g.stroke();
    tower(g,cx-38,gy,18);
    label(g,'101',cx-38,gy+9,C.faint,9.5,'center');
    const cubeA=s.unitJ?Math.max(10,Math.min(26,18*(side/508)*0.55)):28;
    ice(g,cx-4,gy,cubeA,.18);
    if(!s.unitJ&&side>8848){
      arrow(g,cx+38,gy-2,cx+38,y5-14,C.red,2,6.5);
      label(g,'×'+(side/508).toFixed(0),cx+54,y5+2,C.red,11,'center');
    }else{
      label(g,'×'+(side/508).toFixed(1),cx+44,y5+2,C.teal,11.5,'center');
    }
    g.restore();
    g.restore(); // end narrow scale

    // 右側 5 張高對比磨砂引線標示卡（窄螢幕 <500px 自動單行放大至 ~15px 邏輯字級，細節交底部說明）
    g.save();g.globalAlpha=ez;
    const sideTxt=side>=1000?(side/1000).toFixed(1)+' km':Math.round(side)+' m';
    const tag=s.unitJ&&mag===12?L('（正解 B）',' (choice B)'):!s.unitJ&&mag===16?L('（錯選 C）',' (trap C)'):'';
    const cards=[
      {y:y1,x0:cx+64*scx,col:'#f59e56',bg:'#091824ee',draw:(x,y)=>{
        if(narrow){sci(g,L('1. 耗電 Q ≈ ','1. Heat Q ≈ ')+sciText(s.energy)+' J',x,y+5,'#ffb17a',15);return;}
        label(g,L('1. 礦機耗電轉熱 Q','1. Mining heat input Q'),x,y-4,'#ffb17a',12);
        sci(g,'Q = '+sciText(s.energy)+' J ('+kwhNote(s.kwh8)+')',x,y+12,C.white,11.1);
      }},
      {y:y2,x0:cx+78*scx,col:s.unitJ?C.teal:C.red,bg:s.unitJ?'#0a262bf2':'#281117f2',emph:true,draw:(x,y)=>{
        if(narrow){
          if(s.unitJ)sci(g,L('2. 換成 J：3.2×10^{5} J/kg','2. In J: 3.2×10^{5} J/kg'),x,y+5,C.teal,14.8);
          else label(g,L('2. 陷阱：未換 J（差 4000 倍）','2. Trap: L=80 not in J (off by 4000×)'),x,y+5,C.red,14.6);
          return;
        }
        if(s.unitJ){
          label(g,L('2. 單位換算：統一成焦耳','2. Unit gate: kcal → J'),x,y-4,C.teal,12);
          sci(g,'L = 80×4 kJ/kg = 3.2×10^{5} J/kg',x,y+12,C.white,11.1);
        }else{
          label(g,L('2. 陷阱：未換成焦耳！','2. Trap: kcal not converted!'),x,y-4,C.red,12);
          label(g,L('誤拿 80 直接除（差 4000 倍）','Divided by 80 (off by 4000×)'),x,y+12,'#ffc2bc',11.2);
        }
      }},
      {y:y3,x0:cx+78*scx,col:C.gold,bg:'#091824ee',draw:(x,y)=>{
        if(narrow){sci(g,L('3. 融冰 m ≈ ','3. Ice m ≈ ')+sciText(mass)+' kg',x,y+5,C.gold,15);return;}
        label(g,L('3. 0 °C 潛熱融冰 m = Q ÷ L','3. 0 °C ice melt: m = Q ÷ L'),x,y-4,C.gold,12);
        sci(g,'m ≈ '+sciText(mass)+' kg',x,y+12,C.white,11.5);
      }},
      {y:y4,x0:cx+80*scx,col:s.unitJ?C.green:C.red,bg:'#091824ee',draw:(x,y)=>{
        if(narrow){sci(g,'4. '+mant.toFixed(2)+(roundUp?' ≥ 3.16 → ':' < 3.16 → ')+'10^{'+mag+'}'+tag,x,y+5,s.unitJ?C.green:C.red,14.4);return;}
        label(g,L('4. √10 判準：','4. √10 check: ')+mant.toFixed(2)+(roundUp?' ≥ 3.16':' < 3.16'),x,y-4,roundUp?C.red:C.teal,11.8);
        sci(g,(roundUp?L('進位 → 10^{','Round up → 10^{'):L('不進位 → 10^{','Stay → 10^{'))+mag+'} kg'+tag,x,y+12,s.unitJ?C.green:C.red,11.4);
      }},
      {y:y5,x0:cx+80*scx,col:s.unitJ?C.faint:C.red,bg:'#091824ee',draw:(x,y)=>{
        if(narrow){label(g,L('5. 邊長 ≈ ','5. Side ≈ ')+sideTxt+(!s.unitJ&&side>8848?L('（超聖母峰）',' (>Everest)'):L('（≈'+(side/508).toFixed(1)+'×101）',' (≈ '+(side/508).toFixed(1)+' × Taipei 101)')),x,y+5,!s.unitJ&&side>8848?C.red:C.teal,14.4);return;}
        label(g,L('5. 正方體冰山邊長 ≈ ','5. Ice cube side ≈ ')+sideTxt,x,y-4,C.white,11.8);
        label(g,!s.unitJ&&side>8848?L('超越聖母峰（8.8 km）！','Taller than Mt. Everest (8.8 km)!'):L('約 '+(side/508).toFixed(1)+' 棟臺北 101 高','≈ '+(side/508).toFixed(1)+' × Taipei 101'),x,y+12,!s.unitJ&&side>8848?C.red:C.teal,11.3);
      }}
    ];
    cards.forEach(c=>{
      line(g,c.x0,c.y,bx-3,c.y,c.col,1.2,[3,2]);
      box(g,bx,c.y-bh/2,bw,bh,6,c.bg,c.col,c.emph?1.6:1.1);
      c.draw(bx+8,c.y);
    });
    g.restore();
  }
  // 能動手的圖（2D 退路）：L 用錯單位時，冰山有多大
  function hands(g,s){
    if(g&&g.canvas&&g.canvas.hidden)return;
    const ez=s.explodeK||0;
    if(ez>.001)return handsExploded(g,s,ez);
    const {mass}=s.unitJ?P.melt(s.energy):{mass:s.energy/80},mag=P.magnitude(mass),side=Math.cbrt(mass/ICE),ground=224,px=164/1136,a=side*px;
    const seaG=g.createLinearGradient(0,ground,0,250);seaG.addColorStop(0,'#174a6bcc');seaG.addColorStop(1,'#061523ee');
    g.fillStyle=seaG;g.fillRect(8,ground,290,26);
    line(g,8,ground,298,ground,'#7fd4f5',1.6);
    for(let wx=24;wx<286;wx+=44){
      const sh=((s.animT||0)*16+wx)%18-9;
      line(g,wx+sh,ground+7,wx+sh+18,ground+7,'rgba(165,232,255,0.28)',1);
    }
    tower(g,42,ground,508*px);
    label(g,'101',42,ground+14,C.white,11.5,'center');
    label(g,'508 m',42,ground-508*px-6,C.faint,10.5,'center');
    g.save();g.beginPath();g.rect(0,0,298,250);g.clip();ice(g,94,ground,Math.min(a,1e4),.16);g.restore();
    if(a>200){
      box(g,106,10,136,26,6,'#2b1016ee',C.red,1.3);
      arrow(g,122,31,122,15,C.red,2.4,7);
      label(g,L('衝出畫面！','Off the top!'),134,28,C.red,13.5);
    }
    box(g,302,14,152,222,8,'#081724dd','#355466',1.2);
    sci(g,'Q = '+sciText(s.energy)+' J',310,39,C.white,14);
    sci(g,s.unitJ?'L = 3.2×10^{5} J/kg':L('L = 80（kcal/kg，未換 J）','L = 80 (kcal/kg, not in J)'),310,65,s.unitJ?C.teal:C.red,12.2);
    line(g,310,79,446,79,'#264152',1);
    sci(g,'m = '+sciText(mass)+' kg',310,103,C.gold,15);
    sci(g,L('數量級 10^{'+mag+'} kg','Order: 10^{'+mag+'} kg'),310,129,s.unitJ?C.green:C.red,14);
    label(g,L('正方體冰山邊長','Ice cube side'),310,158,C.faint,12.5);
    label(g,side>=1000?(side/1000).toFixed(1)+' km':Math.round(side)+' m',310,184,C.white,20);
    if(!s.unitJ&&side>8848)label(g,L('比聖母峰還高！','Taller than Everest!'),310,214,C.red,13);
    else label(g,L('約 '+(side/508).toFixed(1)+' 棟 101 高','≈ '+(side/508).toFixed(1)+' × Taipei 101'),310,214,C.teal,13);
  }

  // =========================================================================
  // Three.js 真 3D 360° 旋轉與五層爆炸拆解舞台（支援 114-q20.glb 與 ?glb=0 程序幾何退路）
  // =========================================================================
  function buildProceduralQ20Parts(THREE, disposable){
    const track=(geo,mat)=>{if(geo)disposable.push(geo);if(mat)disposable.push(mat);};
    const mk=(geo,mat)=>{track(geo,mat);return new THREE.Mesh(geo,mat);};
    // 1. 臺北 101 程序模型（底 y=0，頂尖 y=1.0）
    const t101=new THREE.Group();
    const glassMat=new THREE.MeshStandardMaterial({color:0x38929e,metalness:0.55,roughness:0.20});
    const frameMat=new THREE.MeshStandardMaterial({color:0x9eb4be,metalness:0.82,roughness:0.26});
    const goldMat=new THREE.MeshStandardMaterial({color:0xd8b45c,metalness:0.85,roughness:0.28});
    disposable.push(glassMat,frameMat,goldMat);
    const podGeo=new THREE.CylinderGeometry(0.115,0.152,0.168,4);podGeo.rotateY(Math.PI/4);podGeo.translate(0,0.084,0);
    t101.add(mk(podGeo,glassMat));
    const segH=(0.816-0.168)/8;
    for(let i=0;i<8;i++){
      const tp=1-i*0.018,ya=0.168+i*segH;
      const sg=new THREE.CylinderGeometry(0.114*tp,0.090*tp,segH*0.92,4);sg.rotateY(Math.PI/4);sg.translate(0,ya+segH*0.46,0);
      t101.add(mk(sg,glassMat));
      const rg=new THREE.BoxGeometry(0.164*tp,segH*0.09,0.164*tp);rg.translate(0,ya+segH*0.95,0);
      t101.add(mk(rg,frameMat));
    }
    const sp1=new THREE.BoxGeometry(0.086,0.08,0.086);sp1.translate(0,0.856,0);t101.add(mk(sp1,frameMat));
    const ndl=new THREE.ConeGeometry(0.014,0.104,12);ndl.translate(0,0.948,0);t101.add(mk(ndl,frameMat));
    const tip=new THREE.SphereGeometry(0.009,10,8);tip.translate(0,0.995,0);t101.add(mk(tip,goldMat));

    // 2. 正方體大冰山（基準 1×1×1，底面中心 y=0）
    const iceCube=new THREE.Group();
    const iceMat=new THREE.MeshPhysicalMaterial
      ?new THREE.MeshPhysicalMaterial({color:0xb8ebff,roughness:0.12,metalness:0.05,transmission:0.32,transparent:true,opacity:0.86,ior:1.31})
      :new THREE.MeshStandardMaterial({color:0xb8ebff,roughness:0.15,metalness:0.08,transparent:true,opacity:0.84});
    const iceGeo=new THREE.BoxGeometry(1,1,1);iceGeo.translate(0,0.5,0);
    iceCube.add(mk(iceGeo,iceMat));

    // 3. 深海圓形展示基座（海平面 y=0）
    const seaPlat=new THREE.Group();
    const seaMat=new THREE.MeshStandardMaterial({color:0x0e3b56,roughness:0.22,metalness:0.30});
    const rimMat=new THREE.MeshStandardMaterial({color:0x2b3c4b,roughness:0.34,metalness:0.72});
    const ringMat=new THREE.MeshStandardMaterial({color:0x5ed2e8,roughness:0.25,metalness:0.45});
    const sGeo=new THREE.CylinderGeometry(2.22,2.22,0.14,48);sGeo.translate(0,-0.07,0);seaPlat.add(mk(sGeo,seaMat));
    const rGeo=new THREE.TorusGeometry(2.26,0.085,12,48);rGeo.rotateX(Math.PI/2);rGeo.translate(0,-0.07,0);seaPlat.add(mk(rGeo,rimMat));
    [0.95,1.75].forEach(rad=>{
      const tg=new THREE.TorusGeometry(rad,0.012,8,44);tg.rotateX(Math.PI/2);tg.translate(0,0.003,0);seaPlat.add(mk(tg,ringMat));
    });

    // 4. 三聯礦機機櫃陣列
    const miningRack=new THREE.Group();
    const chMat=new THREE.MeshStandardMaterial({color:0x222f3d,roughness:0.36,metalness:0.72});
    const copMat=new THREE.MeshStandardMaterial({color:0xdc843c,roughness:0.25,metalness:0.86});
    [-0.54,0,0.54].forEach(cx=>{
      const bg=new THREE.BoxGeometry(0.44,0.38,0.48);bg.translate(cx,0,0);miningRack.add(mk(bg,chMat));
      [-0.085,0.085].forEach(fy=>{
        const fg=new THREE.TorusGeometry(0.074,0.012,8,18);fg.translate(cx-0.04,fy,0.248);miningRack.add(mk(fg,frameMat));
      });
    });
    const barG=new THREE.CylinderGeometry(0.022,0.022,1.36,12);barG.rotateZ(Math.PI/2);barG.translate(0,0.22,-0.06);
    miningRack.add(mk(barG,copMat));

    // 5. 單位轉換閥門底座與可旋轉導電閘刀臂
    const unitGate=new THREE.Group();
    const plG=new THREE.BoxGeometry(1.32,0.10,0.46);plG.translate(0,-0.06,0);unitGate.add(mk(plG,rimMat));
    [-0.38,0.38].forEach(px=>{
      const pG=new THREE.BoxGeometry(0.14,0.11,0.18);pG.translate(px,0.035,0);unitGate.add(mk(pG,goldMat));
    });
    const gateArm=new THREE.Group();
    gateArm.name='GateArm';
    gateArm.position.set(-0.38,0.06,0);
    const blG=new THREE.BoxGeometry(0.78,0.055,0.075);blG.translate(0.38,0,0);gateArm.add(mk(blG,copMat));
    unitGate.add(gateArm);

    return {Taipei101:t101,IcebergCube:iceCube,SeaPlatform:seaPlat,MiningRack:miningRack,UnitGate:unitGate};
  }

  function buildQ20Scene3D(ctx,s,trFn){
    const THREE=ctx.THREE,scene=ctx.scene,camera=ctx.camera,orbit=ctx.orbit,clamp=K.clamp;
    const disposable=[];
    const track=(geo,mat)=>{if(geo)disposable.push(geo);if(mat)disposable.push(mat);return new THREE.Mesh(geo,mat);};

    const srcParts=(!ctx.isFallback&&ctx.parts&&ctx.parts.Taipei101&&ctx.parts.IcebergCube)
      ?ctx.parts
      :buildProceduralQ20Parts(THREE,disposable);
    const clonePart=p=>ctx.isFallback?p:p.clone(true);

    // ── 第 5 層（同時也是未拆解主舞台）：海平面基座＋臺北 101＋正方體大冰山 ──
    const baseStage=new THREE.Group();
    scene.add(baseStage);
    const seaPlat=clonePart(srcParts.SeaPlatform);
    baseStage.add(seaPlat);

    const t101Wrap=new THREE.Group();
    const t101=clonePart(srcParts.Taipei101);
    t101Wrap.add(t101);
    t101Wrap.position.set(-1.18,0,0.22);
    baseStage.add(t101Wrap);

    const iceWrap=new THREE.Group();
    const iceModel=clonePart(srcParts.IcebergCube);
    iceModel.traverse(n=>{
      if(n.isMesh&&n.material&&!ctx.isFallback){
        const m=n.material.clone();
        m.transparent=true;m.opacity=0.86;m.roughness=0.12;m.metalness=0.06;m.depthWrite=true;
        disposable.push(m);n.material=m;
      }
    });
    const edgeGeo=new THREE.EdgesGeometry(new THREE.BoxGeometry(1,1,1));edgeGeo.translate(0,0.5,0);
    const edgeMat=new THREE.LineBasicMaterial({color:0xdff8ff,transparent:true,opacity:0.58});
    disposable.push(edgeGeo,edgeMat);
    const iceEdges=new THREE.LineSegments(edgeGeo,edgeMat);
    iceWrap.add(iceModel,iceEdges);
    iceWrap.position.set(0.46,0,-0.04);
    baseStage.add(iceWrap);

    // 冰山底部融水冷藍光暈環與未換單位「衝破天際」紅色超限警示環錐
    const puddleGeo=new THREE.CircleGeometry(0.82,36);puddleGeo.rotateX(-Math.PI/2);
    const puddleMat=new THREE.MeshBasicMaterial({color:0x6ad0ff,transparent:true,opacity:0.28,depthWrite:false});
    const puddle=track(puddleGeo,puddleMat);puddle.position.set(0.46,0.006,-0.04);
    baseStage.add(puddle);

    const alertGrp=new THREE.Group();
    const alertRingGeo=new THREE.TorusGeometry(0.62,0.026,10,36);alertRingGeo.rotateX(Math.PI/2);
    const alertMat=new THREE.MeshBasicMaterial({color:0xff756b,transparent:true,opacity:0.9});
    const alertRing=track(alertRingGeo,alertMat);
    const alertConeGeo=new THREE.ConeGeometry(0.16,0.42,16);alertConeGeo.translate(0,0.32,0);
    const alertCone=track(alertConeGeo,alertMat);
    alertGrp.add(alertRing,alertCone);
    baseStage.add(alertGrp);

    // ── 拆解專屬上四層（ez > 0 時平滑展開淡入，中心對齊 x=0，由 mount3DStage 自動做寬螢幕視窗偏移） ──
    const upperLayers=new THREE.Group();
    scene.add(upperLayers);

    // 第 1 層：ASIC 礦機陣列＋閃爍狀態燈
    const layer1=new THREE.Group();
    const rack=clonePart(srcParts.MiningRack);
    rack.scale.setScalar(0.95);
    layer1.add(rack);
    const ledGeo=new THREE.SphereGeometry(0.026,10,8);disposable.push(ledGeo);
    const leds=[];
    [-0.51,0,0.51].forEach((lx,i)=>{
      for(let r=0;r<2;r++){
        const lm=new THREE.MeshBasicMaterial({color:r?0x5ef2cd:0xffb17a});disposable.push(lm);
        const sp=new THREE.Mesh(ledGeo,lm);
        sp.position.set(lx+0.13,-0.06+r*0.12,0.24);
        layer1.add(sp);leds.push({mesh:sp,mat:lm,phase:i*1.6+r*2.1});
      }
    });
    upperLayers.add(layer1);

    // 第 2 層：kcal ↔ J 單位轉換閥門＋導通／斷路發光核
    const layer2=new THREE.Group();
    const gate=clonePart(srcParts.UnitGate);
    gate.scale.setScalar(1.08);
    const gateArm=gate.getObjectByName('GateArm');
    const gateGlowMat=new THREE.MeshBasicMaterial({color:0x5ef2cd,transparent:true,opacity:0.78});
    const gateGlow=track(new THREE.SphereGeometry(0.088,14,12),gateGlowMat);
    gateGlow.position.set(0.41,0.08,0);
    layer2.add(gate,gateGlow);
    upperLayers.add(layer2);

    // 第 3 層：0 °C 六角冰晶簇 → 融水盤
    const layer3=new THREE.Group();
    const trayMat=new THREE.MeshStandardMaterial({color:0x142c40,roughness:0.35,metalness:0.55});
    const tray=track(new THREE.CylinderGeometry(0.88,0.92,0.08,36),trayMat);tray.position.y=-0.06;
    const crystalGrp=new THREE.Group();crystalGrp.position.set(-0.42,0.12,0);
    const crysMat=new THREE.MeshStandardMaterial({color:0xd6f4ff,emissive:0x3a8fb8,emissiveIntensity:0.35,roughness:0.15,metalness:0.1});
    disposable.push(crysMat);
    const barCrystalGeo=new THREE.CylinderGeometry(0.022,0.022,0.42,6);disposable.push(barCrystalGeo);
    for(let k=0;k<3;k++){
      const b=new THREE.Mesh(barCrystalGeo,crysMat);
      b.rotation.z=k*Math.PI/3;b.rotation.x=0.28;
      crystalGrp.add(b);
    }
    const arrowShaft=track(new THREE.CylinderGeometry(0.022,0.022,0.34,10),new THREE.MeshBasicMaterial({color:0xffb17a}));
    arrowShaft.rotation.z=-Math.PI/2;arrowShaft.position.set(-0.02,0.10,0);
    const arrowHead=track(new THREE.ConeGeometry(0.06,0.14,12),arrowShaft.material);
    arrowHead.rotation.z=-Math.PI/2;arrowHead.position.set(0.18,0.10,0);
    const waterPool=track(new THREE.CylinderGeometry(0.30,0.32,0.05,28),new THREE.MeshStandardMaterial({color:0x4db8f0,roughness:0.10,metalness:0.15,transparent:true,opacity:0.85}));
    waterPool.position.set(0.46,0.01,0);
    layer3.add(tray,crystalGrp,arrowShaft,arrowHead,waterPool);
    upperLayers.add(layer3);

    // 第 4 層：√10 ≈ 3.16 立體對數判準尺與滑動光球指針
    const layer4=new THREE.Group();
    const railW=1.96;
    const railBase=track(new THREE.BoxGeometry(railW+0.24,0.07,0.34),new THREE.MeshStandardMaterial({color:0x132433,roughness:0.38,metalness:0.62}));
    const leftZone=track(new THREE.BoxGeometry(railW*0.5,0.022,0.18),new THREE.MeshBasicMaterial({color:0x5ef2cd,transparent:true,opacity:0.42}));
    leftZone.position.set(-railW*0.25,0.046,0);
    const rightZone=track(new THREE.BoxGeometry(railW*0.5,0.022,0.18),new THREE.MeshBasicMaterial({color:0xff8a80,transparent:true,opacity:0.42}));
    rightZone.position.set(railW*0.25,0.046,0);
    const fulcrum=track(new THREE.ConeGeometry(0.075,0.18,4),new THREE.MeshStandardMaterial({color:0xffd97d,roughness:0.25,metalness:0.80}));
    fulcrum.rotation.y=Math.PI/4;fulcrum.position.set(0,0.11,0);
    const pointerMat=new THREE.MeshBasicMaterial({color:0x5ef2cd});
    const pointerBall=track(new THREE.SphereGeometry(0.095,16,12),pointerMat);
    pointerBall.position.set(0,0.12,0);
    layer4.add(railBase,leftZone,rightZone,fulcrum,pointerBall);
    upperLayers.add(layer4);

    // 貫穿 5 層的能量軸導線
    const spineMat=new THREE.MeshBasicMaterial({color:0x7ef3df,transparent:true,opacity:0});
    const spine=track(new THREE.CylinderGeometry(0.014,0.014,3.95,8),spineMat);
    spine.position.set(0,1.72,0);
    upperLayers.add(spine);

    let lastEz=-1,lastTrapCam=null;

    function calcMetrics(){
      const mass=s.unitJ?P.melt(s.energy).mass:s.energy/80;
      const side=Math.cbrt(mass/ICE);
      const ratio=side/508;
      const exp0=Math.floor(Math.log10(mass)),mant=mass/10**exp0,roundUp=mant>=Math.sqrt(10),mag=P.magnitude(mass);
      const visScaleAssembled=s.unitJ?Math.max(0.55,Math.min(2.55,ratio)):Math.min(2.78,2.28+Math.log10(Math.max(1,ratio))*0.38);
      return {mass,side,ratio,mant,roundUp,mag,visScaleAssembled};
    }

    function updateScene(u){
      const ez=clamp(u&&typeof u.ez==='number'?u.ez:(s.explodeK||0),0,1);
      const m=calcMetrics();

      // 1. 底部第 5 層（組裝主舞台 ↔ 拆解第 5 層縮尺底座）
      const baseScale=1-0.44*ez;
      baseStage.scale.setScalar(baseScale);
      baseStage.position.set(0,-0.38*ez,0);
      seaPlat.scale.setScalar(1.12*(1-ez)+1.0*ez);

      const iceS=ez<0.999
        ?m.visScaleAssembled*(1-ez)+(s.unitJ?Math.max(0.48,Math.min(1.30,m.ratio*0.54)):1.34)*ez
        :(s.unitJ?Math.max(0.48,Math.min(1.30,m.ratio*0.54)):1.34);

      // 組裝態動態右移冰山中心，確保左前方臺北 101 永遠完整獨立露出一整棟，零遮擋並列對照
      const t101X=-1.36*(1-ez)+(-1.18)*ez,t101Z=0.54*(1-ez)+0.22*ez;
      t101Wrap.position.set(t101X,0,t101Z);
      const iceXAssembled=Math.max(0.48,-0.52+iceS*0.54);
      const iceX=iceXAssembled*(1-ez)+0.46*ez,iceZ=-0.10*(1-ez)+(-0.04)*ez;
      iceWrap.position.set(iceX,0,iceZ);
      iceWrap.scale.setScalar(iceS);
      puddle.position.set(iceX,0.006,iceZ);
      puddle.scale.setScalar(Math.max(0.6,iceS*0.76));

      const isOver=!s.unitJ&&m.side>8848;
      alertGrp.visible=isOver;
      if(isOver){
        alertGrp.position.set(iceX,iceS+0.08,iceZ);
        alertGrp.scale.setScalar(Math.max(0.42,iceS*(ez>0.5?0.32:0.40)));
      }

      // 2. 上四層爆炸展開位置與狀態更新
      upperLayers.visible=ez>0.01;
      if(ez>0.01){
        const us=0.35+0.65*ez;
        layer1.position.set(0,1.1+2.60*ez,0);layer1.scale.setScalar(us);
        layer2.position.set(0,0.9+1.90*ez,0);layer2.scale.setScalar(us);
        layer3.position.set(0,0.7+1.20*ez,0);layer3.scale.setScalar(us);
        layer4.position.set(0,0.4+0.62*ez,0);layer4.scale.setScalar(us);

        if(gateArm)gateArm.rotation.z=s.unitJ?0:0.58;
        gateGlowMat.color.setHex(s.unitJ?0x5ef2cd:0xff756b);
        gateGlowMat.opacity=0.82*ez;

        const xPtr=(Math.log10(clamp(m.mant,1,10))-0.5)*railW;
        pointerBall.position.x=xPtr;
        pointerMat.color.setHex(m.roundUp?0xff756b:0x5ef2cd);

        spineMat.color.setHex(s.unitJ?0x7ef3df:0xff8a80);
        spineMat.opacity=0.32*ez;
      }

      // 3. 隨拆解進度或超限冰山平順微調相機目標高度（保留使用者自由旋轉視角方向）
      if(orbit&&camera&&(Math.abs(ez-lastEz)>0.002||lastTrapCam!==isOver)){
        lastEz=ez;lastTrapCam=isOver;
        const tgtY=1.12*(1-ez)+1.72*ez+(isOver&&ez<0.2?0.28:0);
        const tgtX=0.18*(1-ez);
        const dir=camera.position.clone().sub(orbit.target);
        const curDist=dir.length()||8.1;
        const wantDist=(7.95+(isOver&&ez<0.3?1.20:0))*(1-ez)+9.15*ez;
        if(Math.abs(curDist-wantDist)>0.02){
          dir.normalize().multiplyScalar(curDist+(wantDist-curDist)*0.32);
        }
        orbit.target.set(tgtX,tgtY,0);
        camera.position.copy(orbit.target).add(dir);
        orbit.update();
      }
    }

    function buildCallouts(u){
      const ez=clamp(u&&typeof u.ez==='number'?u.ez:(s.explodeK||0),0,1);
      const m=calcMetrics();
      const sideTxt=m.side>=1000?(m.side/1000).toFixed(1)+' km':Math.round(m.side)+' m';
      const [qM,qE]=K.sciParts(s.energy,1);
      const [mM,mE]=K.sciParts(m.mass,1);
      const [kM,kE]=K.sciParts(s.kwh8*1e8,1);
      const isEn=!!(window.LabSettings&&LabSettings.lang==='en');

      // 未拆解態：上方卡片標示高聳大冰山、下方卡片標示左前方臺北 101 地標（上下對齊零交叉，含小 4 中英對稱提示）
      if(ez<0.12){
        const iceS=m.visScaleAssembled;
        const iceX=Math.max(0.48,-0.52+iceS*0.54);
        return [
          {
            pos:[iceX+iceS*0.45,Math.min(iceS,2.72)*0.78,-0.10],
            color:s.unitJ?'#6fe0a8':'#ff8a80',
            highlight:!s.unitJ,
            title:trFn('正方體冰山 ≈ '+sideTxt,'Iceberg cube ≈ '+sideTxt),
            formula:s.unitJ
              ?'L=3.2\\times10^{5}\\ \\mathrm{J/kg}\\Rightarrow 10^{'+m.mag+'}\\ \\mathrm{kg}'
              :'m=Q\\div80\\Rightarrow 10^{'+m.mag+'}\\ \\mathrm{kg}',
            sub:s.unitJ
              ?trFn('約 '+m.ratio.toFixed(1)+' 棟 101 高','≈ '+m.ratio.toFixed(1)+'× Taipei 101')
              :trFn('L = 80（kcal/kg，未換 J）・比聖母峰高！','L = 80 (kcal/kg, not in J) · > Everest!')
          },
          {
            pos:[-1.30,0.68,0.54],
            color:'#7ef3df',
            title:trFn('臺北 101（508 m）','Taipei 101 (508 m)'),
            sub:trFn('高度比例基準 1×','1× height benchmark')
          }
        ];
      }

      // 拆解態：五層熱功轉換與數量級判準銳利浮標（含小 3、小 5 與英文 1.2×10^11 kWh 科學記號）
      const tag=s.unitJ&&m.mag===12?trFn('（正解 B）',' (choice B)'):!s.unitJ&&m.mag===16?trFn('（錯選 C）',' (trap C)'):'';
      const xPtr=(Math.log10(clamp(m.mant,1,10))-0.5)*railW;
      return [
        {
          onlyExploded:true,
          pos:[0.74,3.70,0],
          color:'#f59e56',
          title:trFn('礦機耗電轉熱 Q','Mining heat input Q'),
          formula:isEn
            ?'Q='+qM+'\\times10^{'+qE+'}\\ \\mathrm{J}\\;('+kM+'\\times10^{'+kE+'}\\ \\mathrm{kWh})'
            :'Q='+qM+'\\times10^{'+qE+'}\\ \\mathrm{J}',
          sub:isEn?'':trFn('約 '+s.kwh8+' 億度','≈ '+s.kwh8+'×10^{8} kWh')
        },
        {
          onlyExploded:true,
          pos:[0.58,2.80,0],
          color:s.unitJ?'#7ef3df':'#ff8a80',
          highlight:true,
          title:s.unitJ?trFn('單位換算：統一成焦耳','Unit gate: kcal → J'):trFn('陷阱：未換成焦耳！','Trap: kcal not converted!'),
          formula:s.unitJ?'L=80\\times4\\ \\mathrm{kJ/kg}=3.2\\times10^{5}\\ \\mathrm{J/kg}':undefined,
          sub:s.unitJ?'':trFn('誤拿 80 直接除（差 4000 倍）','Divided by 80 (off by 4000×)')
        },
        {
          onlyExploded:true,
          pos:[0.62,1.90,0],
          color:'#ffd97d',
          title:trFn('0 °C 潛熱融冰','0 °C latent heat melt'),
          formula:'m=\\dfrac{Q}{L}\\approx'+mM+'\\times10^{'+mE+'}\\ \\mathrm{kg}'
        },
        {
          onlyExploded:true,
          pos:[Math.max(0.32,xPtr),1.08,0],
          color:s.unitJ?'#6fe0a8':'#ff8a80',
          highlight:!s.unitJ,
          title:trFn('√10 判準（≈ 3.16）','√10 threshold (≈ 3.16)'),
          formula:m.mant.toFixed(2)+(m.roundUp?'\\ge':'<')+'\\sqrt{10}\\Rightarrow 10^{'+m.mag+'}\\ \\mathrm{kg}',
          sub:(m.roundUp?trFn('進位','Round up'):trFn('不進位','Stay'))+tag
        },
        {
          onlyExploded:true,
          pos:[0.52,-0.16,0],
          color:s.unitJ?'#9cb6c2':'#ff8a80',
          title:trFn('正方體冰山邊長 ≈ ','Ice cube side ≈ ')+sideTxt,
          sub:!s.unitJ&&m.side>8848?trFn('超越聖母峰（8.8 km）！','Taller than Mt. Everest (8.8 km)!'):trFn('約 '+m.ratio.toFixed(1)+' 棟臺北 101 高','≈ '+m.ratio.toFixed(1)+' × Taipei 101')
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

  ExamScene.add(20,{
    state:()=>({row:'',id:'',part:0,t:0,hands:false,unitJ:false,energy:ENERGY,kwh8:1200,exploded:false,explodeK:0,animT:0,narrow2d:false}),
    paint,
    preview(g){
      K.stars(g);
      g.beginPath();g.moveTo(26,190);g.lineTo(70,118);g.lineTo(98,140);g.lineTo(126,94);g.lineTo(174,190);g.closePath();
      const ig=g.createLinearGradient(30,94,140,190);ig.addColorStop(0,'#f0fbff');ig.addColorStop(1,'#bce6fa');g.fillStyle=ig;g.fill();
      g.beginPath();g.moveTo(98,140);g.lineTo(126,94);g.lineTo(174,190);g.lineTo(118,190);g.closePath();g.fillStyle='#7abde0';g.fill();
      g.beginPath();g.moveTo(70,118);g.lineTo(98,140);g.lineTo(82,190);g.lineTo(54,190);g.closePath();g.fillStyle='#9ed3ee';g.fill();
      const sg=g.createLinearGradient(0,190,0,250);sg.addColorStop(0,'#256d96');sg.addColorStop(1,'#0c2a3f');
      g.fillStyle=sg;g.fillRect(0,190,200,60);line(g,0,190,200,190,'#8ad8f8',1.5);
      label(g,T('比特幣一年的電能','One year of Bitcoin'),204,50,C.gold,23);
      sci(g,T('1.2×10^{11} 度','1.2×10^{11} kWh'),204,94,C.white,29);sci(g,'≈ 4.3×10^{17} J',204,134,C.white,29);
      label(g,T('冰的融化熱','Heat of fusion'),204,182,C.faint,20);sci(g,'80 kcal/kg，1 kcal ≈ 4 kJ',204,216,C.teal,19);
    },
    lesson(s,p,part,t){s.row=p.row;s.id=p.id;s.part=part;s.t=t;},
    interactive({s,canvas,controls,range,btn,complete,render,root}){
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
        ?{off:['拆解 3D 能量轉換鏈','Explode 3D energy chain','拆解 3D 能量转换链'],on:['組回 3D 冰山尺度','Reassemble 3D iceberg','组回 3D 冰山尺度']}
        :{off:['拆解能量與單位轉換鏈','Explode energy chain','拆解能量与单位转换链'],on:['組回冰山尺度圖','Reassemble iceberg view','组回冰山尺度图']};
      const styleBtn=b=>{b.style.minHeight='44px';b.style.minWidth='44px';b.style.padding='6px 14px';};

      const exploder=window.ExamExplodeKit&&typeof ExamExplodeKit.bindExploder==='function'
        ?ExamExplodeKit.bindExploder({
            s:s,
            btn:btn,
            T:tr2,
            root:root,
            id:'q20-explode',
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
      if(expBtn){expBtn.id='q20-explode';styleBtn(expBtn);expBtn.style.fontWeight='700';}

      const wrong=btn(tr2('L 用 80（不換單位）','L = 80 (no conversion)'),()=>{s.unitJ=false;sync();renderAll();});
      const right=btn(tr2('L 換成 J/kg','Convert L to J/kg'),()=>{s.unitJ=true;sync();complete();renderAll();});
      styleBtn(wrong);styleBtn(right);
      function sync(){wrong.setAttribute('aria-pressed',String(!s.unitJ));right.setAttribute('aria-pressed',String(s.unitJ));}
      sync();

      const yr=range(tr2('一年耗電（億度）','Yearly use (100M kWh)'),200,2000,1200,v=>{
        s.kwh8=v;
        s.energy=v===1200?ENERGY:v*1e8*3.6e6;
        if(stage3d&&stage3d.isWebGL())stage3d.requestRender();
      });

      const syncFallback2D=()=>{
        expLabels.off=['拆解能量與單位轉換鏈','Explode energy chain','拆解能量与单位转换链'];
        expLabels.on=['組回冰山尺度圖','Reassemble iceberg view','组回冰山尺度图'];
        if(expBtn)expBtn.textContent=s.exploded?tr2(expLabels.on[0],expLabels.on[1]):tr2(expLabels.off[0],expLabels.off[1]);
        syncNarrow();
        render();
      };

      const syncLang=()=>{
        const is3dOn=!!(stage3d&&stage3d.isWebGL());
        const curL=is3dOn
          ?{off:['拆解 3D 能量轉換鏈','Explode 3D energy chain'],on:['組回 3D 冰山尺度','Reassemble 3D iceberg']}
          :{off:['拆解能量與單位轉換鏈','Explode energy chain'],on:['組回冰山尺度圖','Reassemble iceberg view']};
        if(expBtn)expBtn.textContent=s.exploded?tr2(curL.on[0],curL.on[1]):tr2(curL.off[0],curL.off[1]);
        wrong.textContent=tr2('L 用 80（不換單位）','L = 80 (no conversion)');
        right.textContent=tr2('L 換成 J/kg','Convert L to J/kg');
        const sp=yr.input.parentElement&&yr.input.parentElement.querySelector('span');
        if(sp){const lb=tr2('一年耗電（億度）','Yearly use (100M kWh)');sp.textContent=lb;yr.input.setAttribute('aria-label',lb);}
        if(canvas)canvas.setAttribute('aria-label',tr2('冰山有多大','How big is the iceberg'));
        renderAll();
      };

      if(hasMount3D){
        stage3d=ExamExplodeKit.mount3DStage({
          root:root,
          canvas2D:canvas,
          controls:controls,
          state:s,
          T:tr2,
          id:'q20-3d',
          glbUrl:'assets/models/exam/114-q20.glb',
          camera:{pos:[3.9,2.7,6.8],target:[0.15,1.35,0],fov:36},
          explodeBtn:expBtn,
          explodeLabels:expLabels,
          onFallbackRender:syncFallback2D,
          buildScene:ctx=>buildQ20Scene3D(ctx,s,tr2)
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
      const m=s.unitJ?P.melt(s.energy).mass:s.energy/80,mag=P.magnitude(m);
      const exp0=Math.floor(Math.log10(m)),mant=(m/10**exp0).toFixed(2),up=m/10**exp0>=Math.sqrt(10);
      const side=Math.cbrt(m/ICE),sideStr=side>=1000?(side/1000).toFixed(1)+' km':Math.round(side)+' m';
      const base='m = Q ÷ L = '+sciHTML(m)+' kg　'+L('數量級','Order of magnitude')+' 10<sup>'+mag+'</sup>'+(s.unitJ?'':'　<b>'+L('（L 沒換成 J/kg）','(L not in J/kg)')+'</b>');
      let exp='';
      if(s.exploded){
        if(s.unitJ){
          const bTag=mag===12?L('（正解 B）',' (choice B)'):'';
          exp='<br>'+L(
            '分層拆解：先將融化熱換算為 L = 80 × 4 kJ/kg = 3.2×10<sup>5</sup> J/kg，與電能 Q（約 '+kwhHTML(s.kwh8)+'）同為焦耳後相除得 m ≈ '+sciHTML(m)+' kg；前數 '+mant+(up?' ≥ ':' &lt; ')+'√10（≈ 3.16）'+(up?'進位':'不進位')+'，數量級為 10<sup>'+mag+'</sup> kg'+bTag+'，相當於邊長約 '+sideStr+' 的正方體冰山。',
            'Exploded chain: convert L = 80 × 4 kJ/kg = 3.2×10<sup>5</sup> J/kg so both Q (≈ '+kwhHTML(s.kwh8)+') and L are in joules, giving m ≈ '+sciHTML(m)+' kg; since '+mant+(up?' ≥ ':' &lt; ')+'√10 (≈ 3.16), it '+(up?'rounds up to':'stays at')+' 10<sup>'+mag+'</sup> kg'+bTag+', an ice cube about '+sideStr+' on a side.'
          );
        }else{
          const cTag=mag===16?L('（錯選 C）',' (trap C)'):'';
          const tall=side>8848?L('（比聖母峰還高）',' (taller than Mt. Everest)'):'';
          exp='<br>'+L(
            '分層拆解：若未將 80 kcal/kg 換成 J/kg 就直接拿焦耳除以 80，分母少算 4000 倍，質量暴增為 m ≈ '+sciHTML(m)+' kg；前數 '+mant+(up?' ≥ ':' &lt; ')+'√10（≈ 3.16）'+(up?'進位成':'得')+' 10<sup>'+mag+'</sup> kg'+cTag+'，冰山邊長暴衝至 '+sideStr+tall+'！',
            'Exploded chain: dividing joules directly by 80 without converting kcal/kg to J/kg underestimates L by 4000×, inflating m to ≈ '+sciHTML(m)+' kg; since '+mant+(up?' ≥ ':' &lt; ')+'√10 (≈ 3.16), it '+(up?'rounds up to':'gives')+' 10<sup>'+mag+'</sup> kg'+cTag+'—an ice cube '+sideStr+' on a side'+tall+'!'
          );
        }
      }
      output.innerHTML=base+exp;
    }
  });
})();
/* tracks:start（build_tracks.py 產生，勿手改） */
ExamTracks.Q20=[
 {
  "id": "Q20_09",
  "row": "wrong",
  "duration": 5.27,
  "disp": "選 C 的人，多半是把 80 大卡直接拿來除，忘了大卡要換成焦耳。",
  "en": "Most who chose C divided by 80 kcal directly, forgetting to convert kcal to joules."
 },
 {
  "id": "Q20_10",
  "row": "wrong",
  "duration": 8.5,
  "disp": "\\(4.3\\times10^{17}\\)÷80，大約 \\(5\\times10^{15}\\)，最接近 \\(10^{16}\\)，就掉進去了。",
  "en": "\\(4.3\\times10^{17}\\)÷80 is about \\(5\\times10^{15}\\), closest to \\(10^{16}\\), and in they fall."
 },
 {
  "id": "Q20_11",
  "row": "solve",
  "duration": 5.21,
  "disp": "因為融化熱的意思是：每公斤的冰，融化要吸多少熱。",
  "en": "Heat of fusion means how much heat each kilogram of ice absorbs to melt."
 },
 {
  "id": "Q20_12",
  "row": "solve",
  "duration": 8.18,
  "disp": "所以先把它換成焦耳：80×4 千，等於 32 萬，也就是每公斤 \\(3.2\\times10^{5}\\) 焦耳。",
  "en": "So convert it to joules first: 80 × 4,000 = 320,000, or \\(3.2\\times10^{5}\\) joules per kilogram."
 },
 {
  "id": "Q20_13",
  "row": "solve",
  "duration": 12.34,
  "disp": "能融化的質量，就是總能量除以每公斤要的熱：\\(4.3\\times10^{17}\\)，除以 \\(3.2\\times10^{5}\\)，大約 \\(1.3\\times10^{12}\\) 公斤，答案 B。",
  "en": "The mass melted is total energy divided by heat per kilogram: \\(4.3\\times10^{17}\\) ÷ \\(3.2\\times10^{5}\\), about \\(1.3\\times10^{12}\\) kg. The answer is B."
 },
 {
  "id": "Q20_14",
  "row": "feel",
  "duration": 9.6,
  "disp": "\\(10^{12}\\) 公斤的冰，大約 1.5 立方公里；堆成一個正方體，邊長大約 1.1 公里，比 2 棟臺北 101 疊起來還高。",
  "en": "\\(10^{12}\\) kg of ice is about 1.5 cubic kilometers; as a cube, each side is about 1.1 km, taller than 2 Taipei 101s stacked up."
 },
 {
  "id": "Q20_15",
  "row": "feel",
  "duration": 2.77,
  "disp": "比特幣這個礦，挖得真的很熱門。",
  "en": "Bitcoin mining really is a hot topic."
 },
 {
  "id": "Q20_16",
  "row": "feel",
  "duration": 2.46,
  "disp": "……不好笑，很不好笑。",
  "en": "...Not funny. Not funny at all."
 },
 {
  "id": "Q20_19",
  "row": "trick",
  "duration": 3.27,
  "disp": "秒殺：數量級的題目，先看 10 的次方。",
  "en": "The shortcut: for order-of-magnitude questions, look at the powers of 10 first."
 },
 {
  "id": "Q20_20",
  "row": "trick",
  "duration": 3.44,
  "disp": "17 次方減 5 次方，剩 12 次方。",
  "en": "17 minus 5 leaves the 12th power."
 },
 {
  "id": "Q20_21",
  "row": "trick",
  "duration": 1.08,
  "disp": "前面的數字呢？",
  "en": "And the leading numbers?"
 },
 {
  "id": "Q20_22",
  "row": "trick",
  "duration": 8.67,
  "disp": "我上課講過，四捨五入要在次方那邊做；換成前面的數字，就是看它有沒有超過根號 10，大約 3.16。",
  "en": "As I said in class, rounding happens on the exponent; for the leading number, check whether it's above √10, about 3.16."
 },
 {
  "id": "Q20_23",
  "row": "trick",
  "duration": 6.24,
  "disp": "4.3÷3.2 大約 1.3，沒有超過，所以是 \\(10^{12}\\)。",
  "en": "4.3÷3.2 is about 1.3, not above it, so it's \\(10^{12}\\)."
 },
 {
  "id": "Q20_24",
  "row": "weight",
  "duration": 5.4,
  "disp": "說到數量級，我上課問過學生：各位體重的數量級是多少公斤？",
  "en": "Speaking of orders of magnitude, I once asked my class: what's the order of magnitude of your weight in kilograms?"
 },
 {
  "id": "Q20_25",
  "row": "weight",
  "duration": 2.62,
  "disp": "不要懷疑，大家都是 \\(10^{2}\\)。",
  "en": "No doubt about it: everyone's is \\(10^{2}\\)."
 },
 {
  "id": "Q20_26",
  "row": "weight",
  "duration": 3.1,
  "disp": "有沒有人比 31.6 公斤還輕的？",
  "en": "Anyone here lighter than 31.6 kg?"
 }
];
/* tracks:end */
