# Treino — Hipertrofia

App (PWA) para programar, executar e acompanhar treinos de hipertrofia. Funciona 100% offline: os dados ficam no celular (IndexedDB) e, com conta, também numa cópia na nuvem (Firebase).

Dados iniciais (seed) vêm de dois documentos pessoais, `docs/treino-hipertrofia-v1.md` e `docs/dieta-ganho-massa-v1.md`. Eles têm dados pessoais e ficam só no computador (`docs/` está no `.gitignore`); o que o app usa já está em `src/db/seed/`.

## Como rodar

Requer Node 20+.

```bash
npm install
npm run dev          # desenvolvimento em http://localhost:5173
npm run check        # lint + typecheck + testes
npm run build        # build de produção em dist/
npm run preview      # serve o build em http://localhost:4173
```

## Testar no celular (mesma rede Wi-Fi)

```bash
npm run dev -- --host
```

O Vite mostra um endereço `Network: http://192.168.x.x:5173`. Abra esse endereço no navegador do celular.

> Limitação: por `http://` na rede local, o navegador **não ativa o service worker**. As telas funcionam, mas o modo offline e o "Instalar app" não. Para testar offline no computador, use `npm run build && npm run preview` e abra `http://localhost:4173` (localhost conta como seguro).

## Publicar (GitHub Pages)

A instalação no celular exige HTTPS, por isso o app é publicado no GitHub Pages (gratuito). O site é estático; as contas e a cópia na nuvem usam o Firebase (veja abaixo).

Configuração (uma vez):
1. Criar um repositório **público e vazio** no GitHub (sem README, sem .gitignore, sem licença).
2. No repositório: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. Ligar o projeto ao repositório e enviar:
   ```bash
   git remote add origin https://github.com/USUARIO/REPOSITORIO.git
   git push -u origin main
   ```
   Na primeira vez abre uma janela para entrar no GitHub pelo navegador.

Depois disso, todo `git push` roda lint, typecheck e testes em `.github/workflows/deploy.yml` e, se tudo passar, publica em `https://USUARIO.github.io/REPOSITORIO/`. Se algo falhar, nada é publicado. Acompanhe na aba **Actions** do repositório.

Atualizações: o app mostra "Nova versão disponível — Atualizar" e só troca de versão quando você toca (nunca no meio de uma série).

## Instalar no celular

Abra o endereço do GitHub Pages:

- **Android (Chrome):** abrir o endereço → menu ⋮ → "Instalar app".
- **iPhone (Safari):** abrir o endereço → Compartilhar → "Adicionar à Tela de Início".

O app pede ao navegador armazenamento persistente para que os dados não sejam apagados automaticamente. Mesmo assim, faça backup.

## Contas e nuvem (Firebase)

Cada pessoa entra com e-mail e senha ou com Google. **Depois do primeiro login, o app abre direto naquele aparelho, mesmo sem internet.** Os dados ficam no aparelho e são copiados para a nuvem quando há conexão, então trocar de celular é só entrar.

Enquanto `src/cloud/config.ts` tiver `firebaseConfig = null`, as contas ficam desligadas e o app funciona como antes, só no aparelho.

### Configurar (uma vez, no plano gratuito, sem cartão)

1. Abra <https://console.firebase.google.com> com sua conta Google → **Criar projeto** (ex.: `treino-app`). O Google Analytics não é necessário.
2. **Authentication → Começar → Método de login:**
   - ative **E-mail/senha** (só a primeira chave);
   - ative **Google** e escolha o e-mail de suporte.
3. **Authentication → Configurações → Domínios autorizados → Adicionar domínio:** `dfbotelhos-cmd.github.io`.
4. **Authentication → Modelos:** em cada modelo, mude o idioma para **Português (Brasil)** (opcional; é o e-mail de "esqueci minha senha").
5. **Firestore Database → Criar banco de dados:**
   - local `southamerica-east1 (São Paulo)`;
   - **modo de produção**;
   - depois, na aba **Regras**, cole o conteúdo de [`firestore.rules`](firestore.rules) e toque em **Publicar**. Assim cada conta só acessa os próprios registros.
6. **Configurações do projeto (engrenagem) → Seus apps → ícone Web `</>`:**
   - apelido `treino-web`, sem Hosting → **Registrar app**;
   - copie o bloco `firebaseConfig` para `src/cloud/config.ts`. Ele não é segredo: todo app web publica esses valores, e quem protege os dados são as regras do passo 5.
7. `git push`: a próxima versão publicada já pede login.

