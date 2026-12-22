/* ABIPESCA Conecta — Web Push handlers, imported by the generated sw.js (workbox.importScripts).
 * Payload (specs/013-member-alerts/contracts/alerts-api.md):
 *   { "title": "ABIPESCA", "body": "...", "url": "/app/news/slug | /app/alerts | https://...", "alertId": 1, "tag": "alert-1" }
 * Plain JS on purpose: it is copied as-is from public/ and runs inside the service worker scope. */
/* eslint-disable no-restricted-globals */

(function () {
  var SCOPE = self.registration ? self.registration.scope : self.location.origin + '/app/';
  var ICON = new URL('icons/icon-any-192.png', SCOPE).href;
  var BADGE = new URL('icons/icon-maskable-192.png', SCOPE).href;
  var FALLBACK_URL = new URL('alerts', SCOPE).href;

  function parsePayload(event) {
    if (!event.data) return {};
    try {
      return event.data.json() || {};
    } catch (e) {
      try {
        return { body: event.data.text() };
      } catch (e2) {
        return {};
      }
    }
  }

  /** Absolute URL of the destination; anything that is not http(s) falls back to the Alerts tab */
  function resolveUrl(url) {
    if (!url || typeof url !== 'string') return FALLBACK_URL;
    try {
      var resolved = new URL(url, self.location.origin);
      if (resolved.protocol !== 'https:' && resolved.protocol !== 'http:') return FALLBACK_URL;
      return resolved.href;
    } catch (e) {
      return FALLBACK_URL;
    }
  }

  self.addEventListener('push', function (event) {
    var payload = parsePayload(event);
    var title = payload.title || 'ABIPESCA';
    var options = {
      body: payload.body || '',
      icon: ICON,
      badge: BADGE,
      tag: payload.tag || (payload.alertId ? 'alert-' + payload.alertId : undefined),
      data: { url: resolveUrl(payload.url), alertId: payload.alertId || null },
    };
    event.waitUntil(self.registration.showNotification(title, options));
  });

  self.addEventListener('notificationclick', function (event) {
    event.notification.close();
    var target = resolveUrl(event.notification.data && event.notification.data.url);
    var inApp = target.indexOf(SCOPE) === 0;

    event.waitUntil(
      (async function () {
        // External link: open it directly (system browser / new tab)
        if (!inApp) {
          if (self.clients.openWindow) await self.clients.openWindow(target);
          return;
        }
        var windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
        for (var i = 0; i < windows.length; i += 1) {
          var client = windows[i];
          if (client.url.indexOf(SCOPE) === 0 && 'focus' in client) {
            var focused = await client.focus();
            var active = focused || client;
            if ('navigate' in active) {
              try {
                await active.navigate(target);
              } catch (e) {
                // Uncontrolled client cannot be navigated: open a new window instead
                if (self.clients.openWindow) await self.clients.openWindow(target);
              }
            }
            return;
          }
        }
        if (self.clients.openWindow) await self.clients.openWindow(target);
      })(),
    );
  });
})();
