const express=require('express');
const crypto=require('crypto');
const fs=require('fs');
const path=require('path');
const router=express.Router();
const {requireAdmin,redirectIfAdmin}=require('../middleware/auth');
const {DEFAULT_SEO,buildSeo,keywordAudit,publicOrigin,cleanText,verification}=require('../helpers/seo');
const {safeLink,safeImage,redirectTarget,validSlug}=require('../helpers/urls');
const {DATA_DIR,getSettings,saveSettings,getSliders,saveSliders,getShortlinks,saveShortlinks}=require('../helpers/storage');
const {normalizeRel,cleanMultiline,siteQuality,descriptiveAlt}=require('../helpers/quality');
const prefix='/pinktiger8008';
const text=(v,max=100)=>cleanText(v,'',max);
const val=(v,def,min,max)=>Math.min(max,Math.max(min,Number.isFinite(Number(v))&&v!==''?Number(v):def));
const rows=v=>v&&typeof v==='object'?Object.values(v).filter(x=>x&&typeof x==='object').slice(0,100):[];
const icons=['home','register','whatsapp','chat','link','star','info'];
const flash=(res,page,error='')=>res.redirect(prefix+page+'?'+(error?'error='+encodeURIComponent(error):'saved=1'));

function timingEqual(a,b){
  const digest=v=>crypto.createHash('sha256').update(String(v||'')).digest();
  return crypto.timingSafeEqual(digest(a),digest(b));
}
function credentials(id,password){
  const production=process.env.NODE_ENV==='production';
  const admin=process.env.ADMIN_ID||(production?'':'admin'),pass=process.env.ADMIN_PASSWORD||(production?'':'123456');
  return (!!admin&&!!pass)&&timingEqual(id,admin)&&timingEqual(password,pass);
}
const failures=new Map();
const bucket=req=>req.ip||'unknown';
function limitLogin(req,res,next){
  const now=Date.now();
  for(const [key,v] of failures)if(now-v.since>15*60*1000)failures.delete(key);
  if((failures.get(bucket(req))||{}).count>=10)return res.status(429).send('Terlalu banyak percobaan login. Coba lagi dalam 15 menit.');
  next();
}

router.use((req,res,next)=>{
  if(!req.session.csrf)req.session.csrf=crypto.randomBytes(32).toString('hex');
  res.locals.csrf=req.session.csrf;
  if(req.method==='POST'){
    const token=req.get('x-csrf-token')||(req.body&&req.body._csrf);
    if(!token||!timingEqual(token,req.session.csrf))return res.status(403).send('Sesi formulir tidak valid. Muat ulang halaman.');
  }
  next();
});
router.get('/login',redirectIfAdmin,(req,res)=>res.render('login',{error:req.query.error}));
router.post('/login',redirectIfAdmin,limitLogin,(req,res,next)=>{
  if(!credentials(req.body.adminId,req.body.password)){
    const key=bucket(req),prior=failures.get(key)||{since:Date.now(),count:0};
    prior.count++;failures.set(key,prior);
    return res.redirect(prefix+'/login?error=1');
  }
  failures.delete(bucket(req));
  req.session.regenerate(err=>{
    if(err)return next(err);
    req.session.isAdmin=true;req.session.adminId=String(req.body.adminId);req.session.csrf=crypto.randomBytes(32).toString('hex');
    req.session.save(err=>err?next(err):res.redirect(prefix));
  });
});
router.post('/logout',requireAdmin,(req,res,next)=>req.session.destroy(err=>{
  if(err)return next(err);
  res.clearCookie('omtogel.sid');res.redirect(prefix+'/login');
}));
router.use(requireAdmin);
function view(req,res,name,extra={}){
  const settings=getSettings(),seo=buildSeo(settings);
  res.render('admin/'+name,{page:name,settings,seo,audit:keywordAudit(seo),quality:siteQuality(settings,seo,getSliders()),saved:req.query.saved,error:typeof req.query.error==='string'?req.query.error:'',...extra});
}
router.get('/',(req,res)=>view(req,res,'dashboard',{sliders:getSliders(),shortlinks:getShortlinks()}));
router.get('/settings',(req,res)=>view(req,res,'settings'));
router.get('/buttons',(req,res)=>view(req,res,'buttons',{icons}));
router.get('/sliders',(req,res)=>view(req,res,'sliders',{sliders:getSliders()}));
router.get('/shortlinks',(req,res)=>view(req,res,'shortlinks',{shortlinks:getShortlinks()}));
router.get('/seo',(req,res)=>view(req,res,'seo'));

