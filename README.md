# Vortex Progression

App (PWA) para montar, executar e acompanhar treinos de musculação e ver a sua evolução: cargas, repetições e peso, em gráficos. Funciona 100% offline: os dados ficam no celular (IndexedDB) e, com conta, também numa cópia na nuvem (Firebase).

O nome antigo era "Treino". O endereço do site (`…/treino/`), o nome do banco de dados no celular e o formato do backup continuam com o nome antigo, para o app instalado e os dados de quem já usa continuarem funcionando.

A biblioteca de exercícios (seed) vem de um documento pessoal, `docs/treino-hipertrofia-v1.md`. Ele tem dados pessoais e fica só no computador (`docs/` está no `.gitignore`); o que o app usa já está em `src/db/seed/`. As fichas desse documento servem só de exemplo nos testes (`src/test/sampleWorkout.ts`): quem cria conta começa sem fichas e monta as suas.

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

## Perguntas iniciais

Depois de criar a conta e aceitar a privacidade, um bot faz 6 perguntas rápidas (7 para quem quer perder peso). Funciona sem internet: são perguntas e regras fixas no app, sem IA. **Nenhum treino é montado a partir delas:** a pessoa monta o seu. Dá para **Pular** e para **Refazer perguntas** depois em Ajustes.

- **Perguntas:** idade, peso de hoje, objetivo, peso-meta (não aparece para quem quer manter o peso), experiência e dias de treino. A altura só é perguntada para quem quer perder peso, para a meta ficar numa faixa saudável.
- **Respostas conferidas:**
  - idade a partir de 13 anos;
  - peso-meta na direção do objetivo e nunca abaixo do IMC 18,5;
  - de 2 a 6 dias de treino.
- **As respostas ficam guardadas no aparelho até o fim.** Se o app fechar no meio, ele volta de onde parou. "Voltar" e tocar numa resposta deixam mudar qualquer uma.
- **Refazer perguntas** começa da pergunta 1, com as respostas salvas já marcadas (um toque mantém cada uma).
- **Meta de peso:** ganhar ~0,25 kg por semana; perder ~0,5 kg por semana (0,25 kg para menores de 18).
- **Salvar** grava o peso de hoje e a meta de peso. As fichas e a semana não mudam.

## Monte seu treino

Em **Fichas → Montar o treino do zero** (ou no cartão da Hoje, para quem ainda não tem fichas). Regras em `src/lib/builder.ts`.

1. **Dias de treino** (vêm das respostas, se houver).
2. **Divisão:** Push / Pull / Pernas, A / B / C, Superior / Inferior, A / B, Corpo todo, ou **Do meu jeito** (até 7 fichas com os nomes que a pessoa quiser). A sugestão sai dos dias: 2–3 corpo todo, 4 superior/inferior, 5–6 Push/Pull/Pernas.
3. **Uma ou duas versões de cada treino:** com duas, cada ficha ganha A e B (Push A, Pull A, Pernas A, Push B, Pull B, Pernas B), com exercícios diferentes, em revezamento.
4. **Semana:** as fichas se revezam nos dias de treino, começando na segunda. Se houver mais fichas do que dias, o app diz quais ficam sem dia fixo (dá para fazê-las em "Treinar outra ficha", na Hoje). Depois dá para trocar em Fichas → Semana.
5. Quem já tem fichas escolhe entre **trocar** ou **manter e adicionar**. O histórico de treinos nunca muda.
6. Em seguida o app abre cada ficha nova ("Ficha 1 de 3") para escolher os exercícios: toca-se em vários seguidos na biblioteca (dá para filtrar por músculo), na ordem do treino; tocar de novo tira da ficha, então nenhum exercício entra duas vezes. Na ficha, cada exercício tem ↑ ↓ para mudar a ordem e ✕ para tirar (com "Desfazer"). Cada um entra com um começo comum (composto 3×8–12 com 2 min; isolador 3×10–15 com 1min30). Séries, repetições e descanso ficam à vista; RIR, tempo de cada série e observações ficam em "Mais opções".

No treino, cada exercício mostra só a **Última vez** e já preenche a carga e as repetições dela. O app não sugere carga nem faz deload: a evolução aparece em Progresso.

