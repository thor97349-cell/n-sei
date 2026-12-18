// Mostra o resultado do HTML num iframe isolado (sandbox, origem opaca).
// Um script injetado deixa links e formulários "funcionando" dentro do curso:
// links #id rolam a página, links externos abrem em nova aba, tel:/mailto:
// explicam o que fariam, e o envio de formulário mostra os dados que seriam enviados.

const PREVIEW_SCRIPT = `<script>(function(){
function toast(msg){var d=document.createElement('div');d.textContent=msg;d.setAttribute('style','position:fixed;left:8px;right:8px;bottom:8px;z-index:2147483647;background:#1e293b;color:#fff;font:13px/1.45 system-ui,sans-serif;padding:10px 12px;border-radius:8px;box-shadow:0 4px 16px rgba(0,0,0,.3);white-space:pre-wrap');document.body.appendChild(d);setTimeout(function(){d.remove()},5000);}
document.addEventListener('click',function(e){var a=e.target&&e.target.closest?e.target.closest('a[href]'):null;if(!a)return;var h=a.getAttribute('href')||'';
if(h.charAt(0)==='#'){e.preventDefault();if(h==='#'){window.scrollTo({top:0,behavior:'smooth'});return;}var t=document.getElementById(decodeURIComponent(h.slice(1)));if(t){t.scrollIntoView({behavior:'smooth'});}else{toast('Este link aponta para '+h+', mas nenhum elemento tem id="'+h.slice(1)+'".');}return;}
if(/^mailto:/i.test(h)){e.preventDefault();toast('Num site de verdade, isto abriria o seu app de e-mail para escrever para '+h.slice(7)+'.');return;}
if(/^tel:/i.test(h)){e.preventDefault();toast('No celular, isto abriria o discador para ligar para '+h.slice(4)+'.');return;}
if(/^https?:\\/\\//i.test(h)){e.preventDefault();window.open(h,'_blank','noopener');return;}
e.preventDefault();toast('Este link leva para "'+h+'", que seria outro arquivo do seu site. Aqui no curso só abrem links completos (https://...).');},true);
document.addEventListener('submit',function(e){e.preventDefault();var lines=[];try{new FormData(e.target).forEach(function(v,k){lines.push(k+' = '+(typeof v==='string'?v:(v&&v.name)||''));});}catch(err){}
toast('Formulário enviado (simulação)'+(lines.length?':\\n'+lines.join('\\n'):'.\\nNenhum campo tem name, então nada seria enviado!'));},true);
})();</script>`;

export default function Preview({
  code,
  height = 220,
  title = "Resultado do código",
}: {
  code: string;
  height?: number;
  title?: string;
}) {
  return (
    <div className="hz-resize bg-white" style={{ height }}>
      <iframe
        title={title}
        sandbox="allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox allow-modals"
        srcDoc={code + PREVIEW_SCRIPT}
        className="block h-full w-full border-0 bg-white"
      />
    </div>
  );
}
