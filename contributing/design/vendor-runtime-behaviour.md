# Vendor behaviour the integrations rely on

The integrations below, in `@cookieyes/scripts`, depend on how the vendor's script behaves today, not
only on a documented API. If the vendor changes that behaviour, the
integration keeps passing its tests (they use a stub, not the vendor's script) while the real
vendor keeps tracking after the visitor said no. Re-check both against the live script before a
release that touches them, and at least every few months.

## Ahrefs Web Analytics (`sdk/scripts/src/ahrefs.ts`)

**What we rely on.** `analytics.js` reads the `data-key` attribute from its own `<script>` tag
before every event (page view, link click, form submit, `sendEvent`) and drops the event, logging
`Ignoring Event: missing data-key`, when the attribute is missing. Withdrawal removes the attribute
(`onRevoke: "silence"`); re-grant puts it back.

**Why not remove the tag.** Removing it does not stop the script: its history patch, link and form
listeners and `MutationObserver` stay installed and keep sending. The script also refuses to start
a second time while `window.AhrefsAnalytics` exists, so it cannot be removed and loaded again.

**Last checked:** October 2026, in Chromium with the live script and the event endpoint intercepted:
page view, `sendEvent` and link click all sent with the key, none without it, all again after it
was restored. No cookies and no browser storage at any point.

**How to re-check.** Load `https://analytics.ahrefs.com/analytics.js` with `data-key` on a page
served from a real hostname (it ignores `localhost` and browsers with `navigator.webdriver` unless
`window.__web_analytics` is set). Route `/api/event` to a local stub. Remove the attribute, then
call `history.pushState`, `AhrefsAnalytics.sendEvent` and click a link: no request may reach the
stub. Restore it and repeat: requests resume.

## Hotjar (`sdk/scripts/src/hotjar.ts`)

**What we rely on.** Nothing stops Hotjar at runtime. It records over a WebSocket until the page
unloads, after its cookies, storage and tags are removed, and after `hj.optOut = true`. That is why
the integration deletes what it can and offers `reloadOnRevoke`.

**What to protect.** Never delete `window.hj` on withdrawal: Hotjar's running loop then throws
`hj is not defined` several times a second until the page unloads. Never load a second copy on the
same page after a re-grant: the first copy is still running.

**Last checked:** October 2026, on a live site with recording on.

**How to re-check.** On a site with a Hotjar site ID and recording on, count WebSocket frames to
`ws.hotjar.com` after running the integration's cleanup. If they stop without errors and do not
resume, Hotjar has gained a way to stop and the integration can be simplified.

## Matomo (`sdk/scripts/src/matomo.ts`)

The consent commands themselves (`requireConsent`, `setConsentGiven`, `requireCookieConsent`,
`setCookieConsentGiven`, `forgetCookieConsentGiven`, `deleteCookies`) are documented in Matomo's
"Tracking & Cookie Consent" guide. Two details are not.

**What we rely on.** While consent is withdrawn (`requireConsent`), `matomo.js` keeps every
tracking request in an in-memory queue and `setConsentGiven` sends them all. `trackPageView`
empties that queue before queuing its own request, so the re-grant pushes `trackPageView` first
and only the fresh page view goes out. Also, the tracker reads its own consent cookies
(`mtm_consent`, `mtm_consent_removed`, `mtm_cookie_consent`) before every request and they win
over the pushed commands, so the integration deletes them before the tracker loads.

**Last checked:** November 2026, in `matomo.js` (Matomo 5) and live on a Matomo Cloud site: an
event pushed while withdrawn was sent on a plain `setConsentGiven`, and not sent when
`trackPageView` came first. `requireConsent` plus `deleteCookies` removed `_pk_id` and `_pk_ses`
and set no `mtm_*` cookie.

**How to re-check.** On a page with the tracker loaded and consent given, push `requireConsent`
and `deleteCookies`, then `trackEvent`, then `trackPageView` and `setConsentGiven`. Only one
request, the page view, may reach `matomo.php`. If the event is sent too, Matomo stopped clearing
the queue in `trackPageView`; if the event is not sent even without the `trackPageView`, Matomo
stopped queuing and the extra push can go.

## Microsoft Advertising UET (`sdk/scripts/src/microsoft-uet.ts`)

The consent signal (`consent default` / `consent update` with `ad_storage`) and the `_uetmsdns`
"do not send" cookie are documented by Microsoft. How the tag reads that cookie is not.

**What we rely on.** `bat.js` reads `_uetmsdns` once, when the tag is built, into
`uetq.uetConfig.msDns`, and every beacon path (image beacons and `sendBeacon`) checks that flag
before sending. So the cookie alone cannot stop a tag that is already running, and on withdrawal
the integration also sets the flag itself; a re-grant clears it. The tag also keeps a copy of each
`_uet*` cookie in localStorage, with a matching `_exp` key, so both are deleted. Loading `bat.js` a
second time on the same page double-counts every route change (the first copy keeps its history
hook), which is why withdrawal silences the tag instead of removing it.

**Last checked:** November 2026, in `bat.js` and live on a local page with a placeholder tag id:
`uetConfig.msDns = true` stopped the page-load, route-change, custom-event and page-hide beacons at
once; setting the cookie after the tag had started stopped nothing; a second `bat.js` sent two
page-hide beacons per route change.

**How to re-check.** On a page with the tag loaded and consent given, set
`window.uetq.uetConfig.msDns = true`, then change the route with `history.pushState` and push a
custom event. Count the entries for `bat.bing.com/action/` in
`performance.getEntriesByType("resource")`: none may be added. (Playwright's request event misses
the image beacons; the performance entries do not.) If beacons still go, the flag was renamed:
withdrawal then still pushes `update denied` and sets the cookie for the next page load.

## TikTok Pixel (`sdk/scripts/src/tiktok-pixel.ts`)

TikTok documents `ttq.grantConsent()`, `ttq.revokeConsent()` and `ttq.holdConsent()`, but the
page that says what each does is behind a login, so the behaviour below comes from the pixel
script and live tests.

**What we rely on.** The pixel has four consent states. After `revokeConsent()` it drops every
page view, route change and event before sending, and queues nothing: a later `grantConsent()`
sends nothing old. `holdConsent()` is different: it queues every request in sessionStorage
(`tt_hold_events`) and `grantConsent()` sends them all, and it does not stop the pixel writing
its cookies. That is why the integration never uses hold and loads nothing before consent.
`revokeConsent()` itself sends one request (`/api/v2/pixel/act`, page trigger `RevokeConsent`)
carrying the `_ttp` id and the page URL, and deletes no cookies. `disableCookie()` sets
`_tt_enable_cookie=0`, expires the first-party `_ttp` and requests `/i18n/pixel/disable_cookie`,
whose response expires TikTok's third-party `_ttp` on `.tiktok.com`; it also breaks
`enableCookie()` for the rest of the page, so a re-grant only calls `grantConsent()` and the
cookies return on the next page load. While revoked, a route change or a direct `ttq` call still
writes a fresh `ttcsid` and `ttcsid_<pixelId>` cookie and the `tt_pixel_session_index` key
before the request is dropped; `_ttp` and `_tt_enable_cookie` are not re-created. The pixel
ignores Global Privacy Control and Do Not Track. `ttq.load(id, { limited_data_use: true })` puts
`"limited_data_use":true` in every event body; `{ historyObserver: false }` stops route-change
page views; `ttq.track(name, params, { event_id })` carries the id; `identify()` hashes email
and phone with SHA-256 in the browser and sends `external_id` as given.

**Last checked:** November 2026, in `main.*.js` (pixel.js 2.2.1) and live with a placeholder
pixel id, with the loader's `firstPartyCookieEnabled` flag rewritten to `true` to stand in for a
real pixel, which sets cookies for 390 days on the registrable domain.

**How to re-check.** Load the pixel on a page with consent given, call
`window.ttq.revokeConsent()`, then `window.ttq.page()`, `window.ttq.track("AddToCart")` and
`history.pushState`: no `POST analytics.tiktok.com/api/v2/pixel` may follow, and
`sessionStorage.tt_hold_events` must stay empty. Then `window.ttq.grantConsent()`: still nothing
old is sent, and a new `pushState` sends one `Pageview`. If a queued event appears after the
re-grant, TikTok has changed revoke to behave like hold and the helpers' drop-while-silenced
rule is the only thing keeping events out of the queue.

## Mixpanel (`sdk/scripts/src/mixpanel.ts`)

`opt_in_tracking()`, `opt_out_tracking()` and their `init` defaults are documented by Mixpanel.
What happens around them is not.

**What we rely on.** Loading `mixpanel-browser` a second time on the same page double-counts:
the first copy keeps its route-change listener, and both copies read one stored opt-in flag
(`__mp_opt_in_out_<token>`), so once the new copy is opted in the old one tracks again. Deleting
that flag while a copy is on the page has the same effect, because the copy reads it on every
check. That is why withdrawal silences Mixpanel in place, keeps the flag at 0 until the next
page, and the stop mode deletes the flag only before a fresh start. `opt_out_tracking()` stops
events, deletes its cookie and localStorage record and drops the batch queues, but a profile
deletion (`delete_user`) is queued like any people request, and the opt-out then stops the
senders, so it would wait for a re-grant; `stop_batch_senders()` first turns batching off so the
deletion is sent at once and the unsent queue is dropped. `identify()` and `register()` called
while opted out keep their values in memory and send them after an opt-in, so the re-grant
calls `reset()` first. An opted-out start writes no cookie, only the flag in localStorage and
two `mp_tab_id` keys in sessionStorage, but fetches feature flags (with the distinct id) when
`flags` is configured. A stale flag of 0 makes a normal start drop every event. With Do Not
Track on, `has_opted_out_tracking()` is true and nothing is tracked, whatever consent says,
unless `ignore_dnt` is set.

**Last checked:** November 2026, in `mixpanel-2-latest.min.js` (2.85.0) and live on a local
page with a placeholder token: two page views per route change after a second copy; the stale
event sent after a re-grant when the queue was left in localStorage; the `$delete` request sent
within 10 ms with batching stopped, and only after the re-grant without.

**How to re-check.** Load the library with consent given and `track_pageview:
"url-with-path"`, remove its `<script>` and `window.mixpanel`, load it again and change the
path with `history.pushState`: one `$mp_web_page_view` per change means the double count is
gone and withdrawal could remove the script. Then, on one copy, call `identify("x")`,
`stop_batch_senders()` and `opt_out_tracking()`: a `POST /engage/` with `$delete` must follow
at once, and nothing else until `opt_in_tracking()`.

## LinkedIn Insight Tag (`sdk/scripts/src/linkedin-insight.ts`)

`lintrk` accepts two commands, `track` for conversions and `setUserData` for enhanced matching, and
anything else is reported as an invalid command: the script has no consent API. The behaviour below
comes from `insight.min.js` and live tests.

**What we rely on.** Removing the script does not stop it. Once it starts, shortly after its first
request returns, it wraps `history.pushState` and `replaceState`, listens for hash changes, back and
forward, clicks and focus, and sends page visits, clicks and time on page to
`px.ads.linkedin.com/wa/` until the page unloads, with one last beacon on unload. Each report reads
the partner ids from the page globals when it is sent, so with them removed it carries `pids: []`.
`lintrk` sends `/collect` conversions whatever happens to the script, so the integration swaps it
for a stand-in; each real `lintrk` call also re-creates the `li_adsId` key. Calls queued in the
snippet's `lintrk.q` are replayed when the script runs, so a withdrawal during the download hides
the queue behind the stand-in and nothing queued is sent; the script's own page-load request still
goes out, without a partner id. `setUserData` hashes the email with SHA-256 in the browser, stores
the hash as `li_hem` and adds it as `hem` to every later report. An empty email, `setUserData` with
`email: ""`, sends nothing and sets it back to null for the rest of the page, but leaves `li_hem`
and re-creates `li_adsId`, so the integration calls it before deleting both. The click id from a
`?li_fat_id=` landing stays in the script's memory after its cookie is deleted and is still sent in
reports until the next page load. Conversions go to `px.ads.linkedin.com/collect` with `pid` and
`conversionId` in the query, and `_linkedin_event_id` is read for the page-load request only. The
tag writes `li_fat_id` for 30 days and `li_giant` for 7 days on the widest parent domain that
accepts them, and keeps `li_adsId` in localStorage, or in a 180-day cookie when storage is blocked.
The script reads no Global Privacy Control or Do Not Track signal.

**Why not LinkedIn's internal switch.** The script carries an undocumented
`window.ORIBILI._DEBUG.disableScript()` that stops its reports. It is not part of LinkedIn's
documented API, and it is only created after the script's first request returns, well after the load
event. The integration does not use it; the opt-in `reloadOnRevoke` reloads the page instead.

**Last checked:** December 2026, in `insight.min.js` (script version 1000050, last modified 17
November 2026) and live in Chromium on a local page with a placeholder partner id, through the built
integration: after a withdrawal, page changes and clicks still sent reports with `pids: []` and
`hem: null`, but with the click id; no `/collect` followed a conversion call; and `li_adsId`,
`li_hem` and `li_fat_id` stayed deleted. At times LinkedIn has served `insight.min.js` as a small
loader that picks `insight.old.min.js` or `insight.beta.min.js` by partner id and adds it after its
own load. The stand-in assumes the full script: a script that arrives later replaces
`window.lintrk`, although the helpers still drop calls.

**How to re-check.** On a page with a placeholder partner id and consent given, call
`linkedinSetUserData({ email })`, withdraw, then call `window.lintrk("track", { conversion_id: 1 })`
and change the path with `history.pushState`. No `GET px.ads.linkedin.com/collect` may follow, and
each `POST /wa/` body (gzip, then base64) must show `pids: []` and `hem: null`. A report with the
partner id or a hash means LinkedIn now keeps them in memory, and the withdrawal needs a reload.
Also check that `insight.min.js` is still the full script, not a loader.

## Reddit Pixel (`sdk/scripts/src/reddit-pixel.ts`)

`rdt` accepts four commands, `init`, `track`, `disableFirstPartyCookies` and
`enableFirstPartyCookies`: the script has no consent or stop command. The `optOut` init option only
adds `opt_out=1` to each event; sending, cookies and page scanning go on. The behaviour below comes
from `pixel.js` and a closed browser lab.

**What we rely on.** `pixel.js` adds `sendEvent` to whatever `window.rdt` is, then sends the calls
in `window.rdt.callQueue`; with no queue it throws there and starts nothing. Every send, from our
helper, site code, events set up in Reddit's Events Manager and its page scanner, goes through
`window.rdt`, so swapping it for an empty function stops all of them: after the swap, route changes,
typed and pasted emails, dashboard clicks and direct calls sent nothing. A reference to the real
`rdt` kept elsewhere still sends and can rewrite cookies. The stand-in must stay empty: one that
copies `sendEvent` and `config` silences the page errors, but lets the scanner write `_rdt_em` again
after the deletion. `disableFirstPartyCookies` deletes the cookies and stops writing them; it only
works when called on the real `rdt`, so it goes first. Removing the script tag changes nothing. The
script keeps running after the swap: its timers and scanner throw `window.rdt.sendEvent is not a
function` and `Cannot set properties of undefined (setting 'auto_em')` where dashboard events or
automatic matching are set up. Loading `pixel.js` a second time doubles every dashboard event, so a
re-grant puts the real `rdt` back and calls `enableFirstPartyCookies`. The cookies `_rdt_uuid`,
`_rdt_cid`, `_rdt_em` and `_rdt_pn` are written for 90 days on the widest parent domain, Secure and
SameSite=Strict; `_rdt_cfg` stays in sessionStorage after the cookies are turned off. When `fetch`
fails, an event is sent again as a `GET alb.reddit.com/rp.gif` image, so blocking `fetch` does not
stop it. `dpm`, `dpcc` and `dprc` passed to `init` go with every event. The script reads no Global
Privacy Control or Do Not Track signal.

**What the pixel collects by itself.** On start it fetches its config from
`pixel-config.reddit.com`. The config can switch on automatic matching, which reads email addresses
and phone numbers from shown text, prefilled, typed, pasted, hidden and password fields, and sends
them hashed with the next event; no init option turns it off. Every event carries the page address,
keeping only the `rdt_cid` and `utm_*` parameters, and the previous page address; the config can add
the page title, description, Open Graph and structured data. Before consent nothing is stored, but a
pixel started on the page after an ad landing, reached by a full page load, reads the click id from
the referrer and stores `_rdt_cid`; after a client-side route change it is lost. Reddit's servers
answer events with a third-party `rbu` cookie on `.reddit.com` for 390 days (seen on live sites, not
in the lab).

**Last checked:** December 2026, in `pixel.js` (build `rdt_ee540af4`) and in a closed browser lab in
Chrome with a made-up pixel id, every Reddit request answered locally, the deciding runs repeated in
a fresh session, then through the built integration with the real `pixel.js`, every dashboard
feature on: nothing before consent, nothing after a withdrawal, exactly one event per action after a
re-grant. Not checked against Reddit's servers: what they do with `opt_out`, Limited Data Use and
the hashed values.

**How to re-check.** On a page with a placeholder pixel id and Reddit's requests answered locally,
give consent, then run the integration's withdrawal and change the route, type an email into a
field, and call `window.rdt("track", "Purchase")`. No request may reach `alb.reddit.com`, and no
`_rdt_` cookie may come back. Then re-grant and click once: exactly one event per action.

## Vercel Web Analytics (`sdk/scripts/src/vercel-analytics.ts`)

The site loads Vercel's script with Vercel's own `@vercel/analytics` package; the integration only
answers `vercelBeforeSend`. `beforeSend` is documented by Vercel; the details below are not.

**What we rely on.** The hosted `script.js` (served at `/_vercel/insights/script.js` on a Vercel
deployment, script version 0.1.3) calls the current `beforeSend` for every page view (first load,
`history.pushState`, back and forward) and every custom event at the moment it sends, and drops the
event when it returns `null` or `false`. It keeps one `beforeSend`: every `inject()`, `<Analytics
beforeSend>` or `injectAnalytics()` call replaces it. Nothing unloads the script, and `window.vai`
stops a second copy from starting, so `beforeSend` is the only way to stop it. Normal use sets no
cookie and writes no browser storage; only `identify` and `group` (2.1 pre-releases) keep the ID in
localStorage `__va_attribution` until `reset`. One command, `va("enableCookie")`, skips `beforeSend`
and asks `/_vercel/insights/session` to set a first-party `vc-session-id` cookie (HttpOnly, 400
days); no version of the npm package sends it. Before 2.1, `track()` before `inject()` is dropped;
the 2.1 pre-releases queue it (and `identify`, `group`), and the queue runs before the `beforeSend`
that `inject()` adds after it. The production script exits at once when `navigator.webdriver` is set
or the user agent contains `Headless`.

**Why the docs wait for `integrationsReady`.** The integration is set up after the lazily loaded
integrations chunk. For a returning visitor whose browser has cached Vercel's script, the script
ran about 2 ms after `inject()` and the integration about 50 ms after start, so the first page view
was dropped every time (8 of 8 loads). Waiting for `integrationsReady` before starting Vercel sent
it every time, also with the chunk held back by 1.5 s.

**Last checked:** December 2026, live on a Vercel deployment in Chromium with `navigator.webdriver`
and the user agent overridden, through the built integration and `inject()` from
`@vercel/analytics` 2.0.1: before consent and after a withdrawal, page views, route changes and
custom events reached `beforeSend` and no request was sent; after consent each sent one
`POST /_vercel/insights/view` or `/event`; no `Set-Cookie` on the script, view or event responses.
Not checked in Firefox or Safari.

**How to re-check.** On a Vercel deployment with Web Analytics on, override `navigator.webdriver`,
inject with `beforeSend: () => null`, then call `history.pushState` to a new path and
`va("event", { name: "x" })`: no request may reach `/_vercel/insights/view` or `/event`. Swap in
`(e) => e` and repeat: both are sent. Also check that the npm package still never sends
`enableCookie`.

## Vercel Speed Insights (`sdk/scripts/src/vercel-speed-insights.ts`)

The site loads Vercel's script with Vercel's own `@vercel/speed-insights` package; the integration
only answers `speedInsightsBeforeSend`. `beforeSend` is documented by Vercel; the details below are
not.

**What we rely on.** The hosted `script.js` (script version 0.1.3) is served at
`/_vercel/speed-insights/script.js` and sends to `/_vercel/speed-insights/vitals`; a Next.js app
built on Vercel gets a random path instead, such as `/4b2ba749ad03c978/script.js` and `.../vitals`.
It calls the current `beforeSend` for each report at the
moment it sends, with `{ type: "vital", url, route, navigationType }` and no metric name, and drops
the report when it returns any falsy value. A `beforeSend` that throws does not drop: the batch is
kept and sent later. An async `beforeSend` gates nothing, because a promise is truthy. Only the
returned `url` is used. It keeps one `beforeSend`, and a later registration replaces it without a
signal; the package's `injectSpeedInsights()` registers it only when it adds the script, so a
second call changes nothing. Nothing unloads the script and nothing else stops it, so `beforeSend`
is the only stop. It sets no cookie and writes no localStorage, sessionStorage or IndexedDB. The
production script exits at once when `navigator.webdriver` is set or the user agent contains
`Headless`; the development script never sends and does not log dropped reports.

**Why the gate stays closed until the next page load.** Reports measured while the gate is closed
but not yet sent stay in the script and go out once it opens again. With no flush during a
withdrawal (no tab hide, no 30-second timer, no page leave), the first request after a new grant
carried an in-app route the visitor opened only while consent was off. No clean way to empty the
script at withdrawal was found, so the integration keeps the gate closed for the rest of the page.
The engine calls `silence()` on a withdrawal and also when the SDK is stopped for a restart, so the
integration closes the gate only when consent is really off.

**The page where the visitor accepts.** Started after a grant in the middle of a page, the script
reports the past: TTFB and FCP at once, then LCP, CLS and INP at the next tab hide or page leave.
INP covers the page's first input and slow inputs made before the start: their duration, pointer or
keyboard, and for typing the field's selector, never the keys. The integration cannot filter this,
because `beforeSend` is not told which metric it judges; the docs say so instead.

**Last checked:** December 2026, first in a local browser lab (the hosted script, unchanged, served
from a local stand-in to Chrome 158, repeated with a second, independent set of scripts), then live
on a Vercel deployment of a Next.js 16.5 app with `@vercel/speed-insights/next` 2.1.1 and the built
integration, in Chrome with `navigator.webdriver` and the user agent overridden. Live: nothing before
a decision; reports after accepting; none after a withdrawal, nor after accepting again on the same
page, while the same flush triggers did send with consent; reports again after a reload, with
`route: "/blog/[slug]"` on a dynamic page. No `Set-Cookie` on the script or `vitals` responses, no
browser storage. Speed Insights was not enabled in that project, yet both paths answered 200; the
dashboard was not checked. Not checked in Firefox or Safari.

**How to re-check.** On a page with the hosted script, override `navigator.webdriver`, register
`beforeSend: () => null` and switch to another tab: no request may reach `vitals`. Swap in `(d) => d`, click once and switch tabs again: only
reports measured after the swap are sent.

## Plausible Analytics (`sdk/scripts/src/plausible.ts`)

The integration loads Plausible's per-site `pa-…` script, or calls the site's own
`@plausible-analytics/tracker` package, and passes `init` a `transformRequest` gate.
`transformRequest` is documented by Plausible; the details below are not.

**What we rely on.** The per-site script starts nothing until `plausible.init()` is called: it only
exposes `init`, and starts by itself only when Plausible's inline snippet stored options in
`plausible.o`. Once `window.plausible.l` is set it skips any later `init`, so with Plausible's own
snippet left on the page our `init`, and our gate, would be skipped; the integration refuses to
start then. The npm package's `init` throws on a second call. Every page view, outbound link,
file download, form submission, tagged event and custom event passes through `transformRequest`
and is dropped, with `Ignoring Event: transformRequest` logged, when it returns a falsy value.
Engagement events (scroll depth and time on page, sent when the tab is hidden or loses focus and at
each in-app page change) do not: `engagement.js` sends them directly. They stop only while the
current page view is marked ignored: a page view dropped by `transformRequest` sets
`currentEngagementIgnored`, and no engagement is sent until a page view goes through again. Calling
`track("pageview")` first sends one engagement for the time measured so far, then marks the page
ignored. So withdrawal closes the gate and calls `track("pageview", {})` once, and a re-grant counts
again from the next page view, with nothing from the withdrawn time. Removing the script tag stops
nothing: the history patch, the click, submit, scroll, visibility and focus listeners and the
`ResizeObserver` stay. Plausible's inline snippet queues calls in `plausible.q` and the script sends
them when it starts, so the integration never creates `window.plausible` before consent. Options
passed to `init` override the per-site script's built-in settings (`endpoint`, `outboundLinks`,
`fileDownloads`, `formSubmissions`), except `domain`; the built-in `endpoint` is Plausible's own, so
a proxied script needs `endpoint`. Plausible writes no cookie, localStorage, sessionStorage or
IndexedDB; it only reads `localStorage.plausible_ignore`. It reads no Global Privacy Control or Do
Not Track signal, and ignores `localhost` and browsers with `navigator.webdriver` unless
`captureOnLocalhost` is set.

