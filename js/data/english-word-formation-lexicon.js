/* English Wiktionary contributors, CC BY-SA 4.0. Original bilingual glosses and
 * teaching analyses. The immutable entry revisions are in the companion source file.
 * Each row is one attested sense. A bare form can have other parts of speech. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.WordFormationLexicon = factory();
})(typeof globalThis === 'object' ? globalThis : this, function () {
  'use strict';
  // id, label, Chinese clue, English clue, historical route, dictionary headword.
  const prefixes = [
    ['un','un-','不','not','OE','un-'],
    ['re','re-','再、回','again or back','FR-LA','re-'],
    ['dis','dis-','相反、分開','opposite or apart','FR-LA','dis-'],
    ['in','in-','不','not','LA','in-'],
    ['mis','mis-','錯誤地','wrongly','OE','mis-'],
    ['over','over-','在上、過度','over or too much','OE','over-'],
    ['under','under-','在下、不足','below or too little','OE','under-'],
    ['pre','pre-','在先','before','LA','pre-'],
    ['inter','inter-','在彼此之間','between','LA','inter-'],
    ['trans','trans-','跨越、轉變','across or beyond','LA','trans-'],
    ['de','de-','離開、逆轉','away or reverse','FR-LA','de-'],
    ['out','out-','勝過','surpass','OE','out-'],
    ['fore','fore-','在前、預先','ahead or beforehand','OE','fore-'],
    ['tele','tele-','遠（前接組合形式）','far (initial combining form)','GR','tele-'],
    ['micro','micro-','小（前接組合形式）','small (initial combining form)','GR','micro-']
  ];
  const roots = [
    ['break','break','打破','split into pieces','OE','break'],
    ['help','help','幫助','make a task easier','OE','help'],
    ['use','use','使用','put to work','FR-LA','use'],
    ['happy','happy','快樂','feeling glad','ME','happy'],
    ['care','care','照顧、留心','look after or pay attention','OE','care'],
    ['run','run','跑','move fast on foot','OE','run'],
    ['plan','plan','計畫','decide what to do','FR','plan'],
    ['move','move','移動','change position','FR-LA','move'],
    ['regular','regular','有規律','following a pattern','FR-LA','regular'],
    ['legal','legal','合法','lawful','LA','legal'],
    ['possible','possible','有可能','able to happen','FR-LA','possible'],
    ['agree','agree','同意','share an opinion','FR','agree'],
    ['play','play','玩、比賽','take part in a game','OE','play'],
    ['view','view','觀看','look at something','FR','view'],
    ['act','act','做、行動','do something','LA','act'],
    ['form','form','形成、形狀','shape, or give shape to','FR-LA','form'],
    ['port','port','搬運（拉丁詞幹）','carry (Latin stem)','LA','portable'],
    ['see','see','看見','notice with your eyes','OE','see'],
    ['write','write','寫','put words on a page','OE','write'],
    ['scope','-scope','觀察的儀器','instrument for viewing','GR','-scope'],
    ['phone','-phone','聲音、傳聲裝置','sound or sound device','GR','-phone'],
    ['state','state','陳述','say something clearly','FR-LA','state'],
    ['friend','friend','朋友','someone you like and trust','OE','friend'],
    ['child','child','孩子','a young person','OE','child'],
    ['nation','nation','國家、民族','a country or a people','FR-LA','nation'],
    ['read','read','閱讀','understand written words','OE','read']
  ];
  const suffixes = [
    ['able','-able','能被……的','capable of being','FR-LA','-able'],
    ['er','-er','做這件事的人','person who does','OE-LA','-er'],
    ['ful','-ful','帶有……的','having a quality','OE','-ful'],
    ['less','-less','缺少……的','without','OE','-less'],
    ['ly','-ly','以某種方式','in a manner','OE','-ly'],
    ['ness','-ness','狀態、性質','state or quality','OE','-ness'],
    ['ing','-ing','活動、過程','activity or process','OE','-ing'],
    ['ment','-ment','行為、結果','act or result','FR-LA','-ment'],
    ['ize','-ize','使成為','make or render','GR-FR','-ize'],
    ['ion','-ion','行為、結果','act or result','FR-LA','-ion'],
    ['or','-or','做這件事的人','person who does','FR-LA','-or'],
    ['ive','-ive','有某種傾向的','tending to','FR-LA','-ive'],
    ['al','-al','與……相關的','relating to','FR-LA','-al'],
    ['ation','-ation','形成的過程或結果','process or result','FR-LA','-ation'],
    ['ship','-ship','身分、關係','status or relationship','OE','-ship'],
    ['hood','-hood','身分、時期','state or period','OE','-hood'],
    ['ish','-ish','具有……特質的','having the character of','OE','-ish']
  ];
  const origins = {
    OE:['古英文','Old English'], LA:['拉丁語','Latin'], GR:['希臘語','Greek'], FR:['法語','French'],
    'FR-LA':['法語／拉丁語','French / Latin'], ME:['中古英文','Middle English'],
    'OE-LA':['古英文，受拉丁語影響','Old English, with Latin influence'],
    'GR-FR':['希臘語，經拉丁語、法語等傳入','Greek via Latin and French, among other routes']
  };
  // Base groups. Fields: spelling, prefix, suffix, selected part of speech, KK,
  // and two independently worded glosses. Empty affixes leave the slot vacant.
  const groups = {
    break: [
      ['break','','','v','brek','使東西破裂','to cause something to come apart'],
      ['breakable','','able','adj','ˈbrekəbəl','容易打破的','liable to break'],
      ['unbreakable','un','able','adj','ʌnˈbrekəbəl','打不破的','able to withstand breaking']
    ],
    help: [
      ['help','','','v','hɛlp','幫一把','to give assistance'],
      ['helpful','','ful','adj','ˈhɛlpfəl','能幫上忙的','of practical assistance'],
      ['helpless','','less','adj','ˈhɛlplɪs','無力自助的','unable to manage without help'],
      ['helper','','er','n','ˈhɛlpɚ','幫忙的人','someone who assists'],
      ['unhelpful','un','ful','adj','ʌnˈhɛlpfəl','幫不上忙的','of little assistance']
    ],
    use: [
      ['use','','','v','juz','使用某物','to put something to work'],
      ['useful','','ful','adj','ˈjusfəl','派得上用場的','serving a practical purpose'],
      ['useless','','less','adj','ˈjuslɪs','派不上用場的','serving no useful purpose'],
      ['usable','','able','adj','ˈjuzəbəl','可供使用的','fit to be used'],
      ['user','','er','n','ˈjuzɚ','使用者','a person using something'],
      ['reuse','re','','v','riˈjuz','再次使用','to put to use again'],
      ['misuse','mis','','v','mɪsˈjuz','用錯或濫用','to use in an improper way'],
      ['overuse','over','','v','ˌovɚˈjuz','使用過度','to use excessively'],
      ['reusable','re','able','adj','riˈjuzəbəl','可重複使用的','fit for another use'],
      ['unusable','un','able','adj','ˌʌnˈjuzəbəl','無法使用的','unfit for use']
    ],
    happy: [
      ['happy','','','adj','ˈhæpɪ','感到快樂的','feeling glad'],
      ['happily','','ly','adv','ˈhæpɪlɪ','快樂地','in a joyful way'],
      ['happiness','','ness','n','ˈhæpɪnɪs','快樂的感受','the feeling of being happy'],
      ['unhappy','un','','adj','ʌnˈhæpɪ','不快樂的','feeling sad or dissatisfied'],
      ['unhappiness','un','ness','n','ʌnˈhæpɪnɪs','不愉快的感受','a feeling of discontent']
    ],
    care: [
      ['care','','','n','kɛr','悉心照顧','attention to someone’s needs'],
      ['careful','','ful','adj','ˈkɛrfəl','謹慎小心的','taking pains to avoid mistakes'],
      ['careless','','less','adj','ˈkɛrlɪs','粗心的','paying insufficient attention']
    ],
    run: [
      ['run','','','v','rʌn','跑步','to move on foot at speed'],
      ['runner','','er','n','ˈrʌnɚ','跑步的人','a person who runs'],
      ['running','','ing','n','ˈrʌnɪŋ','跑步這項活動','the activity of running']
    ],
    plan: [
      ['plan','','','v','plæn','擬定計畫','to work out what to do'],
      ['planner','','er','n','ˈplænɚ','規劃的人','someone who makes plans'],
      ['planning','','ing','n','ˈplænɪŋ','規劃的過程','the work of making plans']
    ],
    move: [
      ['move','','','v','muv','移動位置','to change position'],
      ['mover','','er','n','ˈmuvɚ','搬運物品的人','someone who moves goods'],
      ['movement','','ment','n','ˈmuvmənt','移動或動作','a change in position']
    ],
    regular: [
      ['regular','','','adj','ˈrɛgjəlɚ','有規律的','following a steady pattern'],
      ['irregular','in','','adj','ɪˈrɛgjəlɚ','不規則的','lacking a steady pattern'],
      ['regularly','','ly','adv','ˈrɛgjəlɚlɪ','規律地','at consistent intervals'],
      ['irregularly','in','ly','adv','ɪˈrɛgjəlɚlɪ','不規則地','without a steady pattern']
    ],
    legal: [
      ['legal','','','adj','ˈligəl','合法的','allowed by law'],
      ['illegal','in','','adj','ɪˈligəl','違法的','against the law'],
      ['legally','','ly','adv','ˈligəlɪ','依法、合法地','in a lawful manner'],
      ['illegally','in','ly','adv','ɪˈligəlɪ','非法地','in violation of the law'],
      ['legalize','','ize','v','ˈligəlˌaɪz','使合法化','to make lawful']
    ],
    possible: [
      ['possible','','','adj','ˈpɑsəbəl','有可能的','able to happen'],
      ['impossible','in','','adj','ɪmˈpɑsəbəl','不可能的','unable to happen']
    ],
    agree: [
      ['agree','','','v','əˈgri','意見一致','to share an opinion'],
      ['disagree','dis','','v','ˌdɪsəˈgri','持不同意見','to hold a different opinion'],
      ['agreement','','ment','n','əˈgrimənt','達成的協議','an arrangement accepted by the parties'],
      ['disagreement','dis','ment','n','ˌdɪsəˈgrimənt','意見分歧','a difference of opinion'],
      ['agreeable','','able','adj','əˈgriəbəl','令人愉快的','pleasant to experience']
    ],
    play: [
      ['play','','','v','ple','玩遊戲','to take part in a game'],
      ['player','','er','n','ˈpleɚ','參與比賽的人','a participant in a game'],
      ['replay','re','','v','riˈple','重播','to play a recording again'],
      ['playful','','ful','adj','ˈplefəl','愛嬉戲的','fond of playing'],
      ['outplay','out','','v','aʊtˈple','比對手表現更好','to perform better than an opponent']
    ],
    view: [
      ['view','','','n','vju','視野、景象','a sight visible from a place'],
      ['preview','pre','','n','ˈpriˌvju','預先觀看的片段或機會','an advance look at something'],
      ['review','re','','n','rɪˈvju','回顧、檢視','a look back to assess something'],
      ['viewer','','er','n','ˈvjuɚ','觀看的人','a person watching something']
    ],
    act: [
      ['act','','','v','ækt','採取行動','to take action'],
      ['action','','ion','n','ˈækʃən','採取的行動','something done to achieve a result'],
      ['actor','','or','n','ˈæktɚ','扮演角色的人','a performer playing a role'],
      ['active','','ive','adj','ˈæktɪv','積極活動的','engaged in activity'],
      ['react','re','','v','rɪˈækt','作出反應','to respond to something'],
      ['reaction','re','ion','n','rɪˈækʃən','對刺激的反應','a response to a stimulus'],
      ['interact','inter','','v','ˌɪntɚˈækt','彼此互動','to act on one another'],
      ['interaction','inter','ion','n','ˌɪntɚˈækʃən','彼此的互動','an exchange between participants'],
      ['interactive','inter','ive','adj','ˌɪntɚˈæktɪv','可互動的','allowing a two-way exchange']
    ],
    form: [
      ['form','','','v','fɔrm','使成形','to give something shape'],
      ['formal','','al','adj','ˈfɔrməl','正式的','following an established convention'],
      ['formation','','ation','n','fɔrˈmeʃən','形成的過程','the process of taking shape'],
      ['reform','re','','v','rɪˈfɔrm','改革、改良','to change something for the better'],
      ['transform','trans','','v','trænsˈfɔrm','使改變形態','to change the form of something'],
      ['transformation','trans','ation','n','ˌtrænsfɚˈmeʃən','形態的轉變','a change in form or character'],
      ['deform','de','','v','dɪˈfɔrm','使變形','to distort the shape of something']
    ],
    port: [
      ['portable','','able','adj','ˈportəbəl','方便攜帶的','easy to carry from place to place'],
      ['transport','trans','','v','trænsˈpɔrt','運送到另一處','to carry to another location'],
      ['transportation','trans','ation','n','ˌtrænspɚˈteʃən','運輸或交通','the movement of people or goods']
    ],
    see: [
      ['see','','','v','si','看見','to perceive with the eyes'],
      ['foresee','fore','','v','fɔrˈsi','預見','to anticipate what will happen'],
      ['oversee','over','','v','ˌovɚˈsi','監督','to supervise an activity']
    ],
    write: [
      ['write','','','v','raɪt','寫下文字','to put words into written form'],
      ['writer','','er','n','ˈraɪtɚ','寫作者','a person who writes'],
      ['rewrite','re','','v','riˈraɪt','重新撰寫','to write a new version']
    ],
    scope: [
      ['telescope','tele','','n','ˈtɛləˌskop','望遠鏡','an instrument for viewing distant objects'],
      ['microscope','micro','','n','ˈmaɪkrəˌskop','顯微鏡','an instrument for viewing very small objects']
    ],
    phone: [
      ['telephone','tele','','n','ˈtɛləˌfon','電話','a device for speaking with someone at a distance'],
      ['microphone','micro','','n','ˈmaɪkrəˌfon','麥克風','a device that converts sound into an electrical signal']
    ],
    state: [
      ['state','','','v','stet','正式陳述','to express something explicitly'],
      ['statement','','ment','n','ˈstetmənt','陳述的內容','something explicitly declared'],
      ['understate','under','','v','ˌʌndɚˈstet','輕描淡寫','to present something as less significant'],
      ['overstate','over','','v','ˌovɚˈstet','誇大陳述','to present something as more significant'],
      ['understatement','under','ment','n','ˈʌndɚˌstetmənt','有所淡化的說法','a deliberately restrained description']
    ],
    friend: [
      ['friend','','','n','frɛnd','朋友','someone close to you'],
      ['friendship','','ship','n','ˈfrɛndʃɪp','友誼','a relationship between friends'],
      ['friendless','','less','adj','ˈfrɛndlɪs','沒有朋友的','having no friends']
    ],
    child: [
      ['child','','','n','tʃaɪld','小孩','a young person'],
      ['childhood','','hood','n','ˈtʃaɪldhʊd','童年','the period of being a child'],
      ['childish','','ish','adj','ˈtʃaɪldɪʃ','幼稚的','showing a lack of maturity'],
      ['childless','','less','adj','ˈtʃaɪldlɪs','沒有子女的','having no children']
    ],
    nation: [
      ['nation','','','n','ˈneʃən','國家、民族','a people forming a political community'],
      ['national','','al','adj','ˈnæʃənəl','全國性的','relating to the whole country'],
      ['international','inter','al','adj','ˌɪntɚˈnæʃənəl','跨國的','involving more than one nation']
    ],
    read: [
      ['read','','','v','rid','閱讀（現在式）','to make sense of written words (present tense)'],
      ['reader','','er','n','ˈridɚ','讀者','a person reading a text'],
      ['misread','mis','','v','mɪsˈrid','讀錯、誤解（現在式）','to interpret a text wrongly (present tense)']
    ]
  };
  const probes = [
    ['uncle','un',false,'n','ˈʌŋkəl','叔伯、舅舅等親屬','a brother of a parent, for example','經古法語傳入，源自拉丁語 avunculus（舅舅）。開頭的 un 是整個詞的一部分。','It came through Old French from Latin avunculus, a maternal uncle. The first two letters belong to the whole word.'],
    ['under','un',false,'prep','ˈʌndɚ','在……下面','below something','古英文已經有整個 under。under 自己還能作字首，如 understate。','Old English already had the whole word under. Under- itself can begin another word, as in understate.'],
    ['unhappy','un',true,'adj','ʌnˈhæpɪ','不快樂的','feeling sad','happy 可以獨立使用；un- 加上否定義。','Happy stands alone and un- contributes negation.'],
    ['unhelpful','un',true,'adj','ʌnˈhɛlpfəl','幫不上忙的','of little assistance','拆下 un-，helpful 仍有意思；加回去，意思轉為否定。','Helpful survives as a word and un- reverses its meaning.'],
    ['understate','under',true,'v','ˌʌndɚˈstet','輕描淡寫','to downplay something','under- 表示程度不足，state 表示陳述。','Under- signals insufficient degree and state means to express.']
  ];
  const history = ['nice','adj','naɪs','親切的、令人愉快的','kind or pleasant','中古英文曾用它形容人無知或愚昧，經古法語追溯到拉丁語 nescius。今天說 a nice person，通常是在稱讚對方。','In Middle English it could describe someone foolish or ignorant. It came through Old French from Latin nescius. Today a nice person is usually someone you appreciate.'];
  return { prefixes, roots, suffixes, origins, groups, probes, history };
});
