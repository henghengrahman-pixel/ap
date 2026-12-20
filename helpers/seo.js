'use strict';
const {safeImage,safeLink}=require('./urls');
const {cleanMultiline,paragraphs,normalizeRel}=require('./quality');
const DEFAULT_SEO=Object.freeze({
  seoTitle:'WA OMTOGEL | Informasi Kontak WhatsApp & Bantuan',
  seoDescription:'Informasi WA OMTOGEL dalam satu halaman. Temukan keterangan kontak WhatsApp, menu bantuan, dan panduan pemeriksaan alamat tujuan sebelum mengirim pesan.',
  seoHeading:'WA OMTOGEL',
  seoIntro:'Periksa keterangan kontak dan tautan yang tercantum pada halaman ini sebelum mengirim pesan. Pastikan alamat tujuan dan identitas penerima dapat diverifikasi. Jangan membagikan kode OTP, PIN, atau kata sandi.',
  seoFocusKeyword:'WA OMTOGEL',seoSiteUrl:'',seoVerification:'',seoBingVerification:'',
  seoOgTitle:'',seoOgDescription:'',seoOgImage:'',seoIndex:true,seoFollow:true,seoSchema:true,
  seoPublisher:'',seoAuthor:'',seoExtraText:'',seoMaxImagePreview:'large',seoWebsiteName:'',seoOgImageAlt:'',seoSourceUrl:'',seoSourceLabel:'',seoSourceRel:'',seoContactInfo:''
});
function publicOrigin(value){
  try{
    const u=new URL(String(value||'').trim());
    return ['https:','http:'].includes(u.protocol)&&!u.username&&!u.password&&u.pathname==='/'&&!u.search&&!u.hash?u.origin:'';
  }catch{return '';}
}
function resolveOrigin(s,env=process.env){return publicOrigin(env.SITE_URL)||publicOrigin(s.seoSiteUrl)||publicOrigin(env.RAILWAY_PUBLIC_DOMAIN?'https://'+env.RAILWAY_PUBLIC_DOMAIN:'');}
function cleanText(v,fallback='',max=100){
  return (typeof v==='string'?v.trim().replace(/\s+/g,' '):'').slice(0,max)||fallback;
}
function verification(v){return typeof v==='string'&&/^[A-Za-z0-9_-]{1,200}$/.test(v.trim())&&!/^(AbCd123XYZ|ABC123DEF456)$/i.test(v.trim())?v.trim():'';}
function absoluteImage(v,origin){
  const safe=safeImage(v);
  try{return safe?new URL(safe,origin?origin+'/':undefined).href:'';}catch{return '';}
}
function buildSeo(s,env=process.env){
  const origin=resolveOrigin(s,env),canonical=origin?origin+'/':'';
  const title=cleanText(s.seoTitle,DEFAULT_SEO.seoTitle,100),description=cleanText(s.seoDescription,DEFAULT_SEO.seoDescription,320);
  const heading=cleanText(s.seoHeading,DEFAULT_SEO.seoHeading,100),intro=cleanMultiline(s.seoIntro,1000)||DEFAULT_SEO.seoIntro;
  const name=cleanText(s.seoWebsiteName,cleanText(s.siteName,'OMTOGEL',100),100),extraText=cleanMultiline(s.seoExtraText,4000);
  const logo=absoluteImage(s.logoUrl,origin),image=absoluteImage(s.seoOgImage,origin)||logo;
  const publisher=cleanText(s.seoPublisher,'',100);
  const graph=[
    {'@type':'WebSite','@id':canonical+'#website',url:canonical,name,inLanguage:'id-ID'},
    {'@type':'WebPage','@id':canonical+'#webpage',url:canonical,name:title,description,inLanguage:'id-ID',isPartOf:{'@id':canonical+'#website'}}
  ];
  if(publisher){
    graph.push({'@type':'Organization','@id':canonical+'#publisher',name:publisher,url:canonical,...(logo?{logo:{'@type':'ImageObject',url:logo}}:{})});
    graph[0].publisher={'@id':canonical+'#publisher'};
  }
  const index=s.seoIndex!==false,follow=s.seoFollow!==false;
  const maxImage=['none','standard','large'].includes(s.seoMaxImagePreview)?s.seoMaxImagePreview:'large';
  return {title,description,heading,intro,extraText,introParagraphs:paragraphs(intro),extraParagraphs:paragraphs(extraText),name,canonical,origin,image,publisher,
    sourceUrl:safeLink(s.seoSourceUrl)==='#'?'':safeLink(s.seoSourceUrl),sourceLabel:cleanText(s.seoSourceLabel,'Sumber informasi',120),sourceRel:normalizeRel(s.seoSourceRel),contactInfo:cleanMultiline(s.seoContactInfo,600),ogImageAlt:cleanText(s.seoOgImageAlt,'',200),
    favicon:safeImage(s.faviconUrl)||safeImage(s.logoUrl)||'/favicon.svg',
    ogTitle:cleanText(s.seoOgTitle,title,100),ogDescription:cleanText(s.seoOgDescription,description,320),
    index,follow,robots:[index?'index':'noindex',follow?'follow':'nofollow','max-image-preview:'+maxImage].join(', '),
    focusKeyword:cleanText(s.seoFocusKeyword,DEFAULT_SEO.seoFocusKeyword,100),
    author:cleanText(s.seoAuthor,'',100),
    verification:verification(env.GOOGLE_SITE_VERIFICATION)||verification(s.seoVerification),
    bingVerification:verification(env.BING_SITE_VERIFICATION)||verification(s.seoBingVerification),
    jsonLd:canonical&&s.seoSchema!==false?JSON.stringify({'@context':'https://schema.org','@graph':graph}).replace(/</g,'\\u003c'):''
  };
}
function keywordAudit(seo){
  const norm=v=>String(v||'').toLocaleLowerCase('id').match(/[\p{L}\p{N}]+/gu)||[];
  const words=norm([seo.heading,seo.intro,seo.extraText].join(' ')),kw=norm(seo.focusKeyword);
  let count=0;
  if(kw.length)for(let i=0;i<=words.length-kw.length;i++)if(kw.every((w,j)=>words[i+j]===w)){count++;i+=kw.length-1;}
  const phrase=kw.join(' ');
  const includes=v=>phrase&&(' '+norm(v).join(' ')+' ').includes(' '+phrase+' ');
  return {wordCount:words.length,count,density:words.length?(count*kw.length/words.length*100).toFixed(1):'0.0',inTitle:!!includes(seo.title),inHeading:!!includes(seo.heading),inDescription:!!includes(seo.description)};
}
function xmlEscape(v){return String(v).replace(/[<>&'"]/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;',"'":'&apos;','"':'&quot;'})[c]);}
module.exports={DEFAULT_SEO,buildSeo,publicOrigin,resolveOrigin,cleanText,verification,keywordAudit,xmlEscape};
