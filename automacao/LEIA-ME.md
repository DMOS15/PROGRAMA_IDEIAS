# Atualizar DMOS

Programa local que lê as ideias do DMOS (4industry) e entrega os dados para a página Administração do site.
Quem atualiza não precisa desta pasta: baixa o pacote pronto no botão **Baixar programa** da Administração. Passo a passo em `../COMO-ATUALIZAR.md`.
`pacote/` tem o INSTALAR.bat e o atalho que vão dentro do ZIP (montado pelo GitHub Actions).

Segurança: não há senha neste código nem no repositório. O login é feito por você na janela do navegador;
o perfil dessa janela fica em `~/.programa-ideias-dmos` (fora do git). O programa só escuta em `127.0.0.1`
e só aceita pedidos vindos do site do portal.

Variáveis opcionais: `DMOS_URL`, `DMOS_PLANTA`, `DMOS_DATA_INICIO`, `DMOS_PORTA`, `DMOS_NAVEGADOR`, `DMOS_ORIGENS`.
Teste sem navegador: `python dmos_atualizar.py --teste`.
