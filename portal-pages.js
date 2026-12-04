function ideaDetail(idea, personName) { return `<a class="back-link" href="colaboradores.html?person=${encodeURIComponent(personName)}">← Voltar para as ideias de ${pageEsc(niceName(personName).split(' ')[0])}</a><article class="idea-detail"><div class="idea-detail-heading"><div><span class="idea-number">${pageEsc(idea.numero)}</span><h2>${pageEsc(idea.descricaoCurta || 'Ideia sem título')}</h2></div><span class="status-pill ${pageStatusClass(idea.status)}">${pageEsc(idea.status)}</span></div><section class="idea-detail-description"><span class="field-label">Descrição</span><p>${pageEsc(idea.descricao || idea.descricaoDuvida || 'Não informado')}</p></section><div class="idea-detail-fields"><div class="idea-subcategory-field"><span class="field-label">Subcategoria</span><strong>${pageEsc(subLabel(idea.subcategoria) || 'Não informado')}</strong></div><div><span class="field-label">Categoria</span><strong>${pageEsc(idea.categoria || 'Não informado')}</strong></div><div><span class="field-label">Área de trabalho</span><strong>${pageEsc(idea.areaTrabalho || idea.grupo || 'Não informado')}</strong></div><div><span class="field-label">Criada</span><strong>${pageDate(idea.criada)}</strong></div><div><span class="field-label">Atualizada</span><strong>${pageDate(idea.atualizado)}</strong></div><div class="field-label">Atribuído a</span><strong>${pageEsc(idea.atribuidoA || 'Não informado')}</strong></div><div class="field-label">Grupo de atribuição</span><strong>${pageEsc(idea.grupoAtribuicao || 'Não informado')}</strong></div><div class="field-label">Status final</span><strong>${pageEsc(idea.status)}</strong></div></div>${idea.status === 'Cancelado' ? `<div class="cancel-note"><strong>Motivo do cancelamento:</strong> ${pageEsc(idea.motivoCancelamento || idea.descricaoCancelamento || idea.descricaoCurta || idea.motivo || 'Não informado')}<br><span>Atualizado em ${pageDate(idea.atualizado)}</span></div>` : ''}</article>`; }
async function renderPerson2(personName, ideaNumber) {
  await getPageData();
  const person = pageState.people.find((item) => pageNormalize(item.nome) === pageNormalize(personName));
  if (!person) return renderPeople();
  const selectedIdea = ideaNumber ? person.ideas.find((idea) => String(idea.numero) === String(ideaNumber)) : person.ideas.length === 1 ? person.ideas[0] : null;
  if (selectedIdea) {
    pageLayout(ideaDetail(selectedIdea, person.nome), 'people');
    return;
  }
  const emptyMessage = person.ideas.length ? '' : emptyPersonIdeas(person);
  pageLayout(`<a class="back-link" href="colaboradores.html">← Todos os colaboradores</a><div class="person-header"><span class="avatar">${pageInitials(person.nome)}</span><div><h1>${pageEsc(niceName(person.nome))}</h1><p>${pageEsc(niceName(person.funcao))} · ${pageEsc(person.area)} · Líder: ${pageEsc(niceName(person.coordenador))}</p></div></div><div class="ideas-heading"><h2>Ideias abertas por ${pageEsc(niceName(person.nome).split(' ')[0])}</h2></div>${person.ideas.length ? `<div class="ideas-summary-list">${person.ideas.map((idea) => ideaSummaryCard(idea, person.nome)).join('')}</div>` : emptyMessage}`, 'people');
}

