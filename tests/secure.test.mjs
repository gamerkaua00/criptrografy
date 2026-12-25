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
const entries = [{ id: '1', createdAt: '2026-12-24T22:00:00.000Z', text: 'diário local' }];
const diary = await api.encryptDiary(entries, 'senha-diario');
assert.equal(JSON.stringify(await api.decryptDiary(diary, 'senha-diario')), JSON.stringify(entries));
await assert.rejects(() => api.decryptDiary(diary, 'outra-senha'), /chave errada/);
assert.match(html, /Sem conta e sem servidor/);
assert.match(html, /whatsappCipher/);
assert.doesNotMatch(html, /https?:\/\/(?!wa\.me)/);
// Regra KMZ: nenhum splash (nem Cordova, nem próprio) e editor do diário em tela cheia.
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
console.log('KMZ Secure tests OK: mensagem, senha errada, texto grande, diário, offline sem URLs externas além WhatsApp manual');
