const sourceLanguage = document.getElementById("sourceLanguage");
const targetLanguage = document.getElementById("targetLanguage");
const inputText = document.getElementById("inputText");
const outputText = document.getElementById("outputText");
const translateButton = document.getElementById("translateButton");
const copyButton = document.getElementById("copyButton");
const listenButton = document.getElementById("listenButton");
const swapButton = document.getElementById("swapButton");
const message = document.getElementById("message");
const charCount = document.getElementById("charCount");
const resultStatus = document.getElementById("resultStatus");
const clearButton = document.getElementById("clearButton");
const historyList = document.getElementById("historyList");
const clearHistoryButton = document.getElementById("clearHistoryButton");
const historyButton = document.getElementById("historyButton");
const historyCard = document.getElementById("historyCard");
const HISTORY_KEY = "translationHistory";
const HISTORY_LIMIT = 20;

const languageLabels = {
  en: "English", ta: "Tamil", hi: "Hindi", fr: "French", es: "Spanish",
  de: "German", it: "Italian", ja: "Japanese", ko: "Korean", zh: "Chinese",
  ar: "Arabic", pt: "Portuguese", ru: "Russian", ml: "Malayalam",
  te: "Telugu", kn: "Kannada"
};

function getHistory() {
  try {
    const history = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
    return Array.isArray(history) ? history : [];
  } catch {
    return [];
  }
}

function saveHistory(history) {
  localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
  renderHistory();
}

function escapeHtml(value) {
  const element = document.createElement("span");
  element.textContent = value;
  return element.innerHTML;
}

function formatHistoryTime(timestamp) {
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString([], {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
}

function renderHistory() {
  const history = getHistory();
  clearHistoryButton.disabled = history.length === 0;

  if (!history.length) {
    historyList.innerHTML = '<p class="history-empty">No translations saved yet.</p>';
    return;
  }

  historyList.innerHTML = history.map((item) => `
    <article class="history-item" data-history-id="${escapeHtml(item.id)}">
      <button class="history-content" type="button" title="Restore this translation">
        <span class="history-languages">${escapeHtml(languageLabels[item.source] || item.source)} → ${escapeHtml(languageLabels[item.target] || item.target)}</span>
        <strong>${escapeHtml(item.sourceText)}</strong>
        <span class="history-result">${escapeHtml(item.translatedText)}</span>
        <time>${escapeHtml(formatHistoryTime(item.timestamp))}</time>
      </button>
      <button class="history-delete" type="button" aria-label="Delete this translation" title="Delete">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3m-8 0 1 13h8l1-13M10 11v5m4-5v5"/></svg>
      </button>
    </article>
  `).join("");
}

function addHistory(sourceText, translatedText, source, target) {
  const history = getHistory();
  const entry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    sourceText,
    translatedText,
    source,
    target,
    timestamp: Date.now()
  };
  const existingIndex = history.findIndex((item) =>
    item.sourceText === sourceText &&
    item.translatedText === translatedText &&
    item.source === source &&
    item.target === target
  );
  if (existingIndex >= 0) history.splice(existingIndex, 1);
  saveHistory([entry, ...history].slice(0, HISTORY_LIMIT));
}

historyList.addEventListener("click", (event) => {
  const itemElement = event.target.closest(".history-item");
  if (!itemElement) return;

  const id = itemElement.dataset.historyId;
  if (event.target.closest(".history-delete")) {
    saveHistory(getHistory().filter((item) => item.id !== id));
    message.style.color = "#60749f";
    message.textContent = "History item deleted.";
    return;
  }

  const item = getHistory().find((historyItem) => historyItem.id === id);
  if (!item) return;
  sourceLanguage.value = item.source;
  targetLanguage.value = item.target;
  inputText.value = item.sourceText;
  outputText.textContent = item.translatedText;
  charCount.textContent = `${inputText.value.length} / 500`;
  clearButton.classList.toggle("visible", inputText.value.length > 0);
  resultStatus.textContent = "Translated";
  message.style.color = "#16803c";
  message.textContent = "Translation restored from history.";
  document.querySelector(".translator-card").scrollIntoView({ behavior: "smooth", block: "start" });
});

clearHistoryButton.addEventListener("click", () => {
  saveHistory([]);
  message.style.color = "#60749f";
  message.textContent = "Translation history cleared.";
});

historyButton.addEventListener("click", () => {
  const willOpen = historyCard.hidden;
  historyCard.hidden = !willOpen;
  historyButton.setAttribute("aria-expanded", String(willOpen));
  historyButton.classList.toggle("active", willOpen);

  if (willOpen) {
    historyCard.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }
});

renderHistory();

inputText.addEventListener("input", () => {
  charCount.textContent = `${inputText.value.length} / 500`;
  message.textContent = "";
  clearButton.classList.toggle("visible", inputText.value.length > 0);
});

clearButton.addEventListener("click", () => {
  inputText.value = "";
  charCount.textContent = "0 / 500";
  clearButton.classList.remove("visible");
  outputText.textContent = "Your translation will appear here.";
  resultStatus.textContent = "Ready";
  message.textContent = "";
  inputText.focus();
});

inputText.addEventListener("keydown", (event) => {
  if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
    translateText();
  }
});

