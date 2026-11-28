(function () {
  'use strict';
  if (!window.LabMission) return;
  const slug = 'english-word-formation';
  const pair = ([zh,en]) => ({zh,en});
  const condition = (test, zh, en) => ({test,zh,en});
  const built = condition(d => d.built >= 1,'查一個帶字首或字尾的字。','Check a word with a prefix or suffix.');
  const inferred = condition(d => d.guessed >= 1,'查字典前先猜對一個帶詞綴的字。','Predict one affixed word before opening its entry.');
  const twoPos = condition(d => d.maxPos >= 2,'同一字族已查到兩種詞性。','Find two parts of speech in one family.');
  const twoRules = condition(d => d.rules >= 2,'查過字義後，重播兩種會改字母的拼接。','Check the words, then replay two kinds of spelling change.');
  const genuine = condition(d => d.genuine >= 1,'辨認至少一個真正的字首。','Identify at least one genuine prefix.');
  const trap = condition(d => d.traps >= 1,'辨認至少一個碰巧同形的開頭。','Identify at least one lookalike beginning.');
  const threePos = condition(d => d.maxPos >= 3,'同一字族已查到三種詞性。','Find three parts of speech in one family.');
  const twoStems = condition(d => d.GreekBases >= 2,'用兩個不同的希臘語後段，各組一個儀器名稱並先猜對意思。','Predict the meaning of an instrument name for each of two Greek final elements.');
  const twoFronts = condition(d => d.GreekFronts >= 2,'先猜對的儀器名稱合起來要用到兩個不同的希臘語前段。','Use two different Greek first elements across your correct predictions.');
  const allIn = condition(d => d.formsIn === 3,'重播否定字首在三種不同起始子音前的變化。','Replay the negative prefix before three different initial consonants.');
  const control = condition(d => d.contrast,'用同一個字尾，分別接一個會改字母和一個不改字母的基底。兩個都重播。','Use the same suffix with two bases. Replay both joins. Only one should change the spelling.');
  const allRules = condition(d => d.rules === 4,'重播去 e、雙寫、y 改 i 和字首同化。','Replay e deletion, doubling, y to i, and prefix assimilation.');
  const twoRich = condition(d => d.richFamilies >= 2,'在兩個字族中，各自先猜對三種詞性的意思。','In each of two families, predict meanings across three parts of speech.');
  function mission(id, title, desc, conditions) {
    return { id:slug+'-'+id, level:id, title:pair(title), desc:pair(desc),
      check(ev) { return ev.type === 'word-observation' && !!ev.data?.act && conditions.every(c => c.test(ev.data)); },
      need(ctx) { const d = ctx.last('word-observation'); return conditions.map(c => [d ? !!c.test(d) : null, c.zh, c.en]); }
    };
  }
  function hidden(id, level, riddle, act, test) {
    return { id:slug+'-h'+id, level, hidden:true, riddle:pair(riddle),
      check(ev) { const d=ev.data; return ev.type==='word-observation' && d?.act===act && test(d); }
    };
  }
  const knew = (d, ...ids) => ids.every(w => d.inferred.includes(w));
  window.LabMission.register(slug, [
    mission(1,['第一個詞條','First entry'],['組一個帶詞綴的字，打開它的詞義。','Build an affixed word and check its meaning.'],[built]),
    mission(2,['先猜再查','Predict before checking'],['根據詞素線索，第一次就猜對一個帶詞綴的字。','Use the morpheme clues to predict an affixed word on your first try.'],[inferred]),
    mission(3,['換個詞性','A change of class'],['在一個字族裡查到兩種詞性。','Find two parts of speech in one family.'],[twoPos]),
    mission(4,['兩種拼接痕跡','Two spelling patterns'],['比較兩類會改動字母的拼接，逐一重播。','Compare and replay two different spelling changes.'],[twoRules]),
    mission(5,['拆得有理由','A justified split'],['到字首辨認，比對一個真字首和一個只在外形上相似的開頭。','In Prefix detective, distinguish a real prefix from a lookalike.'],[genuine,trap]),
    mission(6,['一根三用','Three classes, one base'],['從同一個字根的家族找出三種詞性，並核對詞義。','Check three parts of speech in one word family.'],[threePos]),
    mission(7,['兩種儀器怎麼命名','Naming instruments'],['用兩個希臘語前段和兩個希臘語後段，組出儀器名稱，並先猜對意思。',"Combine two Greek first elements with two Greek final elements and predict each instrument's meaning."],[twoStems,twoFronts]),
    mission(8,['否定字首的三副面孔','Three faces of negation'],['找到否定字首配合後方子音的三種拼法，逐一重播。','Find and replay three spellings of the negative prefix before different consonants.'],[allIn]),
    mission(9,['替拼字規則找對照','Test a spelling rule'],['找出兩種會改字母的拼接；再用同一個字尾，接一個會改字母和一個不改字母的基底，做一次對照。','Find two kinds of spelling change. Compare two bases with the same suffix. Only one should change spelling.'],[twoRules,control]),
    mission(10,['寫一份構詞觀察記錄','A morphology notebook'],['記下全部四類改拼規則，並在兩個不同字族中各猜對三種詞性的字。','Document all four changes and predict words spanning three classes in each of two different families.'],[allRules,twoRich]),
    hidden(1,3,['兩封信都留下一格空位。','Both letters leave an empty space.'],'trace',d => d.rule==='drop' && d.dropRoots>=2),
    hidden(2,4,['終點線旁，有人也有腳步聲。','At the finish stand a figure and the sound of footsteps.'],'trace',d => d.rule==='double' && d.pairedDouble && d.sameDouble),
    hidden(3,5,['一種心情，在句中換了座位。','A feeling takes another seat in the sentence.'],'trace',d => d.rule==='y' && d.pairedY),
    hidden(4,7,['三面鏡子各自借了一筆。','Three mirrors each borrow a stroke.'],'trace',d => d.rule==='assimilate' && d.formsIn===3),
    hidden(5,5,['兩片玻璃望向不同的世界。','Two lenses face different worlds.'],'guess',d => d.correct && d.root==='scope' && knew(d,'telescope','microscope')),
    hidden(6,6,['遠方的耳朵，桌上的耳朵。','One ear far away, another on the desk.'],'guess',d => d.correct && d.root==='phone' && knew(d,'telephone','microphone')),
    hidden(7,7,['落幕時，台上的人與事各有名字。','At the curtain call, both deed and doer have names.'],'guess',d => d.correct && d.root==='act' && knew(d,'actor','action','active')),
    hidden(8,8,['旅人、行李和路上那一段。','A traveller, a bag, and the journey between.'],'guess',d => d.correct && d.root==='port' && knew(d,'portable','transport','transportation')),
    hidden(9,9,['兩張相似的門牌，都敲錯了門。','Two familiar nameplates lead to unexpected doors.'],'probe',d => d.correct && d.traps===2 && d.genuineForms===2 && !d.real),
    hidden(10,10,['舊信上的稱呼到了今天，換了語氣。','An old letter sounds different when read today.'],'guess',d => d.correct && d.history && ['agreeable','oversee','formal'].includes(d.word) && ['agreeable','oversee','formal'].filter(w=>d.inferred.includes(w)).length>=2)
  ]);
})();
