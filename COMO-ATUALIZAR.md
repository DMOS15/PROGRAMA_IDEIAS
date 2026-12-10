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

**Primeira vez (uma só):**
1. Instale o Python 3.10 ou mais novo (python.org).
2. Abra o terminal na pasta `automacao` e rode: `pip install -r requirements.txt`.

**Toda atualização:**
1. Dê dois cliques em `automacao/iniciar.bat` (ou rode `python dmos_atualizar.py`). Abre uma janela do Edge/Chrome.
2. No site, entre em Administração com o PIN. Na seção "Atualizar direto do DMOS" há três jeitos de entrar no DMOS:
   - **Só o ID:** se a janela do programa estiver na conta oficial da JDE, informe o ID e o login pelo SSO termina sozinho.
   - **ID e senha:** o programa preenche o formulário de login do DMOS. A senha vai só para o programa neste computador (127.0.0.1), fica na memória e é descartada logo depois. Não é salva em arquivo, repositório ou log.
   - **Pela janela:** deixe o ID em branco e faça o login você mesmo na janela do DMOS (também serve se o DMOS pedir código de verificação).
3. Clique em **Atualizar pelo DMOS**. Se o DMOS pedir uma etapa extra (código/aprovação), conclua na janela e clique de novo.
4. Confira o resumo e clique em **Publicar**. O upload do Excel continua funcionando como alternativa.

**De onde vem cada informação:**
- Ideias (número, título, descrição, status, datas, área de trabalho, subcategoria etc.): lidas do DMOS, só da planta Piumhi, categorias "Pequena/Grande mudança local", criadas a partir de 02/08/2024.
- Motivo do cancelamento: campo "Notas fechadas" do DMOS. Se estiver vazio, vale o motivo que já estava no portal.
- Grupo (OPERAÇÃO / ADM...): vem da BASE DMOS pelo nome de quem enviou.
- CADASTRO: colaboradores ativos do portal SHECard (dados.json do repositório treinamentos-colaboradores). Cargo, área e coordenador vêm de lá; nome completo e turno continuam os do CADASTRO atual. Quem não está mais no SHECard sai da lista; quem é novo entra com o nome curto do SHECard e sem turno (o site avisa). Estagiários e aprendizes ficam, como já era.
- BASE DMOS e reconhecimentos: continuam os que já estão publicados. Para mudar a BASE DMOS ainda é preciso subir o Excel.

O status agora é sempre o do DMOS. Ideias que estavam na aba "Ideias Canceladas" mas já não estão canceladas no DMOS aparecem com o status real.
