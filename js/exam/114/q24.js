/* 114 學測第 24 題：原子能階（單選 D，答對率 64%）。內容由 compose.py 和 tracks 合併。 */
(() => {
  const S=String.raw, K=ExamScene.kit, {T,sci,label,line,arrow,box,mark,seg}=K, C=K.colors, P=ExamPhysics;
  Exam114.add(24,{
    lab:'hydrogen-spectrum',labName:['氫原子能階與光譜','Hydrogen energy levels and spectra'],
    ask:['下列關於原子能階的敘述，何者錯誤？','Which statement about atomic energy levels is incorrect?'],
    choices:[['原子中的電子可能處在不同的能階','Electrons in an atom can be in different energy levels.'],
      ['一個氫原子雖然只有一個電子，但能階躍遷時可能發射不同波長的光子','Although a hydrogen atom has only one electron, its transitions can emit photons of different wavelengths.'],
      ['原子中的電子吸收能量後，可能從較低的能階躍遷到較高的能階','After absorbing energy, an electron can jump from a lower level to a higher level.'],
      ['為了使處於穩定狀態之原子的電子維持在特定的能階上，外界必須持續提供特定能量的光子','To keep an electron of a stable atom at a particular level, photons of a specific energy must be supplied continuously.'],
      ['原子中的電子從一個能階躍遷到另一個能量較低的能階時，會放出光子','When an electron jumps to a lower energy level, it emits a photon.']],
    key:'D',rate:64,shares:[6,15,7,65,9],
    hint:['電子停在某一個能階上的時候，需要外界一直給它能量嗎？能量只有在「跳」的時候才進出。','Does an electron resting on a level need a steady energy supply? Energy goes in or out only when it jumps.'],
    hands:['點能階讓電子跳','Click levels to make the electron jump'],mid:'flip',
    caption:['氫原子的能階與光譜','Energy levels and spectrum of hydrogen'],
    focus:/能階|光子|波長|定態|不穩定|往上跳|往下跳|吸收|放出|輻射|energy levels?|photons?|wavelengths?|stationary|unstable|absorb\w*|emit\w*|radiat\w*/i,
    groups:{wrong:['一個電子只有一種光？','One electron, one color?'],flip:['好多種跳法','Many ways to jump'],cold:['高處不勝寒','Cold at the top'],solve:['定態','Stationary states'],joke:['不是寵物','Not a pet'],others:['其他選項','The other choices'],trick:['口訣','The rule']},
    board:{wrong:S`1\ e^-\ \Rightarrow\ 1\ \lambda\;?`,flip:[S`E_{\gamma}=E_{\text{高}}-E_{\text{低}}=\dfrac{hc}{\lambda}`,S`E_{\gamma}=E_{\rm high}-E_{\rm low}=\dfrac{hc}{\lambda}`],cold:S`E_n=-\dfrac{13.6}{n^2}\ \mathrm{eV}`,solve:[S`n=\text{定值}\ \Rightarrow\ \Delta E=0`,S`n=\mathrm{const.}\ \Rightarrow\ \Delta E=0`],others:S`\boxed{D}`,trick:S`\uparrow\,{+E},\quad\downarrow\,{-E}=h f,\quad\to\ 0`},
    specific:{Q24_08:S`3\to2:\ 656\ \mathrm{nm},\quad 3\to1:\ 103\ \mathrm{nm},\quad 2\to1:\ 122\ \mathrm{nm}`}
  });
  const LV=n=>36+190*Math.sqrt(13.6/(n*n)/13.6); // 能階的畫面高度（壓縮上方，好點選）
  // 波長→顏色（可見光照色，紫外、紅外用灰紫、暗紅）
  function hue(nm){
    if(nm<380)return '#a99ad8';if(nm>750)return '#a8584c';
    const stops=[[380,'#7d4dd6'],[440,'#4d63ff'],[490,'#35c4e0'],[530,'#4fe06a'],[580,'#f2e64a'],[620,'#ff9a3a'],[700,'#ff4a3a'],[750,'#c22a24']];
    for(let i=1;i<stops.length;i++)if(nm<=stops[i][0])return stops[i][1];return '#c22a24';
  }
  function levels(g,x0,x1,{hi=0}={}){
    for(let n=1;n<=5;n++){const y=LV(n);line(g,x0,y,x1,y,n===hi?C.gold:n===5?'#48606c':'#9fc3cf',n===hi?3:2);
      if(n<5)label(g,'n='+n,x0-6,y+(n===4?1:5),n===hi?C.gold:C.faint,13,'right');}
    label(g,'0 eV',x1+4,26,C.faint,11);
  }
  const electron=(g,x,y)=>{K.dot(g,x,y,8,'#7fb6ff55');K.dot(g,x,y,5,'#cfe4ff');};
  function photon(g,x,y,len,nm,dir=1){
    const col=hue(nm);
    g.save();g.shadowColor=col;g.shadowBlur=8;
    g.beginPath();for(let i=0;i<=len;i++){const yy=y+Math.sin(i/3.2)*4;i?g.lineTo(x+i*dir,yy):g.moveTo(x,yy);}g.strokeStyle=col;g.lineWidth=2.2;g.stroke();
    g.restore();
    arrow(g,x+len*dir,y,x+(len+9)*dir,y,col,2.2,8);
  }
  function jump(g,x,a,b,u,nm){ // a→b，u 0..1
    const ya=LV(a),yb=LV(b);arrow(g,x,ya,x,ya+(yb-ya)*Math.max(.05,u),b<a?hue(nm):C.gold,2.5,9);
    if(u>=1&&b<a)photon(g,x+8,(ya+yb)/2,34,nm);
  }
  // 光譜條：對數波長 90–2000 nm
  const SX=nm=>250+(Math.log(nm)-Math.log(90))/(Math.log(2000)-Math.log(90))*196;
  function strip(g,y,lines){
    const grad=g.createLinearGradient(SX(380),0,SX(750),0);[[0,'#7d4dd6'],[.3,'#35c4e0'],[.5,'#4fe06a'],[.65,'#f2e64a'],[.82,'#ff9a3a'],[1,'#c22a24']].forEach(([o,c])=>grad.addColorStop(o,c));
    box(g,248,y,200,22,4,'#0a1620','#35505f');g.globalAlpha=.25;g.fillStyle=grad;g.fillRect(SX(380),y+1,SX(750)-SX(380),20);g.globalAlpha=1;
    label(g,T('紫外','UV'),SX(130),y+40,C.faint,12,'center');label(g,T('可見光','visible'),SX(530),y+40,C.faint,12,'center');label(g,T('紅外','IR'),SX(1400),y+40,C.faint,12,'center');
    for(const nm of lines){line(g,SX(nm),y+2,SX(nm),y+20,hue(nm),3);}
  }
  function paint(g,s){
    const r=s.row,k=s.part,id=s.id;
    if(s.hands)return hands(g,s);
    if(r==='wrong'){levels(g,70,210,{hi:3});electron(g,140,LV(3));
      label(g,T('氫原子：只有 1 個電子','Hydrogen: only 1 electron'),246,70,C.white,16);sci(g,T('→ 只能放 1 種光？','→ only 1 color?'),246,108,C.red,20);strip(g,150,[656]);return;}
    if(r==='flip'){
      levels(g,60,200,{hi:id==='Q24_07'?0:3});
      if(id==='Q24_07'){for(let n=1;n<=4;n++)electron(g,90+n*22,LV(n));label(g,T('同一個電子，好多層可以跳','One electron, many levels'),246,80,C.gold,16);strip(g,150,[]);return;}
      const u=id==='Q24_08'?k:1,shown=[];
      if(u>.02){jump(g,86,3,2,seg(u,0,.25),656);shown.push(656);}
      if(u>.3){jump(g,130,3,1,seg(u,.3,.55),103);shown.push(103);}
      if(u>.6){jump(g,170,3,2,seg(u,.6,.75),656);if(u>.78){jump(g,184,2,1,seg(u,.78,.95),122);shown.push(122);}}
      strip(g,150,shown);
      label(g,T('3 → 2：656 nm','3 → 2: 656 nm'),252,40,hue(656),15);label(g,T('3 → 1：103 nm','3 → 1: 103 nm'),252,64,hue(103),15);label(g,T('2 → 1：122 nm','2 → 1: 122 nm'),252,88,hue(122),15);
      if(id==='Q24_09'){label(g,T('能量差不同 → 波長不同','Different gaps → different λ'),252,122,C.white,15);label(g,T('B 對','B is true'),400,226,C.green,17);mark(g,440,220,true,9);}
      return;
    }
    if(r==='cold'){
      levels(g,60,200);
      const u=id==='Q24_10'?k:id==='Q24_11'?1:k,top=LV(4),y=id==='Q24_10'?LV(1)+(top-LV(1))*seg(u,.1,.7):id==='Q24_11'?top:top+(LV(1)-top)*seg(u,.25,.6);
      if(id==='Q24_10'){photon(g,46,LV(1)-14,62,97);if(u>.1)arrow(g,130,LV(1),130,y,C.gold,2.5,9);}
      if(id==='Q24_12'&&u>.25)arrow(g,130,top,130,y,'#a99ad8',2.5,9);
      electron(g,130,y);
      label(g,T('高處不勝寒','Cold at the top'),252,id==='Q24_11'?110:60,C.gold,id==='Q24_11'?26:18);
      if(id==='Q24_12'){label(g,T('能量越高越不穩定','Higher means less stable'),252,96,C.white,16);if(u>.6)photon(g,150,(top+LV(1))/2,40,97);label(g,T('很快掉回來、放出光子','falls back fast, emits a photon'),252,124,C.white,15);}
      return;
    }
    if(r==='solve'){
      if(id==='Q24_15'){label(g,T('錯的是 D','D is false'),230,120,C.red,34,'center');mark(g,348,108,false,14);return;}
      // 波耳模型：電子沿 n=2 軌道走，不輻射
      const cx=118,cy=128;for(const [n,rr] of [[1,26],[2,58],[3,96]]){g.beginPath();g.arc(cx,cy,rr,0,Math.PI*2);g.strokeStyle=n===2?C.teal:'#48606c';g.lineWidth=n===2?2:1.2;g.stroke();}
      K.dot(g,cx,cy,9,'#ff9c96');label(g,'+',cx,cy+5,'#3a0d0a',13,'center');const a=s.t*1.6;electron(g,cx+58*Math.cos(a),cy+58*Math.sin(a));
      label(g,T('定態','Stationary state'),246,52,C.teal,22);
      label(g,T('不輻射電磁波','emits no EM waves'),246,86,C.white,16);label(g,T('也不吸收','absorbs none either'),246,112,C.white,16);
      if(id!=='Q24_16'){sci(g,T('待著：不用補能量','Staying: no energy needed'),246,160,C.gold,16);}
      if(id==='Q24_18'){sci(g,T('光子 → 跳上去用的','Photons → for jumping'),246,196,C.white,15);photon(g,246,214,40,486);}
      return;
    }
    if(r==='joke'){
      levels(g,60,200,{hi:2});electron(g,130,LV(2));
      g.save();g.translate(300,120);photon(g,-40,0,50,486);g.restore();mark(g,290,120,false,16);
      label(g,T('不用一直餵','No feeding required'),250,180,C.gold,18);label(g,T('它又不是寵物','It is not a pet'),250,208,C.faint,15);
      return;
    }
    if(r==='others'){
      const rows=[['A',T('電子可在不同能階','different levels'),true],['C',T('吸收能量往上跳','absorb → jump up'),true],['E',T('往下跳放出光子','jump down → photon'),true],['D',T('待著也要一直補光子','needs photons to stay'),false]];
      rows.forEach(([l,t,ok],i)=>{const y=52+i*44;label(g,l,40,y,ok?C.green:C.red,22);label(g,t,74,y,C.white,17);mark(g,410,y-6,ok,11);});
      if(id==='Q24_21')box(g,26,160,420,38,8,null,C.red,2);
      return;
    }
    if(r==='trick'){
      levels(g,60,170);
      arrow(g,90,LV(1),90,LV(3),C.gold,3,10);label(g,T('↑ 吸收能量','↑ absorb'),190,170,C.gold,18);
      arrow(g,130,LV(3),130,LV(1),'#ff9a3a',3,10);photon(g,140,190,24,656);label(g,T('↓ 放出光子','↓ emit a photon'),190,206,'#ff9a3a',18);
      electron(g,155,LV(2));label(g,T('待著：不用付錢','stay: free'),190,108,C.teal,18);
      return;
    }
  }
  // 能動手的圖：高精準氫原子能階階梯、波耳定態軌道與對數發射光譜（支援 mount2DStage KaTeX 銳利浮標與 drawCalloutRows 後備）
  const LVH_MAP={1:166,2:114,3:78,4:52,5:28};
  const LVH=n=>LVH_MAP[n]||28;
  const EV_STR={1:'-13.6',2:'-3.40',3:'-1.51',4:'-0.85',5:'0'};

  function trQ24(z,e,h){
    if(typeof window!=='undefined'&&window.LabSettings){
      if(LabSettings.lang==='en')return e!=null?e:z;
      if(LabSettings.lang==='zh-Hans'){
        if(h!=null)return h;
        return LabSettings.toHans?LabSettings.toHans(z):z;
      }
    }
    return z;
  }

  function stripRange(g,x0,w,y,h,lines,showLabels,showTicks){
    const sx=nm=>x0+2+(Math.log(nm)-Math.log(90))/(Math.log(2000)-Math.log(90))*(w-4);
    const grad=g.createLinearGradient(sx(380),0,sx(750),0);
    [[0,'#7d4dd6'],[.3,'#35c4e0'],[.5,'#4fe06a'],[.65,'#f2e64a'],[.82,'#ff9a3a'],[1,'#c22a24']].forEach(([o,c])=>grad.addColorStop(o,c));
    box(g,x0,y,w,h,4,'#091520','#35505f',1.1);
    g.save();g.globalAlpha=.28;g.fillStyle=grad;g.fillRect(sx(380),y+1,Math.max(2,sx(750)-sx(380)),h-2);g.restore();
    line(g,sx(380),y+1,sx(380),y+h-1,'rgba(169,154,216,0.35)',1,[2,2]);
    line(g,sx(750),y+1,sx(750),y+h-1,'rgba(168,88,76,0.35)',1,[2,2]);
    const sorted=[...lines].sort((a,b)=>a-b);
    let prevLabelX=-999;
    sorted.forEach(nm=>{
      const px=sx(nm),col=hue(nm);
      g.save();g.shadowColor=col;g.shadowBlur=6;
      line(g,px,y+1.5,px,y+h-1.5,col,2.8);
      g.restore();
      if(showTicks&&px-prevLabelX>=11){
        const lx=Math.min(x0+w-10,Math.max(px,prevLabelX+22));
        label(g,String(Math.round(nm)),lx,y-4,col,10.5,'center');
        prevLabelX=lx;
      }
    });
    if(showLabels){
      const ly=y+h+12,fs=w<190?10.5:11.5;
      label(g,trQ24('紫外','UV','紫外'),sx(145),ly,C.faint,fs,'center');
      label(g,trQ24('可見光','Visible','可见光'),sx(535),ly,C.faint,fs,'center');
      label(g,trQ24('紅外','IR','红外'),sx(1380),ly,C.faint,fs,'center');
    }
  }

  function drawMiniBohr(g,cx,cy,rMax,curN,feedMyth,compact){
    const radii=compact?[[1,6],[2,11],[3,16],[4,21]]:[[1,9],[2,18],[3,27],[4,36]];
    radii.forEach(([n,rr])=>{
      g.save();
      g.beginPath();g.arc(cx,cy,rr,0,Math.PI*2);
      const isCur=n===curN;
      g.strokeStyle=isCur?(feedMyth?C.red:C.teal):'rgba(120,164,182,0.38)';
      g.lineWidth=isCur?2:1;
      if(!isCur)g.setLineDash([2.5,2.5]);
      if(isCur){g.shadowColor=feedMyth?C.red:C.teal;g.shadowBlur=6;}
      g.stroke();g.setLineDash([]);
      g.restore();
    });
    K.dot(g,cx,cy,compact?3.5:5,'#ff9c96');
    if(!compact)label(g,'+',cx,cy+3.5,'#3a0d0a',9.5,'center');
    const curR=(radii[Math.min(4,Math.max(1,curN))-1]||radii[0])[1];
    const ang=-0.62;
    const ex=cx+curR*Math.cos(ang),ey=cy+curR*Math.sin(ang);
    K.dot(g,ex,ey,compact?5.5:7,'#7fb6ff55');
    K.dot(g,ex,ey,compact?3.2:4.4,'#cfe4ff');
    if(feedMyth){
      const px0=cx-rMax-(compact?20:18),py0=cy-(compact?4:24);
      photon(g,px0,py0,compact?13:18,486,1);
      mark(g,px0+(compact?19:24),py0,false,compact?5.2:6.8);
    }
  }

  function drawPrecisionLadder(g,x0,x1,s,opts){
    const o=opts||{};
    const showEvUnit=o.showEvUnit!==false;
    const fsN=o.fsN||12.5,fsEv=o.fsEv||11.5;
    // 左側能量比例尺脊線與負位能井漸層背景
    g.save();
    const well=g.createLinearGradient(0,LVH(5),0,LVH(1));
    well.addColorStop(0,'rgba(126,243,223,0.03)');
    well.addColorStop(1,'rgba(56,189,248,0.10)');
    g.fillStyle=well;g.fillRect(x0,LVH(5),x1-x0,LVH(1)-LVH(5));
    g.restore();
    line(g,x0,LVH(5)-4,x0,LVH(1)+6,'#3d5f70',1.4);

    for(let n=1;n<=5;n++){
      const y=LVH(n),isCur=n===s.n,isInf=n===5;
      const col=isCur?C.gold:isInf?'#53707e':'#9bc1ce';
      g.save();
      if(isCur){g.shadowColor=C.gold;g.shadowBlur=7;}
      line(g,x0,y,x1,y,col,isCur?2.8:isInf?1.4:1.9,isInf?[4,3]:[]);
      g.restore();
      line(g,x0-3,y,x0,y,col,1.5);
      const nTxt=isInf?'n=\u221e':'n='+n;
      label(g,nTxt,x0-6,y+4,isCur?C.gold:C.faint,isInf?fsN-1:fsN,'right');
      const evTxt=EV_STR[n]+(showEvUnit&&(isInf||n===1)?' eV':'');
      label(g,evTxt,x1+5,y+4,isCur?C.gold:isInf?C.faint:'#c9e2ec',fsEv,'left');
    }
    if(!showEvUnit){
      label(g,'eV',x1+5,LVH(5)-8,C.faint,10.5,'left');
    }

    // 拆解態同時示意多重躍遷（吸收↑、放光↓）以對準分層判準；組裝態顯示目前電子與最近一次躍遷
    const ez=s.explodeK||0;
    const midX=Math.round((x0+x1)*0.54);
    if(ez>0.06){
      // 向上吸收能量箭頭 (1 -> 3)
      const axUp=x0+Math.round((x1-x0)*0.24);
      arrow(g,axUp,LVH(1)-2,axUp,LVH(3)+2,C.gold,2.2,7.5);
      // 多重向下躍遷分叉 (3 -> 2 紅光 656nm, 3 -> 1 紫外 103nm)
      const axD1=x0+Math.round((x1-x0)*0.64);
      const axD2=x0+Math.round((x1-x0)*0.82);
      arrow(g,axD1,LVH(3)+2,axD1,LVH(2)-2,hue(656),2.2,7);
      arrow(g,axD2,LVH(3)+2,axD2,LVH(1)-2,hue(103),2.2,7);
      photon(g,axD2-4,(LVH(2)+LVH(1))*0.52,18,656,1);
    }else if(s.last){
      const [a,b,nm]=s.last;
      const ya=LVH(a),yb=LVH(b),jx=x0+Math.round((x1-x0)*0.30);
      const jCol=b<a?hue(nm):C.gold;
      arrow(g,jx,ya,jx,yb,jCol,2.5,8.5);
      if(b<a){
        photon(g,jx+6,(ya+yb)/2,24,nm,1);
      }else{
        photon(g,jx-24,(ya+yb)/2,16,nm,1);
      }
    }

    // 當前定態電子（雙層發光光暈）
    const ey=LVH(s.n);
    g.save();
    g.strokeStyle=s.feedMyth?C.red:C.teal;g.lineWidth=1.2;g.globalAlpha=.65;
    g.beginPath();g.arc(midX,ey,9.5,0,Math.PI*2);g.stroke();
    g.restore();
    electron(g,midX,ey);

    // 若開啟選 D 迷思且左半無獨立大波耳圖時，於定態電子旁同步標示阻擋外來光子紅叉
    if(s.feedMyth&&o.inlineMyth){
      const mx=midX-28,my=ey-11;
      photon(g,mx-14,my,14,486,1);
      mark(g,mx+4,my,false,5.8);
    }
  }

  function hands(g,s){
    if(g&&g.canvas&&g.canvas.hidden)return;
    const hasOverlay=!!s.stage2dOverlay,wideOverlay=!!s.stage2dWide;
    const ez=s.explodeK||0;

    // 情境 1：桌機寬版且啟用 mount2DStage HTML+KaTeX 磨砂浮標（右半 x=244..456 為浮標區，左半 x=14..232 精緻排能階與緊湊光譜，底部 y=218..250 留給提示膠囊）
    if(hasOverlay&&wideOverlay){
      drawPrecisionLadder(g,48,158,s,{showEvUnit:true,fsN:12,fsEv:11,inlineMyth:ez<=0.06});
      drawMiniBohr(g,204,38,21,s.n,s.feedMyth,true);
      stripRange(g,18,196,186,16,[...s.lines],true,false);
      return;
    }

    // 情境 2：尚未掛載 mount2DStage 時的純 2D 拆解後備（左半能階＋緊湊光譜，右半呼叫 drawCalloutRows 呈現五層判準卡）
    if(!hasOverlay&&ez>0.01&&typeof window!=='undefined'&&window.ExamExplodeKit&&typeof ExamExplodeKit.drawCalloutRows==='function'){
      const dispW=g.canvas&&typeof g.canvas.getBoundingClientRect==='function'?g.canvas.getBoundingClientRect().width:0;
      const narrow=dispW>0&&dispW<500;
      const lx0=narrow?38:44,lx1=narrow?122:138;
      const axRight=narrow?166:186;
      drawPrecisionLadder(g,lx0,lx1,s,{showEvUnit:false,fsN:11.5,fsEv:10.5,inlineMyth:true});
      stripRange(g,14,narrow?154:172,194,16,[...s.lines],true,false);
      const rows=[
        {y:30,anchorY:LVH(4),x0:axRight,color:'#ff8a80',highlight:true,
          text:trQ24('1. 定態免補光子（錯選 D！）','1. Staying needs 0 photons (D✗)','1. 定态免补光子（错选 D！）'),
          shortText:trQ24('1. 定態 ΔE=0 免補光（D✗）','1. Stationary ΔE=0 (D✗)','1. 定态 ΔE=0 免补光（D✗）'),
          sub:trQ24('n = 定值 → ΔE = 0 不輻射','n = const → ΔE = 0, no radiation','n = 定值 → ΔE = 0 不辐射')},
        {y:76,anchorY:LVH(3),x0:axRight,color:'#6fe0a8',
          text:trQ24('2. 單電子多跳法 → 多波長（B✓）','2. 1 e^-, many jumps → many λ (B✓)','2. 单电子多跳法 → 多波长（B✓）'),
          shortText:trQ24('2. 多種跳法 → 多波長（B✓）','2. Many jumps → many λ (B✓)','2. 多种跳法 → 多波长（B✓）'),
          sub:'E_γ = E_{high} − E_{low} = hc/λ'},
        {y:122,anchorY:LVH(2),x0:axRight,color:'#ffd97d',
          text:trQ24('3. 吸收特定能量 → 往上跳（A、C✓）','3. Absorb ΔE → jump up (A, C✓)','3. 吸收特定能量 → 往上跳（A、C✓）'),
          shortText:trQ24('3. 吸收 ΔE → 往上跳（A,C✓）','3. Absorb ΔE → up (A,C✓)','3. 吸收 ΔE → 往上跳（A,C✓）'),
          sub:'n_{low} → n_{high} (ΔE > 0)'},
        {y:168,anchorY:LVH(1),x0:axRight,color:'#7ef3df',
          text:trQ24('4. 高能階不穩 → 往下放光（E✓）','4. Drop down → emit photon (E✓)','4. 高能级不稳 → 往下放光（E✓）'),
          shortText:trQ24('4. 往下跳放出光子（E✓）','4. Drop → photon (E✓)','4. 往下跳放出光子（E✓）'),
          sub:'E_n = −13.6 / n^{2} eV'},
        {y:214,anchorY:202,x0:narrow?170:188,color:s.lines.size>=3?'#6fe0a8':'#b7a6e8',
          text:trQ24('5. 發射光譜（已集 '+s.lines.size+'/3 條）','5. Emitted lines ('+s.lines.size+'/3)','5. 发射光谱（已集 '+s.lines.size+'/3 条）'),
          shortText:trQ24('5. 光譜線 '+s.lines.size+'/3（656, 122nm）','5. Lines '+s.lines.size+'/3 (656, 122nm)','5. 光谱线 '+s.lines.size+'/3（656, 122nm）'),
          sub:'3→2: 656 nm · 2→1: 122 nm'}
      ];
      ExamExplodeKit.drawCalloutRows(g,rows,ez,{canvas:g.canvas,bx:narrow?184:206,bw:narrow?270:248,bh:36});
      return;
    }

    // 情境 3：手機窄版 mount2DStage（卡片排在畫布正下方）或未拆解全寬 2D 畫面 —— 舒展鋪滿 460×250！
    drawPrecisionLadder(g,50,180,s,{showEvUnit:true,fsN:12.5,fsEv:11.5,inlineMyth:false});
    line(g,238,18,238,210,'rgba(53,80,95,0.65)',1);

    // 右上半：波耳定態圓軌道示意圖（開啟選 D 迷思時顯示外來光子遭紅叉擋下，右側文字嚴格收在 x<=452 內）
    drawMiniBohr(g,288,64,36,s.n,s.feedMyth,false);
    if(s.feedMyth){
      label(g,trQ24('選 D：待著免補光子','D myth: 0 photons','选 D：待着免补光子'),334,48,C.red,12,'left');
      sci(g,'n = const → ΔE = 0',334,68,C.gold,11.5);
      label(g,trQ24('定態不輻射（D 錯）','No radiation (D✗)','定态不辐射（D 错）'),334,88,C.white,11.5,'left');
    }else if(s.last){
      const [a,b,nm]=s.last,dE=Math.abs(P.level(a)-P.level(b)),jCol=b<a?hue(nm):C.gold;
      label(g,a+' → '+b+' ('+dE.toFixed(2)+' eV)',334,48,jCol,12.5,'left');
      label(g,(b<a?trQ24('放出 ','Emit ','放出 '):trQ24('吸收 ','Absorb ','吸收 '))+Math.round(nm)+' nm',334,68,jCol,12.5,'left');
      sci(g,'E_{'+s.n+'} = '+P.level(s.n).toFixed(2)+' eV',334,88,C.teal,11.5);
    }else{
      label(g,trQ24('定態軌道 n='+s.n,'Bohr state n='+s.n,'定态轨道 n='+s.n),334,48,C.teal,12.5,'left');
      sci(g,'E_{'+s.n+'} = '+P.level(s.n).toFixed(2)+' eV',334,68,C.white,11.5);
      label(g,trQ24('待著不輻射不吸收','No EM radiation','待着不辐射不吸收'),334,88,C.faint,11,'left');
    }

    // 右下半：寬版彩色對數發射光譜條（90–2000 nm）與已亮波長刻度
    label(g,trQ24('發射光譜線（90–2000 nm）','Emission spectrum (90–2000 nm)','发射光谱线（90–2000 nm）'),250,126,C.white,12,'left');
    stripRange(g,250,198,144,20,[...s.lines],true,true);
    if(!hasOverlay){
      label(g,trQ24('已收集不同譜線：','Distinct lines: ','已收集不同谱线：')+s.lines.size+' / 3',250,204,s.lines.size>=3?C.green:C.white,13.5,'left');
    }
  }

  function buildQ24Callouts(s,ez,wide){
    const tr2=trQ24;
    if(ez<=0.04){
      const anchor1=wide?[s.n===1?216:198,LVH(s.n)]:(s.feedMyth?[288,64]:[118,LVH(s.n)]);
      const card1={
        pos:anchor1,
        color:s.feedMyth?'#ff8a80':'#7ef3df',
        highlight:true,
        title:tr2(
          '目前定態 n='+s.n+(s.feedMyth?'（選 D 迷思）':'（穩定軌道）'),
          'Stationary n='+s.n+(s.feedMyth?' (choice D myth)':''),
          '目前定态 n='+s.n+(s.feedMyth?'（选 D 迷思）':'（稳定轨道）')
        ),
        formula:'E_'+s.n+'='+P.level(s.n).toFixed(2)+'\\text{ eV}',
        sub:s.feedMyth
          ?tr2('免補光子（D 錯）','needs 0 photons (D✗)','免补光子（D 错）')
          :tr2('待著不輻射','no radiation','待着不辐射')
      };
      let card2;
      if(s.last){
        const [a,b,nm]=s.last,dE=Math.abs(P.level(a)-P.level(b));
        card2={
          pos:wide?[216,194]:[320,148],
          color:b<a?hue(nm):'#ffd97d',
          title:a+' \u2192 '+b+(b<a
            ?tr2(' 放出光子（'+s.lines.size+'/3）',' emission ('+s.lines.size+'/3)',' 放出光子（'+s.lines.size+'/3）')
            :tr2(' 吸收能量（'+s.lines.size+'/3）',' absorption ('+s.lines.size+'/3)',' 吸收能量（'+s.lines.size+'/3）')),
          formula:'\\Delta E='+dE.toFixed(2)+'\\text{ eV},\\;\\lambda\\approx'+Math.round(nm)+'\\text{ nm}'
        };
      }else{
        card2={
          pos:wide?[216,194]:[320,148],
          color:s.lines.size>=3?'#6fe0a8':'#ffd97d',
          title:tr2('發射光譜紀錄（已集 '+s.lines.size+'/3 條）','Emitted lines ('+s.lines.size+'/3)','发射光谱纪录（已集 '+s.lines.size+'/3 条）'),
          formula:'\\Delta E=hc/\\lambda',
          sub:tr2('先升能階再往下跳','jump up then drop','先升能级再往下跳')
        };
      }
      return [card1,card2];
    }

    // 拆解態：5 張單行零折行 KaTeX 浮標卡（寬版錨點全停在右側空白走廊、Y 嚴格單調零交叉且零穿字；窄版 5 圓章間距 >=56px 零重疊）
    return [
      {
        pos:wide?[204,38]:[288,64],
        color:'#ff8a80',
        highlight:true,
        title:tr2('定態待著免補光子（錯選 D！）','Staying needs 0 photons (D false!)','定态待着免补光子（错选 D！）'),
        formula:'n=\\mathrm{const}\\Rightarrow\\Delta E=0',
        sub:tr2('不輻射電磁波','no EM waves','不辐射电磁波')
      },
      {
        pos:wide?[198,LVH(3)]:[136,LVH(3)],
        color:'#6fe0a8',
        title:tr2('1 顆電子多種跳法 → 多波長（B✓）','1 e^{-}, many jumps \u2192 many \u03bb (B✓)','1 颗电子多种跳法 → 多波长（B✓）'),
        formula:'E_\\gamma=E_{\\rm high}-E_{\\rm low}=hc/\\lambda'
      },
      {
        pos:wide?[198,LVH(2)]:[76,LVH(2)],
        color:'#ffd97d',
        title:tr2('吸收特定能量 → 往上跳（A、C✓）','Absorb \u0394E \u2192 jump up (A, C✓)','吸收特定能量 → 往上跳（A、C✓）'),
        formula:'n_{\\rm low}\\to n_{\\rm high}\\;(\\Delta E>0)'
      },
      {
        pos:wide?[152,148]:[142,LVH(1)],
        color:'#7ef3df',
        title:tr2('高能階不穩 → 往下跳放光（E✓）','Drop down \u2192 emit photon (E✓)','高能级不稳 → 往下跳放光（E✓）'),
        formula:'E_n=-13.6/n^2\\;\\text{eV}',
        sub:tr2('高處不勝寒','unstable top','高处不胜寒')
      },
      {
        pos:wide?[216,194]:[320,148],
        color:s.lines.size>=3?'#6fe0a8':'#b7a6e8',
        title:tr2('發射光譜線（已集 '+s.lines.size+'/3 條）','Emitted lines ('+s.lines.size+'/3 collected)','发射光谱线（已集 '+s.lines.size+'/3 条）'),
        formula:'3\\!\\to\\!2:656\\text{nm},\\;2\\!\\to\\!1:122\\text{nm}'
      }
    ];
  }

  ExamScene.add(24,{
    state:()=>({row:'',id:'',part:0,t:0,hands:false,n:1,last:null,lines:new Set(),feedMyth:false,exploded:false,explodeK:0,stage2dOverlay:false,stage2dWide:false}),
    paint,
    preview(g){K.boost(1.45,()=>{levels(g,70,204);electron(g,138,LV(1));jump(g,106,1,3,1,0);jump(g,166,3,1,1,103);});
      label(g,T('氫原子','Hydrogen'),250,48,C.gold,25);sci(g,'E_{n} = −13.6 / n^{2} eV',250,100,C.white,23);K.boost(1.45,()=>strip(g,160,[656,486,122,103]));},
    lesson(s,p,part,t){s.row=p.row;s.id=p.id;s.part=part;s.t=t;},
    interactive({s,canvas,controls,btn,toggle,complete,render,root}){
      s.hands=true;
      let stage2d=null;
      const tr2=trQ24;
      const styleBtn=b=>{if(b&&b.style){b.style.minHeight='44px';b.style.minWidth='44px';}};
      const syncStage2D=()=>{
        if(stage2d){
          if(typeof stage2d.requestRender==='function')stage2d.requestRender();
          else if(typeof stage2d.syncCallouts==='function')stage2d.syncCallouts();
        }
      };
      const renderAll=()=>{
        render();
        syncStage2D();
      };

      const expLabels={
        off:['拆解能階與定態判準','Explode levels & rules','拆解能级与定态判准'],
        on:['組回能階躍遷圖','Collapse level diagram','组回能级跃迁图']
      };
      const exploder=(typeof window!=='undefined'&&window.ExamExplodeKit&&typeof ExamExplodeKit.bindExploder==='function')
        ?ExamExplodeKit.bindExploder({
            s:s,
            btn:btn,
            T:tr2,
            root:root,
            id:'q24-explode',
            labels:expLabels,
            render:renderAll
          })
        :null;
      const expBtn=exploder?exploder.button:btn(tr2(expLabels.off[0],expLabels.off[1],expLabels.off[2]),b=>{
        s.exploded=!s.exploded;s.explodeK=s.exploded?1:0;
        b.setAttribute('aria-pressed',String(s.exploded));
        b.textContent=s.exploded?tr2(expLabels.on[0],expLabels.on[1],expLabels.on[2]):tr2(expLabels.off[0],expLabels.off[1],expLabels.off[2]);
        renderAll();
      });
      if(expBtn){expBtn.id='q24-explode';styleBtn(expBtn);expBtn.style.fontWeight='700';}

      function go(n){
        if(n===s.n)return;
        const {wavelength}=P.emission(Math.max(n,s.n),Math.min(n,s.n));
        s.last=[s.n,n,wavelength];
        if(n<s.n)s.lines.add(Math.round(wavelength));
        s.n=n;
        if(LabSettings.get('sound'))LabSound.tone({freq:n<s.last[0]?660:420,dur:.12,type:'sine',gain:.12});
        if(s.lines.size>=3)complete();
        buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i+1===n)));
        syncStage2D();
      }

      const buttons=[1,2,3,4].map(n=>{
        const b=btn(tr2('到 n='+n,'To n='+n,'到 n='+n),()=>go(n));
        b.setAttribute('aria-pressed',String(n===1));
        styleBtn(b);
        return b;
      });

      const clearBtn=btn(tr2('清除光譜','Clear lines','清除光谱'),()=>{
        s.lines.clear();s.last=null;syncStage2D();
      });
      styleBtn(clearBtn);

      const mythBtn=toggle
        ?toggle('待著也補光子？（選 D）','Feed photons to stay? (D)',v=>{s.feedMyth=v;syncStage2D();})
        :btn(tr2('待著也補光子？（選 D）','Feed photons to stay? (D)','待着也补光子？（选 D）'),b=>{
            s.feedMyth=!s.feedMyth;
            b.setAttribute('aria-pressed',String(s.feedMyth));
            syncStage2D();
          });
      if(mythBtn){mythBtn.setAttribute('aria-pressed',String(!!s.feedMyth));styleBtn(mythBtn);}

      if(typeof window!=='undefined'&&window.ExamExplodeKit&&typeof ExamExplodeKit.mount2DStage==='function'){
        stage2d=ExamExplodeKit.mount2DStage({
          root:root,
          canvas2D:canvas,
          controls:controls,
          state:s,
          T:tr2,
          id:'q24-2d',
          logicalWidth:460,
          logicalHeight:250,
          explodeBtn:exploder||expBtn,
          hint:['點擊能階線或下方按鈕讓電子躍遷','Click a level line or button below to jump','点击能级线或下方按钮让电子跃迁'],
          onLayoutChange:()=>render(),
          getCallouts:({ez,wide})=>buildQ24Callouts(s,typeof ez==='number'?ez:(s.explodeK||0),wide!==false)
        });
      }

      const syncLang=()=>{
        if(!exploder&&expBtn){
          expBtn.textContent=s.exploded?tr2(expLabels.on[0],expLabels.on[1],expLabels.on[2]):tr2(expLabels.off[0],expLabels.off[1],expLabels.off[2]);
        }
        buttons.forEach((b,i)=>{b.textContent=tr2('到 n='+(i+1),'To n='+(i+1),'到 n='+(i+1));});
        if(clearBtn)clearBtn.textContent=tr2('清除光譜','Clear lines','清除光谱');
        if(mythBtn)mythBtn.textContent=tr2('待著也補光子？（選 D）','Feed photons to stay? (D)','待着也补光子？（选 D）');
        if(canvas)canvas.setAttribute('aria-label',tr2('點能階讓電子跳','Click levels to make the electron jump','点能级让电子跳'));
        renderAll();
      };
      addEventListener('lab:langchange',syncLang);
      addEventListener('lab:settingschange',syncLang);
      addEventListener('lab:themechange',renderAll);

      return {
        hit:(x,y)=>{
          const maxHitX=(s.stage2dOverlay&&s.stage2dWide)?234:(!s.stage2dOverlay&&(s.explodeK||0)>0.1)?190:236;
          if(x<10||x>maxHitX||y<LVH(5)-12||y>LVH(1)+26)return null;
          let best=1;
          for(let n=2;n<=4;n++)if(Math.abs(LVH(n)-y)<Math.abs(LVH(best)-y))best=n;
          go(best);renderAll();return null;
        },
        move:()=>{}
      };
    },
    read(s,output){
      const tr2=trQ24;
      const emittedTxt=s.lines.size
        ?tr2('已放出：','Emitted: ','已放出：')+[...s.lines].sort((a,b)=>b-a).map(nm=>nm+' nm').join(tr2('、',', ','、'))
        :tr2('先點高一點的能階吸收能量，再點低的放出光子。','Click a higher level to absorb, then a lower one to emit.','先点高一点的能级吸收能量，再点低的放出光子。');
      const stateTxt='　E<sub>'+s.n+'</sub> = <b>'+P.level(s.n).toFixed(2)+' eV</b>'+(s.feedMyth
        ?'　<b>'+tr2('（選 D 迷思：定態 ΔE = 0 不輻射，待著不用持續補光子！）','(Choice D myth: stationary state has ΔE = 0 and needs no steady photon supply!)','（选 D 迷思：定态 ΔE = 0 不辐射，待着不用持续补光子！）')+'</b>'
        :'');
      const expTxt=s.exploded
        ?'<br>'+tr2(
          '分層拆解：波耳定態假設指出電子待在特定能階（n = 定值，ΔE = 0）時不輻射亦不吸收電磁波，無須持續提供光子（故 D 錯誤）；而單一電子在不同能階間有多種躍遷組合（E<sub>γ</sub> = E<sub>高</sub> − E<sub>低</sub> = hc/λ），往上跳需吸收特定能量（A、C 正確），高能階不穩掉回低能階時則放出對應波長的光子（B、E 正確）。',
          'Exploded summary: Bohr’s stationary-state postulate states that an electron staying on level n (ΔE = 0) neither radiates nor absorbs EM waves, requiring zero photon supply to remain there (so D is false); meanwhile, a single electron can jump across multiple level pairs (E<sub>γ</sub> = E<sub>high</sub> − E<sub>low</sub> = hc/λ), absorbing energy to jump up (A, C true) and emitting photons of distinct wavelengths when dropping down (B, E true).',
          '分层拆解：玻尔定态假设指出电子待在特定能级（n = 定值，ΔE = 0）时不辐射亦不吸收电磁波，无须持续提供光子（故 D 错误）；而单一电子在不同能级间有多种跃迁组合（E<sub>γ</sub> = E<sub>高</sub> − E<sub>低</sub> = hc/λ），往上跳需吸收特定能量（A、C 正确），高能级不稳掉回低能级时则放出对应波长的光子（B、E 正确）。'
        )
        :'';
      const html=emittedTxt+stateTxt+expTxt;
      if(output._lastHtml!==html){output._lastHtml=html;output.innerHTML=html;}
    }
  });
})();
/* tracks:start（build_tracks.py 產生，勿手改） */
ExamTracks.Q24=[
 {
  "id": "Q24_06",
  "row": "wrong",
  "duration": 5.82,
  "disp": "選 B 的人想：氫原子只有 1 個電子，那它一次只能放出一種光吧？",
  "en": "Those who chose B thought: hydrogen has only 1 electron, so it can only emit one kind of light at a time, right?"
 },
 {
  "id": "Q24_07",
  "row": "flip",
  "duration": 4.89,
  "disp": "電子只有一個沒錯，可是它有好多層能階可以跳。",
  "en": "Yes, just one electron, but it has many levels to jump between."
 },
 {
  "id": "Q24_08",
  "row": "flip",
  "duration": 9.76,
  "disp": "從第 3 層跳到第 2 層，放出一種顏色；從第 3 層直接跳到第 1 層，又是另一種；也可以先 3 到 2、再 2 到 1，連放兩顆。",
  "en": "Level 3 to level 2 gives one color; 3 straight to 1 gives another; or 3 to 2, then 2 to 1, emitting two photons in a row."
 },
 {
  "id": "Q24_09",
  "row": "flip",
  "duration": 5.31,
  "disp": "每一種跳法，能量差不一樣，光子的波長就不一樣，所以 B 是對的。",
  "en": "Each jump has a different energy difference, so a different photon wavelength. B is right."
 },
 {
  "id": "Q24_10",
  "row": "cold",
  "duration": 3.29,
  "disp": "那電子跳上去以後，為什麼又會掉下來？",
  "en": "So once an electron jumps up, why does it fall back down?"
 },
 {
  "id": "Q24_11",
  "row": "cold",
  "duration": 2.89,
  "disp": "我上課講過：高處不勝寒。",
  "en": "As I said in class: it's cold up at the top."
 },
 {
  "id": "Q24_12",
  "row": "cold",
  "duration": 7.62,
  "disp": "能量越高的狀態越不穩定，電子跳上去以後，很快又掉回比較低的能階，掉下來就放出光子。",
  "en": "Higher-energy states are less stable; after jumping up, the electron soon drops to a lower level, emitting a photon as it falls."
 },
 {
  "id": "Q24_15",
  "row": "solve",
  "duration": 0.88,
  "disp": "錯的是 D。",
  "en": "The wrong one is D."
 },
 {
  "id": "Q24_16",
  "row": "solve",
  "duration": 10.9,
  "disp": "我上課講波耳模型，第一個假設的關鍵字叫做定態：電子在特定的軌道上，不會輻射出電磁波，當然也不會吸收電磁波。",
  "en": "When I teach the Bohr model, the key word in the first postulate is stationary state: in an allowed orbit, the electron neither radiates nor absorbs electromagnetic waves."
 },
 {
  "id": "Q24_17",
  "row": "solve",
  "duration": 4.2,
  "disp": "所以電子待在能階上，不需要外界一直補充能量。",
  "en": "So an electron sitting on a level needs no constant energy supply from outside."
 },
 {
  "id": "Q24_18",
  "row": "solve",
  "duration": 4.85,
  "disp": "外界給光子，是讓它跳上去用的，不是讓它待著用的。",
  "en": "Photons from outside are for jumping up, not for staying put."
 },
 {
  "id": "Q24_19",
  "row": "joke",
  "duration": 4.65,
  "disp": "電子待在能階上，不用一直餵它光子，它又不是寵物。",
  "en": "You don't have to keep feeding it photons. It's not a pet."
 },
 {
  "id": "Q24_20",
  "row": "others",
  "duration": 6.88,
  "disp": "A、C、E 都是對的：電子可以在不同能階；吸收能量往上跳；往下跳放出光子。",
  "en": "A, C, and E are all right: electrons can sit on different levels, absorb energy to jump up, and emit photons coming down."
 },
 {
  "id": "Q24_21",
  "row": "others",
  "duration": 0.94,
  "disp": "答案 D。",
  "en": "The answer is D."
 },
 {
  "id": "Q24_22",
  "row": "trick",
  "duration": 6.1,
  "disp": "秒殺口訣：往上跳要吸能量，往下跳放光子，待著不用付錢。",
  "en": "The shortcut: jumping up costs energy, dropping down releases a photon, and staying put is free."
 }
];
/* tracks:end */
