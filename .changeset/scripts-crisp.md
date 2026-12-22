---
"@cookieyes/scripts": minor
---

New integration: Crisp chat, which loads nothing and sets no cookie until the visitor grants the functional category.

**What changed.** Add `crisp({ websiteId })` to `integrations`. With `loadMode: "on-open"`, Crisp loads only on the first `crispOpen()` call, so a visitor who never opens the chat sends nothing to Crisp. `crispOpen()` returns `false` without consent, so your own "Chat with us" button can open the preferences dialog instead. `crispIdentify({ email, nickname, tokenId })` passes who the visitor is, keeping the details in memory until Crisp is ready, and `crispReset()` clears them on logout. `crispEvent()`, `crispShow()`, `crispHide()` and `crispClose()` do nothing without consent. Options cover the language, the cookie's domain and lifetime, session merge, safe mode and the full-view settings. Remove Crisp's own chatbox code from your pages first.

**Withdrawal and Crisp's widget.** Crisp cannot be unloaded. On withdrawal the integration closes and hides the chat, replaces `window.$crisp` with an empty queue and deletes Crisp's cookies and storage. Crisp's connection stays open and reports page changes until the next page load; `reloadOnRevoke: true` reloads the page at once. Accepting again on the same page shows the same chat, without loading it twice.
