# Keynote inline editor

The editor is an optional self-hosted build. GitHub Pages cannot run the save API. Do not enable editing or put a PIN, its hash, or any credentials in the GitHub Pages build. The normal static build retains its original copy.

1. Build with `VITE_KEYNOTE_SERVER=1 npm run build` (set this as an environment variable in PowerShell or the host's build settings).
2. Run `node server/create-pin.mjs` in a private terminal. Save the generated random PIN in your password manager. Store only the verifier in the hosting secret `KEYNOTE_PIN_HASH`. Never commit it, paste it into chat, or prefix it with `VITE_`.
3. Set `KEYNOTE_ORIGIN` to the exact HTTPS origin, and `KEYNOTE_CONTENT_FILE` to a file path on a backed-up persistent volume outside the public asset directory. Start `node server/editor.mjs` behind HTTPS. Use a single process and keep the listener private behind the proxy (default 127.0.0.1). Set `PORT` as needed. Volatile or horizontally scaled hosting needs a shared data store and shared login limits instead of this file-and-process setup.
4. Open `/edit` (redirects to `/Keynote/edit`). Unlock, edit, and save. The matching public page on the same host reads the saved text. Back up the content file before changing hosts. To keep the existing GitHub Pages URL, set KEYNOTE_PUBLIC_SITE_ORIGIN=https://jeremiahmcdowell-xo.github.io on the editor server, then build Pages with VITE_KEYNOTE_PUBLIC_CONTENT_URL set to the editor HTTPS /Keynote/api/content URL. GitHub Pages can then read published copy while all editing remains confined to the new host. The browser falls back to the bundled text if that server is unavailable.

Tests: after building, run `node server/editor.test.mjs` with `KEYNOTE_DIST` pointing to the build directory if not `dist`. Test values are temporary. The login limit is global for this single-owner editor; use an upstream owner-only access gate if the host is public for additional protection against lockouts.

## Cloudflare Worker deployment
Use the existing editor Worker and SQLite Durable Object binding. Build with VITE_KEYNOTE_SERVER=1 and package the generated assets with server/package-worker.mjs. Do not re-create or migrate the existing Durable Object on ordinary updates. Run server/worker.test.mjs against the packaged modules.

Cloudflare Access is required only at /Keynote/approve. Open /edit on the browser you want to use and follow Approve browser. After verifying your owner email once and pressing Approve this browser, the browser has 90 days of approval, and the editor only asks for your four-digit PIN. Approving another browser revokes the previous one. Clearing the site's cookies requires approving it again. Use only a browser you control.

Public Pages reads only the allowlisted website text from /Keynote/api/public-copy. It never receives the PIN, approved browser token, or edit session, and falls back to bundled site copy if the endpoint is unavailable. A successful Save publishes that field. Record the deployed Worker version before making any release so you can roll back without deleting stored text or the PIN.
