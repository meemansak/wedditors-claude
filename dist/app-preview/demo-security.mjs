export class HttpError extends Error{constructor(status,message){super(message);this.status=status;}}
export const fail=(status,message)=>{throw new HttpError(status,message);};
export const hashPassword=async()=>{throw new Error('Passwords are disabled in this sample preview.');};
export function text(value,label,max=500,required=false) {
  if(typeof value!=='string'||value.length>max||/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(value))fail(400,`Check ${label}.`);
  const result=value.trim();if(required&&!result)fail(400,`${label} is required.`);return result;
}
export function link(value,label='link') {
  const result=text(value??'',label,2000);if(!result)return '';
  try {const u=new URL(result);if(!['http:','https:'].includes(u.protocol)||u.username||u.password)throw Error();}catch{fail(400,`Enter a complete http or https ${label}.`);}return result;
}
export function money(value,label) {
  if(value===''||value===null||typeof value==='boolean')fail(400,`Check ${label}.`);
  const n=Number(value);if(!Number.isFinite(n)||n<0||n>1e10||Math.abs(n*100-Math.round(n*100))>0.0001)fail(400,`Enter a nonnegative amount with at most two decimals for ${label}.`);
  return Math.round(n*100);
}
