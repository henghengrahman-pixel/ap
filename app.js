require('dotenv').config();
const path=require('path');
const fs=require('fs');
const express=require('express');
const session=require('express-session');
const FileStore=require('session-file-store')(session);
const helmet=require('helmet');
const compression=require('compression');
const crypto=require('crypto');
const {DATA_DIR}=require('./helpers/storage');
const app=express(),production=process.env.NODE_ENV==='production';
app.disable('x-powered-by');
app.set('trust proxy',1);
app.set('view engine','ejs');
app.set('views',path.join(__dirname,'views'));
const assetVersions=new Map();
for(const p of ['/css/style.css','/js/slider.js','/css/admin.css','/js/admin.js'])assetVersions.set(p,crypto.createHash('sha256').update(fs.readFileSync(path.join(__dirname,'public',p.slice(1)))).digest('hex').slice(0,12));
app.locals.assetUrl=p=>assetVersions.has(p)?p+'?v='+assetVersions.get(p):p;
app.use(helmet({contentSecurityPolicy:{
  directives:{defaultSrc:["'self'"],scriptSrc:["'self'"],styleSrc:["'self'","'unsafe-inline'"],imgSrc:["'self'","https:","http:","data:"],connectSrc:["'self'"],objectSrc:["'none'"],frameAncestors:["'none'"],upgradeInsecureRequests:null}
},crossOriginEmbedderPolicy:false}));
app.use(compression({threshold:1024}));
app.use(express.urlencoded({extended:true,limit:'1mb',parameterLimit:5000}));
app.use(express.json({limit:'1mb'}));
app.use(express.static(path.join(__dirname,'public'),{maxAge:production?'1d':0}));
fs.mkdirSync(path.join(DATA_DIR,'media'),{recursive:true});
app.use('/media',express.static(path.join(DATA_DIR,'media'),{maxAge:'1y',immutable:true,dotfiles:'deny',index:false}));
app.use('/',require('./routes/web'));
const secret=process.env.SESSION_SECRET||crypto.randomBytes(32).toString('hex');
if(production&&(!process.env.ADMIN_ID||!process.env.ADMIN_PASSWORD||!process.env.SESSION_SECRET))console.warn('Atur ADMIN_ID, ADMIN_PASSWORD dan SESSION_SECRET di Railway; login produksi tidak memiliki kredensial default.');
app.use('/pinktiger8008',(req,res,next)=>{
  res.set('X-Robots-Tag','noindex, nofollow').set('Cache-Control','no-store');next();
},session({name:'omtogel.sid',secret,resave:false,saveUninitialized:false,
  store:new FileStore({path:path.join(DATA_DIR,'sessions'),retries:0}),
  cookie:{httpOnly:true,sameSite:'lax',secure:production?'auto':false,maxAge:1000*60*60*24*7}
}),require('./routes/admin'));
app.use((req,res)=>res.set('X-Robots-Tag','noindex').status(404).render('404',{title:'Halaman Tidak Ditemukan'}));
app.use((err,req,res,next)=>{
  if(res.headersSent)return next(err);
  console.error(err.message);
  if(req.path.endsWith('/media'))return res.status(err.status||500).json({error:err.status===413?'Ukuran maksimum 5 MB.':'Upload gagal.'});
  res.status(err.status||500).set('X-Robots-Tag','noindex').send(err.status===413?'Ukuran permintaan terlalu besar.':'Terjadi kesalahan server.');
});
const PORT=process.env.PORT||8080;
if(require.main===module)app.listen(PORT,()=>console.log('WEBVIEW APP RUNNING ON PORT '+PORT));
module.exports=app;
