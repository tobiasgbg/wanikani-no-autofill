# WaniKani Disable Password Manager Autofill

A lightweight WaniKani userscript that stops password managers (**Enpass**, **1Password**, **Bitwarden**, **LastPass**, **Dashlane**, **Proton Pass**, **Keeper**) and browser autofill from mistaking WaniKani's review/lesson answer field (`#user-response`) for a login or password field.

## How It Works

Password managers rely on heuristics — seeing `name="user-response"` inside a `<form>` often tricks them into showing login popups and inline padlock icons over WaniKani's answer box.

This script safely marks the quiz input and its form so password managers ignore it without breaking WaniKani or other userscripts:

- Renames `name="user-response"` to `name="q"` (keeping `id="user-response"` intact for compatibility with WaniKani and other userscripts).
- Marks the quiz input with `role="searchbox"`, `autocomplete="one-time-code"`, `data-form-type="other"`, and password-manager ignore attributes (`data-enpass-ignore`, `data-1p-ignore`, `data-lpignore`, `data-bwignore`, `data-dashlane-ignore`, `data-protonpass-ignore`, `data-keeper-ignore`).
- Marks the enclosing quiz `<form>` with `role="search"` and `autocomplete="off"`.
- Hides inline password-manager custom elements and popovers (including Enpass's `<enpass-inline-button>` and `<enpass-inline-menu popover="auto">`) on quiz pages only, while leaving WaniKani's login and account settings pages untouched.

## Installation

1. Install a userscript manager such as **Tampermonkey** or **Violentmonkey**.
2. Create a new userscript, paste the contents of `wanikani-no-autofill.user.js`, save, and reload [WaniKani](https://www.wanikani.com/).
