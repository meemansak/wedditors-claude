export class HttpError extends Error{constructor(status,message){super(message);this.status=status;}}
export const fail=(status,message)=>{throw new HttpError(status,message);};
export const hashPassword=async()=>{throw new Error('Passwords are disabled in this sample preview.');};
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
