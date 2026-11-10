import {randomBytes,scrypt as scryptCallback,timingSafeEqual,createHash,createHmac} from 'node:crypto';
import {promisify} from 'node:util';
const scrypt=promisify(scryptCallback);
export class HttpError extends Error {constructor(status,message){super(message);this.status=status;}}
export const fail=(status,message)=>{throw new HttpError(status,message);};
export const token=()=>randomBytes(32).toString('hex');
export const digest=value=>createHash('sha256').update(value).digest('hex');
export async function hashPassword(password, {temporaryMinimum=12}={}) {
  if(typeof password!=='string'||password.length<temporaryMinimum||password.length>128)fail(400,`Use a password between ${temporaryMinimum} and 128 characters.`);
  const salt=randomBytes(16).toString('hex');const hash=await scrypt(password,salt,64);
  return `${salt}:${hash.toString('hex')}`;
}
export async function verifyPassword(password,encoded) {
  if(typeof password!=='string'||password.length>128)return false;
  const [salt,hex]=(encoded||'').split(':');
  if(!salt||!hex)return false;
  const actual=await scrypt(password,salt,64),expected=Buffer.from(hex,'hex');
  return actual.length===expected.length&&timingSafeEqual(actual,expected);
}
export function verifySignature(secret,timestamp,raw,signature) {
  if(!secret||typeof raw!=='string'||!/^\d{13}$/.test(timestamp||'')||Math.abs(Date.now()-Number(timestamp))>300000||! /^[a-f0-9]{64}$/.test(signature||''))return false;
  const expected=createHmac('sha256',secret).update(timestamp+'.'+raw).digest('hex');
  return timingSafeEqual(Buffer.from(signature),Buffer.from(expected));
}
export function text(value,label,max=500,required=false) {
  if(typeof value!=='string'||value.length>max||/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(value))fail(400,`Check ${label}.`);
  const result=value.trim();if(required&&!result)fail(400,`${label} is required.`);return result;
}
export function link(value,label='link') {
  const result=text(value??'',label,2000);if(!result)return '';
  const explicit=/^https?:\/\//i.test(result);
  const url=explicit?result:`https://${result}`;
  try {
    if(/[\\\t\r\n]/.test(result))throw Error();
    if(!explicit&&!/^[^\s/:?#@]+\.[^\s/:?#@]+(?::\d+)?(?:[/?#]|$)/u.test(result))throw Error();
    const parsed=new URL(url);
    if(!['http:','https:'].includes(parsed.protocol)||parsed.username||parsed.password)throw Error();
  }catch{fail(400,`Enter a valid web address for ${label}, such as wedditors.com.`);}
  return url;
}
export function money(value,label) {
  if(value===''||value===null||typeof value==='boolean')fail(400,`Check ${label}.`);
  const n=Number(value);if(!Number.isFinite(n)||n<0||n>1e10||Math.abs(n*100-Math.round(n*100))>0.0001)fail(400,`Enter a nonnegative amount with at most two decimals for ${label}.`);
  return Math.round(n*100);
}
