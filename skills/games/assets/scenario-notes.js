// The host supplies a same-origin, local-only notebook endpoint. Keep localStorage
// as a synchronous cache so navigation and reloading during a save are safe.
function createScenarioFiles(panel) {
  const records=new Map();
  let current;
  const notice=document.createElement("p");
  notice.className="notes-status";
  notice.setAttribute("role","status");
  notice.hidden=true;
  panel.append(notice);
  const report=(record,message)=>{
    if (record!==current) return;
    notice.hidden=!message;
    notice.textContent=message;
  };
  function remember(record) {
    try {
      localStorage.setItem(record.key+".sync",JSON.stringify({version:record.version,dirty:record.dirty}));
    } catch { /* A disk save can still succeed. */ }
  }
  const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  async function exchange(record,change) {
    const body=JSON.stringify({game:record.game,scenario:record.scenario,...change});
    const result=await fetch("/api/scenario-notes",{method:"POST",headers:{"Content-Type":"application/json"},
      body,keepalive:body.length<16000,signal:AbortSignal.timeout(10000)});
    if (result.status===409) throw Error("conflict");
    if (!result.ok) throw Error("offline");
    return result.json();
  }
  function failed(record,error) {
    report(record,error.message==="conflict"
      ? "Another copy changed. Your edits are still in this browser. Copy them before reconciling the two versions."
      : "The scenario file is unavailable. Reopen the Arcade to retry saving.");
  }
  async function flush(record) {
    clearTimeout(record.timer);
    if (!record.ready || record.saving || !record.dirty) return;
    record.saving=true;
    const sent=record.data;
    try {
      const result=await exchange(record,{version:record.version,data:sent});
      record.version=result.version;
      record.dirty=!equal(sent,record.data);
      remember(record);
      report(record,"");
    } catch(error) {failed(record,error);}
    finally {
      record.saving=false;
      if (sent!==record.data && record.dirty) flush(record);
    }
  }
  async function load(record) {
    try {
      const saved=await exchange(record);
      if (saved.data && !equal(saved.data,record.data)) {
        if (record.dirty && record.version!==saved.version) throw Error("conflict");
        if (!record.dirty && !record.version && record.hasLocal) throw Error("conflict");
        if (!record.dirty) {
          record.data=saved.data;
          if (record===current) record.restore(saved.data);
        }
      }
      record.dirty=saved.data ? !equal(saved.data,record.data) : record.dirty || record.hasLocal;
      record.version=saved.version;
      record.ready=true;
      remember(record);
      await flush(record);
    } catch(error) {failed(record,error);}
  }
  window.addEventListener("pagehide",()=>records.forEach(flush));
  document.addEventListener("visibilitychange",()=>{if (document.hidden) records.forEach(flush);});
  return {
    open(game,scenario,key,data,restore) {
      if (current) flush(current);
      const existing=records.get(key);
      if (existing && (!existing.ready || existing.saving || existing.dirty)) {
        current=existing;
        current.restore=restore;
        if (current.ready) flush(current);
        return;
      }
      let meta;
      try {meta=JSON.parse(localStorage.getItem(key+".sync"));} catch {}
      current={game,scenario,key,data:structuredClone(data),restore,version:meta?.version||0,dirty:!!meta?.dirty,
        hasLocal:!!(data.blocks.length>1 || data.blocks[0] || data.pads.length || data.scratch)};
      records.set(key,current);
      report(current,"");
      load(current);
    },
    changed(data) {
      if (!current) return;
      current.data=structuredClone(data);
      current.dirty=true;
      remember(current);
      clearTimeout(current.timer);
      current.timer=setTimeout(flush,180,current);
    }
  };
}
