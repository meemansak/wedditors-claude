const randomUUID=()=>crypto.randomUUID?crypto.randomUUID():'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g,c=>{const r=Math.random()*16|0;return(c==='x'?r:(r&3|8)).toString(16);});

// One transaction covers a user action, its audit entry and notifications.
// A database mutex serializes writers across app processes during this first release.
// Records are private JSON documents, never served directly to the browser.
export class State {
  constructor(records=[]) { this.records=new Map(records.map(r=>[r.id,r])); }
  all(type) { return [...this.records.values()].filter(r=>r.type===type); }
  get(id,type) { const r=this.records.get(id);return r&&(!type||r.type===type)?r:undefined; }
  put(type,record) { const r={...record,id:record.id||randomUUID(),type};this.records.set(r.id,r);return r; }
  remove(id) { this.records.delete(id); }
}
export function memoryStore(seed=[]) {
  let records=structuredClone(seed),tail=Promise.resolve();
  return {transaction(fn) {
    const result=tail.then(async()=>{const state=new State(structuredClone(records));const value=await fn(state);records=structuredClone([...state.records.values()]);return value;});
    tail=result.catch(()=>{});return result;
  },async close(){},async verify(){return true;}};
}
