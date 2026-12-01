(() => {
  'use strict';
  const get = id => document.getElementById(id);
  const keys = ['name','writer','volume','edition','position','coverage','verified','checkedOn','sourceRef','memo'];
  const examples = [
    ['느티나무 정류장','편집실','우리 동네를 읽는 산문','수업용 가상 선집 · 첫째 판','1부, 18–21쪽','전문','checked','2026-03-12','연습용 서가 1칸 · 가상 선집의 목차와 본문을 대조','마지막 문단까지 수록된 경우의 기록 예시.'],
    ['종이배의 항로','편집실','짧은 이야기 모음','수업용 가상 자료집','2단원, 34쪽부터','발췌','pending','','','다음 수업 전에 발췌가 끝나는 쪽을 확인할 것.'],
    ['창문을 여는 시간','편집실','같은 작품, 다른 독법','수업용 가상 교재 · 개정판','3장, 51–52쪽','번역·재구성','checked','2026-04-09','연습용 서가 2칸 · 재구성 안내와 끝쪽을 확인','판본에 따라 구성이 달라지는 경우의 기록 예시.']
  ].map((values,i)=>({...Object.fromEntries(keys.map((k,j)=>[k,values[j]])),id:'example'+i}));
  let cards = [], shelf = 'demo', selected = examples[0].id, editing = null;
  const el = (tag,txt,cls) => {
    const node = document.createElement(tag);
    if (txt !== undefined) node.textContent = txt;
    if (cls) node.className = cls;
    return node;
  };
  const norm = value => value.normalize('NFC').trim().toLocaleLowerCase().replace(/\s+/g,' ');
  const ident = card => JSON.stringify(['name','writer','volume','edition','position'].map(k=>norm(card[k])));
  const status = card => card.verified === 'checked' ? '직접 대조함' : '확인 전';
  function invalid(card) {
    if (!card || keys.some(key=>typeof card[key]!=='string')) return '카드에 필요한 항목이 없습니다.';
    if (!card.name.trim() || !card.volume.trim()) return '작품명과 수록 자료명을 입력하세요.';
    if (!['미확인','전문','발췌','번역·재구성'].includes(card.coverage) || !['pending','checked'].includes(card.verified)) return '수록 범위와 확인 상태를 확인하세요.';
    if (card.checkedOn && !/^\d{4}-\d\d-\d\d$/.test(card.checkedOn)) return '대조 날짜를 확인하세요.';
    if (card.verified === 'checked' && (!card.checkedOn || !card.position.trim() || !card.sourceRef.trim())) return '직접 대조한 카드는 위치, 대조한 날짜, 확인 경로가 필요합니다.';
    return '';
  }
  function showFields(card) {
    const list = el('dl');
    for (const [label,value] of [
      ['수록 자료',card.volume],['판본·발행',card.edition],['수록 위치',card.position],['수록 범위',card.coverage],['확인 경로',card.sourceRef],['대조 날짜',card.checkedOn],['메모',card.memo]
    ]) {
      if (!value) continue;
      const row=el('div');row.append(el('dt',label),el('dd',value));list.append(row);
    }
    return list;
  }
  function viewCard(card) {
    const pane = get('card');pane.replaceChildren();
    if (!card) {
      pane.append(el('h2', shelf==='mine'&&!cards.length?'첫 카드를 꽂아 보세요.':'찾으시는 카드가 없습니다.','cardtitle'),
        el('p',shelf==='mine'&&!cards.length?'책의 판권면과 작품이 시작되는 쪽을 펼쳐 두면 기록하기 편합니다.':'검색어를 줄이거나 확인 상태를 바꿔 보세요.','empty'));
      return;
    }
    const head=el('div',undefined,'cardhead');
    head.append(el('span',shelf==='demo'?'수록 카드 / 가상 자료':'수록 카드'),el('b',status(card),'stamp'));
    pane.append(head,el('h2',card.name,'cardtitle'),el('p',card.writer || '작가 미기재','by'),showFields(card));
    if (shelf === 'mine') {
      const actions=el('div',undefined,'editbar');const edit=el('button','카드 수정'), remove=el('button','삭제');
      edit.onclick=()=>openForm(card);
      remove.onclick=()=>{
        if (!confirm('「'+card.name+'」 카드를 내 서가에서 삭제할까요?')) return;
        cards=cards.filter(c=>c.id!==card.id);selected=null;render();get('note').textContent='카드를 삭제했습니다.';
      };
      actions.append(edit,remove);pane.append(actions);
    }
  }
  function render() {
    const own=shelf==='mine', all=own?cards:examples, q=norm(get('search').value).split(' ').filter(Boolean);
    const filter=get('filter').value;
    const found=all.filter(c=>(filter==='all'||filter===c.verified)&&q.every(s=>norm(keys.map(k=>c[k]).join(' ')).includes(s)))
      .sort((a,b)=>a.name.localeCompare(b.name,'ko')||a.volume.localeCompare(b.volume,'ko'));
    if (!found.some(c=>c.id===selected)) selected=found[0]?.id;
    get('myShelf').setAttribute('aria-pressed',own);get('demoShelf').setAttribute('aria-pressed',!own);
    get('myCount').textContent=cards.length;get('listCount').textContent='검색 결과 '+found.length+'장 / 전체 '+all.length+'장';
    get('viewName').textContent=own?'내 수록 카드':'예시 카드';
    get('shelfNote').textContent=own?'현재 탭에서 작업합니다. 보관하려면 ‘내 색인 저장’을 누르세요.':'예시 서가의 작품과 자료명은 기록 연습을 위해 만든 가상 자료입니다.';
    get('export').disabled=!cards.length;get('print').disabled=!found.length;
    const rows=found.map(card=>{
      const b=el('button',undefined,'record');b.setAttribute('aria-pressed',card.id===selected);
      b.append(el('strong',card.name),el('small',card.volume));
      b.onclick=()=>{selected=card.id;render();get('results').querySelector('[aria-pressed=true]')?.focus({preventScroll:true});};return b;
    });
    get('results').replaceChildren(...rows);viewCard(found.find(c=>c.id===selected));
    const printRows=found.map(card=>{
      const item=el('article');item.append(el('h2',card.name),el('p',[card.writer,status(card)].filter(Boolean).join(' · ')),showFields(card));return item;
    });
    get('paper').replaceChildren(el('h1','판본서가 · 작품 수록처 색인'),el('p',[(own?'내 서가':'가상 자료 예시'),get('filter').selectedOptions[0].textContent,get('search').value,'검색 결과 '+found.length+'장'].filter(Boolean).join(' · ')),...printRows);
  }
  function resetQuery(){get('search').value='';get('filter').value='all';get('note').textContent='';}
  function switchShelf(next){shelf=next;selected=null;resetQuery();render();}
  function openForm(card) {
    editing=card?.id||null;get('cardForm').reset();get('formNote').textContent='';
    if (card) keys.forEach(k=>get(k).value=card[k]);
    get('editorTitle').textContent=card?'수록 카드 수정':'수록 카드 작성';
    get('cardForm').querySelector('[type=submit]').textContent=card?'수정 저장':'카드 등록';
    get('editor').showModal();get('name').focus();
  }
  get('create').onclick=()=>openForm(null);get('close').onclick=()=>get('editor').close();
  get('myShelf').onclick=()=>switchShelf('mine');get('demoShelf').onclick=()=>switchShelf('demo');
  get('search').oninput=render;get('filter').onchange=render;get('print').onclick=()=>window.print();
  get('cardForm').onsubmit=e=>{
    e.preventDefault();const card=Object.fromEntries(keys.map(k=>[k,get(k).value.trim()]));
    const error=invalid(card);if(error){get('formNote').textContent=error;return;}
    if(cards.some(c=>c.id!==editing&&ident(c)===ident(card))){get('formNote').textContent='같은 작품과 위치의 카드가 이미 있습니다.';return;}
    card.id=editing||crypto.randomUUID();
    if(editing) cards=cards.map(c=>c.id===editing?card:c);else cards.push(card);
    shelf='mine';selected=card.id;resetQuery();get('editor').close();render();get('note').textContent=editing?'수정을 저장했습니다.':'내 서가에 카드를 등록했습니다.';
  };
  get('export').onclick=()=>{
    const blob=new Blob([JSON.stringify({format:'guk-eo-source-index',version:1,records:cards},null,2)],{type:'application/json'});
    const url=URL.createObjectURL(blob),a=el('a');a.href=url;a.download='판본서가_색인.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  };
  get('import').onclick=()=>get('file').click();
  get('file').onchange=async e=>{
    const file=e.target.files[0];if(!file)return;
    try {
      if(file.size>12_000_000)throw Error('12MB 이하 색인 파일을 골라 주세요.');
      const raw=JSON.parse((await file.text()).replace(/^\uFEFF/,''));
      if(raw?.format!=='guk-eo-source-index'||raw.version!==1||!Array.isArray(raw.records))throw Error('판본서가 또는 이전 작품 수록처 색인 파일을 골라 주세요.');
      const incoming=raw.records.map((row,i)=>{const err=invalid(row);if(err)throw Error((i+1)+'번째 카드 · '+err);return Object.fromEntries(keys.map(k=>[k,row[k].trim()]));});
      const known=new Set(cards.map(ident)), added=[];
      for (const card of incoming) {const key=ident(card);if(known.has(key))continue;known.add(key);added.push({...card,id:crypto.randomUUID()});}
      cards.push(...added);shelf='mine';selected=added[0]?.id;resetQuery();render();
      get('note').textContent=added.length+'장 추가 · 중복 '+(incoming.length-added.length)+'장 건너뜀';
    } catch(err) {get('note').textContent='가져오기 실패 · '+(err instanceof SyntaxError?'JSON 파일을 확인하세요.':err.message);}
    finally {get('file').value='';}
  };
  window.addEventListener('pagehide',()=>{get('cardForm').reset();get('search').value='';cards=[];shelf='demo';selected=null;if(get('editor').open)get('editor').close();render();get('note').textContent='';});
  window.addEventListener('pageshow',e=>{if(e.persisted || performance.getEntriesByType('navigation')[0]?.type==='back_forward')location.reload();});
  render();
})();

