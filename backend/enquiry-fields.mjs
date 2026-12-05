import countries from 'i18n-iso-countries';
import english from 'i18n-iso-countries/langs/en.json' with {type:'json'};
import {getCountries,getCountryCallingCode,parsePhoneNumberFromString} from 'libphonenumber-js/max';

countries.registerLocale(english);
export const businessCountries = countries.getNames('en',{select:'official'});
export const phoneCountries = Object.fromEntries(getCountries().map(code=>[code,getCountryCallingCode(code)]));
export const discoveryChoices = ['Google Search','Other Search Engine','Instagram','Facebook','WhatsApp','LinkedIn','Email Outreach','Existing Client / Referral','Another Website','Other','Not Sure'];

export function normalizeInstagram(value){
 let username=value.trim();
 if(/^https?:\/\//i.test(username)){
  try{
   const url=new URL(username);
   if(!['instagram.com','www.instagram.com'].includes(url.hostname)||url.username||url.password||url.port)return '';
   username=url.pathname.match(/^\/([\w.]+)\/?$/)?.[1]??'';
  }catch{return '';}
 }
 username=username.replace(/^@/,'');
 return /^(?!\.)(?!.*\.\.)(?!.*\.$)[a-z\d._]{1,30}$/i.test(username)?'@'+username.toLowerCase():'';
}

export function normalizePhone(value,region){
 if(!Object.hasOwn(phoneCountries,region))return '';
 try{
  const number=parsePhoneNumberFromString(value,{defaultCountry:region,extract:false});
  if(!number?.isValid()||number.countryCallingCode!==phoneCountries[region])return '';
  if(number.country&&number.country!==region)return '';
  return number.number;
 }catch{return '';}
}
