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
  function handsExploded(g,s,ez){
    const {mass}=s.unitJ?P.melt(s.energy):{mass:s.energy/80},side=Math.cbrt(mass/ICE);
    const exp0=Math.floor(Math.log10(mass)),mant=mass/10**exp0,roundUp=mant>=Math.sqrt(10),mag=P.magnitude(mass);
    const lerp=(a,b)=>a+(b-a)*ez,cx=102,bx=208,bw=244,bh=37;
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

    // 第 1 層：全球礦機機櫃陣列（電能輸入 Q）
    g.save();
    for(let i=-1;i<=1;i++){
      const rx=cx+i*46-18,ry=y1-13;
      // 立體機櫃斜頂受光面
      g.beginPath();g.moveTo(rx,ry);g.lineTo(rx+6,ry-4);g.lineTo(rx+42,ry-4);g.lineTo(rx+36,ry);g.closePath();
      g.fillStyle='#3d566b';g.fill();
      box(g,rx,ry,36,24,3,'#162432','#6e8fa8',1.1);
      for(let r=0;r<3;r++){
        const sy=ry+4+r*6.5;
        line(g,rx+4,sy+2,rx+24,sy+2,'#345068',1.6);
        const blink=Math.sin((s.animT||0)*4+i*1.7+r)>.1;
        K.dot(g,rx+30,sy+2,1.8,blink?'#5ef2cd':'#ffb17a');
      }
      // 機櫃散熱熱流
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
      line(g,cx-14,y2+2,cx+8,y2-9,C.red,2.2); // 斷開閘刀
      line(g,cx+16,y2+2,cx+40,y2+2,'#6b4c52',1.8,[3,2]);
      label(g,'÷ 80 ?!',cx+2,y2+10,C.red,11,'center');
      mark(g,cx+45,y2,false,6.5);
    }
    g.restore();

    // 第 3 層：0 °C 冰晶潛熱融化層（m = Q ÷ L）
    g.save();
    box(g,cx-76,y3-13,152,26,6,'#0a1d2ce6','#5b8fb0',1.1);
    // 左側六角冰晶雪花
    const ix=cx-48,iy=y3;
    g.strokeStyle='#bceaff';g.lineWidth=1.4;
    for(let a=0;a<3;a++){
      const th=a*Math.PI/3,dx=Math.cos(th)*9,dy=Math.sin(th)*9;
      line(g,ix-dx,iy-dy,ix+dx,iy+dy,'#bceaff',1.4);
    }
    cube(g,cx-26,y3+8,14,'#bfe9ff','#ecf9ff','#7ec0df','#ffffffaa');
    arrow(g,cx-4,y3,cx+18,y3,'#ffb17a',1.9,6.5);
    // 右側 0 °C 融水盤與水滴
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

    // 右側 5 張高對比磨砂引線標示卡（隨拆解進度淡入，保證英文不超 460px 右緣）
    g.save();g.globalAlpha=ez;
    const sideTxt=side>=1000?(side/1000).toFixed(1)+' km':Math.round(side)+' m';
    const cards=[
      {y:y1,x0:cx+64,col:'#f59e56',bg:'#091824ee',draw:(x,y)=>{
        label(g,L('1. 礦機耗電轉熱 Q','1. Mining heat input Q'),x,y-4,'#ffb17a',12);
        sci(g,'Q = '+sciText(s.energy)+' J ('+s.kwh8+L(' 億度)','×10^{8} kWh)'),x,y+12,C.white,11.2);
      }},
      {y:y2,x0:cx+78,col:s.unitJ?C.teal:C.red,bg:s.unitJ?'#0a262bf2':'#281117f2',emph:true,draw:(x,y)=>{
        if(s.unitJ){
          label(g,L('2. 單位換算：統一成焦耳','2. Unit gate: kcal → J'),x,y-4,C.teal,12);
          sci(g,'L = 80×4 kJ = 3.2×10^{5} J/kg',x,y+12,C.white,11.3);
        }else{
          label(g,L('2. 陷阱：未換成焦耳！','2. Trap: kcal not converted!'),x,y-4,C.red,12);
          label(g,L('誤拿 80 直接除（差 4000 倍）','Divided by 80 (off by 4000×)'),x,y+12,'#ffc2bc',11.2);
        }
      }},
      {y:y3,x0:cx+78,col:C.gold,bg:'#091824ee',draw:(x,y)=>{
        label(g,L('3. 0 °C 潛熱融冰 m = Q ÷ L','3. 0 °C ice melt: m = Q ÷ L'),x,y-4,C.gold,12);
        sci(g,'m ≈ '+sciText(mass)+' kg',x,y+12,C.white,11.5);
      }},
      {y:y4,x0:cx+80,col:s.unitJ?C.green:C.red,bg:'#091824ee',draw:(x,y)=>{
        label(g,L('4. √10 判準：','4. √10 check: ')+mant.toFixed(2)+(roundUp?' ≥ 3.16':' < 3.16'),x,y-4,roundUp?C.red:C.teal,11.8);
        const tag=s.unitJ&&mag===12?L('（正解 B）',' (choice B)'):!s.unitJ&&mag===16?L('（錯選 C）',' (trap C)'):'';
        sci(g,(roundUp?L('進位 → 10^{','Round up → 10^{'):L('不進位 → 10^{','Stay → 10^{'))+mag+'} kg'+tag,x,y+12,s.unitJ?C.green:C.red,11.4);
      }},
      {y:y5,x0:cx+80,col:s.unitJ?C.faint:C.red,bg:'#091824ee',draw:(x,y)=>{
        label(g,L('5. 正方體冰山邊長 ≈ ','5. Ice cube side ≈ ')+sideTxt,x,y-4,C.white,11.8);
        label(g,!s.unitJ&&side>8848?L('超越聖母峰（8.8 km）！','Taller than Mt. Everest!'):L('約 '+(side/508).toFixed(1)+' 棟臺北 101 高','≈ '+(side/508).toFixed(1)+' × Taipei 101'),x,y+12,!s.unitJ&&side>8848?C.red:C.teal,11.3);
      }}
    ];
    cards.forEach(c=>{
      line(g,c.x0,c.y,bx-3,c.y,c.col,1.2,[3,2]);
      box(g,bx,c.y-bh/2,bw,bh,6,c.bg,c.col,c.emph?1.6:1.1);
      c.draw(bx+8,c.y);
    });
    g.restore();
  }
  // 能動手的圖：L 用錯單位時，冰山有多大
  function hands(g,s){
    const ez=s.explodeK||0;
    if(ez>.001)return handsExploded(g,s,ez);
    const {mass}=s.unitJ?P.melt(s.energy):{mass:s.energy/80},mag=P.magnitude(mass),side=Math.cbrt(mass/ICE),ground=224,px=164/1136,a=side*px;
    // 海平面光澤與深海層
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
    box(g,304,14,148,222,8,'#081724dd','#355466',1.2);
    sci(g,'Q = '+sciText(s.energy)+' J',314,39,C.white,14.2);
    sci(g,s.unitJ?'L = 3.2×10^{5} J/kg':L('L = 80（未換 J）','L = 80 (kcal/kg)'),314,65,s.unitJ?C.teal:C.red,14.2);
    line(g,314,79,442,79,'#264152',1);
    sci(g,'m = '+sciText(mass)+' kg',314,103,C.gold,15);
    sci(g,L('數量級 10^{'+mag+'} kg','Order: 10^{'+mag+'} kg'),314,129,s.unitJ?C.green:C.red,14);
    label(g,L('正方體冰山邊長','Ice cube side'),314,158,C.faint,12.5);
    label(g,side>=1000?(side/1000).toFixed(1)+' km':Math.round(side)+' m',314,184,C.white,20);
    if(!s.unitJ&&side>8848)label(g,L('比聖母峰還高！','Taller than Everest!'),314,214,C.red,13);
    else label(g,L('約 '+(side/508).toFixed(1)+' 棟 101 高','≈ '+(side/508).toFixed(1)+' × Taipei 101'),314,214,C.teal,13);
  }
  ExamScene.add(20,{
    state:()=>({row:'',id:'',part:0,t:0,hands:false,unitJ:false,energy:ENERGY,kwh8:1200,exploded:false,explodeK:0,animT:0}),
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
    interactive({s,canvas,range,btn,complete,render,root}){
      s.hands=true;let frame=0,prev,rawK=0;
      const details=root.closest('details');
      const reduced=()=>window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const easeK=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
      const expLabel=on=>on?L('組回冰山尺度圖','Reassemble iceberg view'):L('拆解能量與單位轉換鏈','Explode energy chain');
      const styleBtn=b=>{b.style.minHeight='44px';b.style.minWidth='44px';b.style.padding='6px 14px';};
      function ensureLoop(){if(!frame)frame=requestAnimationFrame(tick);}
      const expBtn=btn(expLabel(false),b=>{
        s.exploded=!s.exploded;
        b.setAttribute('aria-pressed',String(s.exploded));
        b.textContent=expLabel(s.exploded);
        if(reduced()){rawK=s.exploded?1:0;s.explodeK=rawK;}else ensureLoop();
        render();
      });
      expBtn.id='q20-explode';
      expBtn.setAttribute('aria-pressed','false');
      styleBtn(expBtn);expBtn.style.fontWeight='700';
      const wrong=btn(L('L 用 80（不換單位）','L = 80 (no conversion)'),()=>{s.unitJ=false;sync();render();});
      const right=btn(L('L 換成 J/kg','Convert L to J/kg'),()=>{s.unitJ=true;sync();complete();render();});
      styleBtn(wrong);styleBtn(right);
      function sync(){wrong.setAttribute('aria-pressed',String(!s.unitJ));right.setAttribute('aria-pressed',String(s.unitJ));}
      sync();
      const yr=range(L('一年耗電（億度）','Yearly use (100M kWh)'),200,2000,1200,v=>{
        s.kwh8=v;
        s.energy=v===1200?ENERGY:v*1e8*3.6e6;
      });
      const syncLang=()=>{
        const zh=zhStr=>window.LabSettings&&LabSettings.lang==='zh-Hans'&&LabSettings.toHans?LabSettings.toHans(zhStr):zhStr;
        const tr2=(z,e)=>window.LabSettings&&LabSettings.lang==='en'?e:zh(z);
        expBtn.textContent=s.exploded?tr2('組回冰山尺度圖','Reassemble iceberg view'):tr2('拆解能量與單位轉換鏈','Explode energy chain');
        wrong.textContent=tr2('L 用 80（不換單位）','L = 80 (no conversion)');
        right.textContent=tr2('L 換成 J/kg','Convert L to J/kg');
        const sp=yr.input.parentElement&&yr.input.parentElement.querySelector('span');
        if(sp){const lb=tr2('一年耗電（億度）','Yearly use (100M kWh)');sp.textContent=lb;yr.input.setAttribute('aria-label',lb);}
        if(canvas)canvas.setAttribute('aria-label',tr2('冰山有多大','How big is the iceberg'));
        render();
      };
      addEventListener('lab:langchange',syncLang);
      addEventListener('lab:themechange',()=>render());
      function tick(now){
        frame=0;
        if(!details||!details.open||document.hidden){prev=undefined;return;}
        const dt=prev===undefined?0:Math.min(.1,(now-prev)/1000);prev=now;
        const tgt=s.exploded?1:0;
        if(reduced()){
          rawK=tgt;s.explodeK=tgt;render();return;
        }
        s.animT=(s.animT||0)+dt;
        if(Math.abs(rawK-tgt)>1e-4){rawK=Math.max(0,Math.min(1,rawK+(tgt>rawK?1:-1)*dt/.58));s.explodeK=easeK(rawK);}
        else{rawK=tgt;s.explodeK=tgt;}
        render();
        frame=requestAnimationFrame(tick);
      }
      if(details)details.addEventListener('toggle',()=>{if(details.open&&!document.hidden){prev=undefined;ensureLoop();}});
      document.addEventListener('visibilitychange',()=>{if(!document.hidden&&details&&details.open){prev=undefined;ensureLoop();}});
      addEventListener('pagehide',()=>{if(frame)cancelAnimationFrame(frame);frame=0;});
      if(details&&details.open&&!document.hidden)ensureLoop();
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
            '分層拆解：先將融化熱換算為 L = 80 × 4 kJ/kg = 3.2×10<sup>5</sup> J/kg，與電能 Q 同為焦耳後相除得 m ≈ '+sciHTML(m)+' kg；前數 '+mant+(up?' ≥ ':' &lt; ')+'√10（≈ 3.16）'+(up?'進位':'不進位')+'，數量級為 10<sup>'+mag+'</sup> kg'+bTag+'，相當於邊長約 '+sideStr+' 的正方體冰山。',
            'Exploded chain: convert L = 80 × 4 kJ/kg = 3.2×10<sup>5</sup> J/kg so both Q and L are in joules, giving m ≈ '+sciHTML(m)+' kg; since '+mant+(up?' ≥ ':' &lt; ')+'√10 (≈ 3.16), it '+(up?'rounds up to':'stays at')+' 10<sup>'+mag+'</sup> kg'+bTag+', an ice cube about '+sideStr+' on a side.'
          );
        }else{
          const cTag=mag===16?L('（誤選 C）',' (trap C)'):'';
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
