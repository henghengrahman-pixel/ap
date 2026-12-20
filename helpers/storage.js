const fs = require('fs');
const path = require('path');
const { DEFAULT_SEO } = require('./seo');
const { safeLink, safeImage } = require('./urls');
const { normalizeRel } = require('./quality');

const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
const DEFAULT_BUTTONS = [
  {name:'LOGIN',color:'silver',width:'full'}, {name:'DAFTAR',color:'red',width:'full'},
  {name:'RTP SLOT'}, {name:'PREDIKSI BOLA'}, {name:'PREDIKSI TOGEL'}, {name:'BUKTI JP'},
  {name:'PROMOSI'}, {name:'LINK ALTERNATIF'}
].map((b,i)=>({link:'#',color:'silver',width:'half',active:true,order:i+1,...b}));
const NAV_DEFAULTS = [
  {name:'HOME',link:'/',icon:'home'},
  {name:'DAFTAR',link:'#',icon:'register'},
  {name:'WHATSAPP',link:'#',icon:'whatsapp'},
  {name:'LIVE CHAT',link:'#',icon:'chat'}
].map((n,i)=>({...n,imageUrl:'',active:true,order:i+1}));
const DEFAULT_SETTINGS = {
  ...DEFAULT_SEO,
  siteName:'OMTOGEL', logoUrl:'', faviconUrl:'', backgroundUrl:'',
  desktopBackgroundUrl:'', mobileBackgroundUrl:'', footerText:'Copyright © 2026 Aplikasi OMTOGEL. All Rights Reserved',
  sliderInterval:4200, backgroundOpacity:0.3,logoWidthDesktop:260,logoWidthMobile:210,logoHeightDesktop:86,logoHeightMobile:70,logoAlt:'',
  buttons:DEFAULT_BUTTONS, navItems:NAV_DEFAULTS
};
const DEFAULT_SLIDERS = [];
function clone(value){ return JSON.parse(JSON.stringify(value)); }
function filePath(file){ fs.mkdirSync(DATA_DIR,{recursive:true}); return path.join(DATA_DIR,file); }
function safeReadJson(file,fallback){
  const target=filePath(file);
  if(!fs.existsSync(target)){ safeWriteJson(file,fallback); return clone(fallback); }
  try {
    const raw=JSON.parse(fs.readFileSync(target,'utf8'));
    if(Array.isArray(fallback)) return Array.isArray(raw) ? raw : clone(fallback);
    return raw && typeof raw==='object' && !Array.isArray(raw) ? {...clone(fallback),...raw} : clone(fallback);
  }catch(err){ console.error('Gagal baca '+file,err.message); return clone(fallback); }
}
function safeWriteJson(file,data){
  const target=filePath(file),tmp=target+'.tmp';
  fs.writeFileSync(tmp,JSON.stringify(data,null,2),'utf8'); fs.renameSync(tmp,target);
}
function legacyNav(data){
  const keys=['Home','Register','Whatsapp','Livechat'];
  return NAV_DEFAULTS.map((n,i)=>({...n,name:data['bottom'+keys[i]+'Name']||n.name,link:data['bottom'+keys[i]+'Link']||n.link}));
}
function getSettings(){
  // Read original storage without replacing configured values; migrate old button order and nav once in memory.
  const raw=safeReadJson('settings.json',{});
  const data={...clone(DEFAULT_SETTINGS),...raw};
  if(!Object.hasOwn(raw,'navItems')) data.navItems=legacyNav(raw);
  if(!Object.hasOwn(raw,'desktopBackgroundUrl')) data.desktopBackgroundUrl=raw.backgroundUrl||'';
  if(!Object.hasOwn(raw,'mobileBackgroundUrl')) data.mobileBackgroundUrl=raw.backgroundUrl||'';
  let buttons=Array.isArray(data.buttons)?data.buttons:clone(DEFAULT_BUTTONS);
  if(buttons.length && !buttons.some(b=>Object.hasOwn(b,'width'))) {
    const rank=new Map(DEFAULT_BUTTONS.map((b,i)=>[b.name,i]));
    buttons=buttons.slice().sort((a,b)=>(rank.get(String(a.name).toUpperCase())??99)-(rank.get(String(b.name).toUpperCase())??99));
    if(!buttons.some(b=>String(b.name).toUpperCase()==='PREDIKSI BOLA')) {
      const i=buttons.findIndex(b=>String(b.name).toUpperCase()==='RTP SLOT');
      if(i>=0) buttons.splice(i+1,0,clone(DEFAULT_BUTTONS[3]));
    }
    buttons=buttons.map((b,i)=>({...b,width:/^(LOGIN|DAFTAR)$/i.test(b.name)?'full':'half',order:i+1}));
  }
  const nav=Array.isArray(data.navItems)?data.navItems:clone(NAV_DEFAULTS);
  data.buttons=buttons.filter(b=>b&&typeof b==='object').map((b,i)=>({...b,link:safeLink(b.link,'#'),rel:normalizeRel(b.rel),imageUrl:safeImage(b.imageUrl),width:b.width==='full'?'full':'half',order:Number(b.order)||i+1})).sort((a,b)=>a.order-b.order);
  data.navItems=nav.filter(n=>n&&typeof n==='object').map((n,i)=>({...n,link:safeLink(n.link,'#'),rel:normalizeRel(n.rel),imageUrl:safeImage(n.imageUrl),order:Number(n.order)||i+1})).sort((a,b)=>a.order-b.order);
  for(const key of ['logoUrl','faviconUrl','desktopBackgroundUrl','mobileBackgroundUrl','seoOgImage']) data[key]=safeImage(data[key]);
  data.sliderInterval=Math.min(15000,Math.max(2000,Number(data.sliderInterval)||4200));
  data.backgroundOpacity=Math.min(0.9,Math.max(0,Number(data.backgroundOpacity)||0));
  for(const [key,min,max,def] of [['logoWidthDesktop',120,420,260],['logoWidthMobile',100,320,210],['logoHeightDesktop',40,150,86],['logoHeightMobile',35,120,70]])data[key]=Math.min(max,Math.max(min,Number(data[key])||def));
  return data;
}
function saveSettings(data){safeWriteJson('settings.json',data);}
function getSliders(){
  return safeReadJson('sliders.json',DEFAULT_SLIDERS).filter(s=>s&&typeof s==='object').map((s,i)=>({...s,imageUrl:safeImage(s.imageUrl),mobileImageUrl:safeImage(s.mobileImageUrl),link:safeLink(s.link,'#'),rel:normalizeRel(s.rel),altText:typeof s.altText==='string'?s.altText:String(s.title||''),order:Number(s.order)||i+1})).sort((a,b)=>a.order-b.order);
}
function saveSliders(data){safeWriteJson('sliders.json',data);}
function getShortlinks(){return safeReadJson('shortlinks.json',[]).filter(s=>s&&typeof s==='object');}
function saveShortlinks(value){safeWriteJson('shortlinks.json',value);}
module.exports={DATA_DIR,DEFAULT_SETTINGS,DEFAULT_SLIDERS,DEFAULT_BUTTONS,NAV_DEFAULTS,getSettings,saveSettings,getSliders,saveSliders,getShortlinks,saveShortlinks};