### Como funciona

- **Um banco por conta no aparelho:** num celular compartilhado, os dados de cada pessoa ficam separados.
- **Fila de envio:** toda alteração entra numa fila na mesma gravação. A fila sobe:
  - ao abrir o app;
  - quando a internet volta;
  - ao voltar para o app;
  - 2 segundos depois de cada mudança.
  
  Se a mesma coisa mudou em dois aparelhos, vale a mudança mais recente.
- **Dados de antes do login:** no primeiro login, o app pergunta se leva para a conta os treinos salvos no aparelho.
- **Privacidade (LGPD):** antes de usar, a pessoa lê o que é guardado e para quê, e confirma que tem 18 anos ou que o responsável concorda.
- **Ajustes → Conta:**
  - mostra o e-mail e se está tudo salvo na nuvem;
  - **Sair**;
  - **Apagar conta:** confirma com a senha ou com o Google e apaga a nuvem, o login e o aparelho.
- **Limite:** no iPhone, "Entrar com Google" pode falhar no app instalado na Tela de Início, porque o iOS limita janelas de login. E-mail e senha sempre funcionam.

## Perguntas iniciais e plano montado

Depois de criar a conta e aceitar a privacidade, um bot faz cerca de 20 perguntas e monta uma ficha de treino e um cardápio. Funciona sem internet: são perguntas e regras fixas no app, sem IA (a IA fica só no chat de ajuda). Dá para **Pular** e manter o treino e a dieta atuais, e para **Refazer perguntas** depois em Ajustes.

- **Perguntas:**
  - idade, sexo, altura, peso, objetivo e peso-meta;
  - experiência, dias e tempo por treino, horário;
  - equipamentos, dores ou lesões, exercícios favoritos e evitados, cargas atuais;
  - estilo de alimentação, alergias e intolerâncias, alimentos que não come e que mais gosta, refeições por dia.
- **Respostas conferidas:**
  - idade a partir de 13 anos;
  - peso-meta na direção do objetivo e nunca abaixo do IMC 18,5;
  - de 2 a 6 dias de treino.
- **As respostas ficam guardadas no aparelho até o fim.** Se o app fechar no meio, ele volta de onde parou. "Voltar" e tocar numa resposta deixam mudar qualquer uma.
- **Treino** (funções puras em `src/lib/plan/`):
  - a divisão sai dos dias: 2–3 dias corpo todo, 4 superior/inferior, 5 Push/Pull/Pernas + Superior/Inferior, 6 Push/Pull/Pernas 2×;
  - 10 a 18 séries por músculo grande por semana, conforme a experiência;
  - compostos primeiro, só com o equipamento disponível;
  - tempo por treino em faixas: até 45 min, 46–60, 61–75 e 76–90 (a resposta guarda o fim da faixa: 45, 60, 75 ou 90);
  - a faixa é a meta, em todos os níveis: cada treino fica dentro dela ("até 45" fica entre 31 e 45);
  - com tempo sobrando, primeiro sobe o descanso dos isoladores dos músculos maiores para 2 min (como no doc), depois sobem as séries de 10 em 10%, mantendo a proporção entre os músculos;
  - com tempo faltando, corta séries e exercícios até caber, e avisa o que ficou abaixo;
  - se os exercícios acabam (pouco equipamento ou dor), os descansos sobem de 30 em 30 s, até 3 min nos compostos e 2:30 nos isoladores;
  - avisa quando um treino ainda assim não chega ao começo da faixa;
  - as fichas são gravadas uma vez, no fim das perguntas: atualizar o app não muda nada nelas. Quando o montador melhora (`WORKOUT_VERSION` em `src/lib/plan/workoutVersion.ts`), Fichas e Hoje mostram "Fichas novas com o tempo certo", que monta as fichas de novo com as respostas salvas (só fichas e semana; dieta, peso e histórico ficam). "Agora não" não pergunta de novo;
  - tira os exercícios que forçam a articulação com dor e manda procurar médico ou fisioterapeuta;
  - usa só os exercícios da biblioteca do doc;
  - a carga informada vira a sugestão do primeiro treino.
- **Calorias:**
  - Mifflin-St Jeor + atividade leve + o gasto do treino;
  - +10% para quem tem menos de 18 anos, porque ainda está crescendo;
  - ganhar: +300 kcal. Perder: −15%, no máximo −500 kcal, e só −10% para menores de 18.
- **Macros:**
  - proteína: 2 g por kg;
  - gordura: ~27% das calorias;
  - carboidrato: o resto.
