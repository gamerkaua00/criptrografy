# KMZ Secure Protocol

App Android (Cordova): bloco de notas com criptografia (notas locais protegidas por senha) e mensagens bloqueadas com uma chave combinada entre as pessoas da conversa.

## O que mudou na v2

A primeira versão convertia o texto para Base64 e trocava os caracteres por símbolos fixos. Isso escondia a mensagem visualmente, mas qualquer pessoa com o app conseguia abrir, porque não existia chave.

A v2 mantém a identidade visual e os símbolos KMZ, mas usa criptografia de verdade:

- **AES-256-GCM** para confidencialidade e autenticação da mensagem;
- **PBKDF2-HMAC-SHA-256**, com 600.000 iterações, para derivar a chave a partir da senha combinada;
- **salt aleatório de 16 bytes** e **IV aleatório de 12 bytes** em cada mensagem;
- formato versionado com prefixo `KMZ2:`;
- a mesma frase gera um código diferente a cada bloqueio;
- chave errada ou qualquer alteração no código faz a liberação falhar;
- mensagens não são salvas; o bloco de notas salva somente o conteúdo já cifrado no aparelho;
- sem login com credencial fixa no código;
- sem fontes ou outros recursos externos: o app funciona offline.

Os símbolos continuam sendo a “pele” do protocolo. Eles apenas transportam os bytes já criptografados; a segurança está na chave, não em esconder o algoritmo.

## Como usar

1. Combine uma chave forte com a outra pessoa por um canal separado.
2. Digite a chave no app, escreva a mensagem e toque em **Bloquear**.
3. Envie somente o código que começa com `KMZ2:`.
4. A outra pessoa cola o código, digita a mesma chave e toca em **Liberar**.

Não envie a chave junto com a mensagem bloqueada. Se perder a chave, a mensagem não pode ser recuperada.

## Compatibilidade com códigos antigos

Códigos da primeira versão, sem o prefixo `KMZ2:`, ainda podem ser abertos no modo legado. Eles não tinham senha nem autenticação, então não devem ser usados para nada sensível.

## Build

O build Android roda no GitHub Actions a cada push para `main`/`master` ou manualmente pela aba **Actions**. O APK de debug fica disponível como artefato `KMZ-Secure-v2-debug-apk` na execução do workflow.

## Créditos

- **KMZ Secure** — app da KMZ.
- Criador e assinatura: **Kauã Mazur dos Reis**.
- Contato e suporte: **kmzsuportt1@gmail.com**.
- Tecnologia: WebCrypto nativa do aparelho/navegador (AES-256-GCM e PBKDF2-HMAC-SHA-256), HTML/CSS/JavaScript locais e Apache Cordova no empacotamento Android.
- Licença: © 2026 KMZ · Kauã Mazur dos Reis. Sem uma licença pública separada neste repositório, o código e a identidade do app permanecem reservados ao autor. Componentes de terceiros mantêm suas próprias licenças.

## Bloco de notas local

A aba **Bloco de notas** guarda notas somente neste aparelho, cifradas com uma senha própria (AES-256-GCM + PBKDF2), com editor em tela cheia: ao salvar e fechar, o bloco bloqueia e só reabre com a senha. Dá para bloquear, apagar notas e exportar/importar um backup ainda cifrado (importar pede confirmação antes de substituir o atual). Sem conta, sem servidor e sem recuperação se a senha for esquecida.

## Compartilhar

O código bloqueado pode ser compartilhado pelo menu do aparelho ou enviado ao WhatsApp pelo botão próprio. Nunca envie a chave junto.

## Lançamento

Beta Android alvo em **04/01/2027** e Windows em **18/01/2027**. Build manual no Actions gera APK assinado com a chave KMZ quando os secrets KMZ estão cadastrados neste repositório; push comum gera apenas artefato debug de CI.