const NAME_SMALL = new Set(['de','da','do','das','dos','e']);
function niceName(value) { return String(value || '').toLocaleLowerCase('pt-BR').split(/\s+/).filter(Boolean).map((word, index) => /^(i{1,3}|iv|v|vi{0,3}|ix|x)$/.test(word) ? word.toUpperCase() : (index > 0 && NAME_SMALL.has(word)) ? word : word.charAt(0).toLocaleUpperCase('pt-BR') + word.slice(1)).join(' '); }
function subLabel(value) { return SUBCATEGORY_LABELS[value] || value; }
const PORTAL_FALLBACK = { cadastro: [], baseDmos: [], ideias: [], canceladas: [], reconhecidas: { trimestre: [], semestre: [] } };
const pageState = { people: [], ideas: [], metadata: {}, portalData: PORTAL_FALLBACK };
const page$ = (selector) => document.querySelector(selector);
const page$all = (selector) => Array.from(document.querySelectorAll(selector));
window.onerror = (message, source, line, column, error) => {
  console.error('[Portal] Erro JavaScript não tratado:', { message, source, line, column, error });
  const coordinatorContent = page$('#coordinator-content');
  if (coordinatorContent && !coordinatorContent.innerHTML.trim()) {
    coordinatorContent.classList.remove('hidden');
    coordinatorContent.innerHTML = '<div class="empty-search"><p>O painel não pôde ser carregado. Os detalhes do erro estão no console.</p><button type="button" class="primary-button" onclick="location.reload()">Tentar novamente</button></div>';
  }
  return false;
};
window.addEventListener('unhandledrejection', (event) => console.error('[Portal] Promise rejeitada sem tratamento:', event.reason));
const pageNormalize = (value) => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const pageEsc = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#039;' }[char]));
const pageInitials = (name) => String(name || '?').split(' ').filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase();
const pageDateValue = (value) => { if (value === null || value === undefined || value === '') return null; if (typeof value === 'number') { const excelDate = new Date(Date.UTC(1899, 11, 30) + value * 86400000); return Number.isNaN(excelDate.getTime()) ? null : excelDate; } const text = String(value).trim(); const brazilian = text.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?$/); const normalized = brazilian ? `${brazilian[3]}-${brazilian[2].padStart(2, '0')}-${brazilian[1].padStart(2, '0')}T${brazilian[4] ? `${brazilian[4].padStart(2, '0')}:${brazilian[5]}:${brazilian[6] || '00'}` : '12:00:00'}` : /^\d{4}-\d{2}-\d{2}$/.test(text) ? `${text}T12:00:00` : text; const date = new Date(normalized); return Number.isNaN(date.getTime()) ? null : date; };
const pageDate = (value) => { const date = pageDateValue(value); return date ? new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' }).format(date).replace('.', '') : 'Não informado'; };
const pageStatusClass = (status) => `status-${pageNormalize(status).replaceAll(' ', '-')}`;
const normalizedPersonName = (value) => pageNormalize(value).replace(/[^a-z0-9]+/g, ' ').trim().replace(/\s+/g, ' ');
function samePerson(left, right) { const normalizedLeft = normalizedPersonName(left); return Boolean(normalizedLeft) && normalizedLeft === normalizedPersonName(right); }
function emptyPersonIdeas(person) { console.warn('[Colaboradores] Nenhuma ideia encontrada para este colaborador.', person.nome); return '<div class="empty-search">Nenhuma ideia encontrada para este colaborador.</div>'; }

function isUsablePortalData(data) {
  const ideas = Array.isArray(data?.ideias) ? data.ideias.filter((idea) => idea && String(idea.numero ?? '').trim()) : [];
  const collaborators = Array.isArray(data?.cadastro) ? data.cadastro.filter((person) => person && pageNormalize(person.status) === 'ativo' && String(person.nome || '').trim()) : [];
  const areas = new Set(collaborators.map((person) => pageNormalize(person.area)).filter(Boolean));
  if (!areas.size) ideas.forEach((idea) => { const area = pageNormalize(idea.areaTrabalho || idea.grupo); if (area) areas.add(area); });
  if (!areas.size) (Array.isArray(data?.baseDmos) ? data.baseDmos : []).forEach((person) => { const area = pageNormalize(person.area); if (area) areas.add(area); });
  return ideas.length > 0 && collaborators.length > 0 && areas.size > 0;
}
async function getPortalData() {
  let jsonData = null;
  try {
    const response = await fetch(`dados/ideias.json?v=${Date.now()}`, { cache: 'no-store', headers: { 'Cache-Control': 'no-cache', Pragma: 'no-cache' } });
    if (!response.ok) throw new Error(`Falha ao carregar dados/ideias.json: ${response.status}`);
    const data = await response.json();
    if (isUsablePortalData(data)) jsonData = data;
    else console.error('dados/ideias.json não passou na validação; verificando LocalStorage.');
  } catch (error) { console.warn('Não foi possível carregar dados/ideias.json; tentando LocalStorage.', error); }
  if (jsonData) {
    console.info('Origem dos dados carregada: dados/ideias.json');
    return jsonData;
  }
  try {
    const stored = localStorage.getItem('programaIdeiasData');
    const data = stored ? JSON.parse(stored) : null;
    if (isUsablePortalData(data)) {
      console.info('Origem dos dados carregada: LocalStorage (fallback)');
      return data;
    }
  } catch (error) { console.warn('Os dados locais estão inválidos ou indisponíveis.', error); }
  console.error('Não foi possível carregar uma base de dados válida.');
  return PORTAL_FALLBACK;
}

async function getPageData() {
  const portalData = await getPortalData();
  const data = portalData && typeof portalData === 'object' ? portalData : PORTAL_FALLBACK;
  pageState.portalData = data;
  window.portalData = data;
  pageState.metadata = data.metadata && typeof data.metadata === 'object' ? data.metadata : {};
  const cadastro = Array.isArray(data.cadastro) ? data.cadastro : [];
  const dmos = Array.isArray(data.baseDmos) ? data.baseDmos.filter((entry) => entry && typeof entry === 'object') : [];
  const cancelled = Array.isArray(data.canceladas) ? data.canceladas : [];
  const rawIdeas = Array.isArray(data.ideias) ? data.ideias : [];
  const cancelledByNumber = new Map(cancelled.map((entry) => [String(entry?.numero ?? '').trim().toLocaleUpperCase('pt-BR'), entry]).filter(([number]) => number));
  pageState.ideas = rawIdeas.filter((idea) => idea && String(idea.numero ?? '').trim()).map((idea) => {
    const item = idea && typeof idea === 'object' ? idea : {};
    const cancel = cancelledByNumber.get(String(item.numero).trim().toLocaleUpperCase('pt-BR'));
    return cancel ? { ...item, status: 'Cancelado', motivoCancelamento: cancel.motivo || cancel.descricao || cancel.descricaoCurta } : item;
  });
  const statusTotal = (status) => pageState.ideas.filter((idea) => pageNormalize(idea.status) === pageNormalize(status)).length;
  console.info('[Ideias] Quantidade principal:', rawIdeas.length, 'Quantidade TAB.cancelada:', cancelled.length, 'Quantidade Final:', pageState.ideas.length);
  console.info('[Ideias] Canceladas:', statusTotal('Cancelado'), 'Em andamento:', statusTotal('Em andamento'), 'Resolvidas:', statusTotal('Resolvido'), 'Fechadas:', statusTotal('Fechado'), 'Rascunho:', statusTotal('Rascunho'));
  const activePeople = cadastro.filter((person) => person && typeof person === 'object' && pageNormalize(person.status) === 'ativo');
  const peopleByOfficialName = new Map();
  activePeople.forEach((person) => {
    const key = normalizedPersonName(person.nome);
    if (!peopleByOfficialName.has(key)) peopleByOfficialName.set(key, []);
    peopleByOfficialName.get(key).push(person);
  });
  const ideasByPerson = new Map(activePeople.map((person) => [person, []]));
  const relationshipResults = pageState.ideas.map((idea) => {
    const sender = idea.enviadoPor || idea.autor;
    const dmosMatches = dmos.filter((entry) => samePerson(sender, entry.baseDmos));
    const officialNames = [...new Set(dmosMatches.map((entry) => normalizedPersonName(entry.nome)).filter(Boolean))];
    const matchedPeople = officialNames.length === 1 ? (peopleByOfficialName.get(officialNames[0]) || []) : [];
    if (matchedPeople.length === 1) ideasByPerson.get(matchedPeople[0]).push(idea);
    return { idea, sender, dmosMatches, matchedPeople };
  });
  pageState.people = activePeople.map((person) => ({ ...person, dmos: dmos.find((entry) => samePerson(entry.nome, person.nome)), ideas: ideasByPerson.get(person) || [] }));
  const unmatchedIdeas = relationshipResults.filter((result) => !result.matchedPeople.length);
  console.info('[Relacionamento] Total ideias:', pageState.ideas.length);
  console.info('[Relacionamento] Total colaboradores:', activePeople.length);
  console.info('[Relacionamento] Total ideias associadas:', relationshipResults.length - unmatchedIdeas.length);
  console.info('[Relacionamento] Total ideias sem associação:', unmatchedIdeas.length);
  console.table(unmatchedIdeas.slice(0, 50).map(({ idea, sender, dmosMatches }) => ({ numero: idea.numero, enviadoPor: sender, baseDMOS: dmosMatches.map((entry) => entry.baseDmos || '').filter(Boolean).join(' | '), nomesOficiais: dmosMatches.map((entry) => entry.nome || '').filter(Boolean).join(' | '), resultado: 'Sem associação no CADASTRO' })));
  return data;
}
window.addEventListener('storage', (event) => {
  if (event.key === 'programaIdeiasData') location.reload();
});
function pageHeader(active) { const link = (key, href, label) => `<a class="jnav-link ${active === key ? 'active' : ''}" href="${href}" ${active === key ? 'aria-current="page"' : ''}>${label}</a>`; return `<a class="jskip" href="#conteudo">Pular para o conteúdo</a><header class="jbar"><a class="jbrand" href="index.html" aria-label="Programa de Ideias JDE Peet's, página inicial"><img class="jbrand-idea" src="logo.svg" alt=""><span><strong>Programa de Ideias</strong><small>JDE Peet's, unidade Piumhi</small></span></a><nav class="jnav" aria-label="Navegação principal">${link('home', 'index.html', 'Início')}${link('people', 'colaboradores.html', 'Colaboradores')}${link('recognition', 'reconhecimento.html', 'Reconhecimento')}${link('coordinators', 'coordenadores.html', 'Líderes')}${link('admin', 'admin.html', 'Administração')}</nav><div class="jside"><div class="jtools"></div><span class="jjde"><img src="kdp-logo-branco.png" alt="Keurig Dr Pepper, Coffee Operating Unit" onerror="this.parentElement.remove()"></span></div></header>`; }
function pageFooter() { const updatedAt = pageState.metadata.updatedAt ? new Date(pageState.metadata.updatedAt) : null; const update = updatedAt && !Number.isNaN(updatedAt.getTime()) ? new Intl.DateTimeFormat('pt-BR', { dateStyle: 'medium', timeStyle: 'short' }).format(updatedAt) : 'não informada'; const version = pageState.metadata.version || 'não informada'; return `<footer class="jfooter"><div class="jfooter-brand"><img src="logo.svg" alt=""><span><strong>Programa de Ideias</strong>JDE Peet's, unidade Piumhi</span></div><p>Base atualizada em ${pageEsc(update)}. ${pageState.ideas.length} ideias e ${pageState.people.length} colaboradores ativos. Versão ${pageEsc(version)}.</p><img class="jfooter-jde" src="kdp-logo-branco.png" alt="Keurig Dr Pepper, Coffee Operating Unit"></footer>`; }
function pageLayout(content, active) {
  document.body.innerHTML = `${pageHeader(active)}<main id="conteudo" class="site-main page-main">${content}</main>${pageFooter()}`;
  if (active !== 'recognition') return;
  const recognitions = [...(pageState.portalData.reconhecidas?.trimestre || []), ...(pageState.portalData.reconhecidas?.semestre || [])];
  document.querySelectorAll('.recognition-feature').forEach((card) => {
    const title = card.querySelector('h2')?.textContent;
    const recognition = recognitions.find((item) => (item.titulo || item.descricaoCurta || 'Ideia reconhecida') === title);
    if (recognition?.subcategoria) {
      const detail = document.createElement('p');
      detail.className = 'recognition-subcategory';
      detail.textContent = `Subcategoria: ${recognition.subcategoria}`;
      card.querySelector('div:last-child')?.append(detail);
    }
  });
  const ranking = [...document.querySelectorAll('.recognition-card')].find((card) => card.querySelector('h3')?.textContent === 'Onde as ideias nascem');
  if (ranking) {
    const subcategories = Object.entries(countBy(pageState.ideas, 'subcategoria')).sort((left, right) => right[1] - left[1]).slice(0, 5);
    ranking.innerHTML = `<span class="section-kicker">TOP SUBCATEGORIAS</span><h3>Classificações mais frequentes</h3>${subcategories.map(([name, count], index) => `<div class="leader"><span class="leader-rank">${index + 1}.</span><span class="leader-name">${pageEsc(SUBCATEGORY_LABELS[name] || name)}</span><span class="leader-value">${count}</span></div>`).join('') || '<div class="empty-search">Sem subcategorias registradas.</div>'}`;
  }
}
function relativeUpdated(value) { const date = pageDateValue(value); if (!date) return 'Atualização não informada'; const days = Math.max(0, Math.floor((Date.now() - date) / 86400000)); return days === 0 ? 'Atualizado hoje' : days === 1 ? 'Atualizado há 1 dia' : `Atualizado há ${days} dias`; }
function ideaSummaryCard(idea, personName) { return `<a class="idea-summary-card" href="colaboradores.html?person=${encodeURIComponent(personName)}&idea=${encodeURIComponent(idea.numero)}"><span class="idea-number">${pageEsc(idea.numero)}</span><h3>${pageEsc(idea.descricaoCurta || 'Ideia sem título')}</h3><div class="idea-summary-meta"><span class="status-pill ${pageStatusClass(idea.status)}">${pageEsc(idea.status)}</span><span>${pageDate(idea.criada)}</span><span>${relativeUpdated(idea.atualizado)}</span></div><span class="idea-summary-open">Ver detalhes&nbsp; →</span></a>`; }
function ideaDetail(idea, personName) { return `<a class="back-link" href="colaboradores.html?person=${encodeURIComponent(personName)}">← Voltar para as ideias de ${pageEsc(niceName(personName).split(' ')[0])}</a><article class="idea-detail"><div class="idea-detail-heading"><div><span class="idea-number">${pageEsc(idea.numero)}</span><h2>${pageEsc(idea.descricaoCurta || 'Ideia sem título')}</h2></div><span class="status-pill ${pageStatusClass(idea.status)}">${pageEsc(idea.status)}</span></div><section class="idea-detail-description"><span class="field-label">Descrição</span><p>${pageEsc(idea.descricao || idea.descricaoDuvida || 'Não informado')}</p></section><div class="idea-detail-fields"><div class="idea-subcategory-field"><span class="field-label">Subcategoria</span><strong>${pageEsc(subLabel(idea.subcategoria) || 'Não informado')}</strong></div><div><span class="field-label">Categoria</span><strong>${pageEsc(idea.categoria || 'Não informado')}</strong></div><div><span class="field-label">Área de trabalho</span><strong>${pageEsc(idea.areaTrabalho || idea.grupo || 'Não informado')}</strong></div><div><span class="field-label">Criada</span><strong>${pageDate(idea.criada)}</strong></div><div><span class="field-label">Atualizada</span><strong>${pageDate(idea.atualizado)}</strong></div><div><span class="field-label">Atribuído a</span><strong>${pageEsc(idea.atribuidoA || 'Não informado')}</strong></div><div><span class="field-label">Grupo de atribuição</span><strong>${pageEsc(idea.grupoAtribuicao || 'Não informado')}</strong></div><div><span class="field-label">Status final</span><strong>${pageEsc(idea.status)}</strong></div></div>${idea.status === 'Cancelado' ? `<div class="cancel-note"><strong>Motivo do cancelamento:</strong> ${pageEsc(idea.motivoCancelamento || idea.descricaoCancelamento || idea.descricaoCurta || 'Não informado')}<br><span>Atualizado em ${pageDate(idea.atualizado)}</span></div>` : ''}</article>`; }
function countBy(items, key) { return items.reduce((acc, item) => { const value = item[key] || 'Não informado'; acc[value] = (acc[value] || 0) + 1; return acc; }, {}); }

const SUBCATEGORY_LABELS = { 'Organisation of work': 'Organização do trabalho', 'Safety - Health': 'Segurança e saúde', 'Cost (GE, rework)': 'Custo e retrabalho', 'Product': 'Produto', 'Yeld': 'Rendimento' };
const IDEA_STAGES = [
  { status: 'Rascunho', title: 'Rascunho', text: 'A ideia foi anotada, mas ainda está sendo preparada.' },
  { status: 'Em andamento', title: 'Em andamento', text: 'A ideia está sendo avaliada ou colocada em prática.' },
  { status: 'Resolvido', title: 'Resolvida', text: 'A melhoria proposta foi atendida.' },
  { status: 'Fechado', title: 'Fechada', text: 'O ciclo terminou e o registro foi encerrado.' }
];
function personResultLink(person) { return `<a href="colaboradores.html?person=${encodeURIComponent(person.nome)}"><span>${pageEsc(niceName(person.nome))}<small>${pageEsc(person.area)}</small></span><b>${person.ideas.length} ${person.ideas.length === 1 ? 'ideia' : 'ideias'}</b></a>`; }
function animateNumbers() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  page$all('[data-count]').forEach((element) => {
    const target = Number(element.dataset.count);
    const start = performance.now();
    const step = (now) => {
      const progress = Math.min(Math.max((now - start) / 900, 0), 1);
      element.textContent = Math.round(target * (1 - Math.pow(1 - progress, 3)));
      if (progress < 1) requestAnimationFrame(step);
    };
    element.textContent = '0';
    requestAnimationFrame(step);
    setTimeout(() => { element.textContent = target; }, 1100);
  });
}
async function renderHomePage() {
  await getPageData();
  const total = pageState.ideas.length;
  const byStatus = (status) => pageState.ideas.filter((idea) => pageNormalize(idea.status) === pageNormalize(status)).length;
  const done = byStatus('Resolvido') + byStatus('Fechado');
  const participants = pageState.people.filter((person) => person.ideas.length).length;
  const themes = Object.entries(countBy(pageState.ideas.filter((idea) => String(idea.subcategoria || '').trim()), 'subcategoria')).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const max = themes.length ? themes[0][1] : 1;
  pageLayout(`<section class="jhero"><div class="jhero-copy"><h1>Quem faz o trabalho sabe como melhorá-lo.</h1><p>O Programa de Ideias reúne as sugestões de melhoria de quem vive a fábrica da JDE Peet's em Piumhi: segurança, qualidade, processos, custos e o dia a dia de cada área. Aqui você vê o que foi proposto e em que ponto cada ideia está.</p><div class="jfind"><label for="home-search">Procure seu nome para ver suas ideias</label><input id="home-search" type="search" placeholder="Digite pelo menos 2 letras" autocomplete="off"><div id="home-results" class="jfind-results" aria-live="polite"></div></div></div><img class="jhero-logo" src="logo.svg" alt="Logo do Programa de Ideias: uma lâmpada com um gráfico em alta"></section>
  <section class="jnumbers" aria-label="Números do programa"><div><strong data-count="${total}">${total}</strong><span>ideias registradas</span></div><div><strong data-count="${done}">${done}</strong><span>resolvidas ou fechadas</span></div><div><strong data-count="${byStatus('Em andamento')}">${byStatus('Em andamento')}</strong><span>em andamento agora</span></div><div><strong data-count="${participants}">${participants}</strong><span>colaboradores ativos com ideias</span></div></section>
  <section class="jblock"><h2>O caminho de uma ideia</h2><p class="jlead">Toque em uma etapa para entender o que ela significa e quantas ideias estão nela.</p><div class="jpath" role="group" aria-label="Etapas de uma ideia">${IDEA_STAGES.map((stage, index) => `<button type="button" data-stage="${index}" aria-pressed="${index === 1}"><i>${index + 1}</i><span>${stage.title}</span><strong>${byStatus(stage.status)}</strong></button>`).join('')}</div><p id="stage-text" class="jstage-text" aria-live="polite">${IDEA_STAGES[1].text}</p><p class="jnote">Nem toda ideia segue até o fim: ${byStatus('Cancelado')} foram canceladas. O motivo, quando registrado, aparece nos detalhes da ideia.</p></section>
  <section class="jblock jsplit"><div><h2>Sobre o que são as ideias</h2><p class="jlead">Os cinco temas mais frequentes.</p>${themes.map(([name, count]) => `<div class="jtheme"><span>${pageEsc(SUBCATEGORY_LABELS[name] || name)}</span><b>${count}</b><div><i style="width:${count / max * 100}%"></i></div></div>`).join('') || '<p>Sem temas registrados.</p>'}</div><div><h2>O que você quer fazer?</h2><div class="jdoors"><a href="colaboradores.html"><strong>Acompanhar ideias</strong><span>Busque por nome ou por área e abra os detalhes.</span></a><a href="reconhecimento.html"><strong>Ver os destaques</strong><span>Ideias premiadas e quem mais contribui.</span></a><a href="coordenadores.html"><strong>Acompanhar meu time</strong><span>Painel de indicadores para líderes, com PIN.</span></a></div></div></section>`, 'home');
  const input = page$('#home-search');
  input.addEventListener('input', () => {
    const term = normalizedPersonName(input.value);
    const results = page$('#home-results');
    if (term.length < 2) { results.innerHTML = ''; return; }
    const found = pageState.people.filter((person) => normalizedPersonName(person.nome).includes(term));
    results.innerHTML = found.length ? found.slice(0, 6).map(personResultLink).join('') + (found.length > 6 ? `<p>Mais ${found.length - 6} nomes. Continue digitando.</p>` : '') : '<p>Nenhum nome encontrado. Confira a grafia ou tente só o primeiro nome.</p>';
  });
  page$all('[data-stage]').forEach((button) => button.addEventListener('click', () => {
    page$all('[data-stage]').forEach((other) => other.setAttribute('aria-pressed', String(other === button)));
    page$('#stage-text').textContent = IDEA_STAGES[Number(button.dataset.stage)].text;
  }));
  animateNumbers();
}