- **Cardápio:**
  - montado com 42 alimentos da **tabela TACO** (4ª ed., NEPA/UNICAMP), conferidos um a um em tabelatacoonline.com.br;
  - porções com limites realistas;
  - pré e pós-treino conforme o horário;
  - trocas equivalentes.
- **Alergias:**
  - nenhum alimento com elas entra no cardápio;
  - na Dieta, aparecem em vermelho com ⚠;
  - o "Posso comer?" passa a conferir alergias e alimentos que a pessoa não come.
- **Menores de 18:** sem déficit agressivo, sem suplementos, e com o aviso para validar com nutricionista ou médico.
- **Usar o plano** troca as fichas, a semana e a dieta, e grava o peso de hoje e a meta de peso. O histórico de treinos continua. As respostas vão para a conta; o cardápio e as metas também entram no backup.

## Tour e chat de ajuda

- **Tour:** logo depois das perguntas iniciais (respondidas ou puladas), o assistente apresenta cada aba: Hoje, Fichas, Progresso, Dieta, Ajustes e Ajuda. A aba da vez fica destacada na barra de baixo. Aparece uma vez por conta (dá para pular) e pode ser visto de novo na tela **Ajuda**.
- **Ajuda:** o **?** no alto das telas abre o chat. Ele responde sobre o app e tira dúvidas de treino e dieta usando a IA Claude (modelo Opus 5.5).
  - Precisa de conta e de internet. O resto do app continua funcionando sem.
  - Contas de e-mail confirmam o endereço uma vez (link por e-mail); contas Google já vêm confirmadas.
  - Limite de 20 mensagens por pessoa por dia (zera à meia-noite de Brasília).
  - A resposta aparece aos poucos, o que ajuda com internet lenta. Dá para **Parar** e começar uma **Nova conversa**.
  - O assistente recebe a pergunta, as últimas mensagens da conversa e um resumo do plano (idade, peso, metas, fichas, alergias). Nunca o nome nem o e-mail.
  - A conversa fica só no aparelho e é apagada ao sair da conta ou apagar a conta.
- **Segurança:** o assistente segue regras para quem pode ser menor de idade: não indica anabolizantes, remédios, dietas extremas nem suplementos para menores de 18, manda procurar médico em caso de dor ou mal-estar e indica o CVV (188) se a pessoa falar em se machucar.

### Como o chat funciona por dentro

```
celular (app) ──login do Firebase──▶ servidor na Cloudflare (worker/) ──chave secreta──▶ Claude (Anthropic)
```

- O app é um site estático, então **a chave da Anthropic nunca pode ficar nele**: quem chama o Claude é um servidor pequeno (Cloudflare Worker, pasta `worker/`), onde a chave fica guardada como segredo.
- O servidor confere o login de cada pedido (assinatura do Google), exige o e-mail confirmado, conta as mensagens do dia e só então chama o Claude.
- Se uma checagem de segurança da Anthropic recusar uma pergunta por engano, ela tenta de novo no modelo que recomenda (`fallbacks: "default"`).
- As instruções fixas do assistente ficam em cache na Anthropic, o que deixa cada mensagem mais barata e rápida.
- Custo com o Opus 5.5: cerca de US$ 0,02 a 0,03 por mensagem. O Haiku 5.5 sai uns 40× mais barato.

### Ligar o chat (uma vez)

Enquanto `assistantUrl` for `null` em `src/cloud/config.ts`, a tela Ajuda mostra só o tour e avisa que o chat ainda não foi ligado.

1. **Conta na Anthropic:** os termos exigem 18 anos, então quem cria é o pai, a mãe ou o responsável.
   - Em <https://console.anthropic.com>, crie a conta e compre créditos (ex.: US$ 5) **com a recarga automática desligada**. Assim o gasto nunca passa do que foi comprado.
   - Crie uma chave de API com o nome `treino-assistente`. Ela só vai ser colada no passo 5.
2. **Conta na Cloudflare** (plano grátis): <https://dash.cloudflare.com/sign-up>. Se os termos pedirem 18 anos, também fica com o responsável.
3. No terminal, dentro da pasta do projeto: `cd worker` e depois `npx wrangler login`. Abre o navegador para autorizar.
4. `npx wrangler kv namespace create LIMITS`. Copie o `id` que aparece para o lugar de `COLE_AQUI_O_ID_DO_KV` em [`worker/wrangler.toml`](worker/wrangler.toml).
5. `npx wrangler secret put ANTHROPIC_API_KEY` e cole a chave quando pedir (ela não aparece na tela).
6. `npm run deploy`. No fim aparece o endereço, algo como `https://treino-assistente.<nome>.workers.dev`. Abrindo esse endereço no navegador deve aparecer "Assistente do Treino no ar."
7. Coloque esse endereço em `assistantUrl` (`src/cloud/config.ts`) e dê `git push`.

