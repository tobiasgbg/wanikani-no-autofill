// ==UserScript==
// @name         WaniKani Disable Password Manager Autofill
// @namespace    https://github.com/tobiasgbg/wanikani-no-autofill
// @version      1.1.0
// @description  Prevents password managers (Enpass, 1Password, Bitwarden, LastPass, Dashlane, etc.) and browser autofill from treating WaniKani's quiz answer input as a login/password field.
// @author       tobiasgbg
// @license      MIT
// @homepageURL  https://github.com/tobiasgbg/wanikani-no-autofill
// @supportURL   https://github.com/tobiasgbg/wanikani-no-autofill/issues
// @match        https://www.wanikani.com/*
// @grant        none
// @run-at       document-end
// ==/UserScript==

(function () {
    'use strict';

    const STYLE_ID = 'wk-no-autofill-style';
    const QUIZ_ATTR = 'data-wk-no-autofill-quiz';
    const QUIZ_INPUT_SELECTOR = '.quiz-input__input, #user-response';

    const IGNORE_ATTRIBUTES = {
        name: 'q',
        role: 'searchbox',
        autocomplete: 'one-time-code',
        'aria-autocomplete': 'none',
        autocorrect: 'off',
        autocapitalize: 'none',
        spellcheck: 'false',
        'data-form-type': 'other',
        'data-enpass-ignore': 'true',
        'data-1p-ignore': 'true',
        'data-lpignore': 'true',
        'data-bwignore': 'true',
        'data-dashlane-ignore': 'true',
        'data-protonpass-ignore': 'true',
        'data-keeper-ignore': 'true',
    };

    function isQuizPath() {
        const path = window.location.pathname;
        return (
            path.startsWith('/subjects/review') ||
            path.startsWith('/subjects/extra_study') ||
            path.startsWith('/subject-lessons/') ||
            /^\/recent-mistakes\/.*quiz/.test(path)
        );
    }

    function syncQuizAttribute() {
        if (isQuizPath()) {
            document.documentElement.setAttribute(QUIZ_ATTR, 'true');
        } else {
            document.documentElement.removeAttribute(QUIZ_ATTR);
        }
    }

    function injectStyles() {
        if (document.getElementById(STYLE_ID) || !document.head) return;

        const style = document.createElement('style');
        style.id = STYLE_ID;
        style.textContent = `
            /* Hide inline password manager icons and popups on WaniKani quiz pages only */
            html[${QUIZ_ATTR}="true"] .quiz-input__input-container [id*="enpass" i],
            html[${QUIZ_ATTR}="true"] .quiz-input__input-container [class*="enpass" i],
            html[${QUIZ_ATTR}="true"] .quiz-input__input-container [data-enpass],
            html[${QUIZ_ATTR}="true"] .quiz-input__input-container enpass-icon,
            html[${QUIZ_ATTR}="true"] .quiz-input__input-container com-1password-button,
            html[${QUIZ_ATTR}="true"] .quiz-input__input-container [data-lastpass-icon-root],
            html[${QUIZ_ATTR}="true"] .quiz-input__input-container protonpass-control,
            html[${QUIZ_ATTR}="true"] [id*="enpass" i],
            html[${QUIZ_ATTR}="true"] [class*="enpass" i],
            html[${QUIZ_ATTR}="true"] [data-enpass],
            html[${QUIZ_ATTR}="true"] [data-enpass-root],
            html[${QUIZ_ATTR}="true"] enpass-autofill,
            html[${QUIZ_ATTR}="true"] enpass-popup,
            html[${QUIZ_ATTR}="true"] enpass-icon,
            html[${QUIZ_ATTR}="true"] iframe[src*="enpass" i],
            html[${QUIZ_ATTR}="true"] iframe[id*="enpass" i] {
                display: none !important;
                visibility: hidden !important;
                opacity: 0 !important;
                pointer-events: none !important;
            }
        `;
        document.head.appendChild(style);
    }

    function neutralizeQuizInput() {
        syncQuizAttribute();
        injectStyles();

        const inputs = document.querySelectorAll(QUIZ_INPUT_SELECTOR);
        if (!inputs.length) return false;

        for (const input of inputs) {
            for (const [attr, value] of Object.entries(IGNORE_ATTRIBUTES)) {
                if (input.getAttribute(attr) !== value) {
                    input.setAttribute(attr, value);
                }
            }

            const form = input.closest('form');
            if (form) {
                if (form.getAttribute('autocomplete') !== 'off') {
                    form.setAttribute('autocomplete', 'off');
                }
                if (form.getAttribute('role') !== 'search') {
                    form.setAttribute('role', 'search');
                }
                if (form.getAttribute('data-form-type') !== 'other') {
                    form.setAttribute('data-form-type', 'other');
                }
                if (form.getAttribute('data-lpignore') !== 'true') {
                    form.setAttribute('data-lpignore', 'true');
                }
                if (form.getAttribute('data-1p-ignore') !== 'true') {
                    form.setAttribute('data-1p-ignore', 'true');
                }
            }
        }

        return true;
    }

    let observer = null;
    let observerTimer = null;

    function stopObserver() {
        if (observer) {
            observer.disconnect();
            observer = null;
        }
        if (observerTimer) {
            clearTimeout(observerTimer);
            observerTimer = null;
        }
    }

    function watchAndNeutralize() {
        syncQuizAttribute();
        if (neutralizeQuizInput()) {
            stopObserver();
            return;
        }

        if (!document.body) return;

        stopObserver();
        observer = new MutationObserver(() => {
            if (neutralizeQuizInput()) {
                stopObserver();
            }
        });
        observer.observe(document.body, { childList: true, subtree: true });
        observerTimer = setTimeout(stopObserver, 4000);
    }

    watchAndNeutralize();

    document.addEventListener('turbo:load', watchAndNeutralize);
    document.addEventListener('turbo:frame-load', watchAndNeutralize);
    window.addEventListener('willShowNextQuestion', () => {
        neutralizeQuizInput();
        window.requestAnimationFrame(neutralizeQuizInput);
    });
})();