**What Plausible collects by itself.** Each event carries the full page address, query string and
hash included (Plausible drops most query parameters on its server), the full referrer and the
domain. Engagement adds scroll depth and engaged time, read from the viewport height, scroll
position and document height. No screen size. Plausible counts visitors on its servers from a
daily salted hash of IP address, user agent and domain. Outbound link clicks, file downloads and
form submissions follow the site's Plausible settings or the `init` options; elements with a
`plausible-event-name=` class send tagged events in every setup.

**Last checked:** December 2026, in the tracker source (`tracker/src` on GitHub, last changed in
August 2026, tracker version 37) and the npm package 0.4.7, then in a closed browser lab in headless
Chrome with `navigator.webdriver` overridden and every Plausible request answered locally, through
the built integration: once with plausible.io's own per-site script (downloaded on 11 December 2026
and served under a made-up id), once with the npm package. Both runs: nothing before consent (no
script, no `window.plausible`, the npm package not downloaded); after accepting, one page view, then
page views, outbound links, downloads, tagged events, form submissions, custom events and
engagement; at a withdrawal after 3.2 s on the page, exactly one engagement event and no page view;
while withdrawn, nothing through 6.4 s, two tab hides, a scroll, a route change, outbound, download
and tagged clicks, a form submit, `plausibleEvent` and a direct `window.plausible()` call; after
accepting again on the same page, nothing until the next route change, which sent one page view,
then engagement resumed; an SDK restart with consent still granted sent nothing and loaded and
initialised nothing again. No cookie or storage from Plausible at any point. Not checked: Firefox
and Safari, real tab switches (visibility was simulated), and whether Plausible's servers set
cookies.