async function renderPeople() {
  await getPageData();
  const areas = [...new Set(pageState.people.map((person) => String(person.area || '').trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  pageLayout(`<div class="jpage-head"><h1>Colaboradores e suas ideias</h1><p>Digite um nome ou escolha uma área. Abra um colaborador para ver cada ideia e a situação dela.</p></div><div class="jfilters"><label>Nome<input id="people-search" type="search" placeholder="Ex.: Maria" autocomplete="off"></label><label>Área<select id="people-area"><option value="">Escolha uma área</option>${areas.map((area) => `<option>${pageEsc(area)}</option>`).join('')}</select></label></div><p class="toolbar-count" id="people-count" role="status"></p><div id="people-grid" class="people-grid"></div>`, 'people');
  const draw = () => {
    const term = normalizedPersonName(page$('#people-search').value);
    const area = page$('#people-area').value;
    const active = Boolean(term || area);
    const people = active ? pageState.people.filter((person) => (!term || normalizedPersonName(person.nome).includes(term)) && (!area || String(person.area || '').trim() === area)).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')) : [];
    page$('#people-count').textContent = active ? `${people.length} ${people.length === 1 ? 'colaborador encontrado' : 'colaboradores encontrados'}` : '';
    page$('#people-grid').innerHTML = !active ? '<div class="empty-search">Digite um nome ou escolha uma área para começar.</div>' : people.length ? people.map((person) => `<a class="person-card" href="colaboradores.html?person=${encodeURIComponent(person.nome)}"><div class="person-card-top"><span class="avatar">${pageInitials(person.nome)}</span></div><h2>${pageEsc(niceName(person.nome))}</h2><p>${pageEsc(niceName(person.funcao))}<br>${pageEsc(person.area)}. Líder: ${pageEsc(niceName(person.coordenador))}</p><div class="person-card-footer"><strong>${person.ideas.length}</strong><span>${person.ideas.length === 1 ? 'ideia registrada' : 'ideias registradas'}</span></div></a>`).join('') : '<div class="empty-search">Nenhum colaborador encontrado. Confira o nome ou limpe a área.</div>';
  };
  page$('#people-search').addEventListener('input', draw);
  page$('#people-area').addEventListener('change', draw);
  draw();
}
async function renderPerson(personName) { await getPageData(); const person = pageState.people.find((item) => pageNormalize(item.nome) === pageNormalize(personName)); if (!person) return renderPeople(); pageLayout(`<a class="back-link" href="colaboradores.html">← Todos os colaboradores</a><div class="person-header"><span class="avatar">${pageInitials(person.nome)}</span><div><h1>${pageEsc(niceName(person.nome))}</h1><p>${pageEsc(niceName(person.funcao))} · ${pageEsc(person.area)} · Líder: ${pageEsc(niceName(person.coordenador))}</p></div></div><div class="ideas-heading"><h2>Ideias abertas por ${pageEsc(niceName(person.nome).split(' ')[0])}</h2></div>${person.ideas.length ? person.ideas.map(ideaCardPage).join('') : '<div class="empty-search">Nenhuma ideia encontrada.</div>'}`, 'people'); }

async function renderRecognitionPage() { await getPageData(); const cards = (items, empty) => items.length ? items.map((item) => `<article class="recognition-feature"><div class="recognition-photo">${item.foto ? `<img src="${pageEsc(item.foto)}" alt="${pageEsc(item.titulo || 'Ideia reconhecida')}">` : '<span>✦</span>'}</div><div><span class="section-kicker">IDEIA RECONHECIDA</span><h2>${pageEsc(item.titulo || item.descricaoCurta || 'Ideia reconhecida')}</h2><p>${pageEsc(item.autor || item.colaborador || 'Colaborador')} · ${pageEsc(item.area || 'Área não informada')}</p></div></article>`).join('') : `<div class="empty-search">${empty}</div>`; const topPeople = [...pageState.people].sort((a, b) => b.ideas.length - a.ideas.length).slice(0, 5); const areas = countBy(pageState.ideas, 'grupo'); pageLayout(`<div class="page-heading page-heading-compact"><div><span class="section-kicker">RECONHECIMENTO</span><h1>Quem faz acontecer</h1><p>Ideias que ganharam destaque e pessoas que movimentam a fábrica.</p></div><span class="heading-mark">✦</span></div><section class="recognition-section"><div class="recognition-section-heading"><h2>Ideias vencedoras do trimestre</h2><span class="section-kicker">DESTAQUES RECENTES</span></div><div class="recognition-feature-grid">${cards(pageState.portalData.reconhecidas?.trimestre || [], 'Nenhuma ideia cadastrada neste trimestre.')}</div></section><section class="recognition-section"><div class="recognition-section-heading"><h2>Ideias vencedoras do semestre</h2><span class="section-kicker">VISÃO SEMESTRAL</span></div><div class="recognition-feature-grid">${cards(pageState.portalData.reconhecidas?.semestre || [], 'Nenhuma ideia cadastrada neste semestre.')}</div></section><div class="recognition-ranking-grid"><article class="recognition-card featured"><span class="section-kicker">TOP COLABORADORES</span><h3>Quem mais contribui</h3>${topPeople.map((person, index) => `<div class="leader"><span class="avatar">${pageInitials(person.nome)}</span><span class="leader-name">${index + 1}. ${pageEsc(niceName(person.nome))}</span><span class="leader-value">${person.ideas.length}</span></div>`).join('')}</article><article class="recognition-card"><span class="section-kicker">TOP ÁREAS</span><h3>Onde as ideias nascem</h3>${Object.entries(areas).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([area, amount]) => `<div class="leader"><span class="leader-name">${pageEsc(area)}</span><span class="leader-value">${amount}</span></div>`).join('')}</article></div>`, 'recognition'); }

function coordinatorBars(title, entries) {
  try {
    const safeEntries = Object.entries(entries || {}).filter(([label, value]) => label && Number.isFinite(Number(value)) && Number(value) >= 0).sort((left, right) => Number(right[1]) - Number(left[1]));
    const max = Math.max(...safeEntries.map(([, value]) => Number(value)), 1);
    const rows = safeEntries.length ? safeEntries.map(([label, value]) => `<div class="bar-line"><span>${pageEsc(label)}</span><div class="bar-track"><div class="bar-fill" style="width:${Number(value) / max * 100}%"></div></div><strong>${Number(value)}</strong></div>`).join('') : '<div class="empty-search">Sem dados para exibir.</div>';
    return `<div class="chart-card fixed-scroll"><h3>${pageEsc(title)}</h3><div class="chart-rows">${rows}</div></div>`;
  } catch (error) {
    console.error(`[Coordenadores] Falha ao renderizar gráfico "${title}".`, error);
    return `<div class="chart-card"><h3>${pageEsc(title)}</h3><div class="empty-search">Este gráfico não pôde ser carregado.</div></div>`;
  }
}
function coordinatorCountBy(items, selector) {
  return (Array.isArray(items) ? items : []).reduce((counts, item) => {
    try {
      const label = String(selector(item) ?? '').trim() || 'Não informado';
      counts[label] = (counts[label] || 0) + 1;
    } catch (error) { console.error('[Coordenadores] Não foi possível contar um registro.', error); }
    return counts;
  }, {});
}
const coordinatorMonthOptions = Array.from({ length: 12 }, (_, index) => ({ value: String(index + 1), label: new Intl.DateTimeFormat('pt-BR', { month: 'long' }).format(new Date(2026, index, 1)) }));
function coordinatorMultiSelectSlicer(container, label, options, onChange) {
  const values = options.map((option) => typeof option === 'string' ? { value: option, label: option } : option);
  const selected = new Set();
  container.className = 'filter-slicer';
  container.innerHTML = `<details><summary>${pageEsc(label)} <span class="slicer-selection">Todos</span></summary><div class="slicer-menu"><input class="slicer-search" type="search" placeholder="Pesquisar ${pageEsc(label.toLowerCase())}" aria-label="Pesquisar ${pageEsc(label.toLowerCase())}"><div class="slicer-actions"><button type="button" data-slicer-action="all">Selecionar tudo</button><button type="button" data-slicer-action="clear">Limpar seleção</button></div><div class="slicer-options"></div></div></details>`;
  const details = container.querySelector('details');
  const summary = container.querySelector('.slicer-selection');
  const optionsContainer = container.querySelector('.slicer-options');
  const search = container.querySelector('.slicer-search');
  const updateSummary = () => { summary.textContent = selected.size === 0 || selected.size === values.length ? 'Todos' : `${selected.size} selecionado(s)`; };
  const renderOptions = () => {
    const term = pageNormalize(search.value);
    optionsContainer.innerHTML = values.filter((option) => pageNormalize(option.label).includes(term)).map((option) => `<label class="slicer-option"><input type="checkbox" value="${pageEsc(option.value)}" ${selected.has(option.value) ? 'checked' : ''}><span>${pageEsc(option.label)}</span></label>`).join('') || '<span class="slicer-empty">Nenhum resultado</span>';
  };
  optionsContainer.addEventListener('change', (event) => {
    const input = event.target;
    if (!(input instanceof HTMLInputElement)) return;
    if (input.checked) selected.add(input.value);
    else selected.delete(input.value);
    updateSummary();
    renderOptions();
    onChange();
  });
  container.querySelector('[data-slicer-action="all"]').addEventListener('click', () => {
    values.forEach((option) => selected.add(option.value));
    updateSummary();
    renderOptions();
    onChange();
  });
  container.querySelector('[data-slicer-action="clear"]').addEventListener('click', () => {
    selected.clear();
    updateSummary();
    renderOptions();
    onChange();
  });
  search.addEventListener('input', renderOptions);
  renderOptions();
  updateSummary();
  return { selected: () => selected.size === 0 || selected.size === values.length ? null : new Set(selected) };
}
function buildCoordinatorDashboard(ideas, people) {
  try {
    const areas = coordinatorCountBy(ideas, (idea) => idea.areaTrabalho || idea.grupo);
    const subcategories = coordinatorCountBy(ideas, (idea) => idea.subcategoria);
    const statuses = coordinatorCountBy(ideas, (idea) => idea.status);
    const coordinatorByIdea = new Map(people.flatMap((person) => person.ideas.map((idea) => [idea.numero, person.coordenador || 'Não informado'])));
    const coordinators = coordinatorCountBy(ideas, (idea) => coordinatorByIdea.get(idea.numero) || 'Sem associação');
    const months = coordinatorCountBy(ideas, (idea) => {
      const date = pageDateValue(idea.criada);
      return date ? new Intl.DateTimeFormat('pt-BR', { month: 'short' }).format(date).replace('.', '') : 'Data não informada';
    });
    const personByIdeaNumber = new Map(people.flatMap((person) => person.ideas.map((idea) => [String(idea.numero), person])));
    const peopleCounts = coordinatorCountBy(ideas, (idea) => personByIdeaNumber.get(String(idea.numero))?.nome || 'Sem associação');
    const topPeople = Object.fromEntries(Object.entries(peopleCounts).sort((left, right) => right[1] - left[1]));
    const topAreas = Object.fromEntries(Object.entries(areas).sort((left, right) => right[1] - left[1]).slice(0, 10));
    const topSubcategories = Object.fromEntries(Object.entries(subcategories).sort((left, right) => right[1] - left[1]));
    return { areas, subcategories, statuses, coordinators, months, topPeople, topAreas, topSubcategories };
  } catch (error) {
    console.error('[Coordenadores] Falha ao consolidar dados do dashboard.', error);
    return { areas: {}, subcategories: {}, statuses: {}, coordinators: {}, months: {}, topPeople: {}, topAreas: {}, topSubcategories: {} };
  }
}
function renderCoordinatorCharts(dashboardData) {
  try {
    const charts = [
      ['Ideias por Área', dashboardData.areas],
      ['Ideias por Líder', dashboardData.coordinators],
      ['Ideias por Mês', dashboardData.months],
      ['Ideias por Subcategoria', dashboardData.subcategories],
      ['Ideias por Status', dashboardData.statuses],
      ['Top Colaboradores', dashboardData.topPeople],
      ['Top Áreas', dashboardData.topAreas],
      ['Top Subcategorias', dashboardData.topSubcategories]
    ];
    return charts.map(([title, entries]) => {
      try { return coordinatorBars(title, entries); }
      catch (error) {
        console.error(`[Coordenadores] Falha isolada no gráfico "${title}".`, error);
        return `<div class="chart-card"><h3>${pageEsc(title)}</h3><div class="empty-search">Este gráfico não pôde ser carregado.</div></div>`;
      }
    }).join('');
  } catch (error) {
    console.error('[Coordenadores] Falha ao preparar gráficos.', error);
    return '<div class="chart-card"><h3>Indicadores</h3><div class="empty-search">Os gráficos não puderam ser preparados.</div></div>';
  }
}
function buildCoordinatorIdeaRows(ideas, peopleByIdea) {
  const getIdeaPerson = (idea) => peopleByIdea.get(String(idea.numero)) || null;
  const sortMode = page$('#coord-team-sort')?.value || 'recentes';
  const statusOrder = { 'Rascunho': 1, 'Em andamento': 2, 'Resolvido': 3, 'Fechado': 4, 'Cancelado': 5 };
  const rows = [...ideas]
    .map((idea) => ({ idea, person: getIdeaPerson(idea) }))
    .filter(({ idea, person }) => idea && person)
    .sort((left, right) => {
      const leftDate = pageDateValue(left.idea.atualizado || left.idea.criada) || new Date(0);
      const rightDate = pageDateValue(right.idea.atualizado || right.idea.criada) || new Date(0);
      switch (sortMode) {
        case 'antigas':
          return leftDate - rightDate;
        case 'numero':
          return Number(right.idea.numero || 0) - Number(left.idea.numero || 0);
        case 'status': {
          const leftWeight = statusOrder[left.idea.status] ?? 99;
          const rightWeight = statusOrder[right.idea.status] ?? 99;
          if (leftWeight !== rightWeight) return leftWeight - rightWeight;
          return String(left.idea.status || '').localeCompare(String(right.idea.status || ''), 'pt-BR');
        }
        case 'colaborador':
          return String(left.person?.nome || '').localeCompare(String(right.person?.nome || ''), 'pt-BR');
        case 'recentes':
        default:
          return rightDate - leftDate;
      }
    });
  return rows.map(({ idea, person }) => `
    <tr data-idea-number="${pageEsc(idea.numero)}" tabindex="0" role="button" aria-label="Abrir detalhes da ideia ${pageEsc(idea.numero)}">
      <td><span class="idea-table-number">${pageEsc(idea.numero)}</span></td>
      <td><div class="idea-table-title">${pageEsc(idea.descricaoCurta || 'Ideia sem título')}</div></td>
      <td>${pageEsc(niceName(person?.nome) || 'Não informado')}</td>
      <td>${pageEsc(niceName(person?.coordenador) || 'Não informado')}</td>
      <td>${pageEsc(idea.areaTrabalho || idea.grupo || 'Não informado')}</td>
      <td><span class="status-pill ${pageStatusClass(idea.status)}">${pageEsc(idea.status || 'Não informado')}</span></td>
      <td>${pageEsc(subLabel(idea.subcategoria) || 'Não informado')}</td>
      <td>${pageDate(idea.criada)}</td>
      <td>${pageDate(idea.atualizado)}</td>
    </tr>
  `).join('');
}
function renderCoordinatorIdeaDetail(idea, person) {
  const container = page$('#coord-team-detail');
  if (!container) return;
  const detailHtml = `
    <div class="team-detail-header">
      <div>
        <span class="section-kicker">IDEIA</span>
        <h3>${pageEsc(idea.numero)}</h3>
      </div>
      <button type="button" class="panel-close" aria-label="Fechar painel">×</button>
    </div>
    <div class="team-detail-content">
      <h4>${pageEsc(idea.descricaoCurta || 'Ideia sem título')}</h4>
      <div class="team-detail-grid">
        <div><span>Descrição curta</span><strong>${pageEsc(idea.descricaoCurta || 'Não informado')}</strong></div>
        <div><span>Descrição</span><p>${pageEsc(idea.descricao || idea.descricaoDuvida || 'Não informado')}</p></div>
        <div><span>Colaborador</span><strong>${pageEsc(niceName(person?.nome) || 'Não informado')}</strong></div>
        <div><span>Líder</span><strong>${pageEsc(niceName(person?.coordenador) || 'Não informado')}</strong></div>
        <div><span>Área</span><strong>${pageEsc(idea.areaTrabalho || idea.grupo || 'Não informado')}</strong></div>
        <div><span>Subcategoria</span><strong>${pageEsc(subLabel(idea.subcategoria) || 'Não informado')}</strong></div>
        <div><span>Status</span><strong>${pageEsc(idea.status || 'Não informado')}</strong></div>
        <div><span>Criada</span><strong>${pageDate(idea.criada)}</strong></div>
        <div><span>Atualizada</span><strong>${pageDate(idea.atualizado)}</strong></div>
        <div><span>Atribuído a</span><strong>${pageEsc(idea.atribuidoA || 'Não informado')}</strong></div>
        <div><span>Grupo de atribuição</span><strong>${pageEsc(idea.grupoAtribuicao || 'Não informado')}</strong></div>
      </div>
    </div>
  `;
  container.innerHTML = detailHtml;
  container.classList.remove('hidden');
  const closeButton = container.querySelector('.panel-close');
  if (closeButton) closeButton.addEventListener('click', () => container.classList.add('hidden'));
}
function renderCoordinatorDashboard() {
  try {
    const ideas = Array.isArray(pageState.ideas) ? pageState.ideas.filter((idea) => idea && typeof idea === 'object') : [];
    const people = Array.isArray(pageState.people) ? pageState.people.filter((person) => person && typeof person === 'object') : [];
    const dashboardData = buildCoordinatorDashboard(ideas, people);
    console.log('Ideias:', ideas.length);
    console.log('Áreas:', Object.keys(dashboardData.areas).length);
    console.log('Coordenadores:', Object.keys(dashboardData.coordinators).length);
    console.log('Subcategorias:', Object.keys(dashboardData.subcategories).length);
    console.log('Status:', Object.keys(dashboardData.statuses).length);
    console.log('Dados filtros:', { ideias: ideas.length, areas: Object.keys(dashboardData.areas).length, subcategorias: Object.keys(dashboardData.subcategories).length, status: Object.keys(dashboardData.statuses).length });
    const implemented = (dashboardData.statuses.Fechado || 0) + (dashboardData.statuses.Resolvido || 0);
    const content = page$('#coordinator-content');
    if (!content) throw new Error('Contêiner do dashboard de coordenadores não encontrado.');
    content.classList.remove('hidden');
    content.innerHTML = `<div class="dashboard-header"><div><span class="section-kicker">VISÃO DOS LÍDERES</span><h1>Indicadores operacionais</h1><p>Dados consolidados após autenticação.</p></div></div><div class="coordinator-filters"><label>Área<select id="coord-area"><option value="Todos">Todas</option></select></label><label>Líder<select id="coord-coordinator"><option value="Todos">Todos</option></select></label><label>Status<select id="coord-status"><option value="Todos">Todos</option><option>Rascunho</option><option>Em andamento</option><option>Resolvido</option><option>Fechado</option><option>Cancelado</option></select></label><label>Subcategoria<select id="coord-subcategory"><option value="Todos">Todas</option></select></label><div id="coord-year-slicer"></div><div id="coord-month-slicer"></div></div><div class="dashboard-kpis"><div class="kpi"><span>Total de ideias</span><strong id="coord-total">0</strong></div><div class="kpi"><span>Implementadas</span><strong id="coord-implemented">0</strong></div><div class="kpi"><span>Canceladas</span><strong id="coord-cancelled">0</strong></div><div class="kpi"><span>Colaboradores ativos</span><strong id="coord-people">0</strong></div></div><div id="coord-team-section" class="team-section"><div class="team-header"><div><span class="section-kicker">IDEIAS DO TIME</span><h2>Visão operacional</h2></div><div class="team-header-tools"><select id="coord-team-sort"><option value="recentes">Mais recentes</option><option value="antigas">Mais antigas</option><option value="numero">Número</option><option value="status">Status</option><option value="colaborador">Colaborador</option></select><span id="coord-team-count" class="team-count">0 ideias</span></div></div><div class="status-shortcuts" aria-label="Atalhos de status"><button type="button" class="team-status-btn active" data-team-status="Todos">Todas</button><button type="button" class="team-status-btn" data-team-status="Rascunho">Rascunho</button><button type="button" class="team-status-btn" data-team-status="Em andamento">Em andamento</button><button type="button" class="team-status-btn" data-team-status="Resolvido">Resolvido</button><button type="button" class="team-status-btn" data-team-status="Fechado">Fechado</button><button type="button" class="team-status-btn" data-team-status="Cancelado">Cancelado</button></div><div class="team-table-wrapper"><table class="team-table"><thead><tr><th>Número</th><th>Descrição curta</th><th>Colaborador</th><th>Líder</th><th>Área</th><th>Status</th><th>Subcategoria</th><th>Criada</th><th>Atualizada</th></tr></thead><tbody id="coord-team-body"></tbody></table></div><aside id="coord-team-detail" class="coordinator-idea-panel hidden" aria-live="polite"></aside></div><div id="coord-charts" class="charts-row"></div>`;
    const addOptions = (selector, values) => {
      const select = page$(selector);
      [...new Set(values.map((value) => String(value ?? '').trim()).filter(Boolean))].sort((left, right) => left.localeCompare(right, 'pt-BR')).forEach((value) => {
        const option = document.createElement('option');
        option.value = value;
        option.textContent = value;
        select.append(option);
      });
    };
    addOptions('#coord-area', ideas.map((idea) => idea.areaTrabalho || idea.grupo || 'Não informado'));
    addOptions('#coord-coordinator', people.map((person) => person.coordenador || 'Não informado'));
    addOptions('#coord-subcategory', ideas.map((idea) => idea.subcategoria || 'Não informado'));
    const personByIdeaNumber = new Map(people.flatMap((person) => person.ideas.map((idea) => [String(idea.numero), person])));
    const years = [...new Set(ideas.map((idea) => pageDateValue(idea.criada)?.getFullYear()).filter(Number.isInteger))].sort((left, right) => right - left).map(String);
    let updateDashboard = () => {};
    const yearSlicer = coordinatorMultiSelectSlicer(page$('#coord-year-slicer'), 'Ano', years, () => updateDashboard());
    const monthSlicer = coordinatorMultiSelectSlicer(page$('#coord-month-slicer'), 'Mês', coordinatorMonthOptions, () => updateDashboard());
    const syncStatusButtons = () => {
      const activeStatus = page$('#coord-status')?.value || 'Todos';
      page$all('.team-status-btn').forEach((button) => {
        const isActive = button.dataset.teamStatus === activeStatus;
        button.classList.toggle('active', isActive);
        button.setAttribute('aria-pressed', String(isActive));
      });
    };
    const renderTeamIdeas = (filtered) => {
      const tableBody = page$('#coord-team-body');
      const countLabel = page$('#coord-team-count');
      const teamDetail = page$('#coord-team-detail');
      if (!tableBody || !countLabel) return;
      const rows = buildCoordinatorIdeaRows(filtered, personByIdeaNumber);
      tableBody.innerHTML = rows || '<tr class="empty-team-row"><td colspan="9">Nenhuma ideia encontrada para os filtros selecionados.</td></tr>';
      countLabel.textContent = `${filtered.length} ${filtered.length === 1 ? 'ideia' : 'ideias'}`;
      if (teamDetail) teamDetail.classList.add('hidden');
      tableBody.querySelectorAll('tr[data-idea-number]').forEach((row) => {
        row.addEventListener('click', () => {
          const ideaNumber = String(row.dataset.ideaNumber || '');
          const idea = filtered.find((entry) => String(entry.numero) === ideaNumber);
          if (!idea) return;
          renderCoordinatorIdeaDetail(idea, personByIdeaNumber.get(String(idea.numero)) || null);
        });
        row.addEventListener('keydown', (event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            row.click();
          }
        });
      });
    };
    updateDashboard = () => {
      try {
        const coordinatorFilter = page$('#coord-coordinator').value;
        const selectedYears = yearSlicer.selected();
        const selectedMonths = monthSlicer.selected();
        const filtered = ideas.filter((idea) => {
          const person = personByIdeaNumber.get(String(idea.numero));
          const created = pageDateValue(idea.criada);
          return (page$('#coord-area').value === 'Todos' || (idea.areaTrabalho || idea.grupo || 'Não informado') === page$('#coord-area').value)
            && (coordinatorFilter === 'Todos' || (person?.coordenador || 'Não informado') === coordinatorFilter)
            && (page$('#coord-subcategory').value === 'Todos' || (idea.subcategoria || 'Não informado') === page$('#coord-subcategory').value)
            && (page$('#coord-status').value === 'Todos' || pageNormalize(idea.status) === pageNormalize(page$('#coord-status').value))
            && (!selectedYears || (created && selectedYears.has(String(created.getFullYear()))))
            && (!selectedMonths || (created && selectedMonths.has(String(created.getMonth() + 1))));
        });
        const selectedArea = page$('#coord-area').value;
        const activePeople = people.filter((person) => pageNormalize(person.status) === 'ativo');
        const filteredPeople = activePeople.filter((person) =>
          (selectedArea === 'Todos' || (person.area || 'Não informado') === selectedArea)
          && (coordinatorFilter === 'Todos' || (person.coordenador || 'Não informado') === coordinatorFilter)
        );
        const filteredCounts = coordinatorCountBy(filtered, (idea) => pageNormalize(idea.status));
        page$('#coord-total').textContent = String(filtered.length);
        page$('#coord-implemented').textContent = String((filteredCounts.fechado || 0) + (filteredCounts.resolvido || 0));
        page$('#coord-cancelled').textContent = String(filteredCounts.cancelado || 0);
        page$('#coord-people').textContent = String(filteredPeople.length);
        page$('#coord-charts').innerHTML = renderCoordinatorCharts(buildCoordinatorDashboard(filtered, filteredPeople));
        page$('#coord-charts').querySelectorAll('.chart-rows').forEach((rows) => { rows.scrollTop = 0; });
        renderTeamIdeas(filtered);
        syncStatusButtons();
        console.log('Dados filtros:', filtered);
      } catch (error) {
        console.error('[Coordenadores] Falha ao atualizar filtros/indicadores.', error);
        const charts = page$('#coord-charts');
        if (charts) charts.innerHTML = '<div class="chart-card"><h3>Indicadores</h3><p>Não foi possível atualizar os filtros. Os demais dados continuam disponíveis.</p></div>';
      }
    };
    ['#coord-area', '#coord-coordinator', '#coord-subcategory', '#coord-status'].forEach((selector) => page$(selector).addEventListener('change', updateDashboard));
    page$('#coord-team-sort').addEventListener('change', updateDashboard);
    page$all('.team-status-btn').forEach((button) => {
      button.addEventListener('click', () => {
        const status = button.dataset.teamStatus || 'Todos';
        page$('#coord-status').value = status;
        syncStatusButtons();
        updateDashboard();
      });
    });
    syncStatusButtons();
    updateDashboard();
  } catch (error) {
    console.error('[Coordenadores] Falha ao montar dashboard.', error);
    const content = page$('#coordinator-content');
    if (content) {
      content.classList.remove('hidden');
      content.innerHTML = '<div class="empty-search"><p>O painel não pôde ser carregado. Os detalhes do erro estão no console.</p><button type="button" class="primary-button" onclick="location.reload()">Tentar novamente</button></div>';
    }
  }
}
async function renderCoordinatorsPage() {
  try {
    await getPageData();
    pageLayout('<div id="coordinator-gate" class="access-gate"><div class="gate-icon">▣</div><span class="section-kicker">ÁREA RESTRITA</span><h1>Líderes</h1><p>Indicadores operacionais do Programa de Ideias.</p><form id="coordinator-pin-form"><input id="coordinator-pin" type="password" placeholder="Digite o PIN de acesso"><button class="primary-button" type="submit">Entrar <span>→</span></button><small id="coordinator-pin-error" class="form-error"></small></form></div><div id="coordinator-content" class="hidden"></div>', 'coordinators');
    page$('#coordinator-pin-form').addEventListener('submit', (event) => {
      event.preventDefault();
      try {
        if (page$('#coordinator-pin').value !== 'JDEPIU') {
          page$('#coordinator-pin-error').textContent = 'PIN incorreto. Tente novamente.';
          return;
        }
        page$('#coordinator-gate').classList.add('hidden');
        renderCoordinatorDashboard();
      } catch (error) {
        console.error('[Coordenadores] Falha ao autenticar/renderizar dashboard.', error);
        renderCoordinatorDashboard();
      }
    });
  } catch (error) {
    console.error('[Coordenadores] Falha ao preparar página.', error);
    document.body.innerHTML = '<main class="site-main page-main"><div class="empty-search"><p>Não foi possível preparar o painel de líderes.</p></div></main>';
  }
}

async function initializePortalPage() {
  const pageName = document.body.dataset.page;
  const query = new URLSearchParams(location.search);
  const queryPerson = query.get('person');
  const queryIdea = query.get('idea');
  try {
    if (pageName === 'home') await renderHomePage();
    if (pageName === 'people') await (queryPerson ? renderPerson2(queryPerson, queryIdea) : renderPeople());
    if (pageName === 'recognition') await renderRecognitionPage();
    if (pageName === 'coordinators') await renderCoordinatorsPage();
  } catch (error) {
    console.error('[Portal] Falha ao renderizar a página; exibindo alternativa segura.', error);
    try {
      document.body.innerHTML = '<main class="site-main page-main"><div class="empty-search"><p>Não foi possível carregar esta página.</p><a href="colaboradores.html">Voltar para colaboradores</a></div></main>';
    } catch (renderError) {
      document.body.textContent = 'Não foi possível carregar esta página. Volte para colaboradores.';
    }
  }
}
initializePortalPage();