## Tour e ajuda

- **Tour:** logo depois das perguntas iniciais (respondidas ou puladas), o assistente apresenta cada aba: Hoje, Fichas, Progresso, Ajustes e Ajuda. A aba da vez fica destacada na barra de baixo. Aparece uma vez por conta (dá para pular) e pode ser visto de novo na tela **Ajuda**.
- **Ajuda:** o **?** no alto das telas abre respostas rápidas sobre o app. Tudo funciona sem internet.

## Backup

Sem conta, os dados existem só no celular. Com conta, eles também ficam na nuvem, e o backup vira uma cópia extra. Em **Ajustes → Dados**:

- **Salvar backup (JSON):** um arquivo com tudo (treinos, fichas, exercícios, pesagens e ajustes). No celular abre a tela de compartilhar: mande para o Google Drive, para o e-mail ou salve em Arquivos. No computador, o arquivo é baixado.
- **Restaurar backup…:** escolha o arquivo. O app mostra o que tem nele e pede confirmação, porque **substitui todos os dados do aparelho**. Se o arquivo não for um backup válido, nada muda. Backups antigos (de antes do Vortex Progression) continuam abrindo.
- **Trocar de celular:** no antigo, "Salvar backup" → no novo, abrir o app → Ajustes → Dados → "Restaurar backup…".
- O app lembra de fazer backup a cada 2 semanas (em Ajustes e na tela Hoje, depois do treino).
- **CSV:** "Séries" (uma linha por série feita) e "Pesagens" (com a média de 4 semanas), com `;` entre colunas e vírgula decimal para abrir direto no Excel ou no Planilhas Google. Servem para ver os dados, não para restaurar.

## Estrutura

```
src/
  app/          rotas, layout, barra inferior, atualizações do app
  lib/          regras de negócio puras + testes (tempo, 1RM, volume, sequência, peso corporal,
                montar treino, backup, CSV, datas, tour); plan/: meta de peso
  db/           Dexie (schema versionado), seed dos exercícios, hooks, fila de envio para a nuvem
  cloud/        contas e sincronização (Firebase carregado só quando precisa)
  features/     telas: auth (login, privacidade), onboarding (perguntas iniciais), tour,
                help (ajuda), today, templates, progress, settings
  components/   componentes de UI reutilizáveis
  types/        modelo de dados
```

Migrações: o schema do Dexie é versionado em `src/db/db.ts`. Nunca editar uma versão existente; criar `version(n + 1)` com `upgrade()` para migrar sem apagar o histórico.

## CHANGELOG

### Melhoria — tirar exercício, sem repetidos, e treinos A e B
- **Sem exercício repetido:** na lista de exercícios, tocar de novo num exercício que já está na ficha tira ele (antes entrava uma segunda vez). O exercício que está na ficha aparece destacado com "✓ na ficha · toque para tirar".
- **✕ em cada exercício da ficha:** tira na hora, sem pergunta; um aviso "… saiu da ficha. Desfazer" fica 10 segundos para desfazer um toque errado. O "Remover" de dentro do exercício saiu, e o "Desfazer" do superset virou "Separar".
- **Uma ou duas versões de cada treino:** na montagem, o passo 3 pergunta se quer uma versão ou duas (A e B). Com duas, Push / Pull / Pernas vira Push A, Pull A, Pernas A, Push B, Pull B, Pernas B, em revezamento. Nomes que já terminam em letra ganham número (Treino A1, Treino A2).
- Se houver mais fichas do que dias de treino, a montagem avisa quais ficam sem dia fixo e como fazê-las ("Treinar outra ficha" em Hoje).
- Correção de texto: "Trocar a ficha atual" quando há só 1 ficha.
- Testes: 212 → 224.

### Melhoria — ordem dos exercícios à vista
- Cada exercício da ficha mostra o número da sua posição e as setas ↑ e ↓ sempre à vista: muda a ordem com um toque, sem abrir o exercício. Um superset sobe ou desce junto.
- Ao adicionar, os exercícios entram na ordem em que você toca (o app avisa isso na lista).
- Testes: 211 → 212.

