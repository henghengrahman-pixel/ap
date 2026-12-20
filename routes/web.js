const express=require('express');
const router=express.Router();
const {getSettings,getSliders,getShortlinks}=require('../helpers/storage');
const {buildSeo,xmlEscape}=require('../helpers/seo');
const {cssImage,redirectTarget,validSlug}=require('../helpers/urls');

router.get('/',(req,res)=>{
  const settings=getSettings(),seo=buildSeo(settings);
  const sliders=getSliders().filter(s=>s.active!==false&&(s.imageUrl||s.mobileImageUrl));
  const buttons=settings.buttons.filter(b=>b.active!==false);
  const navItems=settings.navItems.filter(n=>n.active!==false);
  const mobile=cssImage(settings.mobileBackgroundUrl||settings.desktopBackgroundUrl);
  const desktop=cssImage(settings.desktopBackgroundUrl||settings.mobileBackgroundUrl);
  res.set('Cache-Control','no-cache').render('index',{settings,seo,sliders,buttons,navItems,mobile,desktop});
});
router.get('/robots.txt',(req,res)=>{
  const seo=buildSeo(getSettings());
  res.type('text/plain').set('Cache-Control','no-cache').send('User-agent: *\nAllow: /\n'+(seo.origin&&seo.index?'Sitemap: '+seo.origin+'/sitemap.xml\n':''));
});
router.get('/sitemap.xml',(req,res)=>{
  const seo=buildSeo(getSettings());
  if(!seo.canonical)return res.status(503).type('text/plain').send('SITE_URL belum dikonfigurasi.');
  const url=seo.index?'<url><loc>'+xmlEscape(seo.canonical)+'</loc></url>':'';
  res.type('application/xml').set('Cache-Control','no-cache').send('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+url+'</urlset>\n');
});
router.get('/favicon.ico',(req,res)=>res.redirect(302,'/favicon.svg'));
router.get('/refresh',(req,res)=>res.redirect(301,'/'));
router.get('/go/:slug',(req,res,next)=>{
  res.set('X-Robots-Tag','noindex, nofollow').set('Cache-Control','no-store');
  if(!validSlug(req.params.slug))return next();
  const item=getShortlinks().find(x=>x.slug===req.params.slug&&x.active!==false);
  const target=item&&redirectTarget(item.target);
  if(!target)return next();
  res.redirect(302,target);
});
router.get('/healthz',(req,res)=>res.set('X-Robots-Tag','noindex').json({status:'ok'}));
module.exports=router;
