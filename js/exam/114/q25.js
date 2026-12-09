/* 114 學測第 25 題：電子雙狹縫（單選 D，答對率 74%）。內容由 compose.py 和 tracks 合併。 */
(() => {
  const S=String.raw, K=ExamScene.kit, {T,sci,label,line,arrow,box,mark,seg}=K, C=K.colors, P=ExamPhysics;
  const CLOUD=P.electrons(4000,7); // 固定的一群電子落點（u：條紋單位、v：0..1 高度）
  // 五種圖樣，對齊大考中心 114 原卷第 25 題實驗影像特徵；畫在 (x,y,w,h) 的黑框裡
  function pattern(g,i,x,y,w,h,n=2600){
    g.save();g.beginPath();g.rect(x,y,w,h);g.clip();g.fillStyle='#050709';g.fillRect(x,y,w,h);
    const cx=x+w/2,cy=y+h/2,R=Math.min(w,h);
    if(i===0){ // (A) 斜向平行排列的規則晶格亮點＋中央擋頭與右下延伸暗色擋桿
      const bg=g.createRadialGradient(cx,cy,1,cx,cy,R*.48);bg.addColorStop(0,'rgba(235,240,245,0.28)');bg.addColorStop(.52,'rgba(170,182,192,0.10)');bg.addColorStop(1,'rgba(0,0,0,0)');
      g.fillStyle=bg;g.fillRect(x,y,w,h);
      for(let a=-7;a<=7;a++)for(let b=-7;b<=7;b++){
        if(!a&&!b)continue;
        const u=a*.104+b*.046,v=-a*.048+b*.110;
        const px=cx+u*R*1.06,py=cy+v*R*1.06;
        const dist=Math.hypot(a,b),strong=((a-b)%2===0);
        const al=Math.max(.06,(strong?.96:.62)-dist*.102);
        const r=Math.max(.6,(strong?2.25:1.35)-dist*.18);
        if(strong&&dist<4.2){
          g.fillStyle='rgba(235,242,248,'+(al*.28).toFixed(2)+')';
          g.beginPath();g.arc(px,py,r*2.2,0,Math.PI*2);g.fill();
        }
        g.fillStyle='rgba(242,246,250,'+al.toFixed(2)+')';
        g.beginPath();g.arc(px,py,r,0,Math.PI*2);g.fill();
      }
      // 中央漫射小亮暈與往右下延伸的暗色遮光擋桿（beam stop）
      g.fillStyle='rgba(255,255,255,0.75)';g.beginPath();g.arc(cx-1.3,cy-1.1,2.6,0,Math.PI*2);g.fill();
      line(g,cx,cy,x+w*.98,y+h*.88,'rgba(215,225,232,0.45)',3.2);
      line(g,cx,cy,x+w*.98,y+h*.88,'#06080b',2.4);
      g.fillStyle='#080b0f';g.beginPath();g.arc(cx+.6,cy+.5,2.3,0,Math.PI*2);g.fill();
    }else if(i===1){ // (B) 十字形與方格排列的亮點
      for(let a=-6;a<=6;a++)for(let b=-5;b<=5;b++){
        const main=Math.abs(a)<=1||Math.abs(b)<=1;
        const dist=Math.hypot(a,b),al=main?Math.max(.18,.95-dist*.12):Math.max(.06,.32-dist*.045);
        const r=main?Math.max(.8,2.1-dist*.18):.8;
        g.fillStyle='rgba(238,243,246,'+al.toFixed(2)+')';
        g.beginPath();g.arc(cx+a*w*.065,cy+b*h*.082,r,0,Math.PI*2);g.fill();
      }
      const cg=g.createRadialGradient(cx,cy,0,cx,cy,R*.13);cg.addColorStop(0,'#ffffff');cg.addColorStop(1,'rgba(255,255,255,0)');
      g.fillStyle=cg;g.beginPath();g.arc(cx,cy,R*.13,0,Math.PI*2);g.fill();
    }else if(i===2){ // (C) 同心圓環
      const glow=g.createRadialGradient(cx,cy,0,cx,cy,R*.22);glow.addColorStop(0,'#ffffff');glow.addColorStop(.55,'rgba(240,245,248,0.65)');glow.addColorStop(1,'rgba(240,245,248,0)');
      g.fillStyle=glow;g.fillRect(x,y,w,h);
      for(const [r,lw,a] of [[.24,3.0,.86],[.33,1.9,.60],[.41,2.2,.75],[.50,1.3,.40],[.59,1.1,.26]]){
        g.beginPath();g.arc(cx,cy,R*r,0,Math.PI*2);g.strokeStyle='rgba(238,243,247,'+a+')';g.lineWidth=lw;g.stroke();
      }
    }else if(i===3){ // (D) 顆粒狀亮點排成平行條紋（保留真實實驗背景雜訊顆粒感）
      const bgR=P.random(19),bgN=Math.round(Math.min(n,2600)*.22);
      g.fillStyle='rgba(210,220,228,0.46)';
      for(let j=0;j<bgN;j++)g.fillRect(x+bgR()*w-.5,y+bgR()*h-.5,1.1,1.1);
      g.fillStyle='rgba(236,243,247,0.80)';
      for(const [u,v] of CLOUD.slice(0,n)){
        g.fillRect(cx+u/4.5*w/2-.55,y+v*h-.55,1.15,1.15);
      }
    }else{ // (E) 單一條亮帶
      const barW=Math.max(2.6,w*.036);
      if(n>=1600){
        g.fillStyle='rgba(255,255,255,0.20)';g.fillRect(cx-barW*.8,y+h*.03,barW*1.6,h*.94);
        g.fillStyle='#ffffff';g.fillRect(cx-barW/2,y+h*.03,barW,h*.94);
      }else{
        const r=P.random(3);g.fillStyle='#f4f8fa';
        for(let j=0;j<n*.6;j++)g.fillRect(cx+(r()-.5)*barW*1.2-.65,y+(.03+r()*.94)*h-.65,1.3,1.3);
      }
    }
    g.restore();
  }
  Exam114.add(25,{
    lab:'slit-interference',labName:['雙狹縫干涉與單狹縫繞射','Double-slit interference and single-slit diffraction'],
    ask:['科學家進行電子雙狹縫實驗，成功觀測到電子經過雙狹縫後產生干涉分布，其圖樣與光通過雙狹縫後的干涉圖樣類似，證明了粒子也具有波動性。下列何者最可能為科學家觀察到大量電子經過雙狹縫後的干涉分布？','Scientists performed the electron double-slit experiment and observed an interference distribution similar to that of light through a double slit, showing that particles also behave as waves. Which is most likely the distribution observed after a large number of electrons pass through the double slit?'],
    choices:[['規則排列的亮點（中央有擋板）','A regular array of spots (with a beam stop)'],['十字形排列的亮點','Spots arranged in a cross'],['同心圓環','Concentric rings'],['顆粒狀亮點排成平行條紋','Grainy dots forming parallel fringes'],['單一條亮帶','A single bright band']],
    choiceArt(canvas,i){const r=canvas.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(r.width*d);canvas.height=Math.round(r.height*d);const g=canvas.getContext('2d');g.scale(d,d);pattern(g,i,0,0,r.width,r.height,1800);},
    key:'D',rate:74,shares:[3,11,8,74,5],
    hint:['雙狹縫只有「一個方向」排著兩條縫，條紋該長什麼樣子？電子又是一顆一顆打到屏上的。','A double slit has two slits side by side in one direction. What shape should the fringes have? And electrons arrive one at a time.'],
    hands:['一顆一顆發射電子','Fire electrons one by one'],mid:'solve',
    caption:['電子一顆一顆打上屏幕','Electrons arriving one at a time'],
    focus:/雙狹縫|干涉|繞射|二維|平行|一顆一顆|亮點|條紋|粒子|波動性|波的|物質波|明暗相間|double slit|interference|diffraction|two-dimensional|parallel|one (?:at a time|by one)|dots?|fringes|particles?|wave\w*|matter wave/i,
    groups:{wrong:['整齊的亮點不是雙狹縫','Neat spots are not a double slit'],solve:['一顆一顆打上去','One electron at a time'],dual:['波粒二象性','Wave–particle duality'],joke:['一群才看得出規矩','Only a crowd shows the pattern'],trick:['口訣','The rule']},
    board:{wrong:S`A,\,B,\,C:\ \text{2-D}`,solve:S`\boxed{D}`,dual:S`\lambda=\dfrac{h}{p}`,trick:S`1\ e^-\ \to\ \bullet,\qquad N\ e^-\ \to\ \|\;\|\;\|`},
    specific:{}
  });
  function slits(g,x,top,bottom){
    g.save();
    const plate=g.createLinearGradient(x-5,0,x+5,0);
    plate.addColorStop(0,'#465c69');plate.addColorStop(.45,'#b8d0dc');plate.addColorStop(1,'#324550');
    const mid=(top+bottom)/2;
    g.fillStyle=plate;
    g.fillRect(x-4.5,top,9,mid-18-top);
    g.fillRect(x-4.5,mid-10,9,20);
    g.fillRect(x-4.5,mid+18,9,bottom-(mid+18));
    g.strokeStyle='rgba(126,243,223,0.55)';g.lineWidth=1;
    g.strokeRect(x-4.5,mid-18,9,8);g.strokeRect(x-4.5,mid+10,9,8);
    g.restore();
  }
  function gun(g,x,y){
    g.save();
    const body=g.createLinearGradient(x-32,y-13,x-32,y+13);
    body.addColorStop(0,'#7cb8f2');body.addColorStop(.45,'#356ca6');body.addColorStop(1,'#183657');
    box(g,x-31,y-12.5,32,25,6,body,'#9ad0ff',1.2);
    const noz=g.createLinearGradient(x,y-5,x,y+5);
    noz.addColorStop(0,'#e2f3ff');noz.addColorStop(1,'#6ba4cf');
    g.fillStyle=noz;g.fillRect(x,y-4.5,9,9);
    const gl=g.createRadialGradient(x+10,y,1,x+10,y,12);
    gl.addColorStop(0,'rgba(140,225,255,0.75)');gl.addColorStop(1,'rgba(140,225,255,0)');
    g.fillStyle=gl;g.beginPath();g.arc(x+10,y,12,0,Math.PI*2);g.fill();
    K.dot(g,x-21,y,3.2,'#ffd97d');
    g.restore();
  }
  function paint(g,s){
    const r=s.row,k=s.part,id=s.id;
    if(s.hands)return hands(g,s);
    if(r==='wrong'){
      if(id==='Q25_08'){pattern(g,1,150,30,220,190);label(g,T('一格一格很整齊……','Neat and regular…'),260,240,C.white,15,'center');label(g,T('像干涉？','interference?'),390,60,C.red,18);return;}
      if(id==='Q25_09'){[0,1,2].forEach(i=>{pattern(g,i,14+i*148,52,136,110);label(g,'ABC'[i],82+i*148,182,C.red,20,'center');});
        label(g,T('晶體、網格這類二維結構的繞射','Diffraction by 2-D structures: crystals, grids'),230,226,C.white,15,'center');return;}
      gun(g,40,125);slits(g,170,40,210);arrow(g,52,125,150,125,C.faint,1.5,7);
      pattern(g,3,290,36,140,180,3200);label(g,T('一條一條平行','parallel fringes'),360,236,C.teal,15,'center');label(g,T('雙狹縫','double slit'),170,232,C.faint,13,'center');
      return;
    }
    if(r==='solve'){
      if(id==='Q25_14'){pattern(g,4,110,30,160,180,2600);mark(g,320,96,false,16);label(g,T('E：只有一條亮帶','E: one bright band'),296,148,C.red,17);label(g,T('沒有明暗相間','no light-dark pattern'),296,176,C.faint,15);return;}
      if(id==='Q25_15'){pattern(g,3,150,30,160,180,3600);label(g,T('答案 D','Answer D'),326,120,C.green,26);mark(g,438,112,true,11);return;}
      const n=id==='Q25_11'?Math.round(1+30*k):id==='Q25_12'?Math.round(30+3500*k*k):3600;
      gun(g,40,125);slits(g,120,40,210);
      // 正在飛的一顆
      const fly=(s.t*1.7)%1;K.dot(g,52+(260-52)*fly,125+(CLOUD[Math.floor(s.t*1.7)%400][1]-.5)*120*fly,3,'#cfe4ff');
      pattern(g,3,260,30,170,190,n);label(g,n+T(' 顆',' electrons'),345,240,C.faint,14,'center');
      if(id==='Q25_12'){label(g,n<200?T('一個亮點＝粒子','a dot = a particle'):T('聚成條紋＝波','fringes = a wave'),140,24,n<200?C.gold:C.teal,16,'center');}
      if(id==='Q25_13'){label(g,T('D 就是這樣','That is D'),140,24,C.green,17,'center');}
      return;
    }
    if(r==='dual'){
      const col=(x,title,a,b,c)=>{label(g,title,x,52,c,22,'center');label(g,a,x,96,C.white,17,'center');label(g,'+',x,126,C.faint,17,'center');label(g,b,x,156,C.gold,17,'center');};
      col(120,T('光','Light'),T('原本以為是波','thought a wave'),T('也有粒子性','also a particle'),'#ffe27a');
      col(340,T('電子','Electron'),T('原本以為是粒子','thought a particle'),T('也有波動性','also a wave'),'#7fb6ff');
      line(g,230,30,230,170,'#35505f');
      if(id==='Q25_17'){pattern(g,3,150,182,160,56,1200);label(g,T('證據','evidence'),326,216,C.teal,15);}
      return;
    }
    if(r==='joke'||r==='trick'){
      box(g,40,40,150,170,8,'#03080c');K.dot(g,118,126,2,'#e8f0f2');label(g,T('一顆','one'),115,232,C.gold,17,'center');
      pattern(g,3,260,40,160,170,3200);label(g,T('一群','a crowd'),340,232,C.teal,17,'center');
      if(r==='trick'){label(g,T('粒子','particle'),115,28,C.gold,16,'center');label(g,T('波','wave'),340,28,C.teal,16,'center');}
      else if(id==='Q25_19'){box(g,214,96,32,32,16,'#ffd17e22','#ffd17e');line(g,230,112,230,101,C.gold,2);line(g,230,112,238,116,C.gold,2);label(g,T('第一節','1st period'),230,150,C.gold,12,'center');}
      return;
    }
  }
  // ── 114-Q25 動手驗證區升級：?webgl=0 2D 五層拆解退路 ＋ Blender GLB 真 3D 旋轉拆解舞台（靜止 0 fps，100% 不動詳解錄影與選項圖） ──
  const clamp=(v,lo,hi)=>v<lo?lo:v>hi?hi:v;
  function handsExploded2D(g,s,ez){
    const lerp=(a,b)=>a+(b-a)*ez;
    const y1=lerp(56,27), y2=lerp(90,75), y3=125, y4=lerp(160,174), y5=lerp(200,222);
    const hasKit=typeof window!=='undefined'&&window.ExamExplodeKit;
    if(hasKit&&typeof window.ExamExplodeKit.drawAxisGuide==='function'){
      window.ExamExplodeKit.drawAxisGuide(g,96,y1+12,y5-12,ez,C.teal);
    }

    // 1. 電子槍單顆發射粒子性
    g.save();
    g.translate(46,y1);g.scale(0.75,0.75);g.translate(-46,-y1);gun(g,46,y1);
    g.restore();
    line(g,58,y1,126,y1,C.gold,1.4,[3,3]);
    K.dot(g,94,y1,2.6,'#ffd97d');
    box(g,132,y1-12,48,24,4,'#03080c','#35505f');
    K.dot(g,158,y1-2,2.2,'#ffffff');

    // 2. 單一方向雙直縫幾何 vs 錯選 E 單亮帶
    g.save();g.globalAlpha=ez;
    box(g,14,y2-14,168,28,5,'#071a26ee',C.teal,1.1);
    slits(g,52,y2-11,y2+11);
    arrow(g,26,y2,42,y2,C.faint,1.4,5);
    box(g,114,y2-11,56,22,4,'#03080c',C.red,1);
    g.fillStyle='#ffffff';g.fillRect(140,y2-8,4,16);
    mark(g,158,y2,false,5.5);
    g.restore();

    // 3. 物質波雙縫圓弧波前交疊干涉
    g.save();g.globalAlpha=ez;
    box(g,14,y3-14,168,28,5,'#071a26ee','#7fb6ff',1.1);
    g.beginPath();g.rect(16,y3-12,164,24);g.clip();
    for(let r=12;r<=88;r+=13){
      g.strokeStyle='rgba(126,243,223,0.55)';g.lineWidth=1.2;
      g.beginPath();g.arc(36,y3-6,r,-0.45,0.45);g.stroke();
      g.beginPath();g.arc(36,y3+6,r,-0.45,0.45);g.stroke();
    }
    g.restore();

    // 4. 偵測屏大量累積成平行條紋（正解 D✓）
    g.save();g.globalAlpha=ez;
    box(g,14,y4-15,168,30,5,'#03080c',C.green,1.4);
    const hitSrc=s.hits.length>0?s.hits:CLOUD.slice(0,900);
    g.fillStyle=s.hits.length>0?'rgba(236,245,250,0.88)':'rgba(126,243,223,0.35)';
    for(let i=0;i<Math.min(1200,hitSrc.length);i++){
      const [u,v]=hitSrc[i];
      g.fillRect(98+u/4.6*76,y4-12+v*24,1.2,1.2);
    }
    if(s.curve){
      g.beginPath();
      for(let i=0;i<=80;i++){const u=-4.6+9.2*i/80,px=98+u/4.6*76,py=y4+12-P.slit(u)*21;i?g.lineTo(px,py):g.moveTo(px,py);}
      g.strokeStyle='#7dffe0';g.lineWidth=1.8;g.stroke();
    }
    g.restore();

    // 5. A/B/C 二維結構繞射錯選對照
    g.save();g.globalAlpha=ez;
    box(g,14,y5-14,168,28,5,'#16111fee',C.red,1.1);
    [0,1,2].forEach(i=>{
      pattern(g,i,22+i*54,y5-11,42,22,400);
      mark(g,58+i*54,y5-6,false,4.2);
    });
    g.restore();

    const n=s.hits.length;
    const rows=[
      {
        y:y1,x0:182,color:C.gold,
        text:T('1. 單顆發射：每次只留一點','1. Fired one by one: single dot'),
        shortText:T('1. 單顆只留一點（粒子性）','1. 1 e^{-} → 1 dot (particle)'),
        sub:T('1 e^{-} → 1 亮點，展現粒子性','1 e^{-} → 1 localized dot (particle)')
      },
      {
        y:y2,x0:182,color:C.teal,
        text:T('2. 單向雙直縫：平行紋（E✕）','2. 1D double slit: parallel (E✕)'),
        shortText:T('2. 雙直縫 ⇒ 平行紋（E✕）','2. 2 parallel slits (E✕)'),
        sub:T('單一方向並排兩縫，絕非單一亮帶','Two parallel slits, not one single band')
      },
      {
        y:y3,x0:182,color:'#7fb6ff',
        text:T('3. 物質波干涉：波峰波谷疊加','3. Matter-wave interference'),
        shortText:T('3. 物質波 λ = h/p 干涉','3. Matter wave λ = h/p'),
        sub:T('λ = h/p，波程差 Δr = d sinθ 定明暗','λ = h/p, path difference Δr = d sinθ')
      },
      {
        y:y4,x0:182,color:C.green,highlight:true,
        text:T('4. 累積 '+n+' 顆：平行條紋（正解 D✓）','4. N='+n+' dots: parallel fringes (D✓)'),
        shortText:T('4. 顆粒聚成平行紋（正解 D✓）','4. Dots form fringes (key D✓)'),
        sub:T('大量顆粒亮點聚成明暗相間平行直紋','Many grainy dots build parallel fringes')
      },
      {
        y:y5,x0:182,color:C.red,
        text:T('5. 二維結構繞射（A、B、C 皆錯）','5. 2D diffraction (A, B, C wrong)'),
        shortText:T('5. 點陣／圓環為二維繞射（ABC✕）','5. Spots/rings = 2D (ABC✕)'),
        sub:T('晶格點陣與同心環非單向雙狹縫圖樣','Crystal spots & rings are not double-slit')
      }
    ];
    if(hasKit&&typeof window.ExamExplodeKit.drawCalloutRows==='function'){
      window.ExamExplodeKit.drawCalloutRows(g,rows,ez,{bx:194,bw:260});
    }
  }

  function hands(g,s){
    const ez=s.explodeK||0;
    if(ez>.001)return handsExploded2D(g,s,ez);
    gun(g,36,125);slits(g,106,40,210);
    const x0=150,w=290;box(g,x0,22,w,206,4,'#03080c','#35505f');
    for(const [u,v] of s.hits)K.dot(g,x0+w/2+u/4.6*w/2,22+v*206,s.hits.length>800?.9:1.6,'#e8f0f2');
    // 11/21 站長：「疊上理論曲線對比不清楚」→ 疊曲線時先把亮點壓暗，曲線加粗、加黑色外框、拉高到幾乎滿框
    if(s.curve){g.fillStyle='#03080ca6';g.fillRect(x0+1,23,w-2,204);
      g.beginPath();for(let i=0;i<=240;i++){const u=-4.6+9.2*i/240,x=x0+w/2+u/4.6*w/2,y=224-P.slit(u)*150;i?g.lineTo(x,y):g.moveTo(x,y);}
      g.lineJoin='round';g.strokeStyle='#03080c';g.lineWidth=7;g.stroke();g.strokeStyle='#7dffe0';g.lineWidth=3.2;g.stroke();
      label(g,T('理論：亮紋在這裡','Theory: bright fringes here'),x0+8,44,'#7dffe0',13);}
    {const txt=s.hits.length+T(' 顆',' electrons');g.font='700 15px system-ui,sans-serif';const tw=g.measureText(txt).width;
      box(g,x0+w-14-tw,28,tw+12,24,6,'#03080cd9','#03080cd9');label(g,txt,x0+w-8,45,C.gold,15,'right');}
    if(s.last){const [u,v]=s.last;K.dot(g,x0+w/2+u/4.6*w/2,22+v*206,5,'#ffd17e88');}
  }

  function buildQ25Scene3D(ctx,s,trFn){
    const THREE=ctx.THREE, scene=ctx.scene;
    const disposables=[], track=o=>{if(o)disposables.push(o);return o;};
    const clonePart=name=>{
      if(ctx.isFallback)return null;
      let src=(ctx.parts&&ctx.parts[name])||null;
      if(!src&&ctx.glb){const rObj=ctx.glb.scene||ctx.glb;if(rObj&&typeof rObj.getObjectByName==='function')src=rObj.getObjectByName(name);}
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
        if((n.isMesh||n.isPoints)&&n.material){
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
    const hemi=new THREE.HemisphereLight(0xdbeafe,0x091526,0.9);
    const keyL=new THREE.DirectionalLight(0xfffbeb,1.75);keyL.position.set(5.5,7.0,6.5);
    const rimL=new THREE.DirectionalLight(0x38bdf8,0.85);rimL.position.set(-6.0,2.0,-5.0);
    scene.add(hemi,keyL,rimL);

    // ── 1. 載入或建立五大命名立體構件（含 ?glb=0 程序幾何退路） ──
    let gunObj=clonePart('ElectronGun');
    if(!gunObj){
      gunObj=new THREE.Group();gunObj.name='ElectronGun';
      const body=new THREE.Mesh(track(new THREE.CylinderGeometry(0.16,0.16,0.58,18)),track(new THREE.MeshStandardMaterial({color:0x2563eb,metalness:0.65,roughness:0.28})));
      body.rotation.z=Math.PI/2;body.position.x=-0.14;
      const ring=new THREE.Mesh(track(new THREE.CylinderGeometry(0.18,0.18,0.06,18)),track(new THREE.MeshStandardMaterial({color:0xfbbf24,emissive:0xd97706,emissiveIntensity:0.3})));
      ring.rotation.z=Math.PI/2;ring.position.x=-0.30;
      const noz=new THREE.Mesh(track(new THREE.CylinderGeometry(0.06,0.14,0.22,16)),track(new THREE.MeshStandardMaterial({color:0x5eead4,metalness:0.5,roughness:0.22})));
      noz.rotation.z=-Math.PI/2;noz.position.x=0.25;
      gunObj.add(body,ring,noz);
    }

    let slitObj=clonePart('DoubleSlitPlate');
    if(!slitObj){
      slitObj=new THREE.Group();slitObj.name='DoubleSlitPlate';
      const fMat=track(new THREE.MeshStandardMaterial({color:0x94a3b8,metalness:0.75,roughness:0.26}));
      const bMat=track(new THREE.MeshStandardMaterial({color:0x1e293b,metalness:0.65,roughness:0.35}));
      for(const [xc,w] of [[-0.41,0.45],[0,0.21],[0.41,0.45]]){
        const p=new THREE.Mesh(track(new THREE.BoxGeometry(w,0.64,0.046)),fMat);
        p.position.x=xc;slitObj.add(p);
      }
      for(const yc of [-0.39,0.39]){
        const hb=new THREE.Mesh(track(new THREE.BoxGeometry(1.28,0.14,0.075)),bMat);
        hb.position.y=yc;slitObj.add(hb);
      }
    }

    let waveObj=clonePart('MatterWaveFront');
    if(!waveObj){
      waveObj=new THREE.Group();waveObj.name='MatterWaveFront';
      const wMat=track(new THREE.MeshStandardMaterial({color:0x38bdf8,emissive:0x0284c7,emissiveIntensity:0.25,roughness:0.28,transparent:true,opacity:0.82}));
      wMat.userData={baseOpacity:0.82,keepTransparent:true};
      for(let r=0.22;r<=1.02;r+=0.20){
        for(const sx of [-0.145,0.145]){
          const arc=new THREE.Mesh(track(new THREE.TorusGeometry(r,0.022,8,28,Math.PI*0.72)),wMat);
          arc.rotation.set(Math.PI/2,0,Math.PI*0.14);
          arc.position.set(sx,0,0.04);
          waveObj.add(arc);
        }
      }
    }

    let screenObj=clonePart('DetectorScreen');
    if(!screenObj){
      screenObj=new THREE.Group();screenObj.name='DetectorScreen';
      const bezel=new THREE.Mesh(track(new THREE.BoxGeometry(2.00,1.24,0.06)),track(new THREE.MeshStandardMaterial({color:0x334155,metalness:0.7,roughness:0.3})));
      bezel.position.z=-0.01;
      const panel=new THREE.Mesh(track(new THREE.BoxGeometry(1.84,1.08,0.024)),track(new THREE.MeshStandardMaterial({color:0x050a10,roughness:0.22})));
      panel.position.z=0.022;
      screenObj.add(bezel,panel);
    }

    let diff2dObj=clonePart('Diffraction2DSet');
    if(!diff2dObj){
      diff2dObj=new THREE.Group();diff2dObj.name='Diffraction2DSet';
      const st=new THREE.Mesh(track(new THREE.BoxGeometry(2.08,0.68,0.07)),track(new THREE.MeshStandardMaterial({color:0x272036,metalness:0.6,roughness:0.35})));
      diff2dObj.add(st);
      const cMatCols=[0x94a3b8,0xcbd5e1,0x7dd3fc];
      [-0.66,0,0.66].forEach((xc,idx)=>{
        const tile=new THREE.Mesh(track(new THREE.BoxGeometry(0.54,0.50,0.02)),track(new THREE.MeshStandardMaterial({color:0x090d14,roughness:0.3})));
        tile.position.set(xc,0,0.035);
        diff2dObj.add(tile);
        if(idx===2){
          const rg=new THREE.Mesh(track(new THREE.TorusGeometry(0.16,0.015,8,24)),track(new THREE.MeshBasicMaterial({color:cMatCols[idx]})));
          rg.position.set(xc,0,0.05);diff2dObj.add(rg);
        }else{
          for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){
            const dt=new THREE.Mesh(track(new THREE.SphereGeometry(0.022,8,6)),track(new THREE.MeshBasicMaterial({color:cMatCols[idx]})));
            dt.position.set(xc+a*0.12+(idx===0?b*0.04:0),b*0.12,0.05);diff2dObj.add(dt);
          }
        }
      });
    }

    // ── 2. 建立偵測屏即時發光粒子點雲（THREE.Points）與鮮明青綠 3D 理論強度曲線 ──
    const screenWrap=new THREE.Group();
    screenWrap.add(screenObj);

    // 柔和圓形螢光粒子貼圖
    const dotSz=32, dotData=new Uint8Array(dotSz*dotSz*4);
    for(let py=0;py<dotSz;py++){
      for(let px=0;px<dotSz;px++){
        const dx=(px+0.5)/dotSz*2-1, dy=(py+0.5)/dotSz*2-1;
        const r2=dx*dx+dy*dy;
        const a=r2>1?0:Math.round(255*Math.pow(1-r2,1.35));
        const idx=(py*dotSz+px)*4;
        dotData[idx]=255;dotData[idx+1]=255;dotData[idx+2]=255;dotData[idx+3]=a;
      }
    }
    const dotTex=track(new THREE.DataTexture(dotData,dotSz,dotSz,THREE.RGBAFormat));
    dotTex.needsUpdate=true;

    const MAX_PTS=16000;
    const ptsBuf=new Float32Array(MAX_PTS*3);
    const ptsGeo=track(new THREE.BufferGeometry());
    const ptsAttr=new THREE.BufferAttribute(ptsBuf,3);
    ptsGeo.setAttribute('position',ptsAttr);
    ptsGeo.setDrawRange(0,0);
    const ptsMat=track(new THREE.PointsMaterial({
      color:0xf0f9ff,
      size:0.046,
      map:dotTex,
      transparent:true,
      opacity:0.94,
      alphaTest:0.08,
      depthWrite:false
    }));
    ptsMat.userData={baseOpacity:0.94,keepTransparent:true};
    const hitPoints=new THREE.Points(ptsGeo,ptsMat);
    screenWrap.add(hitPoints);

    // 疊上理論曲線時的屏面深色壓暗遮罩（保留顆粒條紋可見度，同時凸顯亮青綠理論曲線）
    const dimMaskMat=track(new THREE.MeshBasicMaterial({color:0x03080e,transparent:true,opacity:0.36,depthWrite:false}));
    dimMaskMat.userData={baseOpacity:0.36,keepTransparent:true};
    const dimMask=new THREE.Mesh(track(new THREE.PlaneGeometry(1.82,1.06)),dimMaskMat);
    dimMask.position.z=0.052;
    dimMask.visible=false;
    screenWrap.add(dimMask);

    // 3D 立體雙狹縫理論強度曲線 I(u) ∝ P.slit(u)（BackSide 深色輪廓描邊 + 自發光亮青綠核心管）
    const curvePts=[];
    for(let i=0;i<=180;i++){
      const u=-4.6+9.2*(i/180);
      const lx=(u/4.6)*0.88;
      const ly=-0.46+P.slit(u)*0.88;
      curvePts.push(new THREE.Vector3(lx,ly,0.072));
    }
    const theoryPath=new THREE.CatmullRomCurve3(curvePts);
    const theoryOutline=new THREE.Mesh(
      track(new THREE.TubeGeometry(theoryPath,180,0.036,8,false)),
      track(new THREE.MeshBasicMaterial({color:0x03080c,side:THREE.BackSide}))
    );
    const theoryTube=new THREE.Mesh(
      track(new THREE.TubeGeometry(theoryPath,180,0.023,8,false)),
      track(new THREE.MeshBasicMaterial({color:0x7dffe0}))
    );
    const theoryGrp=new THREE.Group();
    theoryGrp.add(theoryOutline,theoryTube);
    theoryGrp.visible=false;
    screenWrap.add(theoryGrp);

    // 最新一顆電子落點金色高亮環標記
    const lastHitGrp=new THREE.Group();
    const lastDot=new THREE.Mesh(track(new THREE.SphereGeometry(0.032,12,10)),track(new THREE.MeshBasicMaterial({color:0xffe58f})));
    const lastRing=new THREE.Mesh(track(new THREE.RingGeometry(0.048,0.076,20)),track(new THREE.MeshBasicMaterial({color:0xffd17e,transparent:true,opacity:0.85,side:THREE.DoubleSide})));
    lastHitGrp.add(lastDot,lastRing);
    lastHitGrp.visible=false;
    screenWrap.add(lastHitGrp);

    // ── 3. 建立組裝態電子束與五層爆炸拆解輔助視覺構件 ──
    const worldGrp=new THREE.Group();
    scene.add(worldGrp);

    const gunWrap=new THREE.Group();gunWrap.add(gunObj);
    const slitWrap=new THREE.Group();slitWrap.add(slitObj);
    const waveWrap=new THREE.Group();waveWrap.add(waveObj);
    worldGrp.add(gunWrap,slitWrap,waveWrap,screenWrap);

    // 組裝態電子槍 → 雙狹縫之間的發光準直電子束與離散電子珠
    const asmBeamGrp=new THREE.Group();
    const beamMat=track(new THREE.MeshBasicMaterial({color:0x7dd3fc,transparent:true,opacity:0.32}));
    beamMat.userData={baseOpacity:0.32,keepTransparent:true};
    const beamCyl=new THREE.Mesh(track(new THREE.CylinderGeometry(0.028,0.036,1.0,12)),beamMat);
    beamCyl.rotation.z=Math.PI/2;
    asmBeamGrp.add(beamCyl);
    const beadMat=track(new THREE.MeshStandardMaterial({color:0xfef08a,emissive:0x38bdf8,emissiveIntensity:0.55,roughness:0.2}));
    for(const bx of [-0.34,-0.08,0.20]){
      const bd=new THREE.Mesh(track(new THREE.SphereGeometry(0.034,12,10)),beadMat);
      bd.position.x=bx;
      asmBeamGrp.add(bd);
    }
    worldGrp.add(asmBeamGrp);

    // 拆解態專屬結構群組（中央對齊光柱 + 第 1 層單點靶 + 第 2 層錯選 E 單亮帶✕靶 + 第 5 層二維繞射標本台）
    const expExtraGrp=new THREE.Group();
    worldGrp.add(expExtraGrp);

    const spineMat=track(new THREE.MeshBasicMaterial({color:0x7ef3df,transparent:true,opacity:0.22}));
    spineMat.userData={baseOpacity:0.22,keepTransparent:true};
    const spineMesh=new THREE.Mesh(track(new THREE.CylinderGeometry(0.018,0.018,5.2,10)),spineMat);
    expExtraGrp.add(spineMesh);

    const makeCrossX=(sz)=>{
      const gX=new THREE.Group();
      const mX=track(new THREE.MeshStandardMaterial({color:0xff8a80,emissive:0xef4444,emissiveIntensity:0.48,roughness:0.28}));
      const b1=new THREE.Mesh(track(new THREE.BoxGeometry(sz,sz*0.17,sz*0.17)),mX);b1.rotation.z=0.785;
      const b2=new THREE.Mesh(track(new THREE.BoxGeometry(sz,sz*0.17,sz*0.17)),mX);b2.rotation.z=-0.785;
      gX.add(b1,b2);
      return gX;
    };

    // 第 1 層右側：單顆電子飛行軌跡與「單一局部亮點」微型靶（粒子性）
    const l1Demo=new THREE.Group();
    const l1Ray=new THREE.Mesh(track(new THREE.CylinderGeometry(0.016,0.016,0.68,10)),beamMat);
    l1Ray.rotation.z=Math.PI/2;l1Ray.position.x=0.10;
    const l1Particle=new THREE.Mesh(track(new THREE.SphereGeometry(0.048,14,10)),beadMat);
    l1Particle.position.x=0.12;
    const l1MiniScr=new THREE.Mesh(track(new THREE.BoxGeometry(0.52,0.42,0.04)),track(new THREE.MeshStandardMaterial({color:0x070d14,roughness:0.3})));
    l1MiniScr.position.x=0.76;
    const l1SingleDot=new THREE.Mesh(track(new THREE.SphereGeometry(0.038,12,10)),track(new THREE.MeshBasicMaterial({color:0xffffff})));
    l1SingleDot.position.set(0.80,0.04,0.032);
    l1Demo.add(l1Ray,l1Particle,l1MiniScr,l1SingleDot);
    expExtraGrp.add(l1Demo);

    // 第 2 層右側：錯選 E「單一條無干涉亮帶」微型靶 ＋ 珊瑚紅立體 ✕
    const l2WrongE=new THREE.Group();
    const eBoard=new THREE.Mesh(track(new THREE.BoxGeometry(0.56,0.46,0.04)),track(new THREE.MeshStandardMaterial({color:0x070d14,roughness:0.3})));
    const eBand=new THREE.Mesh(track(new THREE.BoxGeometry(0.055,0.38,0.016)),track(new THREE.MeshBasicMaterial({color:0xf8fafc})));
    eBand.position.z=0.025;
    const eCross=makeCrossX(0.22);eCross.position.set(0.18,0.13,0.045);
    l2WrongE.add(eBoard,eBand,eCross);
    expExtraGrp.add(l2WrongE);

    // 第 5 層：Diffraction2DSet 三合一二維繞射標本台 ＋ A/B/C 三枚珊瑚紅小 ✕
    const l5Wrap=new THREE.Group();
    l5Wrap.add(diff2dObj);
    for(const xc of [-0.66,0,0.66]){
      const cxm=makeCrossX(0.17);
      cxm.position.set(xc+0.20,0.20,0.055);
      l5Wrap.add(cxm);
    }
    expExtraGrp.add(l5Wrap);

    // ── 4. 寬版與手機窄版（390px）自適應預設拉近鏡頭 ──
    const WIDE_CAM=[0.06,1.38,9.0], NARROW_CAM=[0,0.22,8.35];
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

    let syncedHitCount=-1, syncedLastRef=null;
    function syncHitsBuffer(){
      const n=Math.min(s.hits.length,MAX_PTS);
      if(n!==syncedHitCount||s.last!==syncedLastRef){
        if(n===0){
          ptsGeo.setDrawRange(0,0);
        }else{
          const startIdx=(n>syncedHitCount&&syncedHitCount>=0)?syncedHitCount:0;
          for(let i=startIdx;i<n;i++){
            const hit=s.hits[i];
            ptsBuf[i*3]=(hit[0]/4.6)*0.88;
            ptsBuf[i*3+1]=(0.5-hit[1])*0.98;
            ptsBuf[i*3+2]=0.046;
          }
          ptsAttr.needsUpdate=true;
          ptsGeo.setDrawRange(0,n);
        }
        syncedHitCount=n;
        syncedLastRef=s.last;
      }
      ptsMat.size=n<=25?0.068:(n<=600?0.046:0.034);
      if(s.curve){
        ptsMat.color.setHex(0xb8d8e8);
        ptsMat.opacity=0.54;
        ptsMat.userData.baseOpacity=0.54;
        dimMask.visible=true;
        theoryGrp.visible=true;
      }else{
        ptsMat.color.setHex(0xf0f9ff);
        ptsMat.opacity=0.95;
        ptsMat.userData.baseOpacity=0.95;
        dimMask.visible=false;
        theoryGrp.visible=false;
      }
      if(s.last&&n>0){
        lastHitGrp.visible=true;
        lastHitGrp.position.set((s.last[0]/4.6)*0.88,(0.5-s.last[1])*0.98,0.056);
      }else{
        lastHitGrp.visible=false;
      }
    }

    function updateScene(u){
      const ez=clamp(u&&typeof u.ez==='number'?u.ez:(s.explodeK||0),0,1);
      const wide=isWideNow(u);
      if(lastWide!==wide){
        lastWide=wide;
        if(!userMovedCam)applyPresetCam(wide);
      }
      syncHitsBuffer();

      const xCol=wide?-0.38:0.06;
      const y1=wide?2.18:1.58, y2=wide?1.10:0.80, y3=wide?0.02:0.02, y4=wide?-1.06:-0.78, y5=wide?-2.22:-1.72;

      // 組裝態斜向光學實驗軸（左後電子槍 → 中段雙狹縫 → 下緣物質波前透視層 → 右前大尺寸穿透式螢光偵測屏）
      const asmShift=wide?-0.34:0.04;
      const lerp=(a,b)=>a+(b-a)*ez;

      // 1. ElectronGun：組裝態左後斜指雙縫 <-> 拆解第 1 層水平向右（窄版右移避開重設視角鈕）
      const gX1=xCol+(wide?-0.52:-0.32);
      gunWrap.position.set(lerp(asmShift-2.20,gX1),lerp(0.28,y1),lerp(-1.12,0));
      gunWrap.rotation.set(0,lerp(-0.50,0),0);
      gunWrap.scale.setScalar(lerp(wide?1.26:1.12,wide?0.92:0.88));

      // 2. DoubleSlitPlate：組裝態垂直於斜向光軸（完整露出兩條直縫） <-> 拆解第 2 層正面微斜展示雙平行直縫
      slitWrap.position.set(lerp(asmShift-1.02,xCol-(wide?0.36:0.32)),lerp(0.16,y2),lerp(-0.46,0));
      slitWrap.rotation.set(0,lerp(1.07,0.22),0);
      slitWrap.scale.setScalar(lerp(wide?1.22:1.08,wide?0.80:0.78));

      // 3. MatterWaveFront：組裝態沿光軸下緣連接雙縫與偵測屏（不遮擋雙縫上半部） <-> 拆解第 3 層朝鏡頭傾斜 28° 展示雙縫干涉浮雕
      waveWrap.position.set(lerp(asmShift-0.96,xCol),lerp(-0.26,y3-0.06),lerp(-0.42,-0.36));
      waveWrap.rotation.set(lerp(0.14,0.50),lerp(1.07,0),0);
      waveWrap.scale.setScalar(lerp(wide?1.24:1.08,wide?0.92:0.90));

      // 4. DetectorScreen：組裝態右前大面積飽滿朝向觀察者 <-> 拆解第 4 層正對鏡頭展示顆粒平行條紋與理論曲線
      screenWrap.position.set(lerp(asmShift+0.54,xCol),lerp(0.02,y4),lerp(0.42,0.06));
      screenWrap.rotation.set(0,lerp(-0.24,0),0);
      screenWrap.scale.setScalar(lerp(wide?1.34:1.18,wide?0.74:0.74));

      // 組裝態電子束淡出
      const asmAlpha=clamp(1-ez*1.6,0,1);
      asmBeamGrp.position.set(asmShift-1.60,0.22,-0.78);
      asmBeamGrp.rotation.set(0,-0.50,-0.09);
      asmBeamGrp.scale.set(1.12,1.15,1.15);
      setGroupOpacity(asmBeamGrp,asmAlpha);

      // 拆解態輔助層（第 1 層單點靶、第 2 層錯選 E、第 5 層 A/B/C 二維繞射台）淡入
      const expAlpha=clamp((ez-0.08)/0.82,0,1);
      expExtraGrp.visible=expAlpha>0.015;
      if(expExtraGrp.visible){
        setGroupOpacity(expExtraGrp,expAlpha);
        spineMesh.position.set(xCol,0,-0.22);
        spineMesh.scale.set(1,wide?0.86:0.68,1);

        l1Demo.position.set(xCol+(wide?0.02:0.18),y1,0);
        l1Demo.scale.setScalar(wide?0.92:0.86);

        l2WrongE.position.set(xCol+(wide?0.62:0.62),y2,0.04);
        l2WrongE.scale.setScalar(wide?0.88:0.84);

        l5Wrap.position.set(xCol,y5,0.04);
        l5Wrap.scale.setScalar(wide?0.78:0.78);
      }
    }

    function getCallouts(u){
      const ez=clamp(u&&typeof u.ez==='number'?u.ez:(s.explodeK||0),0,1);
      const wide=isWideNow(u);
      const n=s.hits.length;
      const xCol=wide?-0.38:0.06;

      // 組裝態（ez <= 0.04）：2 張精簡即時單行 KaTeX 浮標卡
      if(ez<=0.04){
        const asmShift=wide?-0.34:0.04;
        const scrTitle=n===0
          ?trFn('偵測屏：0 顆（待發射）','Screen: 0 electrons')
          :(n<300
            ?trFn('累積 '+n+' 顆：散點粒子性','N='+n+': discrete dots')
            :trFn('累積 '+n+' 顆：平行干涉紋','N='+n+': parallel fringes'));
        const scrFormula=s.curve
          ?'I(u)\\propto\\cos^2(\\pi u)'
          :(n<300?'1\\;e^-\\to 1\\;\\text{dot}':'N\\;e^-\\to\\text{fringes (D✓)}');
        return [
          {
            id:'q25-asm-1',pos:[asmShift-1.02,0.68,-0.46],color:C.gold,
            title:trFn('電子雙狹縫實驗','Electron double-slit setup'),
            formula:'\\lambda=h/p',
            sub:trFn('兩條平行直縫','two parallel slits')
          },
          {
            id:'q25-asm-2',pos:[asmShift+1.48,-0.12,0.44],color:n>=300?C.green:C.teal,highlight:true,
            title:scrTitle,
            formula:scrFormula
          }
        ];
      }

      const y1=(wide?2.18:1.58)*ez, y2=(wide?1.10:0.80)*ez, y3=(wide?0.02:0.02)*ez, y4=(wide?-1.06:-0.78)*ez, y5=(wide?-2.22:-1.72)*ez;

      // 拆解態：5 張單行零折行 HTML+KaTeX 銳利浮標
      return [
        {
          id:'q25-c1',onlyExploded:true,pos:[xCol+(wide?0.94:1.06),y1,0.08],color:C.gold,
          title:trFn('單顆發射：每次只留一點','One by one: single dot'),
          formula:'1\\;e^-\\to 1\\;\\text{dot}',
          sub:trFn('粒子性','particle')
        },
        {
          id:'q25-c2',onlyExploded:true,pos:[xCol+(wide?0.92:1.02),y2,0.08],color:C.teal,
          title:trFn('單向雙直縫：平行紋（E✕）','1D double slit (E✕)'),
          formula:'\\Delta r=d\\sin\\theta',
          sub:trFn('非單一亮帶','not 1 band')
        },
        {
          id:'q25-c3',onlyExploded:true,pos:[xCol+(wide?0.86:0.96),y3,0.08],color:'#7fb6ff',
          title:trFn('物質波干涉：波峰波谷疊加','Matter-wave interference'),
          formula:'\\lambda=h/p',
          sub:trFn('相長與相消','wave crests')
        },
        {
          id:'q25-c4',onlyExploded:true,pos:[xCol+(wide?0.80:0.92),y4,0.08],color:C.green,highlight:true,
          title:trFn('累積 '+n+' 顆：平行條紋（D✓）','N='+n+' dots: fringes (D✓)'),
          formula:'I(u)\\propto\\cos^2(\\pi u)',
          sub:trFn('正解 D','key D')
        },
        {
          id:'q25-c5',onlyExploded:true,pos:[xCol+(wide?0.86:0.98),y5,0.08],color:C.red,
          title:trFn('二維結構繞射（A、B、C✕）','2D diffraction (A,B,C✕)'),
          formula:'\\text{2D crystal/grid}',
          sub:trFn('點陣與圓環','spots/rings')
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

  ExamScene.add(25,{
    state:()=>({row:'',id:'',part:0,t:0,hands:false,hits:[],last:null,curve:false,exploded:false,explodeK:0,rng:P.random(11)}),
    paint,
    preview(g){g.save();g.translate(28,125);g.scale(1.5,1.5);g.translate(-28,-125);gun(g,40,125);g.restore();slits(g,140,30,220);arrow(g,62,125,124,125,C.faint,2,9);box(g,236,20,200,200,6,'#03080c','#35505f');
      label(g,'?',336,150,C.gold,72,'center');label(g,T('電子','electrons'),46,172,C.faint,LabSettings.lang==='en'?18:20,'center');label(g,T('雙狹縫','double slit'),140,244,C.faint,20,'center');label(g,T('屏幕','screen'),336,244,C.faint,20,'center');},
    lesson(s,p,part,t){s.row=p.row;s.id=p.id;s.part=part;s.t=t;},
    interactive({s,canvas,controls,btn,toggle,complete,render,root}){
      s.hands=true;let stage3d=null;
      const zhConv=str=>window.LabSettings&&LabSettings.lang==='zh-Hans'&&LabSettings.toHans?LabSettings.toHans(str):str;
      const tr2=(z,e)=>window.LabSettings&&LabSettings.lang==='en'?e:zhConv(z);
      let fallback2DMode=typeof location!=='undefined'&&(/[?&]webgl=0(?:&|$)/.test(location.search||'')||!!window.__LAB_DISABLE_WEBGL);

      const notifyStage=()=>{if(stage3d&&stage3d.isWebGL())stage3d.requestRender();};
      const renderAll=()=>{
        render();
        notifyStage();
      };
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
            id:'q25-explode',
            labels:{
              off:['拆解 3D 波粒與雙狹縫','Explode 3D wave-particle'],
              on:['組回 3D 雙狹縫實驗全景','Reassemble 3D double-slit']
            },
            render:renderAll
          })
        :null;
      const expBtn=exploder?exploder.button:btn(trBtn('拆解 3D 波粒與雙狹縫','Explode 3D wave-particle'),b=>{
        s.exploded=!s.exploded;s.explodeK=s.exploded?1:0;
        b.setAttribute('aria-pressed',String(s.exploded));
        b.textContent=s.exploded?trBtn('組回 3D 雙狹縫實驗全景','Reassemble 3D double-slit'):trBtn('拆解 3D 波粒與雙狹縫','Explode 3D wave-particle');
        renderAll();
      });
      if(expBtn){expBtn.id='q25-explode';expBtn.style.minHeight='44px';expBtn.style.minWidth='44px';expBtn.style.padding='6px 14px';expBtn.style.fontWeight='700';}

      function fire(n){
        for(let j=0;j<n;j++){
          let u,v;
          do{u=(s.rng()*2-1)*4.6;}while(s.rng()>P.slit(u));
          v=s.rng();s.hits.push([u,v]);s.last=[u,v];
        }
        if(LabSettings.get('sound'))LabSound.tone({freq:880,dur:.04,type:'square',gain:.06});
        if(s.hits.length>=2000)complete();
        notifyStage();
      }
      const b1=btn(tr2('發射 1 顆','Fire 1'),()=>fire(1));
      const b100=btn(tr2('連發 100 顆','Fire 100'),()=>fire(100));
      const b1000=btn(tr2('連發 1000 顆','Fire 1000'),()=>fire(1000));
      const curveBtn=toggle('疊上理論曲線','Show theory curve',v=>{s.curve=v;notifyStage();});
      const clrBtn=btn(tr2('全部清除','Clear all'),()=>{s.hits=[];s.last=null;notifyStage();});

      const onFallback2D=()=>{
        fallback2DMode=true;
        if(exploder&&typeof exploder.relabel==='function')exploder.relabel();
        render();
      };

      if(!fallback2DMode&&window.ExamExplodeKit&&typeof ExamExplodeKit.mount3DStage==='function'){
        if(typeof document!=='undefined'&&document.head&&!document.getElementById('q25-narrow-stage-css')){
          const st=document.createElement('style');
          st.id='q25-narrow-stage-css';
          st.textContent='#q25-3d[data-narrow="1"] .exam-3d-stage{height:322px}';
          document.head.appendChild(st);
        }
        stage3d=ExamExplodeKit.mount3DStage({
          root:root,
          canvas2D:canvas,
          controls:controls,
          state:s,
          T:tr2,
          id:'q25-3d',
          glbUrl:'assets/models/exam/114-q25.glb',
          camera:{pos:[0.06,1.38,9.0],narrowPos:[0,0.22,8.35],target:[0,0,0],fov:36,minDistance:3.0,maxDistance:22},
          explodeBtn:exploder||expBtn,
          onFallbackRender:onFallback2D,
          buildScene:ctx=>buildQ25Scene3D(ctx,s,tr2)
        });
      }

      const syncLang=()=>{
        if(b1)b1.textContent=tr2('發射 1 顆','Fire 1');
        if(b100)b100.textContent=tr2('連發 100 顆','Fire 100');
        if(b1000)b1000.textContent=tr2('連發 1000 顆','Fire 1000');
        if(curveBtn)curveBtn.textContent=tr2('疊上理論曲線','Show theory curve');
        if(clrBtn)clrBtn.textContent=tr2('全部清除','Clear all');
        if(canvas)canvas.setAttribute('aria-label',tr2('一顆一顆發射電子','Fire electrons one by one'));
        renderAll();
      };
      addEventListener('lab:langchange',syncLang);
      addEventListener('lab:settingschange',syncLang);
      addEventListener('lab:themechange',renderAll);
      return {};
    },
    read(s,output){
      const n=s.hits.length;
      const base=n===0
        ?T('按「發射 1 顆」：每顆電子只在屏上留下一個點。','Press “Fire 1”: each electron leaves a single dot.')
        :(n<300
          ?T('現在 '+n+' 顆：還看不出規律，像一顆顆粒子。','Now '+n+': no pattern yet, just particles.')
          :T('現在 '+n+' 顆：亮點聚成明暗相間的平行條紋，這是波的干涉。','Now '+n+': the dots build parallel bright and dark fringes, a wave pattern.'));
      if(!s.exploded){
        output.textContent=base;
        return;
      }
      const detail=T(
        '分層拆解：單顆電子落點展現粒子性；雙狹縫僅在單一方向並排兩條平行直縫，當大量電子通過時，德布羅意物質波（λ = h/p）彼此干涉，使顆粒狀亮點聚集成明暗相間的平行條紋（正解 D；A、B、C 為晶格或網格之二維繞射，E 無干涉明暗相間）。',
        'Exploded view: each electron lands as a localized dot (particle); because a double slit aligns two parallel slits in one direction, matter-wave interference (λ = h/p) guides many grainy dots into parallel bright and dark fringes (key D; A, B, C are 2D crystal/grid diffraction, and E lacks interference).'
      );
      output.innerHTML=base+'<br><span class="sim-explain">'+detail+'</span>';
    }
  });
})();
/* tracks:start（build_tracks.py 產生，勿手改） */
ExamTracks.Q25=[
 {
  "id": "Q25_08",
  "row": "wrong",
  "duration": 4.29,
  "disp": "選 B 的人，看到一格一格很整齊的亮點，覺得很像干涉。",
  "en": "Those who chose B saw neat rows of bright dots and thought it looked like interference."
 },
 {
  "id": "Q25_09",
  "row": "wrong",
  "duration": 8.91,
  "disp": "可是 A、B、C 這種二維的點陣、圓環，是電子或光碰到晶體、網格這類二維結構，才會出現的繞射圖。",
  "en": "But 2D dot grids and rings like A, B, and C are diffraction patterns, appearing when electrons or light hit 2D structures like crystals or meshes."
 },
 {
  "id": "Q25_10",
  "row": "wrong",
  "duration": 5.64,
  "disp": "雙狹縫只有一個方向有兩條縫，條紋應該是一條一條平行的。",
  "en": "A double slit has two slits in one direction only, so the fringes should be parallel lines."
 },
 {
  "id": "Q25_11",
  "row": "solve",
  "duration": 2.73,
  "disp": "而且電子是一顆一顆打上去的。",
  "en": "And electrons land one at a time."
 },
 {
  "id": "Q25_12",
  "row": "solve",
  "duration": 9.24,
  "disp": "每一顆在屏上只留下一個小亮點，這是粒子的樣子；打得夠多，亮點聚集成明暗相間的條紋，這是波的樣子。",
  "en": "Each leaves a single dot on the screen, which is particle-like; with enough of them, the dots build bright and dark fringes, which is wave-like."
 },
 {
  "id": "Q25_13",
  "row": "solve",
  "duration": 4.58,
  "disp": "D 就是這樣：一顆一顆的亮點，排出一條一條的條紋。",
  "en": "That's D: dots, one by one, forming fringes, line by line."
 },
 {
  "id": "Q25_14",
  "row": "solve",
  "duration": 3.96,
  "disp": "E 只有一條亮帶，沒有明暗相間，不是干涉，錯。",
  "en": "E has only one bright band, no alternating bright and dark, so it's not interference. Wrong."
 },
 {
  "id": "Q25_15",
  "row": "solve",
  "duration": 1.05,
  "disp": "答案 D。",
  "en": "The answer is D."
 },
 {
  "id": "Q25_16",
  "row": "dual",
  "duration": 7.77,
  "disp": "我上課講物質波的時候說過：原本以為是波的光，有粒子性；原本以為是粒子的電子，也有波的特性。",
  "en": "When I teach matter waves, I say: light, once thought a wave, has particle properties; electrons, once thought particles, have wave properties too."
 },
 {
  "id": "Q25_17",
  "row": "dual",
  "duration": 3.09,
  "disp": "這一題的圖，就是電子有波動性的證據。",
  "en": "The pattern in this question is evidence that electrons behave like waves."
 },
 {
  "id": "Q25_18",
  "row": "joke",
  "duration": 4.7,
  "disp": "一顆電子看不出什麼，一群電子才看得出規矩。",
  "en": "One electron shows you nothing; a crowd of them shows the rules."
 },
 {
  "id": "Q25_19",
  "row": "joke",
  "duration": 6.16,
  "disp": "就像一個學生遲到看不出什麼，全班都遲到，就知道是第一節物理課。",
  "en": "Like one student being late tells you nothing, but the whole class late? Must be first-period physics."
 },
 {
  "id": "Q25_21",
  "row": "trick",
  "duration": 3.21,
  "disp": "秒殺口訣：一顆看粒子，一群看波。",
  "en": "The shortcut: one shows a particle, a crowd shows a wave."
 }
];
/* tracks:end */
