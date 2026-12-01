// Optional installation prompt only. No legacy blob worker or cache registration.
window.addEventListener("beforeinstallprompt",e=>{
  e.preventDefault();window.deferredPrompt=e;
  const btn=document.getElementById("btn-install");if(btn)btn.style.display="inline-flex";
});
document.getElementById("btn-install")?.addEventListener("click",async()=>{
  const prompt=window.deferredPrompt;if(!prompt)return;
  prompt.prompt();window.deferredPrompt=null;
});