**How to re-check.** On a page served from a real hostname, with `navigator.webdriver` overridden
(or `captureOnLocalhost: true`) and `/api/event` answered by a local stub, load the current `pa-…`
script and call `plausible.init({ transformRequest: (p) => (window.gate ? p : null) })` with
`window.gate = true`. Scroll and wait 3 s, then set `window.gate = false` and call
`plausible("pageview")`: at most one `engagement` request may follow. Wait 3 s, hide and show the
tab, scroll, `history.pushState` to a new path and call `plausible("x")`: no request may reach the
stub. Set `window.gate = true` and push another path: exactly one `pageview`. If engagement events
keep arriving after the gate closes, the stop no longer works. Also check that a second
`plausible.init()` still does nothing while `window.plausible.l` is set.

## Amplitude (`sdk/scripts/src/amplitude.ts`)

The integration loads Amplitude's Browser SDK 2 from the versioned CDN file
`analytics-browser-2.52.0-min.js.gz`, or from the site's own `@amplitude/analytics-browser`. The
CDN file is byte-identical to the npm build `lib/scripts/amplitude-min.js`, and its sha384 hash is
the one in Amplitude's own snippet for that version. The behaviour below comes from the 2.52.0
and 2.53.0 sources and a closed browser lab.

**What we rely on.** `init` writes the `AMP_<first 10 characters of the key>` cookie (device ID,
session, `optOut`, 365 days, on the widest writable parent domain) even with `optOut: true`, so
the integration never calls `init` without consent. A stored `optOut` wins at the next `init`
unless `init` passes `optOut`, so the integration always passes `optOut: false`. At `init`
Amplitude sends the events it finds in localStorage `AMP_unsent_<key10>` without checking its
opt-out, and it reuses the device ID of an opted-out record; the integration keeps what Amplitude
stored only when the identity record exists and is not opted out, and otherwise deletes it all.
`setOptOut(true)` drops new events when they are dispatched, but events already accepted are
still processed and sent, and that writes the cookie and `AMP_unsent_` again after a cleanup in
the same tick; `flush()` settles once they are sent, so the integration deletes everything once
more then, and only then reloads with `reloadOnRevoke`. Opted out, the automatic plugins keep
writing: route changes rewrite `AMP_URL_INFO` and `AMP_PAGE_VIEW`, and an automatic event after
the 30-minute session ends rewrites the cookie. `remove(name)` stops them; the 11 names come from
`browser-client.js`, and Amplitude logs a warning for each one that was never added (6 with the
default settings). They cannot be added back, because their factories are not exported, so a
re-grant calls `reset()` and `setOptOut(false)` and adds the site's own plugins again; automatic
tracking returns on the next page load. Removed and added again, the Session Replay plugin picks
up the new device ID; after `reset()` alone it kept the old one. `setUserId()`, `setDeviceId()`,
`reset()` and `extendSession()` write the cookie even while opted out, so after a withdrawal only
the helpers are safe. The CDN script copies the SDK onto the existing `window.amplitude` object
and runs its `_q` when `invoked` is set; it reads `_iq` too. Deleting the `AMP_diagnostics_<key10>`
database waits while Amplitude keeps it open, and completes when the page unloads. Nothing in the
SDK reads Do Not Track, Global Privacy Control, `navigator.webdriver` or a headless user agent.

