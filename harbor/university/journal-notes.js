const draftsKey='university-island.journal-drafts.v1';

export function createJournalNotes(form, evening, lang) {
  const t=(zh,en)=>lang==='zh'?zh:en;
  const find=selector=>form.querySelector(selector);
  const topic=find('[data-evening-note-key]'), input=find('[data-evening-note]');
  const save=find('[data-evening-save]'), copy=find('[data-evening-copy]'), status=find('[data-evening-saved]');
  const conflict=find('[data-note-conflict]'), other=find('[data-note-other]');
  const drafts=new Map();
  try {
    const stored=JSON.parse(sessionStorage.getItem(draftsKey));
    for (const {value:key} of topic.options) {
      const draft=stored?.[key];
      if (typeof draft?.value==='string' && typeof draft.base==='string') drafts.set(key,draft);
    }
  } catch { /* A restricted browser can keep its drafts in this tab's memory. */ }

  let displayed='';
  function setDraft(key,draft) {
    if (draft) drafts.set(key,draft); else drafts.delete(key);
    try {
      if (drafts.size) sessionStorage.setItem(draftsKey,JSON.stringify(Object.fromEntries(drafts)));
      else sessionStorage.removeItem(draftsKey);
    } catch { /* In-memory drafts can still be copied or retried. */ }
  }
  function showStatus(message) {
    const draft=drafts.get(topic.value);
    const changed=Boolean(draft && draft.value.trim()!==displayed);
    const diverged=changed && draft.base!==displayed;
    conflict.hidden=!diverged;
    if (diverged) other.textContent=displayed || t('（空白）','(Empty note)');
    save.disabled=!changed || diverged;
    save.textContent=draft?.failed?t('重试保存','Retry save'):t('记下','Save note');
    copy.hidden=!(diverged || draft?.failed) || !input.value;
    status.textContent=message??(diverged
      ? t('其他页面更新了这段手记。上方是你的草稿，请比对后选择。','Another tab updated this note. Compare it with your draft above and choose a version.')
      : draft?.failed ? t('保存失败，请重试或先复制草稿。','Could not save. Retry or copy your draft.') : '');
  }
  function load(message) {
    const key=topic.value;
    displayed=evening.get().notes[key];
    if (drafts.get(key)?.value===displayed) setDraft(key,null);
    const text=drafts.get(key)?.value??displayed;
    if (input.value!==text) input.value=text;
    showStatus(message);
  }
  function refresh() {
    if (evening.get().notes[topic.value]!==displayed) load();
  }
  topic.addEventListener('change',()=>load());
  input.addEventListener('input',()=>{
    const key=topic.value, prior=drafts.get(key);
    setDraft(key,input.value.trim()===displayed?null:{value:input.value,base:prior?.base??displayed,failed:prior?.failed});
    showStatus();
  });
  async function commit(replace) {
    const key=topic.value, draft=drafts.get(key);
    if (!draft || (!replace && save.disabled)) return;
    // Check the version actually shown to the visitor even if an event from a
    // third tab is still in flight. Web Locks serializes simultaneous submits.
    const expected=replace?displayed:draft.base;
    function write() {
      if (drafts.get(key)!==draft) return;
      const ok=evening.saveNote(key,draft.value.trim(),expected);
      if (ok) setDraft(key,null);
      else if (evening.get().notes[key]===expected) setDraft(key,{...draft,failed:true});
      if (topic.value===key) load(ok?t('已保存','Saved'):undefined);
    }
    try {
      if (navigator.locks) {
        await navigator.locks.request('university-island.journal.'+key,write);
        return;
      }
    } catch { /* Some browsers deny the lock service along with storage. */ }
    write();
  }
  form.addEventListener('submit',event=>{event.preventDefault();commit(false);});
  find('[data-note-use-mine]').addEventListener('click',()=>commit(true));
  find('[data-note-use-other]').addEventListener('click',()=>{
    setDraft(topic.value,null);
    load(t('已采用其他页面的版本。','Using the version saved in the other tab.'));
    input.focus();
  });
  copy.addEventListener('click',async()=>{
    const key=topic.value, draft=drafts.get(key);
    if (!draft) return;
    const stillEditing=()=>input.getClientRects().length && topic.value===key && drafts.get(key)===draft;
    try {
      await navigator.clipboard.writeText(draft.value);
      if (stillEditing()) showStatus(t('草稿已复制。','Draft copied.'));
    } catch {
      if (!stillEditing()) return;
      input.focus(); input.select();
      showStatus(t('已选中草稿，请使用设备的复制命令。','Draft selected. Use your device’s Copy command.'));
    }
  });
  return {load,refresh};
}
