// Production preview or HTTPS only; never intercept Vite development requests.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  const link=document.createElement('link'); link.rel='manifest'; link.href='/manifest.webmanifest'; document.head.append(link);
  const banner=document.createElement('aside'); banner.style.cssText='position:fixed;bottom:12px;right:12px;z-index:9999;background:#172554;color:white;padding:10px;border-radius:8px;max-width:300px';
  const status=document.createElement('span'); banner.append(status);
  const install=document.createElement('button'); install.textContent='Install app'; install.hidden=true; banner.append(install);
  const help=document.createElement('a'); help.href='/offline.html'; help.textContent=' Offline practice'; help.style.color='white'; banner.append(help); document.body.append(banner);
  function update(){status.textContent=navigator.onLine?'Online · ':'Offline · ';} update(); window.addEventListener('online',update); window.addEventListener('offline',update);
  let prompt; window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();prompt=e;install.hidden=false;});
  install.onclick=async()=>{if(prompt){await prompt.prompt();prompt=null;install.hidden=true;}};
  navigator.serviceWorker.register('/sw.js').catch(()=>{status.textContent='Offline setup unavailable · ';});
}
