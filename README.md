# The Home Bar

React and TypeScript browser-local beta. Run npm ci on Node 22.12+ with the committed lockfile, then npm run dev. Run node check-storage.mjs and npm run build before previewing dist with npm run preview.

## Editing and shipping

- Change the library in src/data.ts. Keep recipe IDs and ingredient identifiers stable. New recipes appear in the cocktail picker. Changing seed inventory affects fresh browsers. Keep retired recipes resolvable while old guest links reference them.
- Browser state lives under the-home-bar.beta.v1 on the current origin. Keep this key stable. Add a migration in src/store.ts before changing stored fields, and test old and current backups. Keep the previous reader compatible through rollback. Unknown schema versions must stay protected. Test the previous production build against data from the candidate before promoting it.
- Use a branch and preview for each change. Test without real personal data. Check inventory, shopping, undo, favorites, custom drinks, named menus, guest links, QR, keyboard, zoom, reduced motion and a slow phone. Try a blocked storage write and two open tabs. Verify the production build on the intended host. The included workflow deploys main automatically. Keep a known-good build and commit for rollback. Site rollback cannot restore browser data.
- Serve HTML with revalidation and keep older hashed assets available while tabs are open. Use HTTPS and a dedicated origin. At the host configure frame-ancestors 'none', nosniff, a restrictive Permissions-Policy and HTTPS redirects. Verify response headers on all routes. Update the hosting disclosure when moving providers.
- Before moving domains, ship backup support on the old origin. Allow time to download before redirecting. Keep the old address available for restoring access to old guest links and browser data. Test hash preservation and restore on a clean destination. Backups contain plaintext personal data.

## Sharing and future accounts

Publish serializes a selection in the URL fragment. Anyone who has it can copy it. A built-in drink references its current catalog entry. Pours and custom drinks include display information. The link cannot be revoked. Use an opaque server-side menu ID with revocation for live menus.

Keep account creation optional. For sync, verify an email code, show local and remote counts, and ask before uploading or replacing either copy. Keep local guest and signed-in saves separate. Enforce owner-only access in the database, test with two accounts and anonymous guests, and use revision-checked writes with explicit conflict recovery. Sync deletions as well as additions. Preserve an offline queue and show pending changes. Verify sign-out on shared devices, export, account deletion, retention, and disaster recovery before opening registration. Publish only a separate guest projection. Never ship admin credentials. Update privacy, support and retention information before collecting email addresses.

## Public beta cutover

1. Keep the old GitHub Pages address available for old guest links and browser backups. Release the backup controls there first. Confirm a transfer using a disposable profile.
2. Connect Cloudflare Pages to the bar repository only. Use a dedicated production branch with reviewed promotions. Build with Node 22.12+ and the command below. The output folder is dist. Keep preview builds behind access controls. Use the same public hostname consistently because browser data is origin-specific.

    node check-storage.mjs && npm run build && npm audit --audit-level=high

3. Verify the preview with a sample bar, an exported file, a guest link on a second device and a QR scan. Confirm production headers on the preview. Rehearse rollback before launch. Restore the candidate after the rehearsal.
4. Export existing Porkbun records. Compare the entire zone including mail, TXT records, forwarding, subdomains and DNSSEC before changing nameservers. Keep registrar recovery codes offline and enable MFA. Activate thehome.bar and redirect www to the same HTTPS address before onboarding users.
5. Verify the support inbox by sending and replying to a test message before publishing it. Review operator details, terms, hosting disclosure, asset licenses and accessibility on real devices. Keep preview URLs out of search results.
6. After launch run node check-host.mjs https://thehome.bar and test guest links, HTTPS redirects, mobile QR scanning and restoring a pre-release backup. Monitor availability on the homepage and one information page. Keep full URLs, browser storage and guest menu contents out of error reports. If a release breaks saves, pause promotions and restore the previously verified build. Advise affected users to download their current bar before refreshing.
