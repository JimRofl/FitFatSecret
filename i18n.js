/* All editable wording is in phrases.js. */
let currentLanguage = 'ru';
try { if (localStorage.getItem('fitfattest-language') === 'en') currentLanguage = 'en'; } catch (_) {}

function t(id, parameters = {}) {
  const entry = window.PHRASES[id];
  if (!entry) throw new Error('Unknown phrase ID: ' + id);
  return entry[currentLanguage].replace(/\{([^}]+)\}/g, (match, key) =>
    Object.prototype.hasOwnProperty.call(parameters, key) ? String(parameters[key]) : match);
}

function applyStaticTranslations() {
  document.documentElement.lang = currentLanguage;
  document.querySelectorAll('[data-i18n]').forEach(element => {
    element.textContent = t(element.dataset.i18n);
  });
  document.querySelectorAll('[data-i18n-attrs]').forEach(element => {
    for (const [attribute, id] of Object.entries(JSON.parse(element.dataset.i18nAttrs))) {
      element.setAttribute(attribute, t(id));
    }
  });
  const toggle = document.getElementById('languageToggle');
  if (toggle) {
    toggle.setAttribute('aria-checked', String(currentLanguage === 'en'));
    toggle.setAttribute('aria-label', t('language_switch'));
    toggle.title = t('language_switch');
    toggle.querySelector('.language-thumb').textContent = t('language_' + currentLanguage);
  }
}

function setLanguage(language) {
  if (!['ru', 'en'].includes(language) || language === currentLanguage) return;
  const previous = currentLanguage;
  const messages = ['formMessage', 'settingsMsg'].map(id => ({
    element: document.getElementById(id),
    text: document.getElementById(id).textContent
  }));
  currentLanguage = language;
  try { localStorage.setItem('fitfattest-language', language); } catch (_) {}
  applyStaticTranslations();
  const hints = getFakeValues();
  fields.forEach(id => {
    const input = document.getElementById(id);
    if (input.tagName === 'INPUT' && input.type !== 'hidden') input.placeholder = hints[id] || '';
  });
  document.title = t('app_title', {version: APP_VERSION});
  document.getElementById('appVersion').textContent = t('app_version', {version: APP_VERSION});
  // Re-render computed text, preserving the calculation flow and all entered values.
  const visibility = ['formBodyContent', 'resultsContent', 'goalContent', 'nutritionContent',
    'emptyFormBody', 'emptyResults', 'emptyGoal', 'emptyNutrition'].map(id => [id, document.getElementById(id).className]);
  if (formBodyResults) renderFormBody(formBodyResults);
  if (lastResults) {
    lastResults = estimate(true);
    renderResults(lastResults);
    renderGoal(lastResults);
    if (kbjuUnlocked) renderNutrition(lastResults);
  }
  visibility.forEach(([id, className]) => { document.getElementById(id).className = className; });
  for (const {element, text} of messages) {
    const id = Object.keys(PHRASES).find(key => PHRASES[key][previous] === text);
    if (id) element.textContent = t(id);
  }
  const message = document.getElementById('formMessage');
  if (!message.classList.contains('hidden') && validate().length) {
    message.textContent = t('check_your_data') + validate().join(' ');
  }
  fitNavTabs();
}
