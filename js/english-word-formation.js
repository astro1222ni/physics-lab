(function () {
  'use strict';
  const K = window.WordFormationCore, S = window.WordFormationSources, D = window.LabDraw;
  const $ = id => document.getElementById(id);
  const T = (zh,en) => LabSettings.t(zh,en);
  const tr = pair => T(...pair);
  const slug = 'english-word-formation';
  const roles = {prefix:['字首','Prefix'],root:['字根／基底','Root / base'],suffix:['字尾','Suffix']};
  const bankRoles = {prefix:['字首','Prefix'],root:['字根','Base'],suffix:['字尾','Suffix']};
  let selected = recipe(K.byWord[K.defaultWord]), book = K.newBook(), results = new Map();
  let bankRole = 'root', bankPage = 0, treePage = 0, probeWord = 'uncle', probeAnswer = null;
  let frame = 0, layoutFrame = 0, clip = null, drag = null, swallowed = false;
  let guideDone = Array(5).fill(false), picked = false;
  const pageSize = 6;
  function recipe(w) { return {prefix:w.prefix,root:w.root,suffix:w.suffix}; }
  function make(tag, text, cls) {
    const el = document.createElement(tag);
    if (text != null) el.textContent = text;
    if (cls) el.className = cls;
    return el;
  }
  function button(text, act) {
    const el = make('button',text);
    el.type = 'button'; el.addEventListener('click',act);
    return el;
  }
  function link(label, url) {
    const a = make('a',label);
    a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer';
    return a;
  }
  function part(role) { return K.parts[role][selected[role]]; }
  function listed(word) {
    const row = S.listed[word];
    if (!row) return T('延伸｜超出大考中心表列詞形','Extension · outside the CEEC headword list');
    const note = row[2] === word ? '' : ' · '+row[2];
    return T('大考中心第 '+row[0]+' 級 · 書頁 '+row[1], 'CEEC level '+row[0]+' · p. '+row[1])+note;
  }
  function links(id) {
    return [link(T('字典與字源','Dictionary & origin'),S.wiki(id)),link(T('KK 對照','Compare KK'),S.kk(id)),
      link(T('詞表依據','CEEC source'),S.ceecPage(id))];
  }
  function stopVoice() {
    if (clip) { clip.pause(); clip = null; }
  }
  function voiceAvailable(w) {
    return !!window.WordFormationAudio?.[w];
  }
  function speak(word) {
    stopVoice();
    const sample = window.WordFormationAudio?.[word];
    if (sample) {
      clip = new Audio('data:audio/'+(sample.format || 'ogg')+';base64,'+sample.audio);
      clip.play().catch(() => { $('voiceStatus').textContent=T('這個瀏覽器無法播放此錄音。','This browser could not play the recording.'); });
    }
  }
  function voiceCaption(word) {
    const sample=window.WordFormationAudio?.[word];
    return sample?.author ? T('真人錄音 · ','Speaker · ')+sample.author : T('美式合成示範','Synthesized US pronunciation');
  }
  function voiceControl(word) {
    const b=button(T('聽美式發音','Hear US English'),()=>speak(word));
    b.title=voiceCaption(word);return b;
  }
  function tone(freq) {
    if (LabSound.enabled()) LabSound.tone({freq,dur:.13,gain:.20});
  }
  function emit(type, word, extra={}) {
    const result = K.observe(book,{type,word,...extra});
    if (!result) return null;
    book = result.book;
    const payload = K.evidence(result);
    if (window.LabMission) LabMission.emit('word-observation',payload);
    updateGuide();
    return result;
  }
  function openCard(id) { LabDeck.reveal($(id)); }
  function scene(familyView) {
    document.querySelector('.wf-stage').classList.toggle('show-tree',familyView);
    $('boardView').setAttribute('aria-pressed',String(!familyView));
    $('familyView').setAttribute('aria-pressed',String(familyView));requestDraw();
  }
  function drawText(w, phase=2) {
    const face = $('wordFace');
    const spell = w && K.spelling(w);
    const tokens = spell ? (phase===2 ? spell.edited : spell.original) : K.roles.map(r=>selected[r]);
    const total = tokens.join('').length;
    const line=make('span',null,'wf-wordline');face.replaceChildren(line);
    face.style.setProperty('--type-size',Math.min(15,147/Math.max(1,total))+'cqw');
    if (!total) { line.textContent='…';face.removeAttribute('aria-label');return; }
    K.roles.forEach((r,i) => {
      const token=tokens[i];
      if (!token) return;
      const span=make('span',token,'wf-ink-'+r);
      if (spell && spell.rule!=='join' && phase!==2 && spell.slot===i) {
        span.replaceChildren(document.createTextNode(token.slice(0,token.length-spell.before.length)));
        if (spell.before) {
          const old=make(phase===1?'del':'mark',spell.before);
          span.append(old);
        }
        if (phase===1 && spell.after) span.append(make('ins',spell.after,'wf-edited'));
      }
      line.append(span);
      if ((!w || phase===0) && tokens.slice(i+1).some(Boolean)) line.append(make('small',' + '));
    });
    face.setAttribute('aria-label',spell ? w.word : tokens.filter(Boolean).join(' + '));
    requestDraw();
  }
  function animate(w) {
    cancelAnimationFrame(frame);
    if (!w || D.reducedMotion()) { drawText(w); return; }
    const start=performance.now(); let last=-1;
    function advance(now) {
      const elapsed=now-start, phase=elapsed<470 ? 0 : elapsed<1150 ? 1 : 2;
      if (phase!==last) {
        drawText(w,phase); last=phase;
        $('traceLine').dataset.phase=String(phase);
      }
      if (phase<2) frame=requestAnimationFrame(advance);
    }
    advance(start);
  }
  function traceReadout(w) {
    const line=$('traceLine'); line.replaceChildren(); delete line.dataset.phase;
    $('replayBtn').disabled=!w || !(w.prefix || w.suffix);
    if (!w) { $('traceNote').textContent=''; return; }
    const s=K.spelling(w);
    if (s.rule==='join') {
      line.textContent=s.original.filter(Boolean).join(' + ');
    } else {
      const old=s.original[s.slot], common=old.slice(0,old.length-s.before.length);
      line.append(document.createTextNode(common),make('mark',s.before || '∅'),document.createTextNode(' → '+common),make('mark',s.after || '∅'));
    }
    const hasAffix=Boolean(w.prefix || w.suffix);
    $('traceNote').textContent=hasAffix ? tr(K.ruleNames[s.rule])+' · '+tr(K.ruleNotes[s.rule]) :
      T('這個詞可以獨立使用。加上詞綴再比較。','This base stands alone. Add an affix to compare.');
  }
  function slots() {
    for (const r of K.roles) {
      let b=$('slot-'+r);
      if (!b) {
        b=button('',()=>{switchBank(r);openCard('bankCard');$('catalogSelect').focus({preventScroll:true});});
        b.id='slot-'+r; b.dataset.role=r; b.className='wf-slot'; $('slots').append(b);
      }
      const p=part(r), word=make('b',p?.label || '—'); word.lang='en';
      const short=p ? T(p.zh,p.en).replace(/（.*?）|\s*\(.*?\)/g,'') : T('留白','Empty');
      b.replaceChildren(make('small',tr(roles[r])),word,make('em',short));
      b.setAttribute('aria-label',tr(roles[r])+' · '+(p?.label || T('留白','Empty'))+' · '+T('選詞素','choose a tile'));
    }
  }
  function sortedPool() {
    const fits=p=>K.find({...selected,[bankRole]:p.id});
    const pool=Object.values(K.parts[bankRole]);
    return pool.filter(fits).concat(pool.filter(p=>!fits(p)));
  }
  function switchBank(role) {
    bankRole=role; bankPage=0; renderBank();
  }
  function renderBank() {
    const host=$('bankTabs');
    if (!host.children.length) K.roles.forEach(r=>{
      const b=button(tr(bankRoles[r]),()=>switchBank(r)); b.dataset.role=r; host.append(b);
    });
    for (const b of host.children) b.setAttribute('aria-pressed',String(b.dataset.role===bankRole));
    const pool=Object.values(K.parts[bankRole]), select=$('catalogSelect');
    const empty=bankRole==='root' ? T('選一個字根','Choose a base') : T('留白（移除詞綴）','Empty (remove affix)');
    select.replaceChildren(new Option(empty,''),...pool.map(p=>new Option(p.label+' · '+T(p.zh,p.en),p.id)));
    select.value=selected[bankRole];
    const current=part(bankRole);
    $('originInfo').textContent=current ? current.label+' · '+T(current.zh,current.en)+' · '+tr(K.data.origins[current.origin]) : empty;
    $('partLink').replaceChildren(...(current?[link(T('查這塊詞素的來源','Check this tile’s origin'),S.wiki(current.ref))]:[]));
    const sorted=sortedPool(), pages=Math.ceil(sorted.length/pageSize);
    bankPage=Math.min(bankPage,pages-1);
    $('tiles').replaceChildren(...sorted.slice(bankPage*pageSize,bankPage*pageSize+pageSize).map(p=>{
      const b=button('',()=>{if (!swallowed) choose(bankRole,p.id);});
      b.className='wf-tile'; b.dataset.role=bankRole; b.dataset.tile=p.id;
      const label=make('b',p.label); label.lang='en';
      b.append(label,make('span',T(p.zh,p.en).replace(/（.*?）|\s*\(.*?\)/g,''))); return b;
    }));
    $('tilePage').textContent=T('詞素頁 ','Tiles ')+(bankPage+1)+' / '+pages;
    $('prevTiles').disabled=bankPage===0; $('nextTiles').disabled=bankPage===pages-1;
  }
  function load(s, operated=true) {
    cancelAnimationFrame(frame); stopVoice();
    scene(false);
    selected={...s}; bankPage=0;
    treePage=Math.max(0,Math.floor(K.family(s.root).indexOf(K.find(s))/4));
    if (operated) picked=true;
    render();
    if (operated) {
      updateGuide();
      const w=K.find(selected);
      if (w && (w.suffix || w.prefix)) animate(w);
    }
  }
  function choose(role,id) {
    if (id && !K.parts[role][id]) return;
    if (selected[role]===id) { picked=true; updateGuide(); return; }
    load({...selected,[role]:id});
  }
  function guessPanel(w) {
    const box=$('guessChoices'), feedback=$('guessFeedback');
    box.replaceChildren(); feedback.textContent='';
    const clues=K.roles.map(r=>part(r)).filter(Boolean).map(p=>T(p.zh,p.en));
    $('clueLine').textContent=clues.join(' + ');
    if (!w) {
      $('guessPrompt').textContent=T('試試這個字根的已收錄搭配。','Try an attested combination for this base.');
      for (const alt of K.family(selected.root).slice(0,4)) box.append(button(alt.word,()=>load(recipe(alt))));
      return;
    }
    $('guessPrompt').textContent=T('哪一個意思最接近 '+w.word+'？','Which meaning best fits '+w.word+'?');
    const seen=book.seen.includes(w.word), result=results.get(w.word);
    K.choices(w).forEach(option=>{
      const b=button(T(option.zh,option.en),()=>checkWord('guess',option.word));
      b.dataset.choice=option.word; b.disabled=seen;
      if (seen && option===w) b.classList.add('wf-answer');
      box.append(b);
    });
    if (seen) feedback.textContent=result===undefined ? T('已查過這個詞。換一個字再試猜。','You have opened this entry. Try predicting a new word.') :
      result ? T('猜中了。把詞素線索和下面的字典詞義對照。','Correct. Compare the tile clues with the dictionary entry.') :
      T('這次的選擇和字典不同。核對標記的詞義，再試同字族的另一個字。','Your choice differs from the dictionary. Check the marked meaning and try a relative.');
  }
  function checkWord(type,choice) {
    const w=K.find(selected); if (!w) return;
    const result=emit(type,w.word,{choice});
    if (!result) return;
    if (type==='guess') {results.set(w.word,result.correct);updateGuide();}
    tone(type==='guess' && !result.correct ? 330 : 620);
    render();
  }
  function readout(w) {
    const seen=!!w && book.seen.includes(w.word);
    $('seenCount').textContent=T('已查 ','Checked ')+book.seen.length;
    $('validity').textContent=w ? T('✓ 有字典條目','✓ Dictionary entry found') :
      selected.root ? T('本庫未收這組搭配','Combination outside this collection') : T('請先選字根','Choose a base to begin');
    $('predictBtn').disabled=!w; $('lookupBtn').disabled=!w || seen;
    $('meaning').textContent=seen ? T(w.zh,w.en) : w ? T('你會怎麼解釋這個字？','How would you explain this word?') :
      T('從詞素庫選字根，或點家族樹上的搭配。','Choose a base in the bank or follow a branch of the family tree.');
    $('classPath').textContent=w ? K.pathway(w).map(([form,pos])=>form+(pos?' ('+tr(K.posNames[pos])+')':'')).join(' → ') : '';
    $('kk').textContent=seen?'KK ['+w.kk+']':'';
    $('voiceBtn').hidden=!seen || !voiceAvailable(w.word); $('voiceStatus').textContent=seen?voiceCaption(w.word):'';
    $('scopeLevel').textContent=w?listed(w.word):'';
    $('wordLinks').replaceChildren(...(seen?links(w.word):[]));
    traceReadout(w);
  }
  function tree() {
    const base=part('root'), members=K.family(selected.root);
    $('treeRoot').textContent=base?.label || '—';
    $('familyCount').textContent=members.length+T(' 詞',' words');
    const leaves=$('leaves');
    const shown=members.slice(treePage*4,treePage*4+4);
    $('treeBody').style.setProperty('--rows',Math.max(1,Math.ceil(shown.length/2)));
    $('treeBody').style.setProperty('--count',Math.max(1,shown.length));
    leaves.replaceChildren(...shown.map((w,i)=>{
      const b=button('',()=>load(recipe(w))); b.dataset.word=w.word;
      b.style.setProperty('--col',i%2?3:1);b.style.setProperty('--row',1+Math.floor(i/2));b.style.setProperty('--single',i+1);
      const name=make('span',w.word); name.lang='en';
      b.append(name,make('small',w.pos+'.')); b.setAttribute('aria-label',w.word+' · '+tr(K.posNames[w.pos]));
      b.setAttribute('aria-current',String(K.find(selected)===w)); return b;
    }));
    const pages=Math.ceil(members.length/4);
    $('treePager').hidden=pages<2;$('treePage').textContent=(treePage+1)+' / '+pages;
    $('treePrev').disabled=treePage===0;$('treeNext').disabled=treePage+1>=pages;
  }
  function renderProbe() {
    const p=K.probes[probeWord];
    $('probeSelect').value=p.word;
    $('probeWord').replaceChildren(make('strong',p.prefix),document.createTextNode(p.word.slice(p.prefix.length)));
    const answered=probeAnswer!==null;
    $('probeFeedback').textContent=answered ? (probeAnswer===p.real?T('判對了。','Correct. '):T('再看字源。','Look at the origin. '))+
      T(p.whyZh,p.whyEn)+' '+T(p.zh,p.en)+' · KK ['+p.kk+'] · '+listed(p.word) : '';
    $('probeLinks').replaceChildren(...(answered?[voiceControl(p.word),...links(p.word)]:[]));
  }
  function investigate(answer) {
    probeAnswer=answer; const res=emit('probe',probeWord,{answer});
    if (res) tone(res.correct?630:330);
    renderProbe();
  }
  function render() {
    const w=K.find(selected);
    slots(); drawText(w); readout(w); renderBank(); guessPanel(w); tree(); renderProbe();
    $('soundBtn').textContent=LabSound.enabled()?T('音效開','Sound on'):T('音效關','Sound off');
    $('soundBtn').setAttribute('aria-pressed',String(LabSound.enabled()));
    requestDraw();
  }
  function canvas(id,draw) {
    const cv=$(id), rect=cv.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const scale=Math.min(2,devicePixelRatio || 1), w=Math.round(rect.width*scale), h=Math.round(rect.height*scale);
    if (cv.width!==w || cv.height!==h) {cv.width=w;cv.height=h;}
    const ctx=cv.getContext('2d');
    ctx.setTransform(scale,0,0,scale,0,0);ctx.clearRect(0,0,rect.width,rect.height);
    ctx.lineJoin='round';ctx.lineCap='round';draw(ctx,rect);
  }
  function drawWork(ctx,rect) {
    const w=rect.width,h=rect.height;
    const box=$('wordFace'),line=box.firstElementChild;
    if(line && box.clientWidth) {
      const current=Number(line.style.getPropertyValue('--fit')) || 1;
      const natural=line.getBoundingClientRect().width/current;
      if(natural) {
        const fit=Math.min(1,(box.clientWidth-8)/natural);
        if(Math.abs(fit-current)>.002)line.style.setProperty('--fit',String(fit));
      }
    }
    D.backdrop(ctx,w,h);
    ctx.globalAlpha=.50;D.grid(ctx,0,0,w,h,40,10,0,0);ctx.globalAlpha=1;
    const top=$('slots').getBoundingClientRect().top-rect.top, face=$('wordFace').getBoundingClientRect();
    const foot=face.top-rect.top+face.height*.82;
    [...$('slots').children].forEach((b,i)=>{
      const ink=$('wordFace').querySelector('.wf-ink-'+K.roles[i]);if(!ink)return;
      const letters=ink.getBoundingClientRect();
      const r=b.getBoundingClientRect(), x=r.left-rect.left+r.width/2, dest=letters.left-rect.left+letters.width/2;
      const col=[D.c.equi,D.c.accent,D.c.neg][i];ctx.strokeStyle=D.alpha(col,.5);ctx.lineWidth=1.5;
      ctx.beginPath();ctx.moveTo(x,top-2);ctx.bezierCurveTo(x,foot+4,dest,top-5,dest,foot);ctx.stroke();
      ctx.fillStyle=col;ctx.beginPath();ctx.arc(dest,foot,2.5,0,2*Math.PI);ctx.fill();
    });
  }
  function drawTree(ctx,rect) {
    const base=$('treeRoot').getBoundingClientRect(), y=base.top+base.height/2-rect.top;
    ctx.strokeStyle=D.alpha(D.c.accent,.48);ctx.lineWidth=1.6;
    for (const leaf of $('leaves').children) {
      const r=leaf.getBoundingClientRect(), right=r.left>=base.right-1;
      const x=(right?base.right:base.left)-rect.left,tx=(right?r.left:r.right)-rect.left, ty=r.top+r.height/2-rect.top;
      const elbow=(x+tx)/2;
      ctx.beginPath();ctx.moveTo(x,y);ctx.bezierCurveTo(elbow,y,elbow,ty,tx,ty);ctx.stroke();
    }
  }
  function requestDraw() {
    if (!layoutFrame) layoutFrame=requestAnimationFrame(()=>{layoutFrame=0;canvas('cv',drawWork);canvas('branches',drawTree);});
  }
  function dragFinish(e,commit) {
    if (!drag || drag.id!==e.pointerId) return;
    const d=drag; drag=null;
    const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('.wf-slot');
    d.ghost?.remove();document.querySelector('.wf-hover')?.classList.remove('wf-hover');
    if (!d.moved) return;
    swallowed=true;setTimeout(()=>{swallowed=false;},0);
    if (commit && target?.dataset.role===d.role) choose(d.role,d.tile);
  }
  $('tiles').addEventListener('pointerdown',e=>{
    const b=e.target.closest('[data-tile]');if (!b || e.button!==0 || drag) return;
    b.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,role:b.dataset.role,tile:b.dataset.tile,x:e.clientX,y:e.clientY,moved:false};
  });
  $('tiles').addEventListener('pointermove',e=>{
    if (!drag || drag.id!==e.pointerId) return;
    if (!drag.moved && Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6) return;
    if (!drag.moved) {
      drag.moved=true;drag.ghost=make('span',K.parts[drag.role][drag.tile].label,'wf-ghost');drag.ghost.dataset.role=drag.role;
      document.body.append(drag.ghost);
    }
    drag.ghost.style.left=e.clientX+'px';drag.ghost.style.top=e.clientY+'px';
    if (e.clientY<60) window.scrollBy(0,-24);
    else if (e.clientY>innerHeight-50) window.scrollBy(0,18);
    document.querySelector('.wf-hover')?.classList.remove('wf-hover');
    const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('.wf-slot');
    if (target?.dataset.role===drag.role) target.classList.add('wf-hover');
  });
  $('tiles').addEventListener('pointerup',e=>dragFinish(e,true));
  $('tiles').addEventListener('pointercancel',e=>dragFinish(e,false));
  $('tiles').addEventListener('lostpointercapture',e=>dragFinish(e,false));
  $('catalogSelect').addEventListener('change',e=>choose(bankRole,e.target.value));
  $('boardView').onclick=()=>scene(false);$('familyView').onclick=()=>scene(true);
  $('prevTiles').onclick=()=>{bankPage--;renderBank();};$('nextTiles').onclick=()=>{bankPage++;renderBank();};
  $('treePrev').onclick=()=>{treePage--;tree();requestDraw();};$('treeNext').onclick=()=>{treePage++;tree();requestDraw();};
  $('lookupBtn').onclick=()=>{scene(false);checkWord('lookup');};
  function scrollGuessCard() {
    $('guessCard').scrollIntoView({block:'nearest', behavior:D.reducedMotion() ? 'instant' : 'smooth'});
  }
  $('predictBtn').onclick=()=>{
    scene(false);
    openCard('guessCard');
    const target=$('guessChoices').querySelector('button:not(:disabled)') || $('guessPrompt');
    if (target === $('guessPrompt')) target.tabIndex=-1;
    target.focus({preventScroll:true});
    scrollGuessCard();
  };
  function scrollFromGuessTab(event) {
    const tab=event.target.closest('.labdeck-tabs [role="tab"]');
    if (!tab) return;
    const pane=$('guessCard').closest('[role="tabpanel"]');
    const selected=tab.parentElement.querySelector('[aria-selected="true"]');
    if (pane && selected?.getAttribute('aria-controls') === pane.id) scrollGuessCard();
  }
  document.addEventListener('click', scrollFromGuessTab);
  document.addEventListener('keydown', event=>{
    if (event.key==='ArrowLeft' || event.key==='ArrowRight') scrollFromGuessTab(event);
  });
  $('replayBtn').onclick=()=>{const w=K.find(selected);if (w) {emit('trace',w.word);tone(460);animate(w);}};
  $('soundBtn').onclick=()=>LabSettings.set('sound',!LabSound.enabled());
  $('voiceBtn').onclick=()=>{const w=K.find(selected);if (w) speak(w.word);};
  $('probeSelect').replaceChildren(...Object.keys(K.probes).map(w=>new Option(w,w)));
  $('probeSelect').onchange=e=>{probeWord=e.target.value;probeAnswer=null;renderProbe();};
  $('realBtn').onclick=()=>investigate(true);$('lookalikeBtn').onclick=()=>investigate(false);
  function showHistory(open) {
    $('historyEntry').hidden=!open;$('historyBtn').setAttribute('aria-expanded',String(open));
    $('historyBtn').textContent=open ? T('收起 nice 的詞史','Close the history of nice') : T('nice 以前也是稱讚嗎？','How did nice change?');
  }
  $('historyBtn').onclick=()=>{
    const area=$('historyEntry'),opening=area.hidden;showHistory(opening);
    if (opening) {
      const [w,,kk,zh,en,whyZh,whyEn]=K.data.history;
      area.replaceChildren(make('p',w+' · KK ['+kk+'] · '+T(zh,en)),make('p',T(whyZh,whyEn)),make('p',listed(w)));
      const row=make('div',null,'wf-links');row.append(voiceControl(w),...links(w));area.append(row);emit('history',w);
    }
  };
  $('resetBtn').onclick=()=>{
    book=K.newBook();results=new Map();guideDone.fill(false);picked=false;probeWord='uncle';probeAnswer=null;
    showHistory(false);bankRole='root';
    load({prefix:'',root:'',suffix:''},false);updateGuide();
  };
  const guide = [
    ['選一塊詞素放入組字台。','Place a tile on the workbench.','catalogSelect','詞素選單','Tile selector',()=>picked],
    ['先猜一個真字的意思，再讀詞條。','Predict a word, then read its entry.','predictBtn','我來猜','Make a guess',()=>results.size>0],
    ['查過字義後，重播一組拼字變化。','Check a word, then replay a spelling change.','replayBtn','重播拼字','Replay spelling',()=>book.traced.some(id=>K.spelling(K.byWord[id]).rule!=='join')],
    ['沿家族樹查同一基底的兩種詞性。','Follow a family to check two parts of speech.','familyCard','字的家族樹','Word family',()=>K.metrics(book).maxPos>=2],
    ['辨認一個真正的字首和一個同形開頭。','Identify a genuine prefix and a lookalike.','probeSelect','字首辨認','Prefix detective',()=>{const m=K.metrics(book);return m.traps>0 && m.genuine>0;}]
  ];
  const guideKey={key:slug};
  function updateGuide() {
    guide.forEach((s,i)=>{if(s[5]()) guideDone[i]=true;});
    LabStepGuide.update(guideDone.indexOf(false),{key:slug,auto:true});
    LabSide.instance?.refresh();
  }
  function steps() {
    const i=guideDone.indexOf(false);
    return guide.map(([zh,en,target,,,test],n)=>({html:T(zh,en),target:$(target),done:guideDone[n],current:n===i,need:[[!!test(),zh,en]]}));
  }
  const guideTarget=s=>s[2]==='familyCard' && !$('familyCard').getClientRects().length ? $('familyView') : $(s[2]);
  LabStepGuide.define(guide.map(s=>({target:()=>guideTarget(s),hint:[s[3],s[4]],action:()=> 'tap'})),guideKey);
  LabSide.mount({module:slug,steps,guide:i=>{LabDeck.reveal($(guide[i][2]));LabStepGuide.show(i,guideKey);}});
  window.addEventListener('lab:themechange',()=>{D.refresh();requestDraw();});
  window.addEventListener('lab:settingschange',()=>{render();});
  new ResizeObserver(requestDraw).observe($('workbench'));new ResizeObserver(requestDraw).observe($('treeBody'));
  document.addEventListener('visibilitychange',()=>{if(document.hidden){stopVoice();cancelAnimationFrame(frame);drawText(K.find(selected));}});
  render();updateGuide();
})();
