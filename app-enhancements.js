(() => {
  const THEME_KEY = 'programaIdeiasTheme';
  const root = document.documentElement;
  const scriptUrl = document.currentScript ? document.currentScript.src : location.href;
  let deferredInstallPrompt = null;

  function readThemePreference() {
    try {
      return localStorage.getItem(THEME_KEY) === 'dark' ? 'dark' : 'light';
    } catch (error) {
      console.warn('[Portal] Não foi possível ler a preferência de tema.', error);
      return 'light';
    }
  }

  function saveThemePreference(theme) {
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch (error) {
      console.warn('[Portal] Não foi possível salvar a preferência de tema.', error);
    }
  }

  function applyTheme(theme) {
    root.dataset.theme = theme;
    const themeColor = document.querySelector('meta[name="theme-color"]');
    if (themeColor) themeColor.content = theme === 'dark' ? '#1E1E1E' : '#2A5962';
    document.querySelectorAll('.theme-toggle').forEach((button) => {
      button.textContent = theme === 'dark' ? '☀️ Claro' : '🌙 Escuro';
      button.setAttribute('aria-label', theme === 'dark' ? 'Ativar modo claro' : 'Ativar modo escuro');
      button.setAttribute('aria-pressed', String(theme === 'dark'));
    });
  }

  function updateConnectionStatus() {
    const isOnline = navigator.onLine;
    root.dataset.online = isOnline ? 'true' : 'false';
    document.querySelectorAll('.connection-status').forEach((status) => {
      status.textContent = isOnline ? 'Online' : 'Offline';
      status.classList.toggle('is-online', isOnline);
      status.classList.toggle('is-offline', !isOnline);
    });
  }

  function createInstallDialog() {
    let dialog = document.querySelector('.install-dialog');
    if (dialog) return dialog;

    dialog = document.createElement('dialog');
    dialog.className = 'install-dialog';
    dialog.setAttribute('aria-labelledby', 'install-dialog-title');

    const title = document.createElement('h2');
    title.id = 'install-dialog-title';
    title.textContent = 'Acesse o portal como aplicativo';

    const message = document.createElement('p');
    const isAppleMobile = /iPad|iPhone|iPod/.test(navigator.userAgent);
    message.textContent = isAppleMobile
      ? 'No Safari, toque em Compartilhar e escolha “Adicionar à Tela de Início”.'
      : 'Use a opção “Instalar aplicativo” ou “Adicionar à tela inicial” no menu do navegador.';

    const close = document.createElement('button');
    close.className = 'primary-button';
    close.type = 'button';
    close.textContent = 'Entendi';
    close.addEventListener('click', () => dialog.close());

    dialog.append(title, message, close);
    document.body.append(dialog);
    return dialog;
  }

  async function installApplication() {
    if (!deferredInstallPrompt) {
      createInstallDialog().showModal();
      return;
    }

    const installPrompt = deferredInstallPrompt;
    deferredInstallPrompt = null;
    try {
      installPrompt.prompt();
      await installPrompt.userChoice;
    } catch (error) {
      console.error('[Portal] Não foi possível abrir a instalação do aplicativo.', error);
      createInstallDialog().showModal();
    }
  }

  function addHeaderTools() {
    const header = document.querySelector('.topbar') || document.querySelector('.admin-nav') || document.querySelector('.offline-card');
    if (!header || header.querySelector('.app-header-tools')) return;

    const tools = document.createElement('div');
    tools.className = 'app-header-tools';

    const connection = document.createElement('span');
    connection.className = 'connection-status';
    connection.setAttribute('role', 'status');
    connection.setAttribute('aria-live', 'polite');

    const themeButton = document.createElement('button');
    themeButton.className = 'theme-toggle';
    themeButton.type = 'button';
    themeButton.addEventListener('click', () => {
      const nextTheme = root.dataset.theme === 'dark' ? 'light' : 'dark';
      saveThemePreference(nextTheme);
      applyTheme(nextTheme);
    });

    const installButton = document.createElement('button');
    installButton.className = 'install-app';
    installButton.type = 'button';
    const alreadyInstalled = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
    installButton.textContent = alreadyInstalled ? 'Aplicativo instalado' : 'Instalar app';
    installButton.disabled = alreadyInstalled;
    installButton.addEventListener('click', installApplication);

    tools.append(connection, themeButton, installButton);
    const metadata = header.querySelector('.header-meta');
    if (metadata) {
      metadata.append(tools);
    } else {
      const returnLink = header.matches('.admin-nav') ? header.querySelector('a:not(.brand)') : null;
      if (returnLink) {
        header.insertBefore(tools, returnLink);
      } else if (header.matches('.offline-card')) {
        header.insertBefore(tools, header.firstChild);
      } else {
        header.append(tools);
      }
    }

    updateConnectionStatus();
    applyTheme(root.dataset.theme || 'light');
  }

  function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    const baseUrl = new URL('.', scriptUrl);
    const serviceWorkerUrl = new URL('service-worker.js', baseUrl);
    navigator.serviceWorker.register(serviceWorkerUrl, { scope: baseUrl.pathname })
      .catch((error) => console.error('[Portal] Não foi possível registrar o modo offline.', error));
  }

  applyTheme(readThemePreference());

  window.addEventListener('online', updateConnectionStatus);
  window.addEventListener('offline', () => {
    updateConnectionStatus();
    if (navigator.serviceWorker && navigator.serviceWorker.controller && !location.pathname.endsWith('/offline.html')) {
      location.assign(new URL('offline.html', new URL('.', scriptUrl)).href);
    }
  });
  window.addEventListener('storage', (event) => {
    if (event.key === THEME_KEY) applyTheme(event.newValue === 'dark' ? 'dark' : 'light');
  });
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    deferredInstallPrompt = event;
  });
  window.addEventListener('appinstalled', () => {
    deferredInstallPrompt = null;
    document.querySelectorAll('.install-app').forEach((button) => {
      button.textContent = 'Aplicativo instalado';
      button.disabled = true;
    });
  });

  const observer = new MutationObserver(addHeaderTools);
  observer.observe(document.body, { childList: true, subtree: true });
  addHeaderTools();
  registerServiceWorker();

  document.querySelectorAll('.offline-retry').forEach((button) => {
    button.addEventListener('click', () => {
      location.assign(new URL('colaboradores.html', new URL('.', scriptUrl)).href);
    });
  });
})();