**What Amplitude collects by itself.** With no options: page views on the first page and on every
URL change, sessions, form starts and submits, file downloads, and campaign attribution (UTM tags
and click IDs such as `gclid`, kept in the `AMP_MKTG_<key10>` cookie for 365 days). Each event
carries the page URL and `ip: "$remote"` unless `trackingOptions.ipAddress` is `false`. Remote
configuration is on by default: every `init` fetches `sr-client-cfg.amplitude.com/config/<key>`,
and the project's settings can turn on more autocapture and Session Replay, or loosen replay
masking, without a deploy (`remoteConfig: { fetchRemoteConfig: false }` turns that off). Session
Replay records nothing unless `sampleRate` or the project setting turns it on; at opt-out it
uploads once more what it recorded with consent.

**Last checked:** 11 December 2026, in the 2.52.0 npm tarball and CDN file and the 2.53.0
sources, and in a closed browser lab: system Chrome, headless, the built integration bundled with
the built core, the real CDN file, a made-up key, every Amplitude request answered locally.
Nothing before consent. Accept: one script, the cookie and the first events. Withdrawal: an event
accepted in the same tick was sent once, then no `AMP_` cookie, local or session storage entry
remained; route changes, form typing, helper calls and a simulated session expiry (`Date.now`
moved 31 minutes ahead) wrote and sent nothing. Re-grant on the same page: a new device ID, no
user ID, no second script, one event per helper call. With `reloadOnRevoke` the reloaded page held
nothing, the diagnostics database included. A leftover `AMP_unsent_` with no identity record, or
with an opted-out one, was not sent on the next page; a consented visitor's was. A restart with
consent still granted loaded and initialised nothing twice. Session Replay uploaded once at
withdrawal, nothing while withdrawn, and with the new device ID after a re-grant. The npm path
(the package's own build loaded as a module) behaved the same. Not checked: Amplitude's servers,
an EU key, Firefox and Safari.

**How to re-check.** On a page with a made-up key and every `*.amplitude.com` request answered
locally, accept, then call `amplitudeTrack()` and withdraw in the same tick. A second later no
`AMP_` cookie or storage entry may remain. Change the route, type into a form, call the helpers
and move `Date.now` 31 minutes ahead: no request and no write. Re-grant and call `amplitudeTrack()`
once: one event with a new device ID and no second script. Before bumping the pinned version,
check the plugin names in its `browser-client.js` and the integrity hash in its snippet against
the downloaded file.

## Sentry (`sdk/scripts/src/sentry.ts`)

The site starts Sentry with its own `Sentry.init`; `sentryOptions()` adds consent gates to the
options, and `sentry()` and `sentryReplay()` open and close them. The hooks are documented Sentry
options; the details below are not.

**What we rely on.** `beforeSend`, `beforeBreadcrumb`, `beforeSendLog` and `beforeSendMetric` are
read from the client's options for each item, and `null` drops it; `tracesSampler` is called for
each new root span, and adding one turns tracing on, so it is added only when the site set
`tracesSampler` or `tracesSampleRate`. The tracing integrations (`browserTracingIntegration` in
10.67, `fetchTracingIntegration` and `xhrTracingIntegration` in 11) keep a reference to
`tracePropagationTargets` and match every request against that same array, so emptying and
refilling our array switches the `sentry-trace` and `baggage` headers. A list replaces Sentry's
same-origin default; `/^\//` reproduces it, because Sentry also matches a same-origin request's
path. `integrations` given as a function receives Sentry's defaults, and Sentry runs `setup` and
then `afterAllSetup` in list order, so our integration, placed last, gets the client and sees
Replay's sampling decision. `client.on("beforeEnvelope")` is called with the envelope that is then
sent: replacing its item list changes what is sent, and an envelope left empty is not sent. While
the gate is closed this drops what no hook can: `session` and `sessions` (`beforeSendSession` cannot
drop), `client_report`, and `span`, `transaction`, `profile` and `profile_chunk` items of a trace
sampled before a withdrawal; in the lab a click after the withdrawal added a `Click` and a `Layout
shift` span to the page-load trace. Replay calls the transport directly and never reaches this
hook. `dataCollection`, IP inference (`infer_ip`), `sendClientReports` and the integration list
are fixed when the client is built; a field left out of a given `dataCollection` means "collect
everything" in 10.67 and 11. In 10.67, `httpContextIntegration` ignores `dataCollection` and puts
the full URL, `Referer` and `User-Agent` on every error event, so `beforeSend` strips them itself.
`BrowserSession` added with `client.addIntegration` after start runs as on a fresh page: a session
is started and sent once the page is idle. It defaults to `lifecycle: "route"` in 10.67 (a new
session on every route change) and `"page"` in 11; both send again when the user id changes.
Replay added with `client.addIntegration` reads `replaysSessionSampleRate` and
`replaysOnErrorSampleRate` from the client options and samples; `getRecordingMode()` returns the
decision. `stop({ flush: false })` (10.67 and later) stops without the final upload and deletes
`sentryReplaySession`; `start()` and `startBuffering()` begin a new recording with a new id and
ignore the sample rates. A second `replayIntegration()` instance throws, so a re-grant reuses the
first.

**What Sentry collects by itself.** An error report carries the user set with `setUser`, the page
address with its query, `User-Agent`, breadcrumbs (console lines, clicks, fetches, navigation) and,
when `dataCollection.userInfo` is on (the 11 default), an instruction to Sentry's servers to infer
the IP address. A session carries the user id and, with `userInfo`, the IP placeholder. Spans carry
the address and web vitals. Replay records the page with text and inputs masked by default and
keeps `sentryReplaySession` in sessionStorage. The first replay upload after a grant in the middle
of a page holds `performanceSpan` entries measured before consent: the page-load navigation with
its full address, resource timings, and LCP, CLS and INP. Replay's only filter,
`beforeAddRecordingEvent`, is an option of `replayIntegration()`; reaching it on the site's
instance needs Sentry's private `_initialOptions`, so the integration does not filter and the docs
say so. In the lab, a filter set there that drops `performanceSpan` events starting before the
grant removed the navigation and web-vital entries in both versions. On a page that started with
consent, counts of items dropped while consent was off go out in a `client_report` after a new
grant (seen: one span). The feedback widget sends a `feedback` envelope when the visitor submits
it, consent or not.

**Last checked:** December 2026, against `@sentry/browser` 11.26.0 and 10.67.0 from npm, in a
closed browser lab (Chrome 158 headless, made-up DSN, every ingest request answered locally), with
the built `sentryOptions()` and the built integrations in two separate bundles, in `"stop"` and
`"minimal"` mode. In both versions: before consent nothing was sent in `"stop"` mode, and in
`"minimal"` mode only error events without user, query string, fragment, headers or breadcrumbs,
with `infer_ip: "never"`; no session, client report, span, transaction or replay, no
`sentry-trace` header and nothing stored. A grant in the middle of the page sent the visit report,
errors, spans (11) or a transaction (10.67), logs, metrics and replay uploads, and added the
headers. With consent stored on an earlier page, the error thrown right after `Sentry.init`, before
any CookieYes code ran, and the page-load trace were sent. After a withdrawal no request was sent
while the page changed route, changed the user, clicked, threw and hid the tab; in 10.67 Sentry
tried to send three visit reports in that time, and the envelope filter dropped them. In
`"minimal"` mode a
page that started without consent went on sending stripped errors, and one that started with
consent sent none. A new grant resumed everything with a new replay id. Also checked in a
Next.js 16.2.11 app (Turbopack) with `@sentry/nextjs` 11.26.0, a wizard-style
`instrumentation-client` and the packed packages: the same results, including the
`instrumentation-client` error of a returning visitor. Not checked: what Sentry's servers do with
`infer_ip: "never"`, Firefox and Safari, profiling, the feedback widget and the Loader Script.

**How to re-check.** On a page with a made-up DSN and Sentry's ingest answered locally, start Sentry
with `sentryOptions()` and the CookieYes runtime with `sentry()` and `sentryReplay()`, with tracing,
Replay and a release set. Before consent, throw an error, click, fetch a same-origin URL and hide
the tab: no ingest request in `"stop"` mode, and only error events without `user`, query string,
headers or breadcrumbs, with `infer_ip: "never"`, in `"minimal"` mode; no `sentry-trace` header on
the fetch. Accept: a session, the error, spans or a transaction, and replay uploads. Withdraw, then
change the route, change the user with `setUser`, click, throw and hide the tab: no ingest request
(`"stop"`) and `sentryReplaySession` gone. Accept again: everything resumes with a new replay id.

## X (Twitter) Pixel (`sdk/scripts/src/x-pixel.ts`)

`twq` accepts five commands, `init`, `track`, `config`, `event` and `set`: the script has no consent
or stop command. The behaviour below comes from `uwt.js` and a closed browser lab.

**What we rely on.** `uwt.js` adds `exe` to whatever `window.twq` is, then sends the calls in
`window.twq.queue`; with no queue it throws there and starts nothing. Every call the site or our
helper makes goes through `window.twq`, so swapping it for an empty function stops them: after the
swap, direct calls, helper calls and route changes sent nothing. Removing the script tag changes
nothing. But the script keeps its own listeners: on tab hide and page hide it sends an
`auto_page_leave` event, every `dataLayer.push({ event })` becomes a `gtm_<event>` event, and both
carry the SHA-256 of any email, phone number or first name typed into form fields, even after the
swap. Each send also writes its cookies again, including during the unload of a reload, so a reload
alone leaves them behind. After a `?twclid=` landing the script also rewrites `_twclid` once after 5
seconds and every 10 seconds for 2 minutes whenever it is missing. The integration therefore deletes
the cookies again on `visibilitychange` and `pagehide` while consent is withdrawn; its listeners are
on `window`, so they run after the script's. The script has undocumented `twq("set", "<feature>",
"false", id)` switches and a `twq.dontSetCookie` flag that stop most of this; the integration does
not use them. The cookies `_twpid`, `_twsid` and `_twclid` (after a `?twclid=` landing) are written
for 390 days on the widest parent domain, Secure and SameSite=Strict; nothing goes to local or
session storage. Every event goes twice, as an image request to `t.co/1/i/adsct` and to
`analytics.twitter.com/1/i/adsct`; page-leave events go by `sendBeacon` to
`analytics.twitter.com/i/adsctp`. Email and phone passed to `event` leave the browser only as SHA-256
hashes of the value as given, so the helper lowercases an email first. `restricted_data_use:
"restrict_optimization"` in `config` is sent with every event and stops the form reading;
`hide_page_location` set before `config` empties the page address. The script reads no Global
Privacy Control signal and only copies Do Not Track into its device string. It does not count
route changes by itself; `twq("event", id)` sends one with the new address.

**Last checked:** December 2026, in `uwt.js` version 2.4.14 (last modified 8 December 2026) in a
closed browser lab in headless Chrome with made-up pixel ids, every request answered locally and
every host name blocked from resolving, so nothing reached X. Not checked against X's servers: what
they do with Restricted Data Use and the hashed values.

**How to re-check.** On a page with a placeholder pixel id and X's requests answered locally, block
host resolution as well: Playwright does not intercept requests sent while a page unloads. Give
consent, type an email into a form field, run the integration's withdrawal, then call
`window.twq("event", "tw-x-y")`, change the route, push to `dataLayer`, hide the tab and reload. No
request may follow except `auto_page_leave` and `gtm_` events, and no `_tw` cookie may be left after
the reload. A request on a direct call, or a cookie after the reload, means the script changed and
the withdrawal needs a new look; the page-leave and dataLayer events stopping would mean the
integration can say so.

## Crisp (`sdk/scripts/src/crisp.ts`)

`$crisp` takes `set`, `get`, `is`, `do`, `on`, `off`, `config` and `safe` commands, and none of them
unloads the widget. The behaviour below comes from the loader and live runs against a test
workspace.

**What we rely on.** The loader `l.js` reads `CRISP_WEBSITE_ID`, `CRISP_TOKEN_ID`,
`CRISP_RUNTIME_CONFIG`, `CRISP_COOKIE_DOMAIN`, `CRISP_COOKIE_EXPIRE` and `CRISP_READY_TRIGGER` when it
runs, then adds the client module, which fetches the website's settings from `client.crisp.chat`
and opens a socket.io WebSocket to `client.relay.crisp.chat`. The loader skips browsers whose user
agent says `HeadlessChrome`. The loader's own load event comes about two seconds before Crisp writes
its session cookie, and the documented ready callback about one second after that; when the client
starts it replaces `window.$crisp` with its own object, so swapping `$crisp` before then changes
nothing. That is why the integration applies a withdrawal again from `CRISP_READY_TRIGGER`. After
Crisp is ready, `do chat:close` and `do chat:hide` hide it, an empty queue in place of `$crisp`
stops every call, and the cookie and storage keys stay deleted (route change, tab hide, 25 seconds).
A withdrawal while the chat window is still opening is different: Crisp writes
`crisp-client/socket/<website id>` after the clean-up (seen in a test app in December 2026), so the
integration deletes Crisp's cookies and storage again when the page is hidden or left.
Removing the widget's root or the script changes nothing: Crisp puts back an empty hidden root. The
WebSocket stays open until the page unloads, and every route change still sends `session:device`
with the page address and title. `do session:reset` closes the socket and starts a new session with
a new cookie, so it is not a stop. Loading `l.js` again on the same page does nothing; putting the
real `$crisp` back and calling `do chat:show` brings the same chat back. Right after load Crisp
writes `crisp-client/session/<website id>` (URL-encoded) on the widest parent domain for 182 days,
Secure and SameSite=Lax, and `crisp-client/session/<website id>` and `...:e` in localStorage; once
the chat is opened, `crisp-client/socket/<website id>` for 2 days. With Total Privacy Mode on, the
script and both settings requests still load, but no session, cookie, storage or WebSocket starts
until the chat is opened. The widget reads no Global Privacy Control or Do Not Track signal for the
session.

**The visitor's details.** The client sends whatever is queued in `$crisp` when it starts, so
details queued before a withdrawal would still reach Crisp. The integration therefore passes
`crispIdentify()` details and `crispEvent()` events only from the ready callback, and only with
consent. Checked against the test workspace with the built integration: withdrawing 50 ms or 300 ms
after accepting sent no email, phone or event, while without a withdrawal all of them arrived right
after the ready callback. `CRISP_TOKEN_ID` is read by the loader as soon as it runs, tens of
milliseconds after the grant, so a withdrawal in the first seconds cannot stop the token; the
integration still deletes it at once.

**Last checked:** December 2026, crisp-client v4.20.3 (client revision `a988d20`) in headless
Chrome against a free test workspace, with every host except `*.crisp.chat` blocked from resolving,
with Total Privacy Mode off and on. Not checked: Firefox and Safari, and what Crisp's servers keep.

**How to re-check.** On a page with a test workspace's website id and only `*.crisp.chat` allowed,
load Crisp, wait for it to be ready, run the integration's withdrawal, change the route and hide
the tab. No `crisp-client` cookie or storage key may come back, and the chat must stay hidden; only
`session:device` frames may still go over the open WebSocket. Then withdraw 50 ms after granting,
before Crisp is ready: once it is ready, nothing may be left. If Crisp gains a documented way to
close its connection, the withdrawal can use it and stop recommending `reloadOnRevoke`.

## Cloudflare Zaraz (`sdk/scripts/src/cloudflare-zaraz.ts`)

The bridge adds no script unless `loadMode: "after-consent"` is set, and calls only Zaraz's
documented consent API. Unlike the other
sections, the behaviour below comes from Cloudflare's developer docs, not from a live run: it has
not been checked on a site with Zaraz.

**What we rely on.** `zaraz.consent.APIReady` and the `zarazConsentAPIReady` event say when the API
can be used; `zaraz.consent.purposes` lists the purposes with their ID and name;
`zaraz.consent.set({ id: boolean })` sets them and `getAll()` reads them back. A tool with a purpose
runs only while that purpose is granted, and a tool without one runs for every visitor. With
"Automatic Pageview Tracking" off, Zaraz sends no page view on load until `zaraz.track("Pageview")`
is called, which Cloudflare suggests for custom consent tools; `sendPageview` relies on this to
send no page view before the bridge has set the purposes. `zaraz.consent.sendQueuedEvents()` sends
page views held back for lack of consent. `zarazConsentChoicesUpdated` fires when the visitor
changes their choice in Zaraz's own modal. `zaraz.set("google_consent_update", { ... })` passes
Google's signals to the GA4 and Google Ads tools. With "Auto-inject script" off, Zaraz loads from
`/cdn-cgi/zaraz/i.js` with `referrerpolicy="origin"`. Zaraz keeps consent in a first-party cookie
(`cf_consent` unless renamed) that maps purpose IDs to `true`, `false` or nothing.

**Not documented, so the bridge does not rely on it.** How the purpose list is keyed and whether a
name is plain or per language (one public example reads `name.en`): the bridge takes the ID from
each purpose when it has one and shows either name form. Whether `set()` writes the cookie at once,
the cookie's domain and lifetime, and when Zaraz reads it on load: there is no cookie-fixing snippet
before Zaraz, so on the first page load after the CookieYes choice changes, Zaraz may start from the
older choice until the bridge runs. Whether the change event also fires for `set()` calls: the
put-back compares Zaraz with the last update on a microtask, so its own writes are never counted,
and it stops after three put-backs a page. Whether held page views include earlier pages:
`replayQueuedEvents` is off by default. Whether route-change page views of a single-page app still
fire with "Automatic Pageview Tracking" off, and what Zaraz itself sends or stores before any
purpose is granted.

**Last checked:** December 2026, against Cloudflare's Zaraz developer docs (Consent management,
Consent API, Settings, Google Consent Mode, Load Zaraz manually). Not checked on a live site.

**How to re-check.** On a test site with Zaraz, Consent Management on and one test tool per purpose
that sends to an address you control, run the bridge and check: what Zaraz sends on load when its
cookie still grants a purpose that CookieYes does not; whether `set()` updates the cookie at once;
the cookie's name, domain and lifetime; whether held page views survive a page change and whether
`sendQueuedEvents()` sends them once; whether `zarazConsentChoicesUpdated` fires for `set()`;
whether route changes still send page views with "Automatic Pageview Tracking" off; which cookies
the tools set and whether page code can delete them; and what Zaraz sends before any purpose is
granted. If held page views turn out to be per page, `replayQueuedEvents` can default to on.
