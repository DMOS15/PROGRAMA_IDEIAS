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
