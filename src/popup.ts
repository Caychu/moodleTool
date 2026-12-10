const apiKeyInput = document.getElementById('apiKey') as HTMLInputElement;
const modelSelect = document.getElementById(
    'model') as HTMLSelectElement;
const loadModelsBtn = document.getElementById('loadModels') as HTMLButtonElement;
const btn = document.getElementById('btn') as HTMLButtonElement;
const statusEl = document.getElementById('status') as HTMLDivElement;
const answerEl = document.getElementById('answer') as HTMLTextAreaElement;

// Gespeicherte Einstellungen laden
chrome.storage.sync.get(['geminiApiKey', 'geminiModel'], (items: { geminiApiKey?: string; geminiModel?: string }) => {
  if (items.geminiApiKey) apiKeyInput.value = items.geminiApiKey;
  if (items.geminiModel) {
    const opt = document.createElement('option');
    opt.value = items.geminiModel;
    opt.textContent = items.geminiModel;
    modelSelect.appendChild(opt);
    modelSelect.value = items.geminiModel;
  }
});

chrome.storage.local.get('lastAnswer', (items: { lastAnswer?: string }) => {
  if (items.lastAnswer) answerEl.value = items.lastAnswer;
});

async function fetchModels(): Promise<void> {
  const apiKey = apiKeyInput.value.trim();
  if (!apiKey) {
    statusEl.textContent = 'Bitte zuerst API-Key eingeben.';
    return;
  }

  loadModelsBtn.disabled = true;
  statusEl.textContent = 'Modelle laden…';

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`
    );
    if (!response.ok) {
      const err = await response.json();
      statusEl.textContent = `Fehler: ${err?.error?.message ?? response.status}`;
      return;
    }

    const data = await response.json();
    const models: { name: string; supportedGenerationMethods?: string[] }[] = data.models ?? [];

    // Nur Text-Generierungs-Modelle (keine TTS, Embedding, Vision-only)
    const chatModels = models.filter(m =>
      m.supportedGenerationMethods?.includes('generateContent') &&
      !m.name.includes('tts') &&
      !m.name.includes('embedding') &&
      !m.name.includes('aqa')
    );

    const savedModel = modelSelect.value;
    modelSelect.innerHTML = '';
    for (const m of chatModels) {
      const shortName = m.name.replace('models/', '');
      const opt = document.createElement('option');
      opt.value = shortName;
      opt.textContent = shortName;
      modelSelect.appendChild(opt);
    }

    // Vorherige Auswahl wiederherstellen falls noch verfügbar
    if (savedModel && [...modelSelect.options].some(o => o.value === savedModel)) {
      modelSelect.value = savedModel;
    }

    statusEl.textContent = `${chatModels.length} Modelle geladen.`;
  } catch (e) {
    statusEl.textContent = `Netzwerkfehler: ${(e as Error).message}`;
  } finally {
    loadModelsBtn.disabled = false;
  }
}

loadModelsBtn.addEventListener('click', fetchModels);

btn.addEventListener('click', async () => {
  statusEl.textContent = '';
  answerEl.value = '';
  await chrome.storage.local.remove('lastAnswer');

  const apiKey = apiKeyInput.value.trim();
  if (!apiKey) {
    statusEl.textContent = 'Bitte API-Key eingeben.';
    return;
  }
  await chrome.storage.sync.set({ geminiApiKey: apiKey, geminiModel: modelSelect.value });

  // Frage aus der aktiven Seite lesen
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  let results;
  try {
    results = await chrome.scripting.executeScript({
      target: { tabId: tab.id! },
      func: () => {
        // .formulation enthält Fragetext + Antwortoptionen
        const el = document.querySelector('.que .formulation') ?? document.querySelector('.qtext');
        return (el as HTMLElement)?.innerText?.trim() ?? '';
      },
    });
  } catch {
    statusEl.textContent = 'Kein Zugriff auf diese Seite.';
    return;
  }

  const question = results[0]?.result as string;
  if (!question) {
    statusEl.textContent = 'Keine Moodle-Frage gefunden (.qtext).';
    return;
  }

  btn.disabled = true;
  statusEl.textContent = 'Anfrage läuft…';
  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${modelSelect.value}:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: `Beantworte folgende Frage:\n\n${question}` }] }],
        }),
      }
    );

    if (!response.ok) {
      const err = await response.json();
      statusEl.textContent = `API-Fehler: ${err?.error?.message ?? response.status}`;
      return;
    }

    const data = await response.json();
    const answer = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? '(keine Antwort)';
    answerEl.value = answer;
    await chrome.storage.local.set({ lastAnswer: answer });
    statusEl.textContent = '';
  } catch (e) {
    statusEl.textContent = `Netzwerkfehler: ${(e as Error).message}`;
  } finally {
    btn.disabled = false;
  }
});