translateButton.addEventListener("click", translateText);

async function translateText() {
  const text = inputText.value.trim();
  const source = sourceLanguage.value;
  const target = targetLanguage.value;

  message.textContent = "";
  if (!text) {
    message.textContent = "Please enter some text to translate.";
    inputText.focus();
    return;
  }
  if (source === target) {
    message.textContent = "Please select two different languages.";
    return;
  }

  translateButton.disabled = true;
  translateButton.textContent = "Translating...";
  resultStatus.textContent = "Working";
  outputText.textContent = "Please wait while the text is translated.";

  try {
    let translated;
    try {
      translated = await requestGoogleTranslate(text, source, target);
    } catch {
      translated = await requestMyMemory(text, source, target);
    }

    translated = await ensureNativeScript(translated, text, source, target);

    outputText.textContent = translated;
    resultStatus.textContent = "Translated";
    addHistory(text, translated, source, target);
  } catch (error) {
    outputText.textContent = "Your translation will appear here.";
    resultStatus.textContent = "Not completed";
    message.textContent = `${error.message} Check your internet connection and try again.`;
  } finally {
    translateButton.disabled = false;
    translateButton.innerHTML = 'Translate text <span aria-hidden="true">→</span>';
  }

  async function requestGoogleTranslate(text, source, target) {
    const params = new URLSearchParams({
      client: "gtx",
      sl: source,
      tl: target,
      dt: "t",
      q: text
    });
    const response = await fetch(`https://translate.googleapis.com/translate_a/single?${params}`);
    if (!response.ok) throw new Error("The primary translation service could not be reached.");

    const data = await response.json();
    const translated = data?.[0]
      ?.map((part) => part?.[0])
      .filter(Boolean)
      .join("");

    if (!translated) throw new Error("The primary translation service returned no result.");
    return decodeHtml(translated).trim();
  }

  async function requestMyMemory(text, source, target) {
    const langPair = `${source}|${target}`;
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${encodeURIComponent(langPair)}`;
    const response = await fetch(url);
    if (!response.ok) throw new Error("The translation service could not be reached.");

    const data = await response.json();
    if (data.responseStatus !== 200) {
      throw new Error(data.responseDetails || "No translation was returned. Please try again.");
    }

    const exactMatches = (data.matches || [])
      .filter((match) => match.segment?.trim().toLowerCase() === text.toLowerCase())
      .filter((match) => isValidForTarget(match.translation || "", target))
      .sort((a, b) => Number(b.quality || 0) - Number(a.quality || 0));
    const translated = exactMatches[0]?.translation || data.responseData?.translatedText;

    if (!translated || !isValidForTarget(translated, target)) {
      throw new Error("No native-script translation was returned. Please try again.");
    }
    return decodeHtml(translated).trim();
  }
}

function isValidForTarget(value, target) {
  if (!value) return false;

  const scriptChecks = {
    ta: /[\u0B80-\u0BFF]/,
    hi: /[\u0900-\u097F]/,
    ja: /[\u3040-\u30FF\u3400-\u4DBF\u4E00-\u9FFF]/,
    ko: /[\uAC00-\uD7AF]/,
    zh: /[\u3400-\u4DBF\u4E00-\u9FFF]/,
    ar: /[\u0600-\u06FF]/,
    ru: /[\u0400-\u04FF]/,
    ml: /[\u0D00-\u0D7F]/,
    te: /[\u0C00-\u0C7F]/,
    kn: /[\u0C80-\u0CFF]/
  };

  const expectedScript = scriptChecks[target];
  if (!expectedScript) return true;
  if (!expectedScript.test(value)) return false;
  return true;
}

async function ensureNativeScript(translated, sourceText, source, target) {
  if (isValidForTarget(translated, target)) return translated;

  try {
    const fallback = await requestMyMemory(sourceText, source, target);
    if (isValidForTarget(fallback, target)) return fallback;
  } catch {
    // The final error below explains that no reliable native-script result was returned.
  }

  throw new Error("The result appeared to be transliteration instead of a native-language translation.");
}

function decodeHtml(value) {
  const element = document.createElement("textarea");
  element.innerHTML = value;
  return element.value;
}

swapButton.addEventListener("click", () => {
  const oldSource = sourceLanguage.value;
  sourceLanguage.value = targetLanguage.value;
  targetLanguage.value = oldSource;

  const oldInput = inputText.value;
  inputText.value = outputText.textContent === "Your translation will appear here."
    ? oldInput
    : outputText.textContent;
  outputText.textContent = "Your translation will appear here.";
  resultStatus.textContent = "Ready";
  charCount.textContent = `${inputText.value.length} / 500`;
  message.textContent = "";
});

copyButton.addEventListener("click", async () => {
  const translated = outputText.textContent;
  if (!translated || translated === "Your translation will appear here." ||
      translated === "Please wait while the text is translated.") {
    message.textContent = "Translate some text before copying.";
    return;
  }
  try {
    await navigator.clipboard.writeText(translated);
    message.style.color = "#16803c";
    message.textContent = "Translation copied to clipboard.";
  } catch {
    message.style.color = "#b42318";
    message.textContent = "Copy was blocked by the browser. Select the translated text and copy it manually.";
  }
});

function splitSpeechText(text, limit = 180) {
  const chunks = [];
  let remaining = text.trim();

  while (remaining.length > limit) {
    const slice = remaining.slice(0, limit);
    const splitAt = Math.max(
      slice.lastIndexOf(". "),
      slice.lastIndexOf("? "),
      slice.lastIndexOf("! "),
      slice.lastIndexOf("。"),
      slice.lastIndexOf(" ")
    );
    const cut = splitAt > 80 ? splitAt + 1 : limit;
    chunks.push(remaining.slice(0, cut).trim());
    remaining = remaining.slice(cut).trim();
  }

  if (remaining) chunks.push(remaining);
  return chunks;
}

async function playOnlineSpeech(text, languageCode) {
  const chunks = splitSpeechText(text);

  for (const chunk of chunks) {
    const params = new URLSearchParams({
      ie: "UTF-8",
      client: "tw-ob",
      tl: languageCode,
      q: chunk,
      ttsspeed: "1"
    });
    const response = await fetch(
      `https://translate.googleapis.com/translate_tts?${params}`
    );
    if (!response.ok) {
      throw new Error("The online voice service could not be reached.");
    }

    const audioBlob = await response.blob();
    if (!audioBlob.size) {
      throw new Error("The online voice service returned no audio.");
    }

    await new Promise((resolve, reject) => {
      const audioUrl = URL.createObjectURL(audioBlob);
      const audio = new Audio(audioUrl);
      audio.onended = () => {
        URL.revokeObjectURL(audioUrl);
        resolve();
      };
      audio.onerror = () => {
        URL.revokeObjectURL(audioUrl);
        reject(new Error("The browser could not play the downloaded voice."));
      };
      audio.play().catch(reject);
    });
  }
}

