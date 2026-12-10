# Como atualizar os dados do Programa de Ideias

1. Exporte do DMOS a planilha **KPIS DASH - PROGRAMA DE IDEIAS** (.xlsx).
2. Abra https://programaideias.vercel.app/admin.html e entre com o PIN da Administração.
3. Em **Upload do Excel**, clique em *Selecionar Excel* e escolha o arquivo.
4. Leia o **resumo da carga** (ideias, colaboradores, áreas) e os **alertas** em amarelo, se houver.
5. Clique em **Publicar**. O site é atualizado em cerca de 30 segundos e o GitHub guarda a cópia dos dados (`dados/ideias.json`).

## O que a planilha precisa ter
| Aba | Obrigatória | Colunas mínimas |
|---|---|---|
| `tabela ideias` (ou `TAB.IDEIAS.TOTAL`) | sim | Número, Status, Enviado por, Criada, Sub categoria |
| `CADASTRO` | sim | NOME, STATUS (só ATIVO entra), ÁREA |
| `BASE DMOS` | sim | Base DMOS, NOME |
| `Ideias Canceladas` | não | Número, Motivo do Cancelamento |

Os nomes de abas e colunas não diferenciam maiúsculas, acentos ou espaços extras.

## Verificações automáticas
- **Bloqueiam a carga** (a base atual é mantida e a mensagem diz o que corrigir): aba ou coluna obrigatória ausente, planilha vazia, nenhuma ideia / colaborador / área.
- **Pedem confirmação:** a nova carga tem menos ideias, colaboradores ou áreas que a anterior.
- **Só avisam (alertas amarelos):** números de ideia repetidos, status vazio ou desconhecido, ideias sem data, ideias que não foram ligadas a um colaborador ativo.

Os reconhecimentos (ideias vencedoras) cadastrados na Administração são preservados a cada nova planilha.

## Atualizar direto do DMOS (sem Excel)

A página Administração tem o botão **Atualizar pelo DMOS**. Ele usa o programa da pasta `automacao`, que roda no seu computador.

**Primeira vez em cada computador (uma só):**
1. Em Administração (depois do PIN), clique em **Baixar programa**. O arquivo `Atualizar-DMOS.zip` vai para a pasta Downloads.
2. Botão direito no arquivo > **Extrair tudo...**
3. Na pasta extraída, dê dois cliques em **INSTALAR.bat**. Se o Windows avisar "O Windows protegeu o computador", clique em *Mais informações* > *Executar assim mesmo*.
4. Aparece o atalho **Atualizar DMOS** na área de trabalho e no menu Iniciar. O ZIP e a pasta extraída podem ser apagados.

Não precisa instalar Python nem ter administrador: o pacote traz um Python portátil próprio (fica em `%LOCALAPPDATA%\AtualizarDMOS`) e usa o Edge que já existe no computador. Quando o programa mudar, o site avisa "Há uma versão nova do programa": basta baixar e rodar o INSTALAR.bat de novo.
Se a TI bloquear programas fora da pasta Arquivos de Programas, o atalho não abre; nesse caso use o upload do Excel.

**Toda atualização:**
1. Dê dois cliques no atalho **Atualizar DMOS**. Abre uma janela preta (deixe aberta) e uma janela do Edge.
2. Login: **na primeira vez**, entre no DMOS pela janela do Edge (Login with SSO, com o seu ID) e, se a Microsoft perguntar "Continuar conectado?", marque **Sim**. O programa guarda só o ID (em `%USERPROFILE%\.programa-ideias-dmos\config.json`) e a sessão fica no perfil próprio do Edge dele. **Nas próximas vezes ele entra sozinho**; se a sessão expirar, refaz o SSO com o ID lembrado e só pede algo se a Microsoft exigir senha/código (a janela vem para a frente e a atualização continua depois). Senha nunca é guardada. Quem não usa SSO pode informar ID e senha na Administração (vai só para o programa, na memória).
   Depois, no site, entre em Administração com o PIN.
3. Clique em **Atualizar pelo DMOS**. Se o DMOS pedir uma etapa extra (código/aprovação), conclua na janela e clique de novo.
4. Confira o resumo e clique em **Publicar**. O upload do Excel continua funcionando como alternativa.

**De onde vem cada informação:**
- Ideias (número, título, descrição, status, datas, área de trabalho, subcategoria etc.): lidas do DMOS, só da planta Piumhi, categorias "Pequena/Grande mudança local", criadas a partir de 02/08/2024.
- Motivo do cancelamento: campo "Notas fechadas" do DMOS. Se estiver vazio, vale o motivo que já estava no portal.
- Grupo (OPERAÇÃO / ADM...): vem da BASE DMOS pelo nome de quem enviou.
- CADASTRO: colaboradores ativos do portal SHECard (dados.json do repositório treinamentos-colaboradores, lido pela api.github.com porque a rede da JDE bloqueia raw.githubusercontent.com). Cargo, área e coordenador vêm de lá; nome completo e turno continuam os do CADASTRO atual. Quem não está mais no SHECard sai da lista; quem é novo entra com o nome curto do SHECard e sem turno (o site avisa). Estagiários e aprendizes ficam, como já era.
- BASE DMOS e reconhecimentos: continuam os que já estão publicados. Para mudar a BASE DMOS ainda é preciso subir o Excel.

O status agora é sempre o do DMOS. Ideias que estavam na aba "Ideias Canceladas" mas já não estão canceladas no DMOS aparecem com o status real.

**Para quem mantém o site:** o pacote é montado e testado no Windows pelo GitHub Actions (`.github/workflows/pacote-automacao.yml`) a cada mudança em `automacao/` e fica em Releases > `automacao` > `Atualizar-DMOS.zip` (o link do botão). Ao mudar o programa, suba `VERSAO` em `automacao/dmos_atualizar.py` e `dmosProgramVersion` em `admin.js` juntos. Para desenvolver sem o pacote: Python 3.10+, `pip install -r automacao/requirements.txt` e `automacao/iniciar.bat`.
