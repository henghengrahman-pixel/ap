'use strict';
const {safeLink}=require('./urls');
function descriptiveAlt(v){
  const a=String(v||'').trim();
  return a.length>=8&&!/^(banner|slide|image|picture|gambar|foto|wkwk|test|tes|img|promo)([\s_-]*[a-z0-9]{0,3})?$/i.test(a)&&!/^wkwk+$/i.test(a);
}
function normalizeRel(v){return ['nofollow','sponsored','ugc','sponsored nofollow','ugc nofollow'].includes(v)?v:'';}
function cleanMultiline(v,max=4000){
  if(typeof v!=='string')return '';
  return v.replace(/\r\n?/g,'\n').split('\n').map(x=>x.trim().replace(/[^\S\n]+/g,' ')).join('\n').trim().slice(0,max);
}
function paragraphs(v){return cleanMultiline(v).split(/\n+/).map(s=>s.trim()).filter(Boolean);}
function externallyHosted(url,origin){
  try{return /^https?:\/\//i.test(url)&&new URL(url).origin!==origin;}catch{return false;}
}
function siteQuality(s,seo,sliders){
  const result=[];
  const add=(label,state,detail)=>result.push({label,state,detail});
  const slides=sliders.filter(x=>x.active!==false&&(x.imageUrl||x.mobileImageUrl));
  const altMissing=slides.filter(x=>!x.decorative&&!descriptiveAlt(x.altText??x.title));
  const unlabeled=slides.filter(x=>x.decorative&&x.link&&x.link!=='#'&&!String(x.linkLabel||'').trim());
  const links=[...s.buttons,...s.navItems,...slides].filter(x=>x.active!==false&&x.link&&x.link!=='#');
  const external=links.filter(x=>externallyHosted(x.link,seo.origin));
  const broken=links.filter(x=>!safeLink(x.link));
  const assets=[s.logoUrl,s.desktopBackgroundUrl,s.mobileBackgroundUrl,s.faviconUrl,s.seoOgImage,...slides.flatMap(x=>[x.imageUrl,x.mobileImageUrl]),...s.buttons.map(x=>x.imageUrl),...s.navItems.map(x=>x.imageUrl)].filter(Boolean);
  const insecure=assets.filter(x=>/^http:\/\//i.test(x)).length;
  add('Domain canonical',seo.canonical&&seo.origin.startsWith('https://')?'ok':'review',seo.canonical||'Isi domain utama HTTPS.');
  add('Robots / sitemap',seo.index&&seo.canonical?'ok':'review',seo.index?'Halaman boleh diindeks. Sitemap mengikuti canonical.':'Noindex aktif; homepage tidak masuk sitemap.');
  add('Title dan deskripsi',seo.title&&seo.description?'ok':'review','Pastikan keduanya menggambarkan isi halaman, bukan klaim yang tidak terbukti.');
  add('Alt text banner',altMissing.length||unlabeled.length?'review':'ok',altMissing.length+' banner perlu deskripsi; '+unlabeled.length+' link dekoratif perlu label.');
  add('Gambar HTTPS',insecure?'review':'ok',insecure?insecure+' URL gambar HTTP berisiko tidak dimuat di HTTPS.':'Tidak ditemukan URL gambar HTTP di konfigurasi.');
  add('Gambar share',s.seoOgImage?'ok':'review',s.seoOgImage?'Gambar sosial khusus sudah diatur.':'Upload gambar sosial terpisah dari logo.');
  add('Verifikasi Search Console',seo.verification?'configured':'review',seo.verification?'Token ditemukan; verifikasi sebenarnya harus dilakukan di Search Console.':'Isi token asli atau gunakan metode DNS. Jangan pakai kode contoh.');
  add('Link eksternal',external.length||broken.length?'review':'ok',external.length+' link eksternal perlu dicek tujuan, keamanan dan hubungan komersial. '+broken.length+' URL tidak valid.');
  add('Informasi penerbit',seo.publisher||seo.sourceUrl?'configured':'review',seo.publisher||seo.sourceUrl?'Identitas atau referensi sudah diisi; pastikan akurat.':'Isi identitas pengelola dan sumber jika benar-benar tersedia.');
  add('Konten berguna',seo.sourceUrl||seo.contactInfo?'configured':'review','Pastikan jawaban sesuai kebutuhan pengunjung dan tidak hanya mengulang keyword. Audit otomatis tidak menilai akurasi.');
  return result;
}
module.exports={descriptiveAlt,normalizeRel,cleanMultiline,paragraphs,siteQuality};
