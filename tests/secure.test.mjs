import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
const sandbox = { module: { exports: {} }, console, TextEncoder, TextDecoder, crypto: globalThis.crypto, btoa, atob };
vm.runInNewContext(script, sandbox);
const api = sandbox.module.exports;
const cipher = await api.encryptText('segredo', 'senha-forte-teste');
assert.equal((await api.decryptText(cipher, 'senha-forte-teste')).text, 'segredo');
await assert.rejects(() => api.decryptText(cipher, 'senha-errada'), /chave errada/);
const large = 'KMZ '.repeat(50000);
const largeCipher = await api.encryptText(large, 'senha-forte-teste');
assert.equal((await api.decryptText(largeCipher, 'senha-forte-teste')).text, large);
const entries = [{ id: '1', createdAt: '2026-12-24T22:00:00.000Z', text: 'nota local' }];
const diary = await api.encryptDiary(entries, 'senha-bloco');
assert.equal(JSON.stringify(await api.decryptDiary(diary, 'senha-bloco')), JSON.stringify(entries));
await assert.rejects(() => api.decryptDiary(diary, 'outra-senha'), /chave errada/);

// Varredura 2026-12-25: regressões
const unicode = 'ação 🚀 ñandú — linha1\nlinha2\tfim';
const unicodeCipher = await api.encryptText(unicode, 'senha-forte-teste');
assert.equal((await api.decryptText(unicodeCipher, 'senha-forte-teste')).text, unicode);
// colagem com quebras de linha/espaços (WhatsApp quebra códigos longos)
const wrapped = '  ' + unicodeCipher.slice(0, 40) + '\n' + unicodeCipher.slice(40, 90) + ' \r\n ' + unicodeCipher.slice(90) + '\n';
assert.equal((await api.decryptText(wrapped, 'senha-forte-teste')).text, unicode);
// código alterado não abre (autenticação GCM)
const pos = unicodeCipher.length - 6;
const tampered = unicodeCipher.slice(0, pos) + (unicodeCipher[pos] === 'a' ? 'b' : 'a') + unicodeCipher.slice(pos + 1);
await assert.rejects(() => api.decryptText(tampered, 'senha-forte-teste'), /chave errada|código/);
await assert.rejects(() => api.encryptText('', 'senha'), /Digite uma mensagem/);
await assert.rejects(() => api.encryptText('oi', ''), /chave da conversa/);
await assert.rejects(() => api.decryptText(cipher, ''), /chave da conversa/);
await assert.rejects(() => api.decryptText('KMZ2:@@@', 'senha-forte-teste'), /símbolo inválido|incompleto/);
// legado: monta um código antigo (símbolos sobre os bytes crus) e abre, inclusive com quebras
const legacyAlphabet = '∆ΩθμπΣΦΨωζξλβγα¬®©™£¢§¶¥€!@#$abcdefghijklmnopqrstuvwxyz123456789%&*';
const b64Alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=';
const legacyEncode = (text) => [...Buffer.from(text, 'utf8').toString('base64')]
  .map((c) => legacyAlphabet[b64Alphabet.indexOf(c)]).join('');
