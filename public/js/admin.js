(()=>{let serial=1000;const pending=new WeakMap();const csrf=document.querySelector('meta[name="csrf-token"]')?.content;
function updatePreview(field){const url=field.querySelector('[data-asset-url]'),preview=field.querySelector('[data-preview]'),wrap=preview?.closest('.asset-preview');if(!url||!preview||!wrap)return;const value=url.value.trim();if(/^https?:\/\//i.test(value)||/^\/(?!\/)/.test(value)){preview.src=value;wrap.hidden=false;}else{preview.removeAttribute('src');wrap.hidden=true;}}
document.addEventListener('click',async e=>{
 const add=e.target.closest('[data-add]');if(add){const list=document.getElementById(add.dataset.add),tpl=document.getElementById(add.dataset.template);if(!list||!tpl)return;const len=list.querySelectorAll('[data-row]').length;if(len>=Number(add.dataset.limit||100))return alert('Batas jumlah item tercapai.');const newIndex=serial++;const frag=tpl.content.cloneNode(true);frag.querySelectorAll('[name]').forEach(el=>{el.name=el.name.replace('__INDEX__',String(newIndex));if(el.name.endsWith('[order]'))el.value=String(len+1);});list.append(frag);return;}
 const remove=e.target.closest('[data-remove]');if(remove){if(confirm('Hapus item ini? Perubahan berlaku setelah disimpan.'))remove.closest('[data-row]')?.remove();return;}
 const clear=e.target.closest('[data-clear]');if(clear){const f=clear.closest('[data-asset]');f.querySelector('[data-asset-url]').value='';updatePreview(f);return;}
 const copy=e.target.closest('[data-copy]');if(copy){try{await navigator.clipboard.writeText(copy.dataset.copy);copy.textContent='Tersalin';}catch{window.prompt('Salin URL:',copy.dataset.copy);}return;}
});
document.addEventListener('change',async e=>{
 const el=e.target;
 if(el.matches('[data-asset-url]')){updatePreview(el.closest('[data-asset]'));return;}
 if(!el.matches('[data-upload]')||!el.files.length)return;
 const file=el.files[0],field=el.closest('[data-asset]'),status=field.querySelector('[data-upload-status]'),url=field.querySelector('[data-asset-url]');
 if(file.size>5*1024*1024){status.textContent='Maksimum 5 MB.';el.value='';return;}
 const form=el.closest('form'),submit=form?.querySelector('button[type=submit]');
 el.disabled=true;if(form)pending.set(form,(pending.get(form)||0)+1);if(submit)submit.disabled=true;status.textContent='Mengunggah…';
 try{
  const res=await fetch('/pinktiger8008/media',{method:'POST',headers:{'Content-Type':'application/octet-stream','X-CSRF-Token':csrf},body:file});
  const data=await res.json();if(!res.ok||!data.url)throw new Error(data.error||'Gagal mengunggah.');
  url.value=data.url;updatePreview(field);status.textContent='Berhasil — simpan pengaturan.';
 }catch(err){status.textContent=err.message||'Upload gagal.';}finally{el.value='';el.disabled=false;if(form)pending.set(form,Math.max(0,(pending.get(form)||1)-1));if(submit)submit.disabled=!!(form&&pending.get(form));}
});
function counters(){document.querySelectorAll('[data-length-for]').forEach(counter=>{const el=document.querySelector('[name="'+counter.dataset.lengthFor+'"]');if(el)counter.textContent=el.value.length+' karakter';});}
document.addEventListener('input',counters);counters();
})();