listenButton.addEventListener("click", async () => {
  const translated = outputText.textContent.trim();
  if (!translated || translated === "Your translation will appear here." ||
      translated === "Please wait while the text is translated.") {
    message.style.color = "#b42318";
    message.textContent = "Translate some text before using Listen.";
    return;
  }
  const languageNames = {
    en: "en-US", ta: "ta-IN", hi: "hi-IN", fr: "fr-FR", es: "es-ES",
    de: "de-DE", it: "it-IT", ja: "ja-JP", ko: "ko-KR", zh: "zh-CN",
    ar: "ar-SA", pt: "pt-PT", ru: "ru-RU", ml: "ml-IN", te: "te-IN", kn: "kn-IN"
  };
  const language = languageNames[targetLanguage.value] || targetLanguage.value;
  const languagePrefix = language.slice(0, 2).toLowerCase();

  let voices = [];
  if ("speechSynthesis" in window) {
    voices = window.speechSynthesis.getVoices();
  }
  if ("speechSynthesis" in window && !voices.length) {
    await new Promise((resolve) => {
      let finished = false;
      const finish = () => {
        if (finished) return;
        finished = true;
        resolve();
      };
      window.speechSynthesis.addEventListener("voiceschanged", finish, { once: true });
      window.setTimeout(finish, 1200);
    });
    voices = window.speechSynthesis.getVoices();
  }

  const exactVoice = voices.find((voice) =>
    voice.lang?.toLowerCase() === language.toLowerCase()
  );
  const matchingVoice = exactVoice || voices.find((voice) =>
    voice.lang?.toLowerCase().startsWith(languagePrefix)
  );

  if (matchingVoice && "SpeechSynthesisUtterance" in window) {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(translated);
    utterance.voice = matchingVoice;
    utterance.lang = matchingVoice.lang || language;
    utterance.rate = targetLanguage.value === "en" ? 0.95 : 0.88;
    utterance.pitch = 1;
    utterance.volume = 1;

    utterance.onstart = () => {
      message.style.color = "#16803c";
      message.textContent = `Playing translated text with ${matchingVoice.name}.`;
    };
    utterance.onend = () => {
      message.style.color = "#16803c";
      message.textContent = "Playback finished.";
    };
    utterance.onerror = (event) => {
      message.style.color = "#b42318";
      message.textContent = `Text-to-speech could not play (${event.error}).`;
    };

    window.speechSynthesis.speak(utterance);
    return;
  }

  try {
    message.style.color = "#16803c";
    message.textContent = "Playing translated text with the online voice.";
    await playOnlineSpeech(translated, targetLanguage.value);
    message.style.color = "#16803c";
    message.textContent = "Playback finished.";
  } catch (error) {
    message.style.color = "#b42318";
    message.textContent = `${error.message} Check your internet connection and try again.`;
  }
});