Para trocar o modelo (`claude-haiku-5-5`) ou o limite diário, mude `MODEL` ou `DAILY_LIMIT` em `worker/wrangler.toml` e rode `npm run deploy` de novo dentro de `worker/`. O app não precisa de atualização.

## Backup

Sem conta, os dados existem só no celular. Com conta, eles também ficam na nuvem, e o backup vira uma cópia extra. Em **Ajustes → Dados**:

- **Salvar backup (JSON):** um arquivo com tudo (treinos, fichas, exercícios, pesagens, dieta e ajustes). No celular abre a tela de compartilhar: mande para o Google Drive, para o e-mail ou salve em Arquivos. No computador, o arquivo é baixado.
- **Restaurar backup…:** escolha o arquivo. O app mostra o que tem nele e pede confirmação, porque **substitui todos os dados do aparelho**. Se o arquivo não for um backup válido, nada muda.
- **Trocar de celular:** no antigo, "Salvar backup" → no novo, abrir o app → Ajustes → Dados → "Restaurar backup…".
- O app lembra de fazer backup a cada 2 semanas (em Ajustes e na tela Hoje, depois do treino).
- **CSV:** "Séries" (uma linha por série feita) e "Pesagens" (com a média de 4 semanas), com `;` entre colunas e vírgula decimal para abrir direto no Excel ou no Planilhas Google. Servem para ver os dados, não para restaurar.

## Estrutura

```
src/
  app/          rotas, layout, barra inferior, aviso de atualização
  lib/          regras de negócio puras + testes (tempo, progressão, 1RM, deload, volume,
                sequência, peso corporal, dieta/vitamina C, backup, CSV, datas, tour, chat);
                plan/: gerador de treino, calorias, tabela TACO e cardápio
  db/           Dexie (schema versionado), seed dos docs, hooks, fila de envio para a nuvem
  cloud/        contas e sincronização (Firebase carregado só quando precisa)
  features/     telas: auth (login, privacidade), onboarding (perguntas iniciais), tour,
                help (chat de ajuda), today, templates, progress, diet, settings
worker/         servidor do chat de ajuda (Cloudflare Worker): login, limite diário, Claude
  components/   componentes de UI reutilizáveis
  types/        modelo de dados
```

Migrações: o schema do Dexie é versionado em `src/db/db.ts`. Nunca editar uma versão existente; criar `version(n + 1)` com `upgrade()` para migrar sem apagar o histórico.

## CHANGELOG

### Correção — a versão nova entra sozinha
- Antes, a versão nova ficava esperando um toque em "Atualizar" na versão antiga, e o celular podia ficar preso numa versão velha.
- Agora a versão nova assume sozinha assim que é baixada, e o app recarrega nela. No pior caso, basta fechar e abrir o app.
- Durante um treino o app não recarrega: espera o treino acabar e avisa "Versão nova pronta. Ela entra quando o treino acabar."
- Conferido no navegador: de uma versão antiga para a nova (ao reabrir), de uma nova para outra (sem tocar em nada) e com treino em andamento (só depois de acabar).
- Testes: 330 → 333.

### Correção — o app avisa quando atualiza
- Tocar em "Atualizar" recarregava o app tão rápido que parecia que nada tinha acontecido. Testado no navegador: a versão nova entra, sozinha fora do treino.
- Agora, depois de uma atualização, aparece uma vez "App atualizado: versão …" (data e commit, a mesma de Ajustes).
- Conferido no navegador com respostas de 6 dias e 76–90 min: o cartão "Fichas novas com o tempo certo" aparece em Fichas, e as fichas novas ficam entre 76 e 81 min.
- Testes: 326 → 330.

### Correção — atualização automática, versão visível e descansos para encher o tempo
- O app pegava versões novas só depois de tocar em "Atualizar"; quem fechava o aviso seguia com o código antigo e as fichas de 54–61 min. Agora, fora de um treino, a versão nova entra sozinha. Durante o treino continua o aviso.
- O app procura versão nova sempre que volta para a frente da tela, não só ao abrir.
- Ajustes mostra a versão do app (data e commit), para conferir no celular.
- Com pouco equipamento ou dor, o montador alonga os descansos (até 3 min) depois de esgotar os exercícios. Com um tipo de equipamento faltando, todo treino chega à faixa.
- O montador foi para a versão 3: quem tem fichas mais antigas vê de novo "Fichas novas com o tempo certo".
- Testes: 322 → 326.

