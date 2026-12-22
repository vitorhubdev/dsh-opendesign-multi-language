# OpenDesign Go for DSH

[English](README.md) · **Português (Brasil)** · [简体中文](README.zh-CN.md)

> **Fork comunitário — vitorhubdev**
>
> Este fork parte da última versão do upstream (`0.1.25`, MIT) e adiciona interface em **português (pt-BR)** e **inglês** ao painel de configurações e aos avisos do plugin, seguindo o idioma ativo do DSH (`Configurações → Geral → Idioma`). O chinês continua disponível e é o texto padrão.
>
> Instalação (DSH desktop, gerenciador de plugins): remova a versão do upstream e instale `github:vitorhubdev/dsh-opendesign-multi-language` (ou `github:vitorhubdev/dsh-opendesign-multi-language#v0.2.2`). Perfis não-desktop: `dsh plugin --profile web add github:vitorhubdev/dsh-opendesign-multi-language`. O fork agora é publicado como `dsh-opendesign-multi-language`; como o id do provider e o id da entrada no profile continuam compatíveis com o upstream, remova a cópia antiga `dsh-opendesign-go` antes de instalar. Neste fork, o botão **Instalar do GitHub** aponta para `vitorhubdev/dsh-opendesign-multi-language`; o caminho npm continua apontando para o pacote do upstream (sem traduções).
>
> Escolha de idioma: o painel segue o idioma do DSH automaticamente (`zh` → chinês, `pt`/`pt-BR` → português, qualquer outro → inglês). Não há seletor próprio dentro do plugin. Tanto o painel quanto as mensagens produzidas pelo host (validação de conta e leituras do vela) seguem esse idioma. Sem preferência salva, o host segue o idioma do sistema, como o painel. A **0.2.0** renomeia o pacote para `dsh-opendesign-multi-language`, redesenha o painel para legibilidade e responsividade (vidro discreto, um único acento, grupos rotulados e grades de duas colunas em painéis largos) e corrige bugs de fallback/seleção de contas. Direção visual inspirada em [Duskriver/dsh-opencode-go](https://github.com/Duskriver/dsh-opencode-go).


> **Ao atualizar de `dsh-opendesign-go` (importante):** se `~/.dsh/profiles/desktop/cordis.patch.yml` ainda tiver um bloco `- id: opendesign-go` com `name: dsh-opendesign-go`, mude o `name` para `dsh-opendesign-multi-language` (ou apague esse bloco) e reinicie o DSH. O DSH ignora patches cujo `name` não corresponde ao pacote novo, o que impediria os interruptores desta página de salvar.

> **Status de manutenção do upstream: descontinuado (2026-12-12).**
>
> Ando meio ocupado ultimamente e não tenho mais disposição para manter e desenvolver este plugin. Adaptações a versões futuras do host, correções de bugs e novos recursos não serão mais acompanhados; a `0.1.25` é a última versão.
>
> Ele ainda pode ser instalado e usado, mas não vai mudar mais. Se você ainda precisa dele, faça um fork e cuide você mesmo: licença MIT, mude o que quiser e publique ou não sem precisar me perguntar.
>
> A `0.1.25` é uma versão de encerramento: traz de volta para o próprio plugin o `assertUsableApiKey` que foi removido de `@deepseek-ai/dsh-llm` a partir da `0.2.3-alpha.2` ([PR #11](https://github.com/EliteOtaku/dsh-opendesign-go/pull/11), por StillMi), de modo que agora também carrega no DSH `0.2.3-alpha.2` e `0.3.x`.
>
> A quem abriu issue / PR e ainda está esperando resposta, desculpe pela demora. As respostas estão nas respectivas discussões; obrigado pelo carinho.

Use no DSH os modelos da assinatura OpenDesign (14 no Go, mais no Plus / Pro / Max): a inferência passa por `chat/completions` ou `responses` no estilo OpenAI, e cota, uso e múltiplas contas ficam na página de configurações.

![Painel de configurações do OpenDesign Go com o visual Liquid Glass — tema claro](docs/images/liquid-glass-light.png)

![Painel de configurações do OpenDesign Go com o visual Liquid Glass — tema escuro](docs/images/liquid-glass-dark.png)

## Sobre o autor

Trader, escreve ferramentas como hobby. Este plugin nasceu da minha própria necessidade de usar o DeepSeek para pesquisa de estratégias quantitativas e revisão de operações.

| Plataforma | Endereço |
| --- | --- |
| Zhihu | [勇者别嚣张](https://www.zhihu.com/people/yong-zhe-bie-xiao-zhang) |
| YouTube | [@valortrader](https://www.youtube.com/@valortrader) |
| Bilibili | [勇者别嚣张的交易室](https://space.bilibili.com/10323235) |
| Conta oficial no WeChat | 勇者别嚣张的交易室 |

## Recursos

| Recurso | Descrição |
| --- | --- |
| Acesso ao plano Go | Registra um provider `dsh-opendesign-go` com os 14 modelos do Design Plan |
| Três protocolos de API | Alterna entre `chat/completions`, `responses` e `messages` da Anthropic no mesmo gateway; o primeiro é o padrão. Responses só devolve um resumo reescrito do raciocínio |
| Atualização com um clique | A página de configurações chama o canal de atualização do próprio plugin: o caminho principal usa o npm registry e "Instalar do GitHub" fica como fallback |
| Estatísticas de uso | Registra cada requisição enviada por este plugin, soma tokens de entrada/saída/cache por modelo e estima o custo pelos preços públicos de cada fabricante |
| Leitura de cota | Quando marcada, chama o `vela` (CLI que acompanha o app desktop do OpenDesign) para ler as janelas reais de cota de 5 horas / 7 dias |
| Pílula de cota no campo de entrada | Ao selecionar um modelo deste plugin, aparece uma pílula ao lado do campo de entrada da conversa com a porcentagem **restante** de 5 horas e 7 dias; ao abrir, mostra contagem regressiva, saldo da carteira e atualização |
| Múltiplas contas | Cada conta corresponde a uma assinatura OpenDesign independente, cada uma com sua própria API Key; é possível ativar a troca automática em caso de falha |
| Parâmetros por modelo | Sobrescreve a janela de contexto e o limite de `max_tokens` de um modelo específico |
| Interruptores de modelo | Modelos desmarcados não aparecem no seletor de modelos da conversa |
| Entrada de imagens | Modelos que declaram a modalidade `image` aceitam imagens; modelos de texto recebem texto de placeholder |
| Redimensionamento de imagens | Cada imagem gera uma versão de requisição conforme o tamanho e o limite de bytes declarados pela rota (2048² / 1 MiB), em vez de reenviar o original; acima do orçamento, faz nova tentativa degradada pelo contrato `IMAGE_OFFLOAD_REQUIRED` do host, em vez de bater no 413 |
| Modelos de geração de imagem | Modelos de geração de imagem do catálogo do gateway (`gpt-image-2`, `seedream-5.0` etc.) são chamados pela ferramenta `opendesign_generate_image` via `/images/generations`, e as imagens voltam para a conversa como resultado da ferramenta; eles não aparecem no seletor de modelos da conversa porque a geração de imagem não tem texto para transmitir em streaming |
| Leitura de imagens por ferramentas | Imagens lidas por `read_image` são enviadas ao modelo junto com a requisição, não apenas um texto com o caminho |

Todos os números de uso informam o critério adotado. Os valores em dinheiro são estimados pela **faixa básica** da tabela oficial de preços públicos; requisições de contexto longo que ultrapassam os limiares de faixa ficam subestimadas. Isto não é uma fatura: a cobrança real vale o que aparecer no console do OpenDesign.

Ponto importante sobre múltiplas contas: cada conta corresponde a **uma assinatura independente**. Várias Keys no mesmo workspace compartilham a mesma cota; portanto, o sentido de várias contas é "comprar vários planos Go", não dividir uma assinatura em várias chaves.

## Compatibilidade e verificação

As conclusões abaixo têm registros de medição correspondentes; não são "pela documentação, deveria funcionar".

| Item | Conclusão | Como foi verificado |
| --- | --- | --- |
| Versões do host | Todas as cinco versões passam: `0.2.0-rc.1`, `0.2.0-rc.2`, `0.2.1-rc.2`, `0.2.2-alpha.2`, `0.3.0-rc.1` | `npm run test:hosts`: em cada versão, instala os 13 peers em um diretório temporário e confere três camadas: símbolos / tipos / montagem |
| Contexto do gateway | Janela real de 1,048,576 tokens, sem redução | Busca binária: 1,036,038 tokens retorna 200; 1,053,038 retorna 400 |
| Entrada de imagens | Todos os 12 modelos que declaram `image` recebem imagens e as reconhecem corretamente | Envia o mesmo PNG de cor sólida modelo a modelo, uma vez direto e outra pelo middleware |
| Três protocolos | `chat/completions`, `responses` e `messages` da Anthropic fazem streaming, aceitam ferramentas e imagens; só o Responses devolve resumos reescritos do raciocínio | Roda o mesmo lote de prompts em cada um, comparando formato dos eventos e `reasoning_tokens`; na Anthropic, confere também os cabeçalhos `x-api-key`/`anthropic-version` e a opção `thinking` |
| Tabela de parâmetros | Janelas e limites de saída dos 14 modelos correspondem linha a linha à documentação dos fabricantes; `deepseek-v4.1-flash-eco` e `minimax-m3.1-flash` não têm limite de saída documentado e se baseiam em medições | Fontes listadas item a item em [docs/models.md](docs/models.md) |
| Critério de cota | credits para dólar = 10,000 : 1; 50,000 em 5 horas, 150,000 em 7 dias | As duas janelas foram convertidas de forma independente e conferidas entre si, batendo com a saída do `vela`; também foram feitas cinco checagens com o incremento de credits de chamadas ao DeepSeek, ficando entre 10,067 e 11,880 |
| Imagens em resultados de ferramenta | As imagens passaram a ser carregadas pela mensagem `user` imediatamente seguinte e chegam ao modelo tanto direto quanto pelo middleware | O mesmo resultado de ferramenta é comparado modelo a modelo nos dois caminhos |
| Slot do campo de entrada | As três versões do host oferecem `conversation.input.right` (tipo list, escopo de session) | Desempacotado o `slots.d.ts` de `dsh-client-ui-conversation` em cada versão para conferir |

As três camadas da matriz de compatibilidade com o host são progressivas; faltando uma, uma classe de falhas passa despercebida: **símbolos** pegam exports renomeados ou removidos (o import em si não dá erro; só explode na primeira chamada), **tipos** pegam símbolos que ainda existem mas cuja assinatura mudou, e **montagem** verifica se o runtime Cordis real aceita a entrada. Também houve verificação negativa — injetar um export inexistente no build gera `thisExportDoesNotExist`, e escrever um erro de tipo no código-fonte gera `TS2322`; não passa para sempre.

A CI tem cinco jobs: Windows e Ubuntu rodando Node 24 e 22.19 cada, mais um job `hosts` separado; atualmente todos verdes.

## Bugs corrigidos recentemente

Estes são problemas que realmente ocorreram e foram rastreados até a causa raiz, registrados aqui um por um porque os sintomas levam facilmente a conclusões erradas.

| Versão | Sintoma | Causa real |
| --- | --- | --- |
| 0.1.19 | Conversas longas sempre dão 413, a compactação sempre falha, com qualquer modelo | As imagens do corpo da requisição eram reenviadas em tamanho **original** a cada turno: numa sessão medida, 28 imagens, 41.30 MB brutos, 55.06 MB após base64, ultrapassando o limite de aceitação do nginx na frente do gateway |
| 0.1.19 | Modelos de geração de imagem aparecem na lista, mas dão erro ao selecionar | O gateway mistura modelos de conversa e de geração de imagem num mesmo catálogo fornecendo só os IDs; o plugin tratava todos como modelos de conversa e enviava `/chat/completions`, quando eles só aceitam `/images/generations`. Além disso, geração de imagem não tem texto para devolver em streaming, então já não poderia ser um turno de conversa |
| 0.1.9 | Só 30% do contexto usado, mas a requisição é recusada como longa demais | O critério do gateway é `entrada + max_tokens ≤ janela`, e o plugin enviava sempre o máximo publicado do modelo (384,000) sem alterar; o host só mede a entrada e não desconta a reserva de saída |
| 0.1.8 | Imagens lidas por ferramentas: o modelo diz "não consigo ver" | O middleware no caminho da requisição reconstruía mensagens `tool` no formato comum, achatando o content em string e descartando silenciosamente os componentes `image_url` |
| 0.1.7 | Igual ao acima: o modelo diz "não consigo ver a imagem" | Nosso próprio tratamento do papel `tool` passava `undefined` como parser de imagens, e cada imagem era substituída por texto de placeholder |
| 0.1.7 | A instalação pelo marketplace de plugins demora muito ou até dá timeout | Cada chamada executava `settings.update` incondicionalmente; o host trava o diretório raiz do profile, reescreve todo o documento de composition e recalcula a árvore de plugins |
| 0.1.6 | Todos os modelos são considerados incapazes de ler imagens | O campo de modalidade era lido da tabela errada: o host lê o catálogo estático de `catalog.ts`, que só tem id e name |
| 0.1.5 | A reprodução do histórico conta em dobro em alguns Node 24 | O log da sessão tem um evento por frame, e a leitura antiga assumia "um decode devolve só o primeiro frame"; algumas builds trazem também os frames seguintes |

As correções correspondentes:

- **Redimensionamento de imagens na requisição** (0.1.19). Primeiro declara o tamanho e o limite de bytes que a rota quer via `imageRequestTarget` definido pelo host, depois busca a versão redimensionada da requisição com `attachments.readImageRequest` — 2048² / 1 MiB, igual a `dsh-llm-deepseek` e `dsh-llm-pi-ai`. Na sessão medida, o corpo da requisição caiu de 55.06 MB para 30.48 MB; 11 das 28 imagens ficaram menores e todas continuaram presentes. O que o redimensionamento não resolve é entregue ao `dsh-compaction-image-offload` pelo contrato `IMAGE_OFFLOAD_REQUIRED`: lança um erro com `offloadImages: N`, o host registra um evento `image/offload` e tenta de novo. Não descartamos por conta própria porque uma projeção sem registro faria o log da sessão divergir do que foi realmente enviado — o log diria que o turno levou imagens, mas o modelo não as viu. O orçamento é 20 MiB / 60 imagens, avançando em blocos inteiros de 8 MiB e 20 imagens para evitar descartar uma imagem a mais por turno e quebrar o cache de prompt. Só contam imagens em `user` e `tool`: imagens em `assistant` não são enviadas nem podem sofrer offload; contá-las exigiria uma operação que nunca pode ser concluída.
- **Modelos de geração de imagem** (0.1.19). O snapshot do catálogo também registra `imageIds` para marcar quais IDs são modelos de geração de imagem; eles são chamados pela ferramenta `opendesign_generate_image`, que passa por `POST /images/generations`, e o base64 retornado vira referência persistente via `attachments.saveImage`, voltando à conversa **como resultado de ferramenta**. Fazer como ferramenta em vez de colar numa mensagem assistant é exigido pelas três condições: os dois adaptadores oficiais julgam imagens em assistant como `UNSUPPORTED_CONTENT`, o offload do host só varre eventos `user`/`tool`, e imagens contadas no orçamento que não podem sofrer offload deixariam a sessão presa num estado sem conserto. O resultado de ferramenta satisfaz as três — o modelo vê a imagem, a sessão pode fazer offload quando pesa e a galeria renderiza normalmente. Eles não aparecem no seletor de modelos da conversa (`listModels` os filtra), porque a geração de imagem não tem texto para transmitir em streaming; a página de configurações ainda os lista pelo catálogo, só sem marcação extra — a linha não tem parâmetros de contexto/saída nem botão "Alterar parâmetros", o que por si já indica que não é um modelo de conversa.
- **Reserva de saída** (0.1.9, corrigido na 0.1.25). O que é reportado ao host é a **janela publicada**, e a reserva de saída é informada separadamente como `min(limite de saída, janela/2)`; o host então calcula o limiar de compactação como `janela − reserva − 65,536`. Na 0.1.9, a janela primeiro era reduzida para "orçamento de entrada" antes de reportar, e o host descontava a reserva de novo, fazendo um modelo de 1M de contexto + 384K de saída disparar a compactação em 434,464; após a correção, é 550,464. O campo "Entrada disponível" da página de configurações continua rotulado como `janela − min(limite de saída, janela/4)`, só para exibição, e não é mais enviado. O `max_tokens` realmente enviado é limitado pela entrada real desta requisição; quando a entrada ocupa a janela, o campo é omitido. Imagens contam 1,024 tokens cada — calcular pelo tamanho do base64 superestimaria em três ordens de grandeza. Declarações de ferramentas também contam: o conjunto real de ferramentas locais tem 326 declarações, cerca de 163K tokens, 15.6% da janela.
- **Imagens no lado das ferramentas** (0.1.7 → 0.1.8). Primeiro deixamos mensagens `tool` passarem pelo parser de imagens também, mas depois vimos que não há consenso sobre o papel `tool` carregar partes não textuais — a especificação do Chat Completions não define isso, e cada implementação reconstrói de um jeito. Agora mensagens `tool` enviam só texto, e as imagens são extraídas para a mensagem `user` imediatamente seguinte, com a frase `(Image content from the preceding tool result.)` indicando a origem.
- **Gravação de configuração** (0.1.7). Antes de gravar, lê o valor atual da entry; se for igual, retorna na hora. O curto-circuito fica dentro do laço de retry, relendo antes de cada reescrita, e a semântica de cerca de `revision` não muda. Falha de gravação não tenta mais 12 vezes sem critério; só `SETTINGS_CONFLICT` merece uma nova tentativa. Com um throttling de 5 minutos, o volume medido de gravações caiu de cerca de 1814 + 1440 por dia para 288 por dia cada.
- **Origem das modalidades** (0.1.6). Removemos o campo de modalidade de `catalog.ts`, que podia divergir; seletor de conversa, parsing de parâmetros e gating de requisição agora leem todos `MODEL_DEFAULTS`. Os testes obrigam os 14 modelos a se dividir em dois grupos, "aceita imagens" e "somente texto", e exigem que a união seja igual ao conjunto completo; esquecer um falha.
- **Descompressão de frames** (0.1.5). Passou a fatiar pelos limites de frame, uma fatia por frame, independentemente de o runtime concatenar frames. O zstd local não concatena frames e não reproduz o caso, então o decodificador virou parâmetro injetável, e os testes validam com um decodificador simulado que concatena frames.

## Capturas de tela

A pílula de cota no campo de entrada da conversa: aparece quando um modelo deste plugin está selecionado, mostra as porcentagens **restantes** de 5 horas e 7 dias, colorida pela pior janela; ao clicar, abre o painel de detalhes.

![Pílula de cota no campo de entrada](docs/images/composer-usage.png)

Cartão de cota da assinatura: porcentagem restante, valor restante, valor usado e dias extrapolados de cada uma das duas janelas móveis (5 horas e 7 dias), com o saldo da carteira e as duas bases de conciliação do ciclo atual no rodapé:

![Cartão de cota](docs/images/quota.png)

Lista de modelos disponíveis: depois de desativado, o modelo não aparece mais no seletor de modelos da conversa (ainda acessível pela API); "Alterar parâmetros" à direita permite sobrescrever janela de contexto e limite de saída item a item:

![Modelos disponíveis](docs/images/models.png)

## Instalação

Este é um plugin do DSH e exige o DSH desktop `>= 0.2.0-rc.1` (veja `engines` no `package.json`).

> **Instalação do fork:** o pacote npm continua apontando para a versão do upstream (sem as traduções). Este fork mantém o mesmo nome de pacote, `dsh-opendesign-go`, então o host não permite as duas versões juntas: **remova primeiro a cópia do upstream** e depois instale pelo GitHub: `github:vitorhubdev/dsh-opendesign-multi-language` (ou fixe uma release com `github:vitorhubdev/dsh-opendesign-multi-language#v0.2.2`).

**Instale pelo GitHub no gerenciador de plugins do DSH desktop** (neste fork, o botão **Instalar do GitHub** já aponta para `vitorhubdev/dsh-opendesign-multi-language`):

```
github:vitorhubdev/dsh-opendesign-multi-language
```

Depois de instalar, reinicie o app desktop e ative a seção "OpenDesign Go" nas configurações.

**Perfis não-desktop** (como `web`) também podem usar a linha de comando:

```bash
dsh plugin --profile web add github:vitorhubdev/dsh-opendesign-multi-language
```

Para atualizar para a versão mais recente do fork, reinstale pelo GitHub:

```bash
dsh plugin --profile web add github:vitorhubdev/dsh-opendesign-multi-language
```

A página de configurações também tem dois botões de atualização (veja [Atualizações](#atualizações)), para não precisar decorar comandos.

### Por que o npm é recomendado em vez do GitHub

O pacote npm fixa o build junto com as versões das dependências. O caminho do GitHub também funciona (no upstream: `github:EliteOtaku/dsh-opendesign-go`), mas tem dois custos:

- **Dependências mais lentas e mais sujeitas a mudanças do upstream**: a instalação pelo GitHub passa pela resolução do git e pega o HEAD do branch padrão, não uma versão fixa.
- **A partir do npm v12, dependências git não são mais resolvidas por padrão**. Desde o npm 12, `--allow-git` vale `none` por padrão; sem permissão explícita, dependências `github:` são ignoradas. O pacote npm não tem essa restrição.

O build `lib/` também é commitado no repositório, então nenhum dos dois caminhos exige build local.

**Neste fork**, o GitHub é o caminho de instalação, porque o pacote npm `dsh-opendesign-go` continua apontando para a release do upstream (sem as traduções de interface pt-BR/inglês). Para usar o fork, remova primeiro a cópia do upstream e instale `github:vitorhubdev/dsh-opendesign-multi-language`; o nome do pacote continua `dsh-opendesign-go`, então o host não mantém as duas versões lado a lado.

> O profile `desktop` do app desktop é gerenciado com exclusividade pelo Electron: dependências e entradas de `dsh.profile.bundles` são gravadas separadamente, e o comando `dsh plugin add` só escreve parte delas, geralmente resultando em instalação pela metade (ao iniciar dá `cannot resolve profile bundle`, ou o plugin não carrega silenciosamente). Por isso, para o profile desktop use a interface de gerenciamento de plugins, não a linha de comando.

## Configuração

A configuração fica na própria entry de profile do plugin, `opendesign-go`, com namespace `llm-opendesign-go`. Todos os campos são referências `volatile()`, então alterações valem na hora, sem reiniciar.

O que dá para alterar direto na página de configurações: interruptor de ativação, protocolo de API, interruptor da pílula de cota do campo de entrada, origem da cota, lista de contas (incluindo o `workspaceId` de cada conta), interruptores de modelo, parâmetros por modelo e base de conciliação. Os demais campos (`apiKeyEnv`, `baseURL`, `requestTimeoutMs`, `streamIdleTimeoutMs`, `autoSwitch`, `sessionRef`, `workspaceId`, `planOverrides`, `recoveredEnabled`, `recoveredProviders`, `chatReplayReasoning`) por enquanto exigem editar o bloco config da entry de profile.

| Opção | Padrão | Finalidade |
| --- | --- | --- |
| `enabled` | `true` | Quando desligado, os modelos oferecidos pelo plugin saem do seletor de conversa |
| `protocol` | `chat` | Qual API a requisição usa: `chat` é `POST {baseURL}/chat/completions`, `responses` é `POST {baseURL}/responses`. O padrão é `chat` porque só ele devolve a cadeia de pensamento completa do próprio modelo |
| `chatReplayReasoning` | `false` | Se o conteúdo de raciocínio de turnos anteriores é reenviado na requisição como `reasoning_content`. Desligado por padrão: esse campo não faz parte do protocolo compatível com OpenAI e gateways com validação estrita o rejeitam. Quando ligado, turnos com chamada de ferramenta podem reaproveitar o raciocínio do turno anterior |
| `apiKeyEnv` | `OPENDESIGN_API_KEY` | Nome da referência de credencial. O plugin busca a API Key com esse nome no serviço de credenciais do DSH (ou nas variáveis de ambiente de inicialização); a configuração não guarda segredo em texto puro |
| `accounts` | `[]` | Lista de contas; cada item tem `id`, `name`, `apiKeyEnv` e `workspaceId` opcional. O primeiro item é a conta atual, e a ordem é a ordem de failover; máximo de 20 |
| `autoSwitch` | `false` | Quando ligado, se a conta atual tiver credencial rejeitada ou cota esgotada, tenta a próxima conta na ordem da lista |
| `composerUsage` | `true` | Mostra a pílula de cota de 5 horas / 7 dias ao lado do campo de entrada da conversa. Só controla a exibição; desligar não afeta a leitura |
| `useVelaCredential` | `false` | Usa o login do app desktop local do OpenDesign para ler a cota, sem precisar informar outra credencial |
| `sessionRef` | `''` | Nome da referência de credencial ao usar sessão do console para ler cota (`OPENDESIGN_SESSION`). Só preencha quando não usar `vela` e precisar do canal de console |
| `workspaceId` | `''` | ID do workspace no canal de console; o canal `vela` detecta automaticamente, então normalmente fica vazio |
| `baseURL` | `https://amr-link.open-design.ai/v1` | Endereço base do gateway de inferência. Não pode ter query string nem fragmento; a barra final é removida |
| `requestTimeoutMs` | `1800000` | Timeout total de uma requisição (30 minutos) |
| `streamIdleTimeoutMs` | `300000` | Valor declarado de timeout de ociosidade para leitura em streaming. A implementação atual só usa `requestTimeoutMs` para determinar timeout |
| `enabledModelsJson` | `''` | Array de IDs de modelos habilitados (string JSON). Vazio significa todos habilitados |
| `modelParamsJson` | `''` | Sobrescrita de parâmetros por modelo (string JSON), no formato `{"kimi-k2.7-code":{"contextWindow":262144,"maxTokens":131072}}` |
| `planOverrides` | `''` | Sobrescrita de cota do plano, formato `go:150,plus:200`. Só altera os limites de cota, não a mensalidade |
| `alignBaselineJson` | `''` | Ponto de base de conciliação (JSON), gravado por "Alinhar ao ciclo atual" na página de configurações |
| `recoveredEnabled` | `false` | Se deve complementar, a partir dos logs de sessão locais, chamadas ao OpenDesign feitas fora deste plugin |
| `recoveredProviders` | `''` | Nomes de provider incluídos no complemento, separados por vírgula; vazio usa `opendesign,dsh-opendesign-go` |

Os outros quatro campos `usageJson`, `reportJson`, `diagnosticsJson` e `updateJson` são caches e informações de diagnóstico gravados pelo plugin, somente leitura na página de configurações, e não devem ser editados à mão. A gravação precisa disputar o lock de escrita do profile; se for recusada, os dois primeiros se recuperam na próxima rodada de polling, e os dois últimos (gravados uma vez por processo) tentam de novo três vezes com backoff de 3 s / 12 s / 30 s.

Semântica completa dos campos, restrições de valor e exemplos em [docs/configuration.md](docs/configuration.md).

### Credenciais

As API Keys ficam no serviço de credenciais do DSH; a página de configurações só mostra nomes de referência e não exibe de volta as chaves salvas. Há duas formas de começar:

- Adicionar uma conta no cartão "Contas" da página de configurações; o plugin atribui um nome de referência automaticamente (`OPENDESIGN_ACCOUNT_<n>`);
- Ou definir `OPENDESIGN_API_KEY` no ambiente de inicialização e usar o nome de referência padrão.

### Leitura de cota

Ao marcar "Usar a credencial de login do OpenDesign local para ler a cota", o plugin procura o `vela` que acompanha o app desktop do OpenDesign:

- Windows: `%LOCALAPPDATA%\Programs\Open Design\resources\open-design\bin\vela.exe`
- macOS: `/Applications/Open Design.app/Contents/Resources/open-design/bin/vela`
- Linux: `~/.local/share/open-design/bin/vela`

Também dá para especificar o caminho pela variável de ambiente `OPENDESIGN_VELA_PATH`. A ordem de busca é: variável de ambiente → diretório de instalação oficial → `PATH`. O diretório oficial tem prioridade sobre o `PATH` porque só ele compartilha o login do app desktop.

O `vela` é um CLI privado oficial, não um contrato público. O plugin valida cada campo que ele emite: se o formato mudar, mostra o motivo da falha em vez de exibir um número errado com cara de normal.

A cota lida não aparece só na página de configurações: há também uma pílula ao lado do campo de entrada da conversa mostrando `5h 62% · 7d 88%` (a mesma das [Capturas de tela](#capturas-de-tela) acima); ao clicar, abre os detalhes. Ela lê a medição que o host já gravou na configuração, sem fazer requisições extras, então não deixa a conversa mais lenta.

A pílula **só aparece quando um modelo deste plugin está selecionado no momento**. Outro provider gasta outra cota; colocar os próprios números ao lado da requisição de outra pessoa seria enganoso. O mesmo espaço também pode ser ocupado por outros plugins, e não se deve exibir dois saldos sem relação lado a lado.

Veja [docs/quota.md](docs/quota.md) para mais detalhes.

## Protocolos da API

O mesmo gateway oferece três APIs, alternáveis no cartão "Ativar OpenDesign Go" da página de configurações; o padrão é `chat`:

| Protocolo | Endpoint | Conteúdo de raciocínio |
| --- | --- | --- |
| Chat Completions | `POST {baseURL}/chat/completions` | `reasoning_content` é a cadeia de pensamento completa do próprio modelo |
| Responses | `POST {baseURL}/responses` | Só `summary`, um resumo truncado e reescrito |
| Anthropic Messages | `POST {baseURL}/messages` | `thinking_delta` é a cadeia de pensamento completa do próprio modelo |

Os três usam a mesma cota e a mesma cobrança; a diferença está só no formato na rede.

**O formato de rede da Anthropic é diferente do da OpenAI e exige quatro ajustes** (todos medidos; seguir o comportamento padrão do SDK oficial dá erro):

- A autenticação é `x-api-key`, não `Authorization: Bearer`; sem o cabeçalho `anthropic-version` retorna 400 direto. O plugin já fixa os dois nos cabeçalhos da requisição.
- O parâmetro que controla o raciocínio é `thinking: {type:'disabled'}`. `reasoning_effort` é **totalmente ineficaz** nessa API — nos seis níveis testados, o tamanho do thinking fica na mesma faixa de 1000–1700 caracteres, enquanto `thinking: disabled` realmente remove o bloco de raciocínio. Por isso o mapeamento do plugin é: nível de raciocínio "desligado" → envia `disabled`; demais níveis → `enabled` (o `budget_tokens` desse gateway é só enfeite: com 512 ainda produz 1117 caracteres de raciocínio).
- `max_tokens` é obrigatório. Nas outras duas APIs, omiti-lo deixa o servidor escolher; nesta não dá, então mesmo com a janela cheia ainda envia um valor mínimo.
- O critério de usage é diferente: aqui `input_tokens` **não inclui leitura de cache**; o cache vem à parte em `cache_read_input_tokens`. Medido com um prompt longo repetido: partida a frio 2677; na segunda vez 245 de entrada + 2432 de leitura de cache, e a soma bate exatamente com o valor da partida a frio — prova direta de contagem separada. As duas superfícies da OpenAI dobram isso no total, então não dá para compartilhar a mesma conversão.

Sobre a afirmação de que "trocar para Anthropic contorna o erro de argumento de ferramenta em dois segmentos": o problema está no **texto emitido pelo modelo** (dois trechos `{…}{…}` seguidos numa chamada de ferramenta), que o parser JSON estrito do lado do host rejeita, independentemente do caminho da requisição. A camada do plugin não consegue corrigir isso. Mas a API Anthropic é de fato o caminho alternativo relatado pela comunidade e a única opção que obtém a cadeia de pensamento bruta, por isso virou protocolo selecionável; se acontecer, troque e tente, sem esperar que nunca mais ocorra.

Três conclusões medidas definiram os padrões:

- **Cobrança e consumo de cota são iguais**; os três caminhos usam o mesmo modelo e a mesma cota.
- **Trocar para Responses degrada a exibição do raciocínio**: no `/responses`, o raciocínio é transmitido em incrementos como o texto, mas o conteúdo é um **resumo reescrito** do processo de pensamento, não a cadeia de pensamento bruta. O plugin renderiza blocos de raciocínio para o usuário, então perder isso é uma perda visível de qualidade. A Anthropic devolve a cadeia de pensamento bruta como o Chat.
- **O problema de economizar cota é o mesmo em todas as APIs**: com orçamento apertado, as respostas vazias vêm de os tokens de raciocínio consumirem todo o `max_tokens`, independentemente do protocolo (mesmo lote de prompts em inglês, orçamento 24: chat 7/12 vazias, responses 9/12 vazias).

A ocasião em que Responses realmente é necessário é o seu sinal de truncamento: ele dá `status: "incomplete"` + `incomplete_details.reason`, enquanto o Chat só tem `finish_reason`. O plugin já mapeia os dois para o mesmo motivo de parada `max-tokens`.

No Responses, quatro nomes de campo são diferentes, e o plugin faz a projeção de cada um, sem o usuário precisar se preocupar: as declarações de ferramenta são planas (sem envelope `function`), a parte de imagem é `{type:'input_image', image_url: <string>}`, o prompt de sistema pode ir em `instructions`, e o campo de limite de saída se chama `max_output_tokens`.

## Atualizações

Quando a página de configurações encontra uma versão nova, exibe um cartão de atualização com dois botões:

- **Atualização com um clique** (caminho principal): usa o npm registry, pelo mesmo canal de Host da interface de gerenciamento de plugins do desktop (`remote.pluginManager.updateBundle`). Ele verifica a versão primeiro; em caso de falha, o próprio Host reinstala a versão antiga.
- **Instalar do GitHub** (fallback): instala a partir de uma tag do repositório (`github:EliteOtaku/dsh-opendesign-go#vX.Y.Z` no upstream; neste fork o botão aponta para `github:vitorhubdev/dsh-opendesign-multi-language#vX.Y.Z`). O Host não permite instalar um nome de pacote que já existe num profile, então esse caminho **desinstala antes de instalar**; se a instalação falhar, o plugin reinstala a versão original e registra o resultado fielmente no cartão.

Cada botão só aparece quando a fonte correspondente tem atualização: releases no npm e tags no repositório podem ficar dessincronizados (marcar a tag antes de publicar é comum); se falta uma fonte, falta um botão, em vez de aparecer um botão sem versão para instalar.

Os motivos de falha aparecem direto no cartão; os dois mais comuns:

- **Versão recém-publicada, barrada pelo pnpm**: `ERR_PNPM_MINIMUM_RELEASE_AGE_VIOLATION`. O pnpm 11 recusa instalar versões publicadas há pouco; tente de novo daqui a algumas horas, ou peça ao administrador para incluir a versão na allowlist do `pnpm-workspace.yaml`.
- **A versão exige um DSH mais novo que o atual**: a interface de gerenciamento de plugins mostra exatamente qual requisito está faltando.

`restart-required` aparece escrito explicitamente como "X instalado, entra em vigor após reiniciar o DSH" — os arquivos chegarem ao disco e o host em execução trocar os módulos são duas coisas diferentes; mostrar como "Atualizado" faria as pessoas acharem que já estão usando a versão nova.

Perfis não-desktop (como `web`) continuam só com linha de comando (para o fork, instale/atualize pelo GitHub; a rota npm `dsh plugin --profile web add dsh-opendesign-go@latest` ainda instala a release do upstream):

```bash
dsh plugin --profile web add github:vitorhubdev/dsh-opendesign-multi-language
```

> **Nota do fork:** o pacote npm continua apontando para a release do upstream (sem as traduções pt-BR/inglês); neste fork, use a rota do GitHub (`github:vitorhubdev/dsh-opendesign-multi-language`, ou fixe uma release com `#v0.2.2`) e remova antes a cópia do upstream, já que o nome do pacote `dsh-opendesign-go` é o mesmo.

## Modelos

A lista de modelos vem do `GET {baseURL}/models` do gateway, que retorna conforme o nível do plano da conta: o Go recebe os 14 modelos do Design Plan, e Plus / Pro / Max recebem os modelos extras do seu nível. Os parâmetros padrão vêm da documentação de cada fabricante e podem ser sobrescritos item a item na página de configurações; modelos novos ainda não incluídos no plugin usam padrões genéricos e são marcados como "parâmetros não registrados".

| Modelo | ID | Contexto | Limite de saída | Entrada de imagens |
| --- | --- | --- | --- | --- |
| DeepSeek V4.1 Flash | `deepseek-v4.1-flash` | 1,000,000 | 384,000 | Suportado |
| DeepSeek V4.1 Flash Eco | `deepseek-v4.1-flash-eco` | 1,000,000 | 384,000 | Suportado |
| DeepSeek V4 Flash | `deepseek-v4-flash` | 1,000,000 | 384,000 | Suportado |
| DeepSeek V4 Flash Vision Exp | `deepseek-v4-flash-vision-exp` | 1,000,000 | 384,000 | Suportado |
| DeepSeek V4 Pro | `deepseek-v4-pro` | 1,000,000 | 384,000 | — |
| Claude Haiku 5.5 | `claude-haiku-5.5` | 1,000,000 | 128,000 | Suportado |
| GPT-6 Luna | `gpt-6-luna` | 1,050,000 | 128,000 | Suportado |
| GLM-5.3 Flash | `glm-5.3-flash` | 1,000,000 | 128,000 | Suportado |
| GLM-5.3 Flash-X | `glm-5.3-flashx` | 1,000,000 | 128,000 | Suportado |
| Kimi K2.7 Code | `kimi-k2.7-code` | 262,144 | 262,144 | Suportado |
| MiMo V2.6 Flash | `mimo-v2.6-flash` | 1,000,000 | 128,000 | Suportado |
| MiMo V2.6 Pro | `mimo-v2.6-pro` | 1,000,000 | 128,000 | Suportado |
| MiniMax M3.1 Flash | `minimax-m3.1-flash` | 1,000,000 | 524,288 | Suportado |
| Hunyuan H4 Preview | `hy4-preview` | 1,000,000 | 64,000 | — |

Notas:

- `deepseek-v4-flash` e `deepseek-v4-flash-vision-exp` são IDs descontinuados; a documentação oficial diz que ambos foram sucedidos pelo DeepSeek-V4.1-Flash, então parâmetros e capacidade de imagem seguem o V4.1-Flash. `deepseek-v4-pro` é outro modelo, e a tabela oficial de preços marca a "compreensão de imagens" dele como não suportada.
- `deepseek-v4.1-flash-eco` é a **faixa lenta** do lado do OpenDesign, uma rota de baixa velocidade do mesmo modelo; a documentação da DeepSeek não traz esse ID. Os parâmetros seguem o V4.1-Flash (janela e limite de saída confirmados por medição), e os níveis de raciocínio **não têm `ultra`**: ele mantém `max` mas rejeita `ultra`, retornando 400 nas cinco rodadas de teste. A cobrança é pelo mesmo preço (entrada 0.3 / saída 1.2 / leitura de cache 0.006 USD por 1M tokens), mas o desconto na cota da assinatura é de 0.27×, enquanto o V4.1-Flash é 0.5× — o "barato" está no multiplicador de cota, não no preço unitário. A recomendação oficial é usá-lo em processamento em lote.
- O conjunto de níveis de raciocínio do `minimax-m3.1-flash` é **cortado nas duas pontas**: ele não aceita `none` (a documentação do fabricante diz que esse ID "requires adaptive thinking"; três de três testes retornaram 400), nem `ultra`; as opções vão de `minimal` a `max`. O limite de saída de 524,288 não tem número do fabricante e foi delimitado por medição — 524,288 retorna 200, 524,289 é rejeitado. O gateway também declara entrada `video`, mas o tipo de modalidade do host só suporta `text` e `image`, então esse item não tem lugar no plugin.
- Faixas permitidas para sobrescritas: janela de contexto 1,000–10,000,000, limite de saída 1–1,000,000. Valores fora da faixa são rejeitados com aviso, sem corte silencioso.
- Quando a requisição não informa `maxTokens` explicitamente, o plugin usa o limite de saída da tabela acima como `max_tokens`, **e depois limita pela entrada real desta requisição** — o gateway exige `entrada + max_tokens ≤ janela`; sem o limite, conversas longas seriam recusadas.
- A linha do modelo na página de configurações mostra junto a "entrada disponível", ou seja, `janela − max(limite de saída, janela/4)`. Ao alterar `max_tokens`, dá para ver na hora quanto de entrada você troca por quanto de saída.
- Os níveis de raciocínio são informados por modelo, tirados do conjunto que o gateway realmente aceita para cada um; veja [docs/models.md](docs/models.md). **Oito valores selecionáveis não significam oito intensidades**: pela tabela oficial de mapeamento da DeepSeek, `minimal`/`low`, `medium`/`high`/`xhigh` e `max`/`ultra` colapsam cada grupo no mesmo nível, e os `reasoning_tokens` medidos no gateway também se dividem exatamente nesses três grupos. O plugin mantém todos os oito valores legais porque encurtar a lista faria o padrão `medium` ser limitado a `low`, reduzindo silenciosamente a intensidade padrão de raciocínio.
- O plugin envia apenas `reasoning_effort`, e não o campo `thinking` da documentação dos fabricantes. O motivo é medido: este gateway **ignora** `thinking` (enviar não tem efeito nem gera erro), enquanto `reasoning_effort: none` realmente desliga o raciocínio — em quatro rodadas para cada um dos dois IDs DeepSeek, `none` deu `reasoning_tokens` sempre 0, enquanto as quatro rodadas com `thinking: disabled` continuavam pensando.
- **A coluna "Entrada de imagens" vem de `MODEL_DEFAULTS` em `src/model-params.ts`**; a documentação dos fabricantes é a fonte preferencial, com as fontes listadas item a item em [docs/models.md](docs/models.md). A única exceção é `deepseek-v4.1-flash-eco`, que não existe na documentação do fabricante; aquela linha se baseia em medições (imagens de cor sólida e de duas cores foram reconhecidas corretamente em todos os casos). Seletor de conversa, parsing de parâmetros e gating de requisição leem todos essa tabela, então a capacidade de imagem exibida na lista bate com a possibilidade real de enviar imagens. Modelos de texto recebem texto de placeholder quando recebem uma imagem; os bytes da imagem não são enviados ao gateway.

Mais detalhes em [docs/models.md](docs/models.md).

## Estrutura do plano

O plano Go custa US$ 10/mês. A [página oficial de cota](https://open-design.ai/model-credits/) marca preços em dólar para as duas janelas móveis, mas o que o plugin realmente lê é o limite em credits:

| Janela | Limite de cota (leitura do `vela`) | Preço na página oficial |
| --- | --- | --- |
| 5 horas | 50,000 credits | $18 |
| 7 dias | 150,000 credits | $55 |

(O plugin converte para dólar a 10,000 credits = $1. Essa taxa é medida: o `billing summary` reportou 10000 diretamente em 2026-10-19, e dividir o incremento de credits de chamadas ao DeepSeek pelo custo a preço público em cinco amostras deu 10,067–11,880. Os $18 / $55 da página diferem em cerca de 3.7×, mas a **proporção** dos dois conjuntos de números bate (50,000:150,000 = 1:3, $18:$55 ≈ 1:3.06), o que indica que a página usa outro critério de cobrança.)

Portanto, "cota total mensal de $220" é linguagem de marketing; a restrição real são as duas janelas de 5 horas e 7 dias. A página de configurações converte as leituras das janelas para dólar a 10,000 e usa os $220 oficiais como denominador, então essa porcentagem fica subestimada em cerca de 3.7× — a porcentagem pode estar baixa, mas as leituras das janelas em si são exatas.

O plugin não prevê o consumo mensal; só responde a uma pergunta acionável: "No ritmo atual, esta janela vai acabar antes de resetar?" A janela é um teto rígido, e um mês é no máximo a soma de quatro janelas semanais; extrapolar para números acima disso só mostraria cota que não existe. Veja a derivação detalhada em [docs/quota.md](docs/quota.md).

## Documentação

- [Referência de configuração](docs/configuration.md)
- [Modelos e parâmetros](docs/models.md)
- [Cota, uso e estrutura do plano](docs/quota.md)
- [Desenvolvimento e solução de problemas](docs/development.md)
- [Registro de alterações](CHANGELOG.md)

## Créditos

- Upstream: [EliteOtaku/dsh-opendesign-go](https://github.com/EliteOtaku/dsh-opendesign-go) (MIT). Copyright (c) 2026 EliteOtaku.
- Fork e traduções: [vitorhubdev/dsh-opendesign-multi-language](https://github.com/vitorhubdev/dsh-opendesign-multi-language) (MIT).
- Inspiração visual: [Duskriver/dsh-opencode-go](https://github.com/Duskriver/dsh-opencode-go) (MIT), incluindo a linguagem visual "Liquid Glass" (Apple iOS 26).

## Licença

MIT, veja [LICENSE](LICENSE). Copyright (c) 2026 EliteOtaku.

[![](https://img.shields.io/badge/powered_by-dsh-4D6BFE?style=flat-square&logo=deepseek&logoColor=white)](https://github.com/deepseek-ai/deepseek-harness)
