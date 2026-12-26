// ==UserScript==
// @name         WaniKani Disable Password Manager Autofill
// @namespace    https://github.com/tobiasgbg/wanikani-no-autofill
// @version      1.3.0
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
    const HIDDEN_ATTR = 'data-wk-no-autofill-hidden';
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
            /* Hide inline password manager icons, extension iframes, and popups on WaniKani quiz pages only */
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
            html[${QUIZ_ATTR}="true"] enpass-inline-button,
            html[${QUIZ_ATTR}="true"] enpass-inline-menu,
            html[${QUIZ_ATTR}="true"] enpass-inline-menu:popover-open,
            html[${QUIZ_ATTR}="true"] enpass-autofill,
            html[${QUIZ_ATTR}="true"] enpass-popup,
            html[${QUIZ_ATTR}="true"] enpass-icon,
            html[${QUIZ_ATTR}="true"] iframe[src*="kmcfomidfpdkfieipokbalgegidffkal"],
            html[${QUIZ_ATTR}="true"] iframe[src^="chrome-extension://"],
            html[${QUIZ_ATTR}="true"] iframe[src^="moz-extension://"],
            html[${QUIZ_ATTR}="true"] iframe[src^="safari-web-extension://"],
            html[${QUIZ_ATTR}="true"] iframe[src*="enpass" i],
            html[${QUIZ_ATTR}="true"] iframe[id*="enpass" i],
            html[${QUIZ_ATTR}="true"] [${HIDDEN_ATTR}="true"],
            html[${QUIZ_ATTR}="true"] [${HIDDEN_ATTR}="true"]:popover-open {
                display: none !important;
                visibility: hidden !important;
                opacity: 0 !important;
                pointer-events: none !important;
                width: 0 !important;
                height: 0 !important;
            }
        `;
        document.head.appendChild(style);
    }

    const PM_TAG_PREFIXES = [
        'ENPASS-',
        'COM-1PASSWORD-',
        'PROTONPASS-',
        'BITWARDEN-',
        'DASHLANE-',
        'LASTPASS-',
        'KEEPER-',
    ];

    function isPasswordManagerPopupHost(node) {
        if (!(node instanceof HTMLElement)) return false;
        if (node.id && node.id.startsWith('wk-')) return false;

        const tag = node.tagName || '';
        if (PM_TAG_PREFIXES.some((prefix) => tag.startsWith(prefix))) {
            return true;
        }

        if (node.shadowRoot) {
            if (
                node.shadowRoot.querySelector(
                    '.vault-header, [class*="enpass" i], [id*="enpass" i], iframe[src^="chrome-extension://"]'
                )
            ) {
                return true;
            }
        }

        if (
            node.matches(
                'iframe[src^="chrome-extension://"], iframe[src^="moz-extension://"], iframe[src^="safari-web-extension://"]'
            )
        ) {
            return true;
        }

        return false;
    }

    function suppressPopupNode(node) {
        node.setAttribute(HIDDEN_ATTR, 'true');

        if (typeof node.hidePopover === 'function') {
            try {
                if (node.matches(':popover-open')) {
                    node.hidePopover();
                }
            } catch {
                // Ignore if popover is not open or unsupported
            }

            if (!node.dataset.wkNoAutofillPopoverBound) {
                node.dataset.wkNoAutofillPopoverBound = 'true';
                node.addEventListener('toggle', (event) => {
                    if (event.newState === 'open' && isQuizPath()) {
                        try {
                            node.hidePopover();
                        } catch {
                            // Ignore errors
                        }
                    }
                });
            }
        }
    }

    function hideInjectedPopups() {
        if (!isQuizPath()) return;
        const roots = [document.documentElement, document.body].filter(Boolean);
        for (const root of roots) {
            for (const child of root.children) {
                if (isPasswordManagerPopupHost(child)) {
                    suppressPopupNode(child);
                }
            }
        }
    }

    function neutralizeQuizInput() {
        syncQuizAttribute();
        injectStyles();
        hideInjectedPopups();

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

    let popupObserver = null;

    function startPopupObserver() {
        if (popupObserver) {
            popupObserver.disconnect();
            popupObserver = null;
        }
        if (!isQuizPath()) return;

        popupObserver = new MutationObserver((mutations) => {
            if (!isQuizPath()) {
                popupObserver?.disconnect();
                popupObserver = null;
                return;
            }
            for (const mutation of mutations) {
                for (const node of mutation.addedNodes) {
                    if (isPasswordManagerPopupHost(node)) {
                        suppressPopupNode(node);
                    }
                }
            }
        });

        popupObserver.observe(document.documentElement, { childList: true });
        if (document.body) {
            popupObserver.observe(document.body, { childList: true });
        }
    }

    function initPage() {
        syncQuizAttribute();
        neutralizeQuizInput();
        startPopupObserver();
    }

    initPage();

    document.addEventListener('turbo:load', initPage);
    document.addEventListener('turbo:frame-load', initPage);
    window.addEventListener('willShowNextQuestion', () => {
        neutralizeQuizInput();
        window.requestAnimationFrame(neutralizeQuizInput);
    });
})();