### Correção — fichas antigas recebem a correção do tempo
- As correções de tempo só valiam para fichas montadas depois delas: quem já tinha fichas continuava com o Push de 54 min.
- Fichas e Hoje agora oferecem "Montar fichas novas": usa as respostas salvas, pergunta antes de trocar e avisa que mudanças feitas à mão se perdem.
- Só as fichas e a semana mudam; dieta, meta de peso e histórico ficam.
- Testes: 316 → 322.

### Correção — faixas de tempo por treino
- As opções de tempo viraram faixas: até 45 min, 46–60, 61–75 e 76–90.
- Todo nível fica dentro da faixa escolhida: tirei o limite de "no máximo o dobro do volume" que deixava iniciantes com 69 a 73 min em 76–90.
- O nível continua mudando o volume de partida, as repetições em reserva e a última série até a falha.
- Teste cobre as 4 faixas × 4 níveis × 2 a 6 dias, com academia completa.
- Testes: 315 → 316.

### Correção — treino do tamanho do tempo escolhido
- Antes o tempo por treino era só um teto: com 6 dias e até 90 min, o Pull saía com 53 min.
- Agora cada treino fica entre 15 min a menos e o limite (até 90 → 75 a 90 min; até 60 → 45 a 60).
- Para encher: descanso de 2 min nos isoladores dos músculos maiores, como no doc, e depois mais séries e exercícios, até o dobro do volume da experiência.
- Treinos que não chegam ao mínimo aparecem nos avisos do plano, com o motivo.
- Para ver nas suas fichas: Ajustes → Refazer perguntas (troca todas as fichas pelas novas).
- Testes: 311 → 315.

### Fase 9 — Tour e chat de ajuda
- **Tour pelas abas:** o assistente apresenta Hoje, Fichas, Progresso, Dieta, Ajustes e Ajuda logo depois das perguntas iniciais.
  - aparece uma vez por conta, salvo na nuvem;
  - dá para pular;
  - dá para rever em Ajuda.
- **Botão ? em todas as telas:** abre a tela Ajuda.
- **Chat com o Claude (Opus 5.5):**
  - só para quem tem conta, com e-mail confirmado;
  - 20 mensagens por dia;
  - respostas aparecem aos poucos;
  - sugestões de perguntas, Parar, Tentar de novo e Nova conversa.
- **O que o assistente recebe:** a conversa recente e um resumo do plano para responder com os números da pessoa. Nunca nome nem e-mail. A conversa fica só no aparelho.
- **Servidor do chat** em `worker/` (Cloudflare Worker):
  - a chave da Anthropic fica só lá;
  - confere o login do Firebase sem biblioteca extra;
  - limite diário por conta;
  - repetição automática se uma checagem de segurança recusar por engano;
  - instruções em cache.
- **Privacidade versão 2:** explica o chat com IA (Anthropic, nos EUA, passando pela Cloudflare). Quem já tinha aceitado vê "O que mudou" e aceita de novo.
- **Confirmação de e-mail:** pela tela Ajuda ("Enviar link" e "Já confirmei").
- **Testes:** 311 no total (266 → 311). Cobrem:
  - login (assinatura, projeto, validade, chave desconhecida);
  - limite diário e o horário de Brasília;
  - validação da conversa;
  - o servidor inteiro com um Claude simulado (resposta aos poucos, recusa, falha devolve a mensagem);
  - o resumo do plano;
  - o chat na tela (envio, limite, conexão caindo, confirmação de e-mail);
  - o tour;
  - o novo aceite da privacidade.

### Fase 8 — Perguntas iniciais e plano montado
- **Bot de perguntas:**
  - aparece logo depois de criar a conta e aceitar a privacidade;
  - cerca de 20 perguntas em formato de conversa, que funcionam sem internet;
  - "Voltar", tocar numa resposta para mudar, e volta de onde parou se o app fechar.
