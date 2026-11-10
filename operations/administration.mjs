import {audit, publicUser} from './domain.mjs';
import {fail, hashPassword, text} from './security.mjs';

export function requireAdmin(actor) {
  if (actor.role !== 'admin') fail(403, 'Admin access required.');
}

export function setStudioTrash(s, actor, id, {trashed, confirmName}={}) {
  requireAdmin(actor);
  const studio = s.get(id, 'client');
  if (!studio) fail(404, 'Studio not found.');
  if (typeof trashed !== 'boolean') fail(400, 'Choose move to Trash or restore.');
  if (trashed === Boolean(studio.trashedAt)) return {ok:true};
  if (trashed && confirmName !== studio.name) fail(400, 'Confirm the studio name to move it to Trash.');
  studio.trashedAt = trashed ? new Date().toISOString() : '';
  if (trashed) {
    const clients = new Set(s.all('user').filter(u => u.clientId === id).map(u => u.id));
    for (const session of s.all('session')) if (clients.has(session.userId)) s.remove(session.id);
  }
  audit(s, actor, trashed ? 'Studio moved to Trash' : 'Studio restored', '', studio.name);
  return {ok:true};
}

export function setProjectTrash(s,actor,id,{trashed,confirmName}={}) {
  requireAdmin(actor);
  const p=s.get(id,'project');if(!p)fail(404,'Project not found.');
  if(typeof trashed!=='boolean')fail(400,'Choose move to Trash or restore.');
  if(trashed===Boolean(p.trashedAt))return {ok:true};
  if(trashed&&confirmName!==p.name)fail(400,'Confirm the project name to move it to Trash.');
  if(trashed&&s.get('sheet-outbox-'+id,'sheetOutbox')?.state==='pending')fail(409,'Wait for the pending Sheet update to finish before moving this project to Trash.');
  if(!trashed&&s.get(p.clientId,'client')?.trashedAt)fail(409,'Restore this project’s studio first.');
  p.trashedAt=trashed?new Date().toISOString():'';
  p.version++;p.updatedAt=new Date().toISOString();
  audit(s,actor,trashed?'Project moved to Trash':'Project restored',id,p.name);
  return {ok:true};
}

export const firstNameKey = name => String(name).trim().split(/\s+/)[0].normalize('NFKD').toLowerCase().replace(/[^a-z0-9]/g, '');

export async function provisionEditorLogins(s, actor, data) {
  requireAdmin(actor);
  if (!Array.isArray(data.editors) || data.editors.length > 60 || (!data.editors.length && !data.tanmayQcPassword)) {
    fail(400, 'Select at least one editor or Tanmay’s QC login.');
  }
  const usernames = new Set(s.all('user').map(u => u.username));
  const selected = new Set();
  const updates = [];
  function reserve(value) {
    const username = text(value, 'username', 100, true).toLowerCase();
    if (!/^[a-z0-9_.@+-]{3,100}$/.test(username)) fail(400, 'Use a valid username of at least three characters.');
    if (usernames.has(username)) fail(409, `Username already in use: ${username}.`);
    usernames.add(username);
    return username;
  }
  for (const entry of data.editors) {
    const u = s.get(entry?.id, 'user');
    if (!u || u.role !== 'editor' || !u.directoryOnly || u.active || u.directoryStatus !== 'available' || selected.has(u.id)) {
      fail(409, 'The selected editor list changed. Refresh and choose available editor profiles.');
    }
    selected.add(u.id);
    const first = firstNameKey(u.sourceLabel || u.name);
    if (!first) fail(400, 'Check the editor’s source name.');
    const username = reserve(entry.username);
    if (first === 'tanmay') {
      if (username !== 'tanmay') fail(400, 'Use tanmay for the editing account.');
      updates.push({u, username, password:data.tanmayEditorPassword, temporaryMinimum:7});
    } else {
      const template = text(data.template, 'temporary password pattern', 128, true);
      if (!template.includes('{firstname}')) fail(400, 'Use {firstname} in the temporary password pattern.');
      updates.push({u, username, password:template.replaceAll('{firstname}', first), temporaryMinimum:12});
    }
  }
  if (data.tanmayQcPassword) {
    const username = reserve('tanmayqc');
    const editor = s.all('user').find(u => u.role === 'editor' && firstNameKey(u.sourceLabel || u.name) === 'tanmay');
    if (!editor) fail(400, 'Add Tanmay’s editor profile first.');
    updates.push({u:null, username, password:data.tanmayQcPassword, temporaryMinimum:12});
  }
  const saved = [];
  for (const {u, username, password, temporaryMinimum} of updates) {
    const passwordHash = await hashPassword(password, {temporaryMinimum});
    const account = s.put('user', {
      ...(u || {name:'Tanmay', role:'qc', clientId:'', grants:[], denied:[], createdAt:new Date().toISOString()}),
      username, passwordHash, active:true, mustChange:true, directoryOnly:false
    });
    audit(s, actor, 'Temporary login created', '', `${account.name} (${account.role})`);
    saved.push(publicUser(account));
  }
  return {users:saved};
}
