import {randomUUID} from 'node:crypto';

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
export async function mysqlStore(env=process.env) {
  if(!env.DB_NAME||!env.DB_USER||!env.DB_PASSWORD)throw Error('Configure the separate operations MySQL database before starting.');
  const {default:mysql}=await import('mysql2/promise');
  const pool=mysql.createPool({host:env.DB_HOST||'127.0.0.1',port:Number(env.DB_PORT)||3306,database:env.DB_NAME,user:env.DB_USER,password:env.DB_PASSWORD,connectionLimit:4,queueLimit:20,waitForConnections:true,charset:'utf8mb4',timezone:'Z'});
  await pool.query(`CREATE TABLE IF NOT EXISTS ops_records (id VARCHAR(100) PRIMARY KEY, kind VARCHAR(30) NOT NULL, payload JSON NOT NULL, INDEX(kind)) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin`);
  await pool.query('CREATE TABLE IF NOT EXISTS ops_lock (id INT PRIMARY KEY)');
  await pool.query('INSERT IGNORE INTO ops_lock(id) VALUES(1)');
  return {async transaction(fn) {
    const conn=await pool.getConnection();
    try {
      await conn.beginTransaction();await conn.query('SELECT id FROM ops_lock WHERE id=1 FOR UPDATE');
      const [rows]=await conn.query('SELECT id, payload FROM ops_records');
      const before=new Map(rows.map(r=>[r.id,typeof r.payload==='string'?r.payload:JSON.stringify(r.payload)]));
      const state=new State([...before.values()].map(s=>JSON.parse(s))),result=await fn(state);
      for(const [id,record] of state.records) {
        const json=JSON.stringify(record);
        if(before.get(id)!==json)await conn.execute('INSERT INTO ops_records(id,kind,payload) VALUES(?,?,?) ON DUPLICATE KEY UPDATE kind=VALUES(kind),payload=VALUES(payload)',[id,record.type,json]);
      }
      for(const id of before.keys())if(!state.records.has(id))await conn.execute('DELETE FROM ops_records WHERE id=?',[id]);
      await conn.commit();return result;
    } catch(error) {await conn.rollback();throw error;} finally {conn.release();}
  },async verify(){await pool.query('SELECT 1');return true;},close:()=>pool.end()};
}