- **Pular:** mantém o treino e a dieta atuais. As perguntas ficam em **Ajustes → Seu plano → Refazer perguntas**, que abre na lista de respostas.
- **Treino montado pelas respostas:**
  - divisão pelos dias;
  - 10 a 18 séries por músculo grande por semana, conforme a experiência;
  - só equipamentos disponíveis, sem os exercícios que forçam uma dor marcada;
  - favoritos sempre entram;
  - cabe no tempo do treino;
  - tudo com o porquê de cada escolha.
- **Primeira carga:** a carga informada nas perguntas vira a sugestão do primeiro treino ("comece com 40 kg, a carga que você informou").
- **Calorias e macros:**
  - Mifflin-St Jeor + atividade + treino, com +10% para quem está crescendo;
  - a tela mostra de onde vem cada número;
  - data estimada para chegar à meta de peso.
- **Cardápio:**
  - 42 alimentos da tabela TACO, conferidos um a um;
  - porções em medidas de casa ("2 pães franceses (100 g)");
  - pré e pós-treino conforme o horário;
  - trocas equivalentes.
- **Alergias:**
  - nunca entram no cardápio;
  - aparecem em vermelho com ⚠ na Dieta;
  - o "Posso comer?" confere alergias e alimentos que a pessoa não come.
- **Avisos honestos:**
  - quando as escolhas não deixam chegar à proteína ou às calorias da meta, o plano diz quanto falta;
  - menores de 18: sem déficit agressivo, sem suplementos e com aviso para validar com nutricionista ou médico.
- **Dieta e Ajustes** usam o plano montado quando ele existe. Sem plano, continua o cardápio do doc com a lista de vitamina C.
- As telas de perguntas só são baixadas quando usadas, então o app abre tão rápido quanto antes.
- **Testes:** 266 no total (217 → 266). Cobrem:
  - divisão, volume, tempo, lesões e determinismo do treino;
  - fórmulas de calorias e datas;
  - tabela TACO;
  - alergias e estilos de dieta;
  - validação das respostas;
  - o bot inteiro até usar o plano;
  - pular, refazer e retomar depois de fechar.

### Fase 7 — Contas e nuvem
- **Login:**
  - e-mail e senha, com "Esqueci minha senha";
  - **Entrar com Google**;
  - erros explicados em português.
- **Entrada direta:** depois do primeiro login, o app abre direto naquele aparelho, mesmo sem internet. O login é só conferido em segundo plano.
- **Nuvem (Firebase):**
  - cada alteração entra numa fila na mesma gravação, então nada fica salvo sem ir para a fila;
  - a fila sobe quando há internet e só sai da fila depois que a nuvem confirma;
  - se a mesma coisa mudou em dois aparelhos, vale a mudança mais recente;
  - o Firebase só é baixado quando é usado e fica guardado para uso offline.
- **Um banco por conta no aparelho:** num celular compartilhado, os dados não se misturam.
- **Dados de antes do login:** o app mostra o que encontrou e pergunta se leva para a conta ou começa do zero.
- **Privacidade (LGPD):**
  - tela de consentimento antes de usar, com confirmação de idade ou de responsável;
  - a versão do texto fica guardada, para pedir de novo quando ele mudar (Fase 9).
- **Ajustes → Conta:**
  - e-mail e estado da nuvem ("Tudo salvo na nuvem", "3 alterações aguardando envio");
  - **Sair**;
  - **Apagar conta**, confirmada com senha ou Google: apaga a nuvem, o login e os dados do aparelho.
- **Regras do Firestore** (`firestore.rules`): cada conta só lê e grava os próprios registros, no formato esperado.
- **Sem Firebase configurado, nada muda:** o app continua funcionando só no aparelho.
- Com conta, a tela Hoje não mostra mais o lembrete de backup, porque os dados já estão na nuvem.
- **Testes:** 217 no total. Cobrem:
  - a fila;
  - a sincronização entre dois aparelhos, incluindo a mudança mais nova e registros salvos no mesmo instante;
  - criar conta, consentir, reabrir sem internet;
  - levar dados antigos;
  - um aparelho novo receber os dados;
  - sair e apagar conta.

