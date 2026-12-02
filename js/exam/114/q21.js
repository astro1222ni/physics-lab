/* 114 學測第 21 題：把水庫抬上玉山（單選 A，答對率 43%）。內容由 compose.py 和 tracks 合併。 */
(() => {
  const S=String.raw, K=ExamScene.kit, {T,sci,label,line,arrow,box,mark,cube,seg,sciText,sciHTML}=K, C=K.colors, P=ExamPhysics;
  const ENERGY=4.3e17, ONE=P.lift(ENERGY);
  Exam114.add(21,{
    lab:'energy-coaster',labName:['雲霄飛車與力學能守恆','Roller coaster and conservation of mechanical energy'],
    group:['第 20–21 題題組','Passage for questions 20–21'],open:true,
    passage:[[S`比特幣是一種虛擬貨幣，運作時需消耗大量的電能。全球每年因比特幣運作所消耗的電能估計約達 \(1.2\times10^{11}\) 度（約 \(4.3\times10^{17}\ \mathrm J\)）。依據以上資料，回答下列問題。`,S`Bitcoin is a virtual currency whose operation uses a great deal of electrical energy. Worldwide, Bitcoin is estimated to use about \(1.2\times10^{11}\) kWh (about \(4.3\times10^{17}\ \mathrm J\)) per year. Use this information to answer the questions.`]],
    ask:[S`烏山頭水庫有效蓄水量約為 \(8.0\times10^{7}\ \mathrm{m^3}\)，玉山高度約 \(4000\ \mathrm m\)。若將全球比特幣運作一年所消耗的電能完全轉換為力學能，且忽略水庫深度的影響，則約可將多少座烏山頭水庫的有效蓄水量從海平面抬升至玉山山頂？（水的密度為 \(1000\ \mathrm{kg/m^3}\)、重力加速度為 \(10\ \mathrm{m/s^2}\)）`,S`The effective storage of the Wushantou Reservoir is about \(8.0\times10^{7}\ \mathrm{m^3}\), and Yushan is about \(4000\ \mathrm m\) high. If one year of Bitcoin’s electrical energy were converted entirely into mechanical energy, ignoring the depth of the reservoir, about how many reservoirs’ worth of water could be lifted from sea level to the summit of Yushan? (Density of water \(1000\ \mathrm{kg/m^3}\), \(g=10\ \mathrm{m/s^2}\).)`],
    choices:['2','5','8','11','14'].map(e=>[S`\(10^{`+e+S`}\)`,S`\(10^{`+e+S`}\)`]),
    key:'A',rate:43,shares:[43,20,19,12,6],
    hint:['1 立方公尺的水有多少公斤？把水抬高 h，要給它多少能量？','How many kilograms is a cubic meter of water? How much energy does lifting it a height h take?'],
    hands:['抬幾座水庫剛好用完','How many reservoirs use it all'],mid:'check',
    caption:['把一整座水庫的水，抬上玉山','Lifting a whole reservoir up Yushan'],
    focus:/立方公尺|1000 公斤|1000 倍|重力位能|m g h|密度|130 座|1\/8|8 倍|1 公噸|cubic met\w*|1,000 kg|1,000 times|potential energy|mgh|density|130|1\/8|8 times|tonne/i,
    groups:{wrong:['立方公尺不是公斤','A cubic meter is not a kilogram'],solve:['位能的增加 mgh','The rise in potential energy, mgh'],check:['和上一題互相驗算','Cross-check with question 20'],joke:['山頂的登山客','Hikers at the summit'],trick:['1 立方公尺的水 = 1 公噸','A cubic meter of water = 1 tonne']},
    board:{wrong:S`1\ \mathrm{m^3}\ \to\ 1000\ \mathrm{kg}`,solve:S`\Delta U=mgh`,check:S`\dfrac{3.2\times10^{5}}{4\times10^{4}}=8`,joke:S`N\approx130`,trick:S`1\ \mathrm{m^3}=1000\ \mathrm{kg}=1\ \mathrm t`},
    specific:{Q21_13:S`m=\rho V=1000\times8\times10^{7}=8\times10^{10}\ \mathrm{kg}`,Q21_14:S`U_1=mgh=8\times10^{10}\times10\times4000=3.2\times10^{15}\ \mathrm J`,Q21_15:S`N=\dfrac{4.3\times10^{17}}{3.2\times10^{15}}\approx130\approx10^{2}\quad\boxed{A}`,Q21_18:S`1.3\times10^{12}\times8\approx1\times10^{13}\ \mathrm{kg},\quad \div8\times10^{10}\approx130`}
  });
  // 玉山立體稜線光影：x0 山腳左、x1 山腳右、海平面 base、山頂 top
  function mountain(g,x0,x1,base,top){
    const mid=(x0+x1)/2,ridge=[[mid,top],[mid-5,top+34],[mid+9,top+(base-top)*.48],[mid-8,base]];
    const lpts=[[x0,base],[x0+(mid-x0)*.35,base-(base-top)*.42],[x0+(mid-x0)*.55,base-(base-top)*.36],[mid-12,top+14],[mid,top]];
    const rpts=[[mid,top],[mid+16,top+18],[x1-(x1-mid)*.4,base-(base-top)*.45],[x1,base]];
    const gl=g.createLinearGradient(x0,top,mid,base);gl.addColorStop(0,'#749c8e');gl.addColorStop(.55,'#456c5e');gl.addColorStop(1,'#264339');
    g.beginPath();lpts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));
    for(let i=1;i<ridge.length;i++)g.lineTo(ridge[i][0],ridge[i][1]);
    g.closePath();g.fillStyle=gl;g.fill();
    const gr=g.createLinearGradient(mid,top,x1,base);gr.addColorStop(0,'#4d7065');gr.addColorStop(.6,'#2b4940');gr.addColorStop(1,'#182d27');
    g.beginPath();rpts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));
    for(let i=ridge.length-1;i>=1;i--)g.lineTo(ridge[i][0],ridge[i][1]);
    g.closePath();g.fillStyle=gr;g.fill();
    g.beginPath();g.moveTo(mid-12,top+14);g.lineTo(mid,top);g.lineTo(mid-2,top+19);g.lineTo(mid-7,top+15);g.closePath();g.fillStyle='#f2fbfa';g.fill();
    g.beginPath();g.moveTo(mid,top);g.lineTo(mid+16,top+18);g.lineTo(mid+6,top+13);g.lineTo(mid-2,top+19);g.closePath();g.fillStyle='#c4dce0';g.fill();
    const sg=g.createLinearGradient(0,base,0,250);sg.addColorStop(0,'#246a92');sg.addColorStop(1,'#0d2c42');
    g.fillStyle=sg;g.fillRect(0,base,460,250-base);line(g,0,base,460,base,'#86d2f5',1.6);
  }
  const water=(g,x,y,a)=>cube(g,x,y,a,'#3f9fd8','#7fd0f5','#2a76a8','#bfe9ff88');
  function paint(g,s){
    const r=s.row,k=s.part,id=s.id;
    if(s.hands)return hands(g,s);
    if(r==='wrong'){
      if(id==='Q21_10'){
        sci(g,'V = 8×10^{7} m^{3}',30,70,C.white,22);sci(g,T('選 B：當成 8×10^{7} kg','Choice B: treated as 8×10^{7} kg'),30,116,C.red,19);if(k>.4){mark(g,240,110,false,11);label(g,T('差了 1000 倍','off by 1,000 times'),30,160,C.red,18);}
        water(g,330,236,60);return;
      }
      water(g,60,206,96);sci(g,'1 m^{3}',108,160,'#0b2a40',22,'center');
      arrow(g,206,150,262,150,C.gold,3,12);label(g,'1000 kg',276,158,C.gold,30);
      if(k>.4){label(g,T('一下差了 1000 倍','off by 1,000 times'),276,206,C.red,19);}
      return;
    }
    if(r==='solve'){
      mountain(g,250,460,214,40);label(g,T('玉山 ≈ 4000 m','Yushan ≈ 4000 m'),326,26,C.white,15,'right');
      const lift=id==='Q21_12'?seg(k,.05,.7):1;water(g,236+(344-236)*lift,214-(214-42)*lift,22);
      if(id==='Q21_12'){line(g,226,214,226,40,C.faint,1.5,[4,3]);label(g,'h',216,134,C.gold,18,'right');
        sci(g,'ΔU = m g h',20,70,C.teal,28);label(g,T('抬高要給的能量','energy to lift it'),20,108,C.white,16);label(g,T('＝位能的「變化量」','= the change in U'),20,136,C.gold,16);return;}
      if(id==='Q21_13'){sci(g,'m = ρV',20,60,C.white,20);sci(g,'= 1000 × 8×10^{7}',20,96,C.white,18);sci(g,'= 8×10^{10} kg',20,134,C.gold,21);return;}
      if(id==='Q21_14'){sci(g,'m = 8×10^{10} kg',20,52,C.white,18);sci(g,'U_{1} = m g h',20,96,C.white,19);sci(g,'= 8×10^{10}×10×4000',20,128,C.white,16);sci(g,'= 3.2×10^{15} J',20,164,C.gold,21);return;}
      sci(g,'U_{1} = 3.2×10^{15} J',20,52,C.white,18);sci(g,'N = 4.3×10^{17} ÷ 3.2×10^{15}',20,96,C.white,16);
      if(k>.35)sci(g,T('≈ 130 座','≈ 130'),20,136,C.gold,22);if(k>.6)sci(g,T('→ 10^{2}（A）','→ 10^{2} (A)'),20,172,C.green,20);if(k>.75)mark(g,150,166,true,11);
      return;
    }
    if(r==='check'){
      label(g,T('每 1 kg 要的能量','Energy per kilogram'),20,32,C.gold,17);
      const X0=150,scale=270/3.2e5;
      label(g,T('融化冰','Melt ice'),20,82,C.white,16);box(g,X0,66,3.2e5*scale,22,4,'#bfe9ff');sci(g,'3.2×10^{5} J',X0+6,83,'#0b2a40',15);
      label(g,T('抬上 4000 m','Lift 4000 m'),20,126,C.white,16);box(g,X0,110,4e4*scale,22,4,'#3f9fd8');sci(g,'4×10^{4} J',X0+4e4*scale+8,127,C.white,15);
      if(id==='Q21_17'&&k>.6||id>'Q21_17'){label(g,T('剛好 1/8','exactly 1/8'),X0+4e4*scale+120,127,C.teal,16);}
      if(id>='Q21_18'){sci(g,T('能抬的水 ≈ 8 × 1.3×10^{12} ≈ 10^{13} kg','Water lifted ≈ 8 × 1.3×10^{12} ≈ 10^{13} kg'),20,180,C.white,16);sci(g,T('÷ 8×10^{10} kg ≈ 130 座','÷ 8×10^{10} kg ≈ 130'),20,212,C.gold,18);}
      if(id==='Q21_19'){mark(g,330,206,true,12);label(g,T('對得起來','they agree'),350,213,C.green,17);}
      return;
    }
    if(r==='joke'){
      mountain(g,120,420,226,70);
      for(let i=0;i<9;i++)water(g,234+(i%3)*24,72-Math.floor(i/3)*20-(i%2)*2,18);
      label(g,'× 130',330,46,C.gold,18);
      // 登山客
      const x=318,y=96;g.fillStyle='#ffd17e';g.beginPath();g.arc(x,y-14,4,0,Math.PI*2);g.fill();line(g,x,y-10,x,y,'#ffd17e',2.5);line(g,x,y,x-4,y+8,'#ffd17e',2);line(g,x,y,x+4,y+8,'#ffd17e',2);
      if(id==='Q21_23')label(g,'？！',x+8,y-18,C.red,18);
      label(g,T('題目要的是數量級','It asks for the order of magnitude'),20,40,C.white,16);
      return;
    }
    if(r==='trick'){
      water(g,40,200,120);sci(g,'1 m^{3}',100,130,'#0b2a40',26,'center');
      sci(g,'= 1000 kg',230,110,C.white,26);label(g,T('= 1 公噸','= 1 tonne'),230,156,C.gold,28);
      if(id==='Q21_25')sci(g,T('先 × 1000 變公斤','× 1000 first'),230,206,C.teal,18);
      return;
    }
  }
  // ── 114-Q21 動手驗證區升級：2D 分層拆解退路（含 <500px 窄螢幕大字卡）＋ Blender GLB 真 3D 旋轉拆解舞台（靜止 0 fps） ──
  const clamp=(v,lo,hi)=>v<lo?lo:v>hi?hi:v;
  function handsExploded2D(g,s,ez){
    const N=10**s.logN, per=s.wrongUnit?ONE.perReservoir/1000:ONE.perReservoir, need=N*per, ratio=need/ENERGY;
    const nMax=ENERGY/per, mag=P.magnitude(nMax);
    const narrow=!!s.narrow2d;
    const lerp=(a,b)=>a+(b-a)*ez, cx=narrow?82:100, bx=narrow?172:206, bw=narrow?280:246, bh=narrow?36:38;
    const scx=narrow?.82:1;
    const y1=lerp(88,27), y2=lerp(110,75), y3=lerp(132,124), y4=lerp(156,173), y5=lerp(186,221);

    // 鉛直能量傳遞軸
    g.save();g.globalAlpha=.38*ez;
    line(g,cx,y1+14,cx,y5-12,s.wrongUnit?C.red:'#7ef3df',1.3,[4,3]);
    g.globalAlpha=.82*ez;
    arrow(g,cx,y1+13,cx,y2-13,C.gold,1.8,6);
    arrow(g,cx,y2+13,cx,y3-13,s.wrongUnit?C.red:C.teal,1.8,6);
    arrow(g,cx,y3+13,cx,y4-13,C.gold,1.8,6);
    arrow(g,cx,y4+13,cx,y5-13,s.wrongUnit?C.red:C.green,1.8,6);
    g.restore();

    g.save();
    if(narrow){g.translate(cx,0);g.scale(scx,1);g.translate(-cx,0);}

    // 1. 比特幣年電能基準槽
    box(g,cx-72,y1-12,144,24,5,'#19231ae8',C.gold,1.3);
    box(g,cx-64,y1-6,128,12,3,'#ffd17ecc');
    sci(g,'4.3×10^{17} J',cx,y1+4,'#141e28',10.5,'center');

    // 2. 密度換算閘門（× 1000 kg/m^3 vs 誤把 m^3 當 kg）
    const gCol=s.wrongUnit?C.red:C.teal;
    box(g,cx-76,y2-13,152,26,6,s.wrongUnit?'#2d1218ee':'#0b2b2eee',gCol,1.5);
    sci(g,'m^{3}',cx-64,y2+4,C.faint,11);
    label(g,'kg',cx+64,y2+4,gCol,11.5,'right');
    if(!s.wrongUnit){
      line(g,cx-36,y2,cx+40,y2,C.teal,2.2);
      box(g,cx-28,y2-9,58,18,4,'#134e4a',C.teal,1);
      label(g,'× 1000',cx+1,y2+4,C.white,11,'center');
      mark(g,cx+44,y2,true,6);
    }else{
      line(g,cx-36,y2+2,cx-10,y2+2,C.red,2);
      line(g,cx-10,y2+2,cx+12,y2-9,C.red,2);
      label(g,'× 1 ?!',cx+2,y2+10,C.red,10.8,'center');
      mark(g,cx+44,y2,false,6);
    }

    // 3. 單座抬高 4000 m 位能 ΔU_1 = mgh
    box(g,cx-76,y3-13,152,26,6,'#091c2be8','#5b8fb0',1.1);
    water(g,cx-58,y3+9,16);
    arrow(g,cx-28,y3+9,cx-28,y3-9,C.gold,2,6);
    label(g,'4000 m',cx+16,y3+4,C.gold,11.5,'center');

    // 4. √10 數量級數線
    box(g,cx-76,y4-13,152,26,6,'#071521f0','#48687a',1.1);
    const xL=cx-64, wL=128, mant=nMax/10**Math.floor(Math.log10(nMax));
    const xLog=v=>xL+Math.log10(clamp(v,1,10))*wL, xMid=xLog(Math.sqrt(10));
    g.fillStyle='rgba(111,224,168,0.15)';g.fillRect(xL,y4-9,xMid-xL,10);
    g.fillStyle='rgba(255,138,128,0.15)';g.fillRect(xMid,y4-9,xL+wL-xMid,10);
    line(g,xL,y4-1,xL+wL,y4-1,C.white,1.4);
    line(g,xMid,y4-10,xMid,y4+3,C.gold,1.9);
    label(g,'√10≈3.16',xMid,y4+11,C.gold,9,'center');
    K.dot(g,xLog(mant),y4-1,4.2,s.wrongUnit?C.red:C.green);

    // 5. 玉山與水庫縮圖底座
    g.save();g.beginPath();g.rect(cx-76,y5-15,152,30);g.clip();
    mountain(g,cx-20,cx+74,y5+13,y5-13);
    box(g,cx-70,y5+3,42,10,3,'#2f8fc8');
    water(g,cx+22,y5-10,9);
    g.restore();
    g.restore();

    // 右側 5 張高對比磨砂資訊卡（窄螢幕 <500px 自動單行 ~14.8px 大字，確保 390px 清晰可讀）
    g.save();g.globalAlpha=ez;
    const stCol=ratio>1.12?C.red:ratio<.88?C.teal:C.green;
    const stTxt=ratio>1.12?T('電不夠','not enough'):ratio<.88?T('還有剩','energy left'):T('剛好用完','uses it all');
    const nDisp=N<1e4?Math.round(N).toLocaleString('en-US'):sciText(N);
    const rows=[
      [y1,cx+74*scx,C.gold,
        narrow?T('1. 總電能 4.3×10^{17} J','1. Total 4.3×10^{17} J'):T('1. 比特幣 1 年可用總電能','1. 1-yr Bitcoin energy budget'),
        'E = 4.3×10^{17} J (1.2×10^{11} kWh)'],
      [y2,cx+78*scx,gCol,
        narrow
          ?(s.wrongUnit?T('2. 陷阱：漏乘 1000 倍！','2. Trap: off by 1000×!'):T('2. 質量：8×10^{10} kg/座','2. Mass: 8×10^{10} kg'))
          :(s.wrongUnit?T('2. 陷阱：誤把 m^{3} 當 kg（少 1000 倍）','2. Trap: m^{3} as kg (off by 1000×)'):T('2. 密度換算：1 m^{3} 水 = 1000 kg','2. Density gate: 1 m^{3} = 1000 kg')),
        s.wrongUnit?T('誤算 m = 8×10^{7} kg（漏乘密度）','Took m = 8×10^{7} kg (missed ×1000)'):'m = ρV = 1000×8×10^{7} = 8×10^{10} kg'],
      [y3,cx+78*scx,C.gold,
        narrow
          ?(s.wrongUnit?T('3. 誤算 U_{1}=3.2×10^{12} J','3. Trap U_{1}=3.2×10^{12} J'):T('3. 單座 U_{1}=3.2×10^{15} J','3. One: 3.2×10^{15} J'))
          :(s.wrongUnit?T('3. 單座位能誤算（少算 1000 倍）','3. 1-reservoir ΔU_{1} (off by 1000×)'):T('3. 抬上玉山 4000 m：ΔU_{1} = mgh','3. Lifted 4000 m: ΔU_{1} = mgh')),
        s.wrongUnit?'ΔU_{1} = 3.2×10^{12} J':'ΔU_{1} = 8×10^{10}×10×4000 = 3.2×10^{15} J'],
      [y4,cx+78*scx,s.wrongUnit?C.red:C.green,
        narrow
          ?(s.wrongUnit?T('4. 錯選 B：10^{5}（多千倍）','4. Trap B: 10^{5} (×1000)'):T('4. 正解 A：≈134 → 10^{2}','4. Key A: ≈134 → 10^{2}'))
          :(s.wrongUnit?T('4. 誤算暴增 1000 倍 → 10^{5}（錯選 B）','4. 1000× too high → 10^{5} (trap B)'):T('4. 可抬 N ≈ 134 座 → 10^{2}（正解 A）','4. Count N ≈ 134 → 10^{2} (choice A)')),
        s.wrongUnit?'N ≈ 1.34×10^{5} ⇒ 10^{'+mag+'}':'1.34 < √10 ≈ 3.16 ⇒ 10^{'+mag+'}'],
      [y5,cx+78*scx,stCol,
        narrow?('5. N='+nDisp+'：'+stTxt):T('5. 玉山 4000 m（N='+nDisp+'：'+stTxt+'）','5. Yushan 4000 m (N='+nDisp+': '+stTxt+')'),
        T('gh = 4×10^{4} J/kg（融冰熱的 1/8）','gh = 4×10^{4} J/kg (1/8 of ice melt)')]
    ];
    rows.forEach(([ry,x0,col,l1,l2],idx)=>{
      const by=clamp(ry-bh/2,3,247-bh);
      line(g,x0,ry,bx-3,ry,col,1.15,[3,2]);
      box(g,bx,by,bw,bh,6,idx===1&&s.wrongUnit?'#2a1218f0':'#081622ee',col,idx===1||idx===3?1.4:1.05);
      if(narrow){
        sci(g,l1,bx+7,by+23,col,14.4);
      }else{
        sci(g,l1,bx+7,by+14,col,11.2);
        sci(g,l2,bx+7,by+30,C.white,10.3);
      }
    });
    g.restore();
  }

  // 能動手的圖：選幾座水庫，需要的能量和比特幣一年的電能比一比
  function hands(g,s){
    const ez=s.explodeK||0;
    if(ez>.001)return handsExploded2D(g,s,ez);
    const N=10**s.logN,per=s.wrongUnit?ONE.perReservoir/1000:ONE.perReservoir,need=N*per,ratio=need/ENERGY;
    mountain(g,10,250,226,40);
    for(let i=0;i<Math.min(12,Math.max(1,Math.round(Math.log10(N)*2)));i++)water(g,108+(i%4)*14,52-Math.floor(i/4)*11,12);
    line(g,262,16,262,234,'#35505f');
    label(g,T('抬 N 座的能量','Energy for N'),274,40,C.faint,14);
    const X0=274,len=v=>Math.min(170,150*v);
    box(g,X0,52,150,16,4,'#ffd17e55','#ffd17e');label(g,T('比特幣一年','Bitcoin, 1 yr'),X0,88,C.gold,13);
    box(g,X0,100,len(ratio),16,4,ratio>1.12?'#ff8a8088':ratio<.88?'#8ae6d755':'#6fe0a8aa');if(ratio>1.13)arrow(g,X0+150,108,X0+176,108,C.red,2,8);
    sci(g,'N = '+(N<1e4?Math.round(N).toLocaleString('en-US'):sciText(N)),X0,150,C.white,20);
    label(g,ratio>1.12?T('電不夠','not enough'):ratio<.88?T('還有剩','energy left'):T('剛好用完','uses it all'),X0,184,ratio>1.12?C.red:ratio<.88?C.teal:C.green,18);
    if(s.wrongUnit)sci(g,T('把 m^{3} 當 kg','m^{3} taken as kg'),X0,214,C.red,14);
  }

  function buildQ21Scene3D(ctx,s,trFn){
    const THREE=ctx.THREE, scene=ctx.scene;
    const disposables=[], track=o=>{if(o)disposables.push(o);return o;};
    const clonePart=name=>{
      if(ctx.isFallback)return null;
      let src=(ctx.parts&&ctx.parts[name])||null;
      if(!src&&ctx.glb){const rObj=ctx.glb.scene||ctx.glb;if(rObj&&typeof rObj.getObjectByName==='function')src=rObj.getObjectByName(name);}
      if(!src)return null;
      const c=src.clone(true);
      c.traverse(n=>{
        if(n.isMesh&&n.material){
          n.material=Array.isArray(n.material)?n.material.map(m=>track(m.clone())):track(n.material.clone());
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
    const sun=new THREE.DirectionalLight(0xfffaf0,1.35);sun.position.set(6,9,6);
    const fill=new THREE.DirectionalLight(0x7dd3fc,0.65);fill.position.set(-6,3,-4);
    scene.add(sun,fill);

    // 1. 載入或建立五大核心模型（含 ?glb=0 程序幾何退路）
    let terrainObj=clonePart('YushanTerrain');
    if(!terrainObj){
      terrainObj=new THREE.Group();
      const base=new THREE.Mesh(track(new THREE.BoxGeometry(2.8,0.18,2.3)),track(new THREE.MeshStandardMaterial({color:0x164e63,roughness:0.5})));
      base.position.y=-0.09;
      const peak=new THREE.Mesh(track(new THREE.ConeGeometry(1.05,2.2,7)),track(new THREE.MeshStandardMaterial({color:0x3b6e5c,roughness:0.6})));
      peak.position.set(0.38,1.1,-0.08);
      const snow=new THREE.Mesh(track(new THREE.ConeGeometry(0.34,0.62,7)),track(new THREE.MeshStandardMaterial({color:0xf1f5f9,roughness:0.35})));
      snow.position.set(0.38,1.92,-0.08);
      terrainObj.add(base,peak,snow);
    }

    let damObj=clonePart('ReservoirDam');
    if(!damObj){
      damObj=new THREE.Group();
      const pool=new THREE.Mesh(track(new THREE.CylinderGeometry(0.36,0.38,0.14,20)),track(new THREE.MeshStandardMaterial({color:0x0284c7,roughness:0.18})));
      pool.position.y=0.07;
      const rim=new THREE.Mesh(track(new THREE.TorusGeometry(0.40,0.06,10,24)),track(new THREE.MeshStandardMaterial({color:0x94a3b8,roughness:0.5})));
      rim.rotation.x=Math.PI/2;rim.position.y=0.12;
      damObj.add(pool,rim);
    }

    let baseWaterCube=clonePart('WaterCube');
    let cubeGeoShared=null, cubeMatShared=null;
    if(baseWaterCube){
      baseWaterCube.traverse(n=>{
        if(n.isMesh&&!cubeGeoShared){
          cubeGeoShared=n.geometry;
          cubeMatShared=track(n.material.clone());
          cubeMatShared.transparent=true;cubeMatShared.opacity=0.86;
          cubeMatShared.roughness=0.14;cubeMatShared.metalness=0.10;
          cubeMatShared.userData={baseOpacity:0.86,keepTransparent:true};
        }
      });
    }
    if(!cubeGeoShared){
      cubeGeoShared=track(new THREE.BoxGeometry(0.92,0.92,0.92));
      cubeMatShared=track(new THREE.MeshStandardMaterial({color:0x38bdf8,emissive:0x0284c7,emissiveIntensity:0.18,roughness:0.15,metalness:0.1,transparent:true,opacity:0.84}));
      cubeMatShared.userData={baseOpacity:0.84,keepTransparent:true};
    }

    let valveObj=clonePart('DensityValve');
    if(!valveObj){
      valveObj=new THREE.Group();
      const pM=track(new THREE.MeshStandardMaterial({color:0x2563eb,metalness:0.6,roughness:0.3}));
      const vM=track(new THREE.MeshStandardMaterial({color:0xd97706,metalness:0.78,roughness:0.28}));
      const pipe=new THREE.Mesh(track(new THREE.CylinderGeometry(0.14,0.14,1.4,14)),pM);pipe.rotation.z=Math.PI/2;
      const body=new THREE.Mesh(track(new THREE.CylinderGeometry(0.24,0.24,0.46,8)),vM);
      const wheel=new THREE.Mesh(track(new THREE.TorusGeometry(0.18,0.03,8,18)),track(new THREE.MeshStandardMaterial({color:0x14b8a6,metalness:0.5,roughness:0.3})));
      wheel.rotation.x=Math.PI/2;wheel.position.y=0.36;
      valveObj.add(pipe,body,wheel);
    }

    let gaugeObj=clonePart('EnergyGauge');
    if(!gaugeObj){
      gaugeObj=new THREE.Group();
      const pl=new THREE.Mesh(track(new THREE.BoxGeometry(1.36,0.10,0.68)),track(new THREE.MeshStandardMaterial({color:0x1e293b,metalness:0.65,roughness:0.35})));
      pl.position.y=-0.05;
      const bar=new THREE.Mesh(track(new THREE.BoxGeometry(1.24,0.035,0.04)),track(new THREE.MeshStandardMaterial({color:0xfbbf24,metalness:0.8,roughness:0.25})));
      bar.position.set(0,1.0,-0.20);
      gaugeObj.add(pl,bar);
    }

    // 主舞台群組
    const worldGrp=new THREE.Group();
    scene.add(worldGrp);

    // ── 地景與山頂動態水庫堆疊群組（組裝態位於中央偏左，拆解態平滑移至第 5 層底座） ──
    const landscapeGrp=new THREE.Group();
    worldGrp.add(landscapeGrp);
    landscapeGrp.add(terrainObj);

    damObj.scale.setScalar(0.72);
    damObj.position.set(-0.82,0.02,0.26);
    landscapeGrp.add(damObj);

    // 山腳水庫至玉山山頂 (4,000 m) 的發光抬升拋物軌跡管與箭頭尖
    const liftCurve=new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-0.78,0.16,0.24),
      new THREE.Vector3(-0.32,2.15,0.12),
      new THREE.Vector3(0.24,2.30,-0.06)
    );
    const liftTubeMat=track(new THREE.MeshStandardMaterial({color:0xfbbf24,emissive:0xf59e0b,emissiveIntensity:0.35,roughness:0.28,transparent:true,opacity:0.92}));
    liftTubeMat.userData={baseOpacity:0.92,keepTransparent:true};
    const liftTube=new THREE.Mesh(track(new THREE.TubeGeometry(liftCurve,28,0.028,8,false)),liftTubeMat);
    const liftHead=new THREE.Mesh(track(new THREE.ConeGeometry(0.085,0.22,12)),liftTubeMat);
    liftHead.position.set(0.24,2.30,-0.06);
    const tang=liftCurve.getTangent(1.0).normalize();
    liftHead.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),tang);
    landscapeGrp.add(liftTube,liftHead);

    // 山頂 18 顆水立方池（依 logN 決定顯示顆數與超載警示色，保留明確節點名稱 WaterCube）
    const summitStack=new THREE.Group();
    summitStack.name='WaterCubeGroup';
    summitStack.position.set(0.38,2.24,-0.08);
    const summitCubes=[];
    for(let i=0;i<18;i++){
      const m=new THREE.Mesh(cubeGeoShared,cubeMatShared);
      m.name=i===0?'WaterCube':'WaterCube_'+i;
      const col=i%3, row=Math.floor(i/3)%3, lv=Math.floor(i/9);
      m.scale.setScalar(0.16);
      m.position.set((col-1)*0.185,lv*0.185+0.09,(row-1)*0.185);
      summitStack.add(m);
      summitCubes.push(m);
    }
    landscapeGrp.add(summitStack);

    // ── 雙柱能量比較台群組（組裝態位於右側，拆解態平滑飛升至第 1 層頂部！） ──
    const gaugeWrap=new THREE.Group();
    worldGrp.add(gaugeWrap);
    gaugeWrap.add(gaugeObj);

    const colGoldMat=track(new THREE.MeshStandardMaterial({color:0xfbbf24,emissive:0xd97706,emissiveIntensity:0.28,roughness:0.24,metalness:0.35,transparent:true,opacity:0.92}));
    colGoldMat.userData={baseOpacity:0.92,keepTransparent:true};
    const availBar=new THREE.Mesh(track(new THREE.CylinderGeometry(0.16,0.16,1.0,20)),colGoldMat);
    availBar.position.set(-0.34,0.50,0.04);

    const needMat=track(new THREE.MeshStandardMaterial({color:0x14b8a6,emissive:0x0d9488,emissiveIntensity:0.28,roughness:0.22,metalness:0.25,transparent:true,opacity:0.92}));
    needMat.userData={baseOpacity:0.92,keepTransparent:true};
    const needBar=new THREE.Mesh(track(new THREE.CylinderGeometry(0.16,0.16,1.0,20)),needMat);
    const overCone=new THREE.Mesh(track(new THREE.ConeGeometry(0.13,0.26,16)),track(new THREE.MeshStandardMaterial({color:0xef4444,emissive:0xdc2626,emissiveIntensity:0.4,roughness:0.3})));
    gaugeWrap.add(availBar,needBar,overCone);

    // ── 拆解態專屬中間三層（第 2、3、4 層）與中央能量流光柱 ──
    const expMidGrp=new THREE.Group();
    worldGrp.add(expMidGrp);

    const spineMat=track(new THREE.MeshBasicMaterial({color:0x7ef3df,transparent:true,opacity:0.24}));
    spineMat.userData={baseOpacity:0.24,keepTransparent:true};
    const spineMesh=new THREE.Mesh(track(new THREE.CylinderGeometry(0.018,0.018,5.4,10)),spineMat);
    spineMesh.position.x=-0.35;
    expMidGrp.add(spineMesh);

    // 第 2 層：DensityValve 密度換算閘門 + 導通青綠環／漏乘 1000 倍鮮紅斜槓警示環
    const layer2Grp=new THREE.Group();
    valveObj.scale.setScalar(0.68);
    const valveRingMat=track(new THREE.MeshStandardMaterial({color:0x14b8a6,emissive:0x0d9488,emissiveIntensity:0.35,roughness:0.28}));
    const valveRing=new THREE.Mesh(track(new THREE.TorusGeometry(0.42,0.028,10,32)),valveRingMat);
    const valveSlash=new THREE.Mesh(track(new THREE.BoxGeometry(0.76,0.055,0.055)),track(new THREE.MeshStandardMaterial({color:0xef4444,emissive:0xdc2626,emissiveIntensity:0.4})));
    valveSlash.rotation.z=0.68;valveSlash.position.z=0.18;
    layer2Grp.add(valveObj,valveRing,valveSlash);
    expMidGrp.add(layer2Grp);

    // 第 3 層：單座水庫立方體 + 鉛直抬升 4000 m 立體箭頭柱（ΔU_1 = mgh）
    const layer3Grp=new THREE.Group();
    const l3CubeLow=new THREE.Mesh(cubeGeoShared,cubeMatShared);
    l3CubeLow.name='WaterCube_Low';
    l3CubeLow.scale.setScalar(0.26);l3CubeLow.position.set(-0.46,-0.22,0);
    const l3CubeHigh=new THREE.Mesh(cubeGeoShared,cubeMatShared);
    l3CubeHigh.name='WaterCube_Lifted';
    l3CubeHigh.scale.setScalar(0.32);l3CubeHigh.position.set(0.36,0.18,0);
    const l3ShaftMat=track(new THREE.MeshStandardMaterial({color:0xfbbf24,emissive:0xd97706,emissiveIntensity:0.3,roughness:0.3}));
    const l3Shaft=new THREE.Mesh(track(new THREE.CylinderGeometry(0.032,0.032,0.52,10)),l3ShaftMat);
    l3Shaft.position.set(-0.04,-0.02,0);
    const l3Head=new THREE.Mesh(track(new THREE.ConeGeometry(0.09,0.20,12)),l3ShaftMat);
    l3Head.position.set(-0.04,0.30,0);
    const l3BasePlate=new THREE.Mesh(track(new THREE.CylinderGeometry(0.78,0.82,0.05,28)),track(new THREE.MeshStandardMaterial({color:0x0f293a,metalness:0.4,roughness:0.45})));
    l3BasePlate.position.y=-0.36;
    layer3Grp.add(l3BasePlate,l3CubeLow,l3CubeHigh,l3Shaft,l3Head);
    expMidGrp.add(layer3Grp);

    // 第 4 層：√10 ≈ 3.16 對數數量級判準滑軌與游標球
    const layer4Grp=new THREE.Group();
    const railW=1.64;
    const xAtMant=m=>(Math.log10(clamp(m,1,10))-0.5)*railW;
    const xSqrt10=xAtMant(Math.sqrt(10));
    const stayLen=xSqrt10-(-railW*0.5), upLen=(railW*0.5)-xSqrt10;
    const railStay=new THREE.Mesh(track(new THREE.BoxGeometry(stayLen,0.07,0.16)),track(new THREE.MeshStandardMaterial({color:0x10b981,emissive:0x059669,emissiveIntensity:0.25,roughness:0.35})));
    railStay.position.set(-railW*0.5+stayLen*0.5,0,0);
    const railUp=new THREE.Mesh(track(new THREE.BoxGeometry(upLen,0.07,0.16)),track(new THREE.MeshStandardMaterial({color:0xf97316,emissive:0xea580c,emissiveIntensity:0.22,roughness:0.38})));
    railUp.position.set(xSqrt10+upLen*0.5,0,0);
    const sqrtPost=new THREE.Mesh(track(new THREE.BoxGeometry(0.045,0.34,0.22)),l3ShaftMat);
    sqrtPost.position.set(xSqrt10,0.10,0);
    const ptrMat=track(new THREE.MeshStandardMaterial({color:0x6fe0a8,emissive:0x10b981,emissiveIntensity:0.45,roughness:0.2}));
    const ptrBall=new THREE.Mesh(track(new THREE.SphereGeometry(0.115,18,14)),ptrMat);
    layer4Grp.add(railStay,railUp,sqrtPost,ptrBall);
    expMidGrp.add(layer4Grp);

    const WIDE_CAM=[0.16,2.25,9.8], NARROW_CAM=[0,0.35,8.45];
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
      ctx.orbit.target.set(0,wide?0:-0.12,0);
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

    function updateScene(u){
      const ez=clamp(u&&typeof u.ez==='number'?u.ez:(s.explodeK||0),0,1);
      const wide=isWideNow(u);
      if(lastWide!==wide){
        lastWide=wide;
        if(!userMovedCam)applyPresetCam(wide);
      }
      const N=10**s.logN, per=s.wrongUnit?ONE.perReservoir/1000:ONE.perReservoir, need=N*per, ratio=need/ENERGY;
      const nMax=ENERGY/per, mant=nMax/10**Math.floor(Math.log10(nMax));

      // 山頂水立方顯示顆數（隨 logN 由 1 顆增至 18 顆）
      const showCnt=clamp(1+Math.round((s.logN/6)*17),1,18);
      for(let i=0;i<summitCubes.length;i++){
        summitCubes[i].visible=i<showCnt;
      }

      // 能量比較柱高度與顏色（對數柔和壓縮使 10^-3 ~ 10^3 倍都能清晰觀察，並在 ratio=1 精確齊平 1.00 橫樑！）
      const hNeed=ratio<=0?0.06:clamp(1.0+0.34*Math.log10(Math.max(1e-3,ratio)),0.08,1.42);
      needBar.scale.set(1,hNeed,1);
      needBar.position.set(0.34,hNeed*0.5,0.04);
      if(ratio>1.12){
        needMat.color.setHex(0xef4444);needMat.emissive.setHex(0xdc2626);
        overCone.visible=true;overCone.position.set(0.34,hNeed+0.15,0.04);
      }else if(ratio<0.88){
        needMat.color.setHex(0x38bdf8);needMat.emissive.setHex(0x0284c7);
        overCone.visible=false;
      }else{
        needMat.color.setHex(0x22c55e);needMat.emissive.setHex(0x16a34a);
        overCone.visible=false;
      }

      // 組裝態 <-> 五層爆炸拆解平滑位置過渡（窄版自動居中放大且五層留有乾淨間隙，靜置時 0 fps 零耗電！）
      const xCol=wide?-0.36:0.08;
      const y1=(wide?2.45:2.02)*ez, y2=(wide?1.22:1.04)*ez, y3=(wide?-0.02:0.12)*ez, y4=(wide?-1.22:-0.76)*ez, y5=(wide?-2.78:-2.42)*ez;

      const landX0=wide?-0.72:-0.66, landY0=wide?-1.08:-1.02, landS0=wide?1.05:1.08, landS1=wide?0.56:0.68;
      landscapeGrp.position.set(landX0+(xCol-landX0)*ez,landY0+(y5-landY0)*ez,0);
      landscapeGrp.scale.setScalar(landS0+(landS1-landS0)*ez);

      const gaugeX0=wide?1.28:1.08, gaugeY0=wide?-0.98:-0.92, gaugeS0=wide?0.96:1.02, gaugeS1=wide?0.66:0.72;
      const gaugeTopOff=wide?0.36:0.38;
      gaugeWrap.position.set(gaugeX0+(xCol-gaugeX0)*ez,gaugeY0+((y1-gaugeTopOff)-gaugeY0)*ez,0.12*(1-ez));
      gaugeWrap.scale.setScalar(gaugeS0+(gaugeS1-gaugeS0)*ez);

      // 中間三層（第 2、3、4 層）淡入與狀態同步
      const midAlpha=clamp((ez-0.08)/0.82,0,1);
      expMidGrp.visible=midAlpha>0.015;
      if(expMidGrp.visible){
        setGroupOpacity(expMidGrp,midAlpha);
        spineMesh.position.x=xCol;
        spineMesh.scale.set(1,wide?1.0:0.84,1);
        layer2Grp.position.set(xCol,y2,0);layer2Grp.scale.setScalar(wide?1.0:1.12);
        layer3Grp.position.set(xCol,y3,0);layer3Grp.scale.setScalar(wide?1.0:0.96);
        layer4Grp.position.set(xCol,y4,0);layer4Grp.scale.setScalar(wide?1.0:1.12);

        // 第 2 層密度閥狀態（正常青綠 vs 誤把 m^3 當 kg 偏轉紅燈斜槓）
        valveSlash.visible=!!s.wrongUnit;
        valveObj.rotation.z=s.wrongUnit?-0.35:0;
        if(s.wrongUnit){
          valveRingMat.color.setHex(0xef4444);valveRingMat.emissive.setHex(0xdc2626);
        }else{
          valveRingMat.color.setHex(0x14b8a6);valveRingMat.emissive.setHex(0x0d9488);
        }

        // 第 3 層單座位能水塊尺寸對比（陷阱少算 1000 倍時縮成小水滴塊）
        l3CubeHigh.scale.setScalar(s.wrongUnit?0.13:0.32);

        // 第 4 層對數游標位置（1.34 落在 √10 左側不進位區！）
        ptrBall.position.set(xAtMant(mant),0.12,0.06);
        if(s.wrongUnit){
          ptrMat.color.setHex(0xff8a80);ptrMat.emissive.setHex(0xef4444);
        }else{
          ptrMat.color.setHex(0x6fe0a8);ptrMat.emissive.setHex(0x10b981);
        }
      }
    }

    function getCallouts(u){
      const ez=clamp(u&&typeof u.ez==='number'?u.ez:(s.explodeK||0),0,1);
      const wide=isWideNow(u);
      const N=10**s.logN, per=s.wrongUnit?ONE.perReservoir/1000:ONE.perReservoir, need=N*per, ratio=need/ENERGY;
      const nDisp=N<1e4?Math.round(N).toLocaleString('en-US'):sciText(N);
      const [needM,needE]=K.sciParts(need,2);
      const stCol=ratio>1.12?'#ff8a80':ratio<.88?'#7ef3df':'#6fe0a8';
      const stTxt=ratio>1.12?trFn('電不夠','not enough'):ratio<.88?trFn('還有剩','energy left'):trFn('剛好用完','uses it all');

      // 組裝態（ez <= 0.04）：2 張精簡即時 KaTeX 浮標卡（小 1：選 B 時動態顯示誤算 1.34×10^5 座）
      if(ez<=0.04){
        return [
          {
            id:'q21-asm-1',pos:[wide?-0.28:-0.24,wide?1.25:1.30,-0.08],color:'#7ef3df',highlight:true,
            title:trFn('抬上玉山 4000 m：N ≈ ','Lifted up Yushan: N ≈ ')+nDisp,
            formula:'U_{\\text{need}}='+needM+'\\times10^{'+needE+'}\\text{ J}',
            sub:s.wrongUnit?trFn('誤把 m^{3} 當 kg','m^{3} taken as kg'):''
          },
          {
            id:'q21-asm-2',pos:[wide?1.62:1.36,wide?-0.32:-0.26,0.15],color:stCol,
            title:trFn('電能比較：','Energy check: ')+stTxt,
            formula:'E_{\\text{tot}}=4.3\\times10^{17}\\text{ J}',
            sub:s.wrongUnit
              ?trFn('誤算 ≈ 1.34×10^{5} 座','trap ≈ 1.34×10^{5}')
              :trFn('約可抬 134 座','lifts ≈ 134')
          }
        ];
      }

      const xCol=wide?-0.36:0.08;
      const y1=(wide?2.45:2.02)*ez, y2=(wide?1.22:1.04)*ez, y3=(wide?-0.02:0.12)*ez, y4=(wide?-1.22:-0.76)*ez, y5=(wide?-2.78:-2.42)*ez;

      // 拆解態：5 張單行零裁切 HTML+KaTeX 銳利浮標（小 3：去除多餘「選」字，清楚寫出同能量融冰與抬水對照且單行零折行！）
      return [
        {
          id:'q21-c1',onlyExploded:true,pos:[xCol+(wide?0.48:0.64),y1,0.08],color:C.gold,
          title:trFn('比特幣 1 年可用總電能','1-yr Bitcoin energy budget'),
          formula:'E_{\\text{tot}}=4.3\\times10^{17}\\text{ J}\\;(1.2\\times10^{11}\\text{ kWh})'
        },
        {
          id:'q21-c2',onlyExploded:true,pos:[xCol+(wide?0.52:0.72),y2,0.08],color:s.wrongUnit?'#ff8a80':'#7ef3df',highlight:true,
          title:s.wrongUnit
            ?trFn('陷阱：誤把 m^{3} 當 kg（少 1000 倍）','Trap: m^{3} as kg (off by 1000×)')
            :trFn('密度換算：1 m^{3} 水 = 1000 kg','Density gate: 1 m^{3} = 1000 kg'),
          formula:s.wrongUnit
            ?'m=8.0\\times10^{7}\\text{ kg}'
            :'m=\\rho V=1000\\times8\\times10^{7}=8\\times10^{10}\\text{ kg}',
          sub:s.wrongUnit?trFn('漏乘密度 1000','missed ×1000'):''
        },
        {
          id:'q21-c3',onlyExploded:true,pos:[xCol+(wide?0.54:0.74),y3,0.08],color:C.gold,
          title:s.wrongUnit
            ?trFn('單座位能誤算（少算 1000 倍）','1-reservoir ΔU_{1} (off by 1000×)')
            :trFn('單座抬高 4000 m：ΔU_{1}=mgh','Lifted 4000 m: ΔU_{1}=mgh'),
          formula:s.wrongUnit
            ?'\\Delta U_1=3.2\\times10^{12}\\text{ J}'
            :'\\Delta U_1=3.2\\times10^{15}\\text{ J}',
          sub:s.wrongUnit?trFn('少 1000 倍','1000× too small'):'g=10, h=4 km'
        },
        {
          id:'q21-c4',onlyExploded:true,pos:[xCol+(wide?0.78:0.96),y4,0.08],color:s.wrongUnit?'#ff8a80':'#6fe0a8',highlight:true,
          title:s.wrongUnit
            ?trFn('誤算暴增 1000 倍 → 10^{5}（錯選 B）','1000× too high → 10^{5} (trap B)')
            :trFn('可抬 N≈134 座 → 10^{2}（正解 A）','Count N≈134 → 10^{2} (choice A)'),
          formula:s.wrongUnit
            ?'N\\approx1.34\\times10^{5}\\Rightarrow10^{5}'
            :'1.34<\\sqrt{10}\\approx3.16\\Rightarrow10^{2}'
        },
        {
          id:'q21-c5',onlyExploded:true,pos:[xCol+(wide?0.74:0.76),y5+(wide?0.68:0.78)*ez,0.08],color:stCol,
          title:trFn('N≈'+nDisp+'：'+stTxt+'（gh=L_{ice}/8）','N≈'+nDisp+': '+stTxt+' (gh=L_{ice}/8)'),
          formula:'',
          sub:trFn('同樣能量：融 1 kg 冰＝抬 8 kg 水','Same energy: 1 kg ice = 8 kg water')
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

  ExamScene.add(21,{
    state:()=>({row:'',id:'',part:0,t:0,hands:false,logN:0,wrongUnit:false,exploded:false,explodeK:0,narrow2d:false}),
    paint,
    preview(g){
      K.stars(g);mountain(g,210,460,206,46);label(g,T('玉山 ≈ 4000 m','Yushan ≈ 4000 m'),335,34,C.white,20,'center');
      box(g,24,170,150,36,6,'#2f8fc8');g.fillStyle='#7fd0f5';g.fillRect(24,170,150,6);
      label(g,T('烏山頭水庫','Wushantou Reservoir'),24,80,C.gold,LabSettings.lang==='en'?19:22);sci(g,'8.0×10^{7} m^{3}',24,128,C.white,28);
      arrow(g,180,172,262,70,C.gold,3.5,13);label(g,'?',198,112,C.gold,32);
    },
    lesson(s,p,part,t){s.row=p.row;s.id=p.id;s.part=part;s.t=t;},
    interactive({s,canvas,controls,range,btn,toggle,complete,render,root}){
      s.hands=true;let stage3d=null;
      const zhConv=str=>window.LabSettings&&LabSettings.lang==='zh-Hans'&&LabSettings.toHans?LabSettings.toHans(str):str;
      const tr2=(z,e)=>window.LabSettings&&LabSettings.lang==='en'?e:zhConv(z);
      let fallback2DMode=typeof location!=='undefined'&&(/[?&]webgl=0(?:&|$)/.test(location.search||'')||!!window.__LAB_DISABLE_WEBGL);

      const syncNarrow=()=>{if(canvas){const w=canvas.getBoundingClientRect().width;s.narrow2d=w>0&&w<500;}};
      const notifyStage=()=>{if(stage3d&&stage3d.isWebGL())stage3d.requestRender();};
      const renderAll=()=>{
        syncNarrow();
        render();
        notifyStage();
      };
      // ?webgl=0 或 WebGL 退回 2D 時自動拿掉按鈕上的「3D」字樣（中文不留多餘空格）
      const trBtn=(z,e)=>{
        const raw=tr2(z,e);
        if(!fallback2DMode)return raw;
        return /[\u4e00-\u9fff]/.test(raw)?raw.replace(/\s*3D\s*/g,''):raw.replace(/\s*3D\s*/g,' ').replace(/\s{2,}/g,' ').trim();
      };

      const exploder=window.ExamExplodeKit&&typeof ExamExplodeKit.bindExploder==='function'
        ?ExamExplodeKit.bindExploder({
            s:s,
            btn:btn,
            T:trBtn,
            root:root,
            id:'q21-explode',
            labels:{
              off:['拆解 3D 抬升與單位鏈','Explode 3D lift chain'],
              on:['組回 3D 玉山水庫全景','Reassemble 3D Yushan']
            },
            render:renderAll
          })
        :null;
      const expBtn=exploder?exploder.button:btn(trBtn('拆解 3D 抬升與單位鏈','Explode 3D lift chain'),b=>{
        s.exploded=!s.exploded;s.explodeK=s.exploded?1:0;
        b.setAttribute('aria-pressed',String(s.exploded));
        b.textContent=s.exploded?trBtn('組回 3D 玉山水庫全景','Reassemble 3D Yushan'):trBtn('拆解 3D 抬升與單位鏈','Explode 3D lift chain');
        renderAll();
      });
      if(expBtn){expBtn.id='q21-explode';expBtn.style.minHeight='44px';expBtn.style.minWidth='44px';expBtn.style.padding='6px 14px';expBtn.style.fontWeight='700';}

      const r=range(tr2('水庫座數 N（對數）','Reservoirs N (log)'),0,600,0,v=>{
        s.logN=v/100;
        r.val.textContent=Math.round(10**s.logN).toLocaleString('en-US');
        const ratio=10**s.logN*ONE.perReservoir/ENERGY;
        if(!s.wrongUnit&&Math.abs(ratio-1)<=.12)complete();
        notifyStage();
      });
      r.val.textContent='1';

      const wrongToggle=toggle('把立方公尺當公斤（選 B）','Cubic meters as kilograms (choice B)',v=>{
        s.wrongUnit=v;
        notifyStage();
      });
      if(wrongToggle){wrongToggle.style.minHeight='44px';wrongToggle.style.padding='6px 14px';}

      const onFallback2D=()=>{
        fallback2DMode=true;
        if(exploder&&typeof exploder.relabel==='function')exploder.relabel();
        syncNarrow();
        render();
      };

      if(!fallback2DMode&&window.ExamExplodeKit&&typeof ExamExplodeKit.mount3DStage==='function'){
        if(typeof document!=='undefined'&&document.head&&!document.getElementById('q21-narrow-stage-css')){
          const st=document.createElement('style');
          st.id='q21-narrow-stage-css';
          st.textContent='#q21-3d[data-narrow="1"] .exam-3d-stage{height:316px}';
          document.head.appendChild(st);
        }
        stage3d=ExamExplodeKit.mount3DStage({
          root:root,
          canvas2D:canvas,
          controls:controls,
          state:s,
          T:tr2,
          id:'q21-3d',
          glbUrl:'assets/models/exam/114-q21.glb',
          camera:{pos:[0.16,2.25,9.8],narrowPos:[0,1.38,6.25],target:[0,0,0],fov:36,minDistance:3.0,maxDistance:22},
          explodeBtn:exploder||expBtn,
          onFallbackRender:onFallback2D,
          buildScene:ctx=>buildQ21Scene3D(ctx,s,tr2)
        });
      }

      const syncLang=()=>{
        const sp=r.input.parentElement&&r.input.parentElement.querySelector('span');
        if(sp){const lb=tr2('水庫座數 N（對數）','Reservoirs N (log)');sp.textContent=lb;r.input.setAttribute('aria-label',lb);}
        if(wrongToggle)wrongToggle.textContent=tr2('把立方公尺當公斤（選 B）','Cubic meters as kilograms (choice B)');
        if(canvas)canvas.setAttribute('aria-label',tr2('抬幾座水庫剛好用完','How many reservoirs use it all'));
        renderAll();
      };
      addEventListener('lab:langchange',syncLang);
      addEventListener('lab:settingschange',syncLang);
      addEventListener('lab:themechange',renderAll);
      addEventListener('resize',syncNarrow);
      syncNarrow();
      return {};
    },
    read(s,output){
      const N=10**s.logN,per=s.wrongUnit?ONE.perReservoir/1000:ONE.perReservoir,need=N*per;
      const base=T('一座','One reservoir')+' U<sub>1</sub> = '+sciHTML(per)+' J　'+T('需要','Needed')+' = '+sciHTML(need)+' J　'+T('可用','Available')+' = 4.3×10<sup>17</sup> J';
      if(!s.exploded){
        output.innerHTML=base;
        return;
      }
      const detail=s.wrongUnit
        ?T('分層拆解：誤把蓄水量 8.0×10<sup>7</sup> m<sup>3</sup> 直接當成 kg（漏乘水的密度 1000 kg/m<sup>3</sup>），單座位能少算 1000 倍變成 3.2×10<sup>12</sup> J，導致可抬座數暴增 1000 倍至約 1.34×10<sup>5</sup> → 10<sup>5</sup>（錯選 B）。','Exploded view: treating 8.0×10<sup>7</sup> m<sup>3</sup> directly as kg misses water density (1000 kg/m<sup>3</sup>), underestimating ΔU<sub>1</sub> by 1000× (3.2×10<sup>12</sup> J) and inflating the reservoir count by 1000× to 1.34×10<sup>5</sup> → 10<sup>5</sup> (trap B).')
        :T('分層拆解：1 m<sup>3</sup> 水重 1000 kg，單座水庫質量 m = ρV = 8.0×10<sup>10</sup> kg；抬上 4000 m 玉山需 ΔU<sub>1</sub> = mgh = 3.2×10<sup>15</sup> J，故可抬 N = 4.3×10<sup>17</sup> ÷ 3.2×10<sup>15</sup> ≈ 134 座（1.34 &lt; √10 不進位 → 10<sup>2</sup>，正解 A；且每 kg 抬升需 4×10<sup>4</sup> J 恰為 Q20 融冰熱的 1/8，兩題互驗一致）。','Exploded view: at 1000 kg/m<sup>3</sup>, one reservoir has mass m = ρV = 8.0×10<sup>10</sup> kg; lifting it 4000 m takes ΔU<sub>1</sub> = mgh = 3.2×10<sup>15</sup> J, giving N = 4.3×10<sup>17</sup> ÷ 3.2×10<sup>15</sup> ≈ 134 reservoirs (1.34 &lt; √10 → 10<sup>2</sup>, choice A; 4×10<sup>4</sup> J/kg is also 1/8 of Q20’s heat of fusion, confirming both answers).');
      output.innerHTML=base+'<br><span class="sim-explain">'+detail+'</span>';
    }
  });
})();
/* tracks:start（build_tracks.py 產生，勿手改） */
ExamTracks.Q21=[
 {
  "id": "Q21_10",
  "row": "wrong",
  "duration": 5.5,
  "disp": "選 B 的人，是把 \\(8\\times10^{7}\\) 立方公尺，直接當成公斤用了。",
  "en": "Those who chose B used \\(8\\times10^{7}\\) cubic meters as if it were kilograms."
 },
 {
  "id": "Q21_11",
  "row": "wrong",
  "duration": 4.82,
  "disp": "可是 1 立方公尺的水，有 1000 公斤，一下就差了 1000 倍。",
  "en": "But 1 cubic meter of water is 1,000 kg, so they're off by 1,000 times right away."
 },
 {
  "id": "Q21_12",
  "row": "solve",
  "duration": 10.9,
  "disp": "因為把東西抬高，要給它的能量，就是重力位能的增加量 m g h；上課我也提醒過，嚴格說起來，m g h 是位能的變化量。",
  "en": "Lifting something takes energy equal to its gain in gravitational potential energy, mgh; as I noted in class, strictly speaking mgh is the change in potential energy."
 },
 {
  "id": "Q21_13",
  "row": "solve",
  "duration": 7.3,
  "disp": "一座水庫的水，質量等於密度乘以體積：1000×\\(8\\times10^{7}\\)，是 \\(8\\times10^{10}\\) 公斤。",
  "en": "One reservoir's water has mass equal to density times volume: 1,000 × \\(8\\times10^{7}\\), or \\(8\\times10^{10}\\) kg."
 },
 {
  "id": "Q21_14",
  "row": "solve",
  "duration": 7.83,
  "disp": "抬到 4000 公尺：\\(8\\times10^{10}\\)，乘以 10，再乘以 4000，等於 \\(3.2\\times10^{15}\\) 焦耳。",
  "en": "Lifted 4,000 m: \\(8\\times10^{10}\\) × 10 × 4,000 = \\(3.2\\times10^{15}\\) joules."
 },
 {
  "id": "Q21_15",
  "row": "solve",
  "duration": 11.92,
  "disp": "總能量除以一座要的能量：\\(4.3\\times10^{17}\\)，除以 \\(3.2\\times10^{15}\\)，大約 130 座，數量級是 \\(10^{2}\\)，答案 A。",
  "en": "Total energy over energy per reservoir: \\(4.3\\times10^{17}\\) ÷ \\(3.2\\times10^{15}\\), about 130 reservoirs, order of magnitude \\(10^{2}\\). The answer is A."
 },
 {
  "id": "Q21_16",
  "row": "check",
  "duration": 2.5,
  "disp": "驗算一下，可以拿上一題來比。",
  "en": "Let's check it against the last question."
 },
 {
  "id": "Q21_17",
  "row": "check",
  "duration": 10.83,
  "disp": "融化 1 公斤的冰，要 \\(3.2\\times10^{5}\\) 焦耳；把 1 公斤的水抬高 4000 公尺，只要 \\(4\\times10^{4}\\) 焦耳，剛好是 1/8。",
  "en": "Melting 1 kg of ice takes \\(3.2\\times10^{5}\\) joules; lifting 1 kg of water 4,000 m takes only \\(4\\times10^{4}\\) joules, exactly 1/8."
 },
 {
  "id": "Q21_18",
  "row": "check",
  "duration": 8.05,
  "disp": "所以能抬的水，是能融的冰的 8 倍，大約 \\(10^{13}\\) 公斤，除以一座水庫，一樣大約 130 座。",
  "en": "So you can lift 8 times as much water as you can melt ice, about \\(10^{13}\\) kg; divided by one reservoir, again about 130."
 },
 {
  "id": "Q21_19",
  "row": "check",
  "duration": 2.24,
  "disp": "兩題互相驗算，對得起來。",
  "en": "The two questions check each other, and they agree."
 },
 {
  "id": "Q21_22",
  "row": "joke",
  "duration": 5.54,
  "disp": "題目要的是數量級，不是叫你真的把 130 座水庫搬上玉山。",
  "en": "The question wants an order of magnitude; it's not asking you to actually haul 130 reservoirs up Yushan."
 },
 {
  "id": "Q21_23",
  "row": "joke",
  "duration": 2.81,
  "disp": "山頂的登山客應該會很困擾。",
  "en": "The hikers at the summit would be pretty annoyed."
 },
 {
  "id": "Q21_25",
  "row": "trick",
  "duration": 4.4,
  "disp": "秒殺：看到幾立方公尺的水，先乘 1000 變公斤。",
  "en": "The shortcut: see cubic meters of water, multiply by 1,000 to get kilograms first."
 },
 {
  "id": "Q21_26",
  "row": "trick",
  "duration": 4.23,
  "disp": "1 立方公尺的水就是 1 公噸，記這一句，就不會漏。",
  "en": "1 cubic meter of water is 1 metric ton. Remember that line and you won't miss it."
 }
];
/* tracks:end */
