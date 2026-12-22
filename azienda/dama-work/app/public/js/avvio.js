/* prima di disegnare: tema scelto su questo telefono */
(function(){try{var t=localStorage.getItem('dw.tema');if(t==='chiaro'||t==='scuro')document.documentElement.dataset.tema=t;var c=t==='chiaro'||(!t&&matchMedia('(prefers-color-scheme: light)').matches);if(c)document.querySelector('meta[name=theme-color]').content='#e8ecf4'}catch(e){}})();
// niente ingrandimento involontario quando si tocca in fretta il PIN o un campo
for (const e of ['gesturestart', 'gesturechange']) document.addEventListener(e, x => x.preventDefault(), { passive: false });