### Fase 6 — Dados e polimento
- **Backup e restauração em JSON** (Ajustes → Dados): o arquivo tem versão, é conferido antes de restaurar (mensagem em português se estiver errado) e a restauração é tudo-ou-nada, então um arquivo ruim nunca deixa o app pela metade. No celular, salvar abre a tela de compartilhar (Drive, e-mail, Arquivos).
- **Lembrete de backup** a cada 2 semanas, mostrado depois do treino (nunca antes, para não atrapalhar).
- **CSV** de séries e de pesagens, no formato que o Excel em português abre direto. Um texto digitado que comece com `=`, `+`, `-` ou `@` sai como texto, nunca como fórmula.
- **Acessibilidade:** todo texto com contraste de pelo menos 4,5:1 (4 textos clareados), todo toque com pelo menos 48 px (2 ajustados), anel de foco na cor de destaque para quem usa teclado, alerta em vermelho sempre com ⚠ (nunca só a cor) e tabela com os números de cada gráfico.
- **Ícones do PWA:** no Android e no iPhone o ícone agora é escuro até a borda (antes tinha um contorno branco quando o celular recortava em círculo).
- **Critérios de pronto**, conferidos com testes automáticos:
  - funciona sem internet: todas as telas vão para o cache na primeira abertura;
  - Push e Pull estimados em 60 e 71,5 min;
  - uma série registrada em até 2 toques;
  - fechar e reabrir no meio do treino não perde nada;
  - backup salvo aqui e restaurado num banco vazio (como outro navegador) traz tudo de volta.

### Fase 5 — Dieta
Aba **Dieta** com o cardápio base do doc (6 refeições, ~3.145 kcal e ~158 g de proteína):
- **Cardápio do dia:** cada refeição tem horário, o quê, kcal, proteína e "Por quê". A caixa marca a refeição como feita; as marcações ficam salvas por dia e zeram no dia seguinte.
- **Totais de hoje:** calorias e proteína das refeições feitas contra a meta (3.000 kcal e 160 g, editáveis em Ajustes), com quanto ainda falta.
- **Posso comer?:** digite um alimento e o app avisa em vermelho, com ⚠, se ele está na lista de vitamina C do doc (ignora acento e maiúscula, aceita plural). Granola, whey e suco de caixinha pedem para conferir o rótulo.
- **Trocas equivalentes** e as listas "Evitar ou limitar" / "Pode usar à vontade" do doc. Qualquer alimento da lista de evitar que aparecer em um texto do cardápio ou das trocas fica em vermelho com ⚠ (hoje nenhum aparece).

### Fase 4 — Progresso
Aba **Progresso** com 4 seções (gráficos com Recharts, carregados só quando a aba abre):
- **Treinos:** sequência atual e melhor sequência, total de treinos, calendário do mês (segunda a domingo; dia treinado abre o treino) e histórico de todos os treinos. A sequência só quebra se faltar num dia de treino da semana; descanso e o dia de hoje não contam como falta.
- **Treino do histórico:** mostra data, duração, volume, recordes daquele dia e o que foi feito em cada exercício ("3×10 com 20 kg"). O resumo de fim de treino também ganhou essa lista.
- **Exercícios:** lista do que já foi treinado; cada exercício tem carga máxima, 1RM estimado (Epley), gráfico das duas linhas ao longo do tempo e tabela com todas as sessões. Exercício só com peso do corpo mostra as reps.
- **Músculos:** séries por semana de cada músculo contra a faixa de 10–20. A série conta 1 para o músculo principal e 0,5 para cada secundário, para a remada não inflar o bíceps. Na semana atual aparece também o que o plano da semana prevê; dá para voltar às semanas anteriores.
- **Peso:** registro semanal (data e kg), média móvel de 4 semanas, ritmo em kg/semana (ideal +0,2 a 0,3, do doc de dieta) e gráfico com a linha da meta (57 → 64 kg, dez/2026 → jul/2027). Cada pesagem pode ser apagada.
- Cores dos gráficos conferidas para daltonismo e contraste com as 4 cores de destaque; cada gráfico tem tabela com os mesmos números.

### Fase 3 — Progressão, deload e visual novo
- **Progressão dupla** (`src/lib/progression.ts`), mostrada como "Meta de hoje" no treino, sempre com o motivo em uma frase:
  - todas as séries planejadas no topo da faixa com a mesma carga → subir ~2,5% (dentro de 2–5%), arredondado para o incremento do equipamento; se o menor salto passa de 5%, o app avisa "o menor salto do equipamento";
  - abaixo do mínimo da faixa em 1 treino → manter a carga;
  - abaixo do mínimo em 2 treinos seguidos → reduzir ~5% (ou manter, se foi um dia ruim); no peso do corpo, sugere variação mais fácil;
  - senão → manter e buscar +1 rep por série.
  A carga sugerida já vem preenchida (subir carga continua sendo 1 toque).