### Correção — o logo novo chega ao celular
- Os arquivos dos ícones ganharam nomes novos (`vortex-…png`, gerados de `public/vortex-logo.svg`). Os nomes antigos eram os mesmos do logo verde, e o celular guarda a imagem de um ícone que já conhece. Com um nome novo, ele percebe que o ícone mudou.
- Um logo novo no futuro precisa de nomes novos outra vez (`ICON_PREFIX` em `pwa-assets.config.ts`).
- **Ícone na tela inicial:** no Android, o Chrome troca o ícone quando confere o app, no máximo uma vez por dia. No iPhone, só reinstalando (remover da Tela de Início e adicionar de novo).

### Vortex Progression — Fase 2: você monta o seu treino, e o app fica azul
- **Monte seu treino:** uma tela nova (Fichas → Montar o treino do zero) para escolher os dias e a divisão. As opções são Push/Pull/Pernas, A/B/C, Superior/Inferior, A/B, Corpo todo ou "Do meu jeito". Em seguida o app abre cada ficha para escolher os exercícios.
- **Adicionar exercícios:** dá para tocar em vários seguidos, e os que já estão na ficha aparecem com "✓ na ficha". O "por quê" deixou de ser obrigatório.
- **Editar um exercício:** séries, repetições e descanso ficam à vista; o resto fica em "Mais opções".
- **Contas novas começam sem fichas.** Quem já tem fichas continua com elas, e pode editar ou apagar cada uma.
- **Perguntas mais curtas:** agora são 6 (7 para quem quer perder peso). Saíram tempo por treino, equipamentos, dores, exercícios favoritos e evitados, e cargas atuais, porque só serviam para o montador automático.
- **Refazer perguntas** começa da pergunta 1, com as respostas marcadas, e não mexe nas fichas.
- **Saíram:**
  - o montador automático de treino e o aviso "fichas novas";
  - o limite de tempo da ficha e as sugestões para economizar tempo (o tempo estimado continua);
  - a "Meta de hoje" e o "Subir carga" no treino, e a lista "Para o próximo treino" no resumo;
  - a semana de deload (cartão na Hoje e seção em Ajustes).
- **No treino:** cada exercício mostra só a "Última vez" e já preenche a carga e as repetições dela. Treinos antigos de deload continuam marcados no histórico.
- **App azul:** a cor de destaque padrão agora é **Azul**, a do logo. Quem tinha escolhido outra cor em Ajustes continua com ela. Lima, Violeta, Ciano e Laranja continuam como opção.
- Testes: 267 → 211. Saíram os testes do montador, do deload e das sugestões; entraram os testes de montar treino.

### Vortex Progression — Fase 1: nome novo, sem dieta e sem chat
- **Nome:** o app passa a se chamar **Vortex Progression**. Na tela inicial do celular aparece "Vortex", porque o Android corta nomes com mais de umas 12 letras.
- **Logo novo:** um redemoinho azul (ciano, azul e roxo nas pontas), em `public/icon.svg`. Os ícones do app saem dele com `npm run icons`.
- **Sem dieta:** saem a aba Dieta, o cardápio, as calorias, as trocas e o "Posso comer?". O endereço antigo da Dieta abre a Hoje.
- **Perguntas iniciais:** saem as de dieta, sexo (só servia para as calorias) e horário do treino. Agora são 13 perguntas.
- **Dados antigos de dieta:** não são apagados. Ficam guardados no aparelho e na nuvem, só não aparecem mais. Apagar a conta continua apagando tudo. Backups antigos continuam abrindo.
- **Sem chat de IA:** a Ajuda agora tem o tour e respostas rápidas sobre o app. O chat nunca foi ligado; o servidor dele (`worker/`) saiu do projeto.
- **Privacidade:** o texto não fala mais de dieta, alergias nem IA. Como o app agora guarda menos, ninguém precisa aceitar de novo.
- Continuam com o nome antigo, para nada quebrar: o endereço do site (`…/treino/`), o banco de dados no celular e o formato do backup.
- Testes: 333 → 267 (saíram os da dieta e do chat).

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
