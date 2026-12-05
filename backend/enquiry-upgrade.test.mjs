import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import iso from 'i18n-iso-countries';
import {getCountries,getCountryCallingCode} from 'libphonenumber-js/max';
import {validateEnquiry} from './enquiries.mjs';
import {businessCountries,phoneCountries,normalizePhone,normalizeInstagram} from './enquiry-fields.mjs';
import {normalizeAttribution,recordVisit,touch} from './enquiry-attribution.mjs';

const payload=()=>({requestId:randomUUID(),formVersion:2,firstName:'मीमांसक',email:'Test@example.com',phone:'09876543210',phoneRegion:'IN',instagram:'https://www.instagram.com/Example.Studio/?igsh=sample',businessCountry:'CA',businessCity:'Montréal'});

test('built selectors contain every country, region, code and flag',async()=>{
 const html=await fs.readFile(new URL('../dist/contact/index.html',import.meta.url),'utf8');
 const svg=await fs.readFile(new URL('../dist/assets/enquiry-flags.svg',import.meta.url),'utf8');
 const options=name=>[...html.match(new RegExp('<select id="'+name+'"[\\s\\S]*?</select>'))[0].matchAll(/<option value="([A-Z]{2})" data-calling="([^"]*)">/g)].map(m=>[m[1],m[2]]);
 const business=options('businessCountry'),phone=options('phoneRegion');
 assert.equal(business.length,250);
 assert.deepEqual(business.map(([code])=>code).sort(),Object.keys(iso.getAlpha2Codes()).sort());
 assert.deepEqual(new Set(business.map(([code])=>code)),new Set(Object.keys(businessCountries)));
 assert.deepEqual(phone.map(([code])=>code).sort(),getCountries().sort());
 assert.equal(phone.length,Object.keys(phoneCountries).length);
 for(const [code,calling] of phone)assert.equal(calling,'+'+getCountryCallingCode(code));
 for(const [code] of [...business,...phone])assert.ok(svg.includes('<symbol id="'+code+'"'),code);
});

test('required fields are enforced server-side and international inputs are normalized',()=>{
 for(const field of ['firstName','email','phone','phoneRegion','instagram','businessCountry','businessCity']){
  const enquiry=payload();enquiry[field]=' ';assert.throws(()=>validateEnquiry(enquiry),field);
 }
 for(const [field,value] of [['email','wrong'],['phone','123'],['phoneRegion','ZZ'],['instagram','https://example.com/profile'],['businessCountry','ZZ']]){
  assert.throws(()=>validateEnquiry({...payload(),[field]:value}),field);
 }
 const {data}=validateEnquiry(payload());
 assert.equal(data.phone,'+919876543210');
 assert.equal(data.instagram,'@example.studio');
 assert.equal(data.businessCountryName,'Canada');
 assert.equal(data.businessCity,'Montréal');
 assert.equal(data.email,'test@example.com');
 assert.equal(normalizeInstagram('bad..handle'),'');
 const old={requestId:randomUUID(),firstName:'Legacy',email:'test@example.com'};
 assert.throws(()=>validateEnquiry(old));
 assert.doesNotThrow(()=>validateEnquiry(old,{allowLegacy:true}));
 assert.throws(()=>validateEnquiry({...old,formVersion:2},{allowLegacy:true}));
});

test('phone validation handles shared codes, territories and international paste',()=>{
 for(const [region,input,wanted] of [
  ['GB','020 7946 0958','+442079460958'],['US','+1 (202) 555-0123','+12025550123'],
  ['CA','416-555-0123','+14165550123'],['PR','787 555 0123','+17875550123'],
  ['AU','0412 345 678','+61412345678'],['ZA','082 123 4567','+27821234567'],
  ['BR','(11) 91234-5678','+5511912345678'],['JP','090-1234-5678','+819012345678'],
  ['IN','+91 (98765) 43210','+919876543210']
 ])assert.equal(normalizePhone(input,region),wanted,region);
 assert.equal(normalizePhone('+14165550123','US'),'');
});

test('first touch survives internal and direct navigation and tagged returns update last touch',()=>{
 const first=touch({path:'/wedding-video-editing-india/',referrer:'www.google.co.in'});
 const direct=touch({path:'/contact/?package=first'});
 const initial=recordVisit(null,first,false);
 assert.equal(recordVisit(initial,direct,true),initial);
 assert.equal(recordVisit(initial,direct,false),initial);
 const channels=[['instagram','paid_social'],['facebook','paid_social'],['whatsapp','social'],['linkedin','social'],['outreach','email']];
 for(const [source,medium] of channels){
  const recent=touch({path:'/packages/',params:{utm_source:source,utm_medium:medium,utm_campaign:'campaign'}});
  const attribution=normalizeAttribution({...recordVisit(initial,recent,false),conversionPage:'/contact/?private=email',market:'india'});
  assert.equal(attribution.first.source,'google');
  assert.equal(attribution.recent.source,source);
  assert.equal(attribution.recent.medium,medium);
  assert.equal(attribution.targetMarket,'India');
  assert.equal(attribution.conversionPage,'/contact/');
 }
 assert.equal(touch({referrer:'example.com'}).medium,'referral');
 assert.equal(touch({referrer:'instagram.com'}).medium,'social');
 assert.equal(touch({params:{utm_source:'mail@example.com'}}).confidence,'unknown');
});