- Incrementos por equipamento editáveis em Ajustes (halter 2 kg por halter, barra/anilhas 2,5 kg, máquina e polia 5 kg).
- **Deload** (`src/lib/deload.ts`): a cada 6 semanas (4–12, em Ajustes) o "Hoje" avisa e oferece "Aplicar deload nesta semana": metade das séries (arredondando para cima), mesma carga, longe da falha. Dá para cancelar. Treinos de deload não contam para a progressão.
- Resumo do treino: "Para o próximo treino" lista o que sobe ou desce de carga.
- **Mudanças durante o treino na ficha**: botão **Séries** (+/− séries hoje) e **Trocar** com a opção "Salvar na ficha" (vale nos próximos treinos). Sem marcar, vale só no dia.
- "Hoje": botão **Editar ficha** e atalho "Criar ou editar fichas e a semana".
- **Visual**: paleta "meia-noite" (escuros azulados) e cor de destaque escolhida em Ajustes (Lima, Violeta, Ciano, Laranja); ícone novo.

### Fase 2 — Modo academia
- "Hoje" → **Iniciar treino** (ou "Treinar outra ficha"). Tela cheia, sem barra inferior, tela não apaga (Wake Lock).
- Um exercício por vez: carga e reps grandes, já preenchidos (carga que você já usou hoje → senão a da última vez; reps da última vez). **1 toque** registra a série; 2 se mudar algo.
- "Última vez: 3×10 com 20 kg" e "Meta de hoje" (a meta ganha a progressão automática na Fase 3).
- Superset: A1 → B1 sem descanso → descanso → A2…
- Cronômetro de descanso automático com −15 s / +15 s / Pular; bipe + vibração no fim (ligáveis em Ajustes; no iPhone o som respeita o silencioso e não há vibração).
- Trocar exercício (substitutos primeiro, ou qualquer da biblioteca) só neste treino, antes da 1ª série dele; a ficha não muda.
- Nota rápida por exercício (com atalhos: "Dor no ombro", "Máquina ocupada"…).
- Lista de exercícios para pular/voltar; tocar numa série feita corrige.
- Cada toque é salvo na hora no aparelho: fechar e reabrir o app volta na mesma série, com o descanso certo.
- Resumo: duração real × estimada, volume (séries × reps × carga; halteres contam os dois), séries feitas, recordes de carga e de 1RM estimado (Epley), notas.

### Fase 1 — Fichas e biblioteca
- Fichas: criar, editar, duplicar, excluir e reordenar (↑ ↓). Excluir uma ficha transforma os dias dela em descanso.
- Semana: escolher a ficha de cada dia (ou descanso).
- Editor de ficha com salvamento automático. Cada exercício tem séries, faixa de reps, descanso (passos de 15 s), RIR, tempo de execução, "última série até a falha", **por quê (obrigatório)** e observações. Sem o "por quê" a ficha não é salva.
- Superset: "Superset com o próximo", inverter ordem e desfazer. O descanso fica depois do par (o menor dos dois descansos, como no Pull do doc).
- Tempo total no topo, atualizado a cada mudança, com limite por ficha e aviso vermelho quando passa.
- Acima do limite: sugestões com os minutos economizados e botão "Aplicar":
  - descanso de isoladores → 1min30;
  - superset de 2 exercícios que não disputam músculo (nunca 2 compostos pesados juntos);
  - tirar a série extra (acima de 3).
- Biblioteca (Fichas → Biblioteca): busca sem acento, filtro por músculo principal, criar/editar/excluir exercícios e substitutos (ligação nos dois sentidos). Exercício usado em ficha não pode ser excluído; com histórico, é arquivado.

### Fase 0 — Setup
- Vite + React 19 + TypeScript strict, Tailwind v4 (tema escuro), ESLint, Vitest + Testing Library.
- PWA (vite-plugin-pwa): manifest, ícones, service worker com precache; funciona offline desde a primeira visita. Atualizações só com toque em "Atualizar" (nunca recarrega no meio de uma série).
- Dexie v1 com tabelas: exercícios, fichas, semana, sessões, peso corporal, dieta, ajustes, meta.
- Seed dos docs: 44 exercícios (com substitutos), 5 fichas (Push, Pull, Pernas A, Pernas B, Upper B), semana Seg–Sáb (Push, Pull, Pernas A, Push, Pull, Pernas B), cardápio e trocas.
- Estimativa de tempo (`src/lib/time.ts`): Push = 60 min, Pull = 71,5 min, iguais ao doc.
- Rotas com barra inferior: Hoje / Fichas / Progresso / Dieta / Ajustes. "Hoje" mostra a ficha do dia.