router.post('/settings',(req,res)=>{
  const b=req.body,s=getSettings();
  for(const k of ['logoUrl','faviconUrl','desktopBackgroundUrl','mobileBackgroundUrl']){
    if(b[k]&&!safeImage(b[k]))return flash(res,'/settings','URL aset tidak valid.');
    s[k]=safeImage(b[k]);
  }
  s.siteName=text(b.siteName,100)||'OMTOGEL';
  s.footerText=text(b.footerText,300);
  s.backgroundOpacity=val(b.backgroundOpacity,.3,0,.9);
  s.logoAlt=text(b.logoAlt,200);
  for(const [key,def,min,max] of [['logoWidthDesktop',260,120,420],['logoWidthMobile',210,100,320],['logoHeightDesktop',86,40,150],['logoHeightMobile',70,35,120]])s[key]=val(b[key],def,min,max);
  s.sliderInterval=val(b.sliderInterval,4200,2000,15000);
  saveSettings(s);flash(res,'/settings');
});
router.post('/buttons',(req,res)=>{
  const s=getSettings(),b=req.body;
  const btn=rows(b.buttons),nav=rows(b.nav);
  for(const r of [...btn,...nav]){
    if(r.name&&r.link&&!safeLink(r.link))return flash(res,'/buttons','Link tidak valid. Gunakan URL HTTP(S) atau path internal.');
    if(r.imageUrl&&!safeImage(r.imageUrl))return flash(res,'/buttons','URL ikon tidak valid.');
  }
  s.buttons=btn.filter(r=>text(r.name)).map((r,i)=>({name:text(r.name,100),link:safeLink(r.link,'#'),rel:normalizeRel(r.rel),color:r.color==='red'?'red':'silver',imageUrl:safeImage(r.imageUrl),width:r.width==='full'?'full':'half',active:r.active==='1',order:val(r.order,i+1,1,999)}));
  s.navItems=nav.filter(r=>text(r.name)).slice(0,6).map((r,i)=>({name:text(r.name,50),link:safeLink(r.link,'#'),rel:normalizeRel(r.rel),icon:icons.includes(r.icon)?r.icon:'link',imageUrl:safeImage(r.imageUrl),active:r.active==='1',order:val(r.order,i+1,1,999)}));
  saveSettings(s);flash(res,'/buttons');
});
router.post('/sliders',(req,res)=>{
  const s=getSettings(),b=req.body,list=rows(b.slides);
  for(const r of list){
    if((r.imageUrl&&!safeImage(r.imageUrl))||(r.mobileImageUrl&&!safeImage(r.mobileImageUrl))||(r.link&&!safeLink(r.link)))return flash(res,'/sliders','URL gambar atau tujuan tidak valid.');
  }
  const slides=list.filter(r=>r.imageUrl||r.mobileImageUrl).map((r,i)=>({title:text(r.title,200)||'Banner '+(i+1),altText:typeof r.altText==='string'?text(r.altText,200):text(r.title,200),decorative:r.decorative==='1',linkLabel:text(r.linkLabel,150),rel:normalizeRel(r.rel),imageUrl:safeImage(r.imageUrl),mobileImageUrl:safeImage(r.mobileImageUrl),link:safeLink(r.link,'#'),order:val(r.order,i+1,1,999),active:r.active==='1'}));
  s.sliderInterval=val(b.sliderInterval,4200,2000,15000);
  saveSliders(slides);saveSettings(s);flash(res,'/sliders');
});
router.post('/shortlinks',(req,res)=>{
  const entries=rows(req.body.links).filter(r=>r.slug||r.target);
  const seen=new Set(),result=[];
  for(const r of entries){
    const slug=text(r.slug,64).toLowerCase(),target=redirectTarget(r.target);
    if(!validSlug(slug)||!target)return flash(res,'/shortlinks','Slug atau URL tujuan tidak valid.');
    if(seen.has(slug))return flash(res,'/shortlinks','Slug duplikat: '+slug);
    seen.add(slug);result.push({slug,target,active:r.active==='1',label:text(r.label,100)});
  }
  saveShortlinks(result);flash(res,'/shortlinks');
});
router.post('/seo',(req,res)=>{
  const s=getSettings(),b=req.body;
  if(b.seoSiteUrl&&!publicOrigin(b.seoSiteUrl))return flash(res,'/seo','Domain harus berupa origin tanpa path.');
  for(const key of ['seoVerification','seoBingVerification'])if(b[key]&&!verification(b[key]))return flash(res,'/seo','Kode verifikasi tidak valid.');
  if(b.seoOgImage&&!safeImage(b.seoOgImage))return flash(res,'/seo','URL gambar sosial tidak valid.');
  const lengths={seoTitle:100,seoDescription:320,seoHeading:100,seoIntro:1000,seoFocusKeyword:100,seoOgTitle:100,seoOgDescription:320,seoAuthor:100,seoPublisher:100,seoExtraText:4000,seoWebsiteName:100,seoOgImageAlt:200,seoSourceLabel:120,seoContactInfo:600};
  for(const [k,l] of Object.entries(lengths))s[k]=(['seoIntro','seoExtraText','seoContactInfo'].includes(k)?cleanMultiline(b[k],l):text(b[k],l))||DEFAULT_SEO[k];
  if(b.seoSourceUrl&&(!safeLink(b.seoSourceUrl)||safeLink(b.seoSourceUrl)==='#'))return flash(res,'/seo','URL referensi tidak valid.');
  s.seoSourceUrl=safeLink(b.seoSourceUrl);s.seoSourceRel=normalizeRel(b.seoSourceRel);
  s.seoSiteUrl=publicOrigin(b.seoSiteUrl);
  s.seoVerification=verification(b.seoVerification);s.seoBingVerification=verification(b.seoBingVerification);
  s.seoOgImage=safeImage(b.seoOgImage);s.seoIndex=b.seoIndex==='1';s.seoFollow=b.seoFollow==='1';s.seoSchema=b.seoSchema==='1';
  s.seoMaxImagePreview=['none','standard','large'].includes(b.seoMaxImagePreview)?b.seoMaxImagePreview:'large';
  saveSettings(s);flash(res,'/seo');
});
function imageType(b){
  if(!Buffer.isBuffer(b)||b.length<12)return '';
  if(b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))&&b.toString('ascii',12,16)==='IHDR')return 'png';
  if(b[0]===255&&b[1]===216&&b[2]===255&&b[b.length-2]===255&&b[b.length-1]===217)return 'jpg';
  if(b.toString('ascii',0,4)==='RIFF'&&b.toString('ascii',8,12)==='WEBP')return 'webp';
  if(/^GIF8[79]a$/.test(b.toString('ascii',0,6)))return 'gif';
  if(b[0]===0&&b[1]===0&&b[2]===1&&b[3]===0)return 'ico';
  return '';
}
router.post('/media',express.raw({type:'application/octet-stream',limit:'5mb'}),(req,res)=>{
  const ext=imageType(req.body);
  if(!ext)return res.status(415).json({error:'Gunakan JPG, PNG, WebP, GIF, atau ICO yang valid.'});
  const id=crypto.createHash('sha256').update(req.body).digest('hex').slice(0,32)+'.'+ext;
  const dir=path.join(DATA_DIR,'media');fs.mkdirSync(dir,{recursive:true});
  const dest=path.join(dir,id);if(!fs.existsSync(dest))fs.writeFileSync(dest,req.body,{flag:'wx'});
  res.status(201).json({url:'/media/'+id});
});
module.exports=router;