const legacy = legacyEncode('mensagem antiga çã');
const legacyResult = await api.decryptText(legacy.slice(0, 8) + '\n' + legacy.slice(8), '');
assert.equal(legacyResult.text, 'mensagem antiga çã');
assert.equal(legacyResult.legacy, true);
// chave gerada: formato e unicidade prática
assert.match(api.generatePassphrase(), /^[A-Za-z0-9]{6}(-[A-Za-z0-9]{6}){3}$/);
assert.notEqual(api.generatePassphrase(), api.generatePassphrase());
// bloco de notas: backup que não é JSON de notas, ids duplicados e datas inválidas
const notNotes = await api.encryptText('isto não é um backup', 'senha-bloco');
await assert.rejects(() => api.decryptDiary(notNotes, 'senha-bloco'), /Backup do bloco de notas inválido/);
const messy = await api.encryptDiary([
  { id: 'a', createdAt: '2026-12-24T22:00:00.000Z', text: 'fica' },
  { id: 'a', createdAt: '2026-12-24T22:00:00.000Z', text: 'duplicada fora' },
  { id: 'b', createdAt: 'não-é-data', text: 'data inválida fora' },
  { id: '', createdAt: '2026-12-24T22:00:00.000Z', text: 'sem id fora' },
], 'senha-bloco');
assert.equal(JSON.stringify((await api.decryptDiary(messy, 'senha-bloco')).map((e) => e.text)), '["fica"]');
// linguagem e proteções de UI
assert.match(html, /Bloco de notas com criptografia/);
assert.doesNotMatch(html, /diário|diario/i);
assert.match(html, /connect-src 'none'/);
assert.match(html, /shareViaWhatsApp/);
assert.match(html, /Importar substitui o bloco de notas atual/);
assert.match(html, /Apagar esta nota de vez/);
assert.match(html, /lockDiaryNow\('Bloco de notas bloqueado/);
assert.match(html, /#diaryEditor\{position:fixed;inset:0/);
assert.match(html, /kmzsuportt1@gmail\.com/);
assert.match(html, /Kauã Mazur dos Reis/);

assert.match(html, /Sem conta e sem servidor/);
assert.match(html, /whatsappCipher/);
assert.doesNotMatch(html, /https?:\/\/(?!wa\.me)/);
// Regra KMZ: nenhum splash (nem Cordova, nem próprio) e editor do bloco de notas em tela cheia.
// cordova-android embute Theme.App.SplashScreen/ic_cdv_splashscreen mesmo sem plugin:
// workflow precisa prepare + patch (tema direto, drawable removido) + compile.
assert.doesNotMatch(html, /splash/i);
const workflow = fs.readFileSync(new URL('../.github/workflows/build.yml', import.meta.url), 'utf8');
assert.doesNotMatch(workflow, /plugin add cordova-plugin-splashscreen/);
assert.doesNotMatch(workflow, /cordova build android/);
assert.match(workflow, /cordova prepare android/);
assert.match(workflow, /Theme\.Cordova\.App\.DayNight/);
assert.match(workflow, /showInitialSplashScreen\(\) \{ return false; \}/);
assert.match(workflow, /windowDisablePreview/);
assert.match(workflow, /APK sem splash Cordova OK/);
assert.match(html, /id="diaryEditor"/);
assert.match(html, /Salvar cifrado e fechar/);
assert.match(html, /lockDiaryAfterEditor/);

// Smoke da UI com DOM falso: bloquear/liberar, bloco de notas, bloquear ao salvar, apagar, limpar.
{const html2 = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const script2 = html2.match(/<script>([\s\S]*?)<\/script>/)[1];
const created = [];
class El {
  constructor(tag='div'){ this.tagName=tag; this.children=[]; this.style={}; this.dataset={};
    this.classList={add(){},remove(){}}; this.attrs={}; this.handlers={}; this.value='';
    this.textContent=''; this.hidden=false; this.type='text'; this.disabled=false; created.push(this); }
  set innerHTML(v){ this._html=v; if(!v) this.children=[]; }
  get innerHTML(){ return this._html||''; }
  addEventListener(n,f){ (this.handlers[n] ||= []).push(f); }
  setAttribute(n,v){ this.attrs[n]=v; }
  getAttribute(n){ return this.attrs[n]; }
  append(...kids){ this.children.push(...kids); }
  appendChild(k){ this.children.push(k); return k; }
  remove(){}
  focus(){}
  select(){}
  async click(){ for (const f of this.handlers.click||[]) await f({currentTarget:this, preventDefault(){}, target:this}); }
}
const byId = {};
const documentStub = {
  body: new El('body'),
  getElementById(id){ return byId[id] ||= Object.assign(new El(), {id}); },
  createElement(tag){ return new El(tag); },
  querySelectorAll(){ return []; },
  addEventListener(){},
  execCommand(){ return true; },
};
for (const [tab,panel] of [['tab-messages','panel-messages'],['tab-diary','panel-diary'],['tab-credits','panel-credits']])
  documentStub.getElementById(tab).attrs['aria-controls']=panel;
documentStub.getElementById('diaryEditor').hidden = true;
const store = new Map();
const sandbox = { module:{exports:{}}, console, TextEncoder, TextDecoder, crypto: globalThis.crypto,
  btoa, atob, document: documentStub, navigator:{}, setTimeout, clearTimeout,
  localStorage:{ getItem:k=>store.get(k)??null, setItem:(k,v)=>store.set(k,String(v)), removeItem:k=>store.delete(k) },
  confirm:()=>true, alert:(m)=>{ throw new Error('alert: '+m); }, Blob, URL };
sandbox.window = sandbox;
sandbox.addEventListener = ()=>{};
vm.runInNewContext(script2, sandbox);
const $ = (id)=>documentStub.getElementById(id);
// mensagens: bloquear/liberar pela UI
$('keyInput').value='chave-ui-teste'; $('plainText').value='oi UI çã';
await $('encryptBtn').click();
assert.match($('cipherText').value, /^KMZ2:/); assert.equal($('plainText').value,'');
await $('decryptBtn').click();
assert.equal($('plainText').value,'oi UI çã');
// bloco: criar, nota tela cheia, salvar bloqueia
$('diaryPassword').value='senha-bloco-1';
await $('unlockDiary').click();
assert.equal($('diaryState').textContent,'desbloqueado');
await $('newDiaryEntry').click();
assert.equal($('diaryEditor').hidden,false);
$('diaryEditorText').value='nota secreta da UI';
await $('closeDiaryEditor').click();
assert.equal($('diaryEditor').hidden,true);
assert.equal($('diaryState').textContent,'bloqueado');
assert.equal($('diaryPassword').value,'');
const blob=[...store.values()][0]; assert.match(blob,/^KMZ2:/); assert.ok(!blob.includes('nota secreta'));
// senha errada não abre; certa abre e mostra a nota
$('diaryPassword').value='senha-errada-1'; await $('unlockDiary').click();
assert.equal($('diaryState').textContent,'bloqueado');
$('diaryPassword').value='senha-bloco-1'; await $('unlockDiary').click();
assert.equal($('diaryState').textContent,'desbloqueado');
assert.equal($('diaryCount').textContent,'1');
// apagar (confirm=true)
const del = created.filter(e=>e.textContent==='Apagar').at(-1);
await del.click();
assert.equal($('diaryCount').textContent,'0');
// limpar tudo bloqueia o bloco também
await $('clearAll').click();
assert.equal($('diaryState').textContent,'bloqueado');
assert.equal($('keyInput').value,'');

}
console.log('KMZ Secure tests OK: KMZ2, senha errada, adulteração, unicode, colagem com quebras, legado, texto grande, bloco de notas/backup, offline sem URLs externas além WhatsApp manual, smoke UI');
