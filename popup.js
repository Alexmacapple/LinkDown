// LinkedIn Post to Markdown - Popup Script v2

document.addEventListener('DOMContentLoaded', async () => {
  const loadingEl = document.getElementById('loading');
  const errorEl = document.getElementById('error');
  const errorMsgEl = document.getElementById('error-message');
  const contentEl = document.getElementById('content');
  const warningsEl = document.getElementById('warnings');
  const warningListEl = document.getElementById('warning-list');
  const authorEl = document.getElementById('author');
  const dateEl = document.getElementById('date');
  const previewEl = document.getElementById('preview-text');
  const btnDownload = document.getElementById('btn-download');
  const btnCopy = document.getElementById('btn-copy');
  const toastEl = document.getElementById('toast');

  let postData = null;

  // Show error state
  function showError(message) {
    loadingEl.classList.add('hidden');
    contentEl.classList.add('hidden');
    errorEl.classList.remove('hidden');
    errorMsgEl.textContent = message;
  }

  // Show warnings
  function showWarnings(warnings) {
    if (!warnings || warnings.length === 0) {
      warningsEl.classList.add('hidden');
      return;
    }

    warningListEl.innerHTML = '';
    warnings.forEach(warning => {
      const li = document.createElement('li');
      li.textContent = warning;
      warningListEl.appendChild(li);
    });
    warningsEl.classList.remove('hidden');
  }

  // Show content state
  function showContent(data) {
    loadingEl.classList.add('hidden');
    errorEl.classList.add('hidden');
    contentEl.classList.remove('hidden');

    // Show warnings if any
    showWarnings(data.warnings);

    // Author (with missing indicator)
    if (data.author) {
      authorEl.textContent = data.author;
      authorEl.classList.remove('missing');
    } else {
      authorEl.textContent = '[Auteur non trouvé]';
      authorEl.classList.add('missing');
    }

    // Date (with missing indicator)
    if (data.date) {
      dateEl.textContent = data.date;
      dateEl.classList.remove('missing');
    } else {
      dateEl.textContent = '[Date inconnue]';
      dateEl.classList.add('missing');
    }

    // Preview text
    const previewText = data.text.length > 200
      ? data.text.substring(0, 200) + '...'
      : data.text;
    previewEl.textContent = previewText;

    postData = data;
  }

  // Show toast notification
  function showToast(message) {
    toastEl.textContent = message;
    toastEl.classList.remove('hidden');
    setTimeout(() => {
      toastEl.classList.add('hidden');
    }, 2000);
  }

  // Download as .md file
  function downloadMarkdown() {
    if (!postData) return;

    const blob = new Blob([postData.markdown], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);

    chrome.downloads.download({
      url: url,
      filename: postData.filename,
      saveAs: true
    }, (downloadId) => {
      if (chrome.runtime.lastError) {
        showToast('Erreur de téléchargement');
      } else {
        showToast('Téléchargé !');
      }
      URL.revokeObjectURL(url);
    });
  }

  // Copy to clipboard
  async function copyToClipboard() {
    if (!postData) return;

    try {
      await navigator.clipboard.writeText(postData.markdown);
      showToast('Copié !');
    } catch (err) {
      // Fallback for older browsers
      const textarea = document.createElement('textarea');
      textarea.value = postData.markdown;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      showToast('Copié !');
    }
  }

  // Attach button handlers
  btnDownload.addEventListener('click', downloadMarkdown);
  btnCopy.addEventListener('click', copyToClipboard);

  // Get current tab and extract post
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

    if (!tab) {
      showError('Aucun onglet actif trouvé.');
      return;
    }

    if (!tab.url || !tab.url.includes('linkedin.com')) {
      showError('Cette extension fonctionne uniquement sur LinkedIn.');
      return;
    }

    // Inject content script if not already present
    try {
      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        files: ['content.js']
      });
    } catch (e) {
      // Script may already be injected, continue
    }

    // Request post extraction
    chrome.tabs.sendMessage(tab.id, { action: 'extractPost' }, (response) => {
      if (chrome.runtime.lastError) {
        showError('Impossible de communiquer avec la page. Rechargez et réessayez.');
        return;
      }

      if (!response) {
        showError('Pas de réponse du script de contenu.');
        return;
      }

      if (response.error) {
        showError(response.error);
        return;
      }

      showContent(response);
    });
  } catch (err) {
    showError('Erreur inattendue: ' + err.message);
  }
});
