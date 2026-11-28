# Keynote inline editor

The editor is an optional self-hosted build. GitHub Pages cannot run the save API. Do not enable editing or put a PIN, its hash, or any credentials in the GitHub Pages build. The normal static build retains its original copy.

1. Build with `VITE_KEYNOTE_SERVER=1 npm run build` (set this as an environment variable in PowerShell or the host's build settings).
2. Run `node server/create-pin.mjs` in a private terminal. Save the generated random PIN in your password manager. Store only the verifier in the hosting secret `KEYNOTE_PIN_HASH`. Never commit it, paste it into chat, or prefix it with `VITE_`.
3. Set `KEYNOTE_ORIGIN` to the exact HTTPS origin, and `KEYNOTE_CONTENT_FILE` to a file path on a backed-up persistent volume outside the public asset directory. Start `node server/editor.mjs` behind HTTPS. Use a single process and keep the listener private behind the proxy (default 127.0.0.1). Set `PORT` as needed. Volatile or horizontally scaled hosting needs a shared data store and shared login limits instead of this file-and-process setup.
4. Open `/edit` (redirects to `/Keynote/edit`). Unlock, edit, and save. The matching public page on the same host reads the saved text. Back up the content file before changing hosts. To keep the existing GitHub Pages URL, set KEYNOTE_PUBLIC_SITE_ORIGIN=https://jeremiahmcdowell-xo.github.io on the editor server, then build Pages with VITE_KEYNOTE_PUBLIC_CONTENT_URL set to the editor HTTPS /Keynote/api/content URL. GitHub Pages can then read published copy while all editing remains confined to the new host. The browser falls back to the bundled text if that server is unavailable.

Tests: after building, run `node server/editor.test.mjs` with `KEYNOTE_DIST` pointing to the build directory if not `dist`. Test values are temporary. The login limit is global for this single-owner editor; use an upstream owner-only access gate if the host is public for additional protection against lockouts.

## Cloudflare Worker deployment

Build with VITE_KEYNOTE_SERVER=1, then run node server/package-worker.mjs dist worker-build. Upload the three generated ES modules with worker.mjs as the entrypoint, STATE bound to KeynoteState, and a first migration creating KeynoteState as a SQLite Durable Object. The generated directory is not source. Run node server/worker.test.mjs after packaging. The Worker serves the editor at /edit and publishes only whitelisted text through the read-only content endpoint. Set KEYNOTE_PIN_HASH as an encrypted Worker secret; without it, authentication fails closed.

For the GitHub Pages build only, set VITE_KEYNOTE_PUBLIC_CONTENT_URL to https://keynote-editor.og-liveworld.workers.dev/Keynote/api/content. This does not require disclosing any credential or moving the public URL. Do not publish the GitHub Pages build until the owner explicitly authorizes the public update.

The deployed Worker now uses a dedicated Cloudflare Access application with one allowed owner email. Workers reject editor API requests without the verified Access identity. To set the four-digit PIN, open /edit, complete owner email verification, and enter the new PIN twice in the editor. The Worker stores a salted verifier; do not upload a PIN or its hash using the old secret workflow. The current API is owner-only as well, so connecting the public Pages site will require a separate read-only route and explicit public release approval.
