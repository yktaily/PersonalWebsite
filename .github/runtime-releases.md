# Runtime assets for GitHub Pages

The page is still plain HTML. The existing Pages workflow uploads the checked-in files, with no install or compile step on the server.

## Editing and checking

1. Edit the root JS files or `styles.css`. After runtime edits run `node .github/version-assets.cjs` in the repository root. Use the same command for changes to `assets/ester.svg`. It uses only Node built-ins.
2. Run `node .github/version-assets.cjs --check` before review and again before publication. It fails on missing, stale or altered snapshots. Test the resulting index at `/PersonalWebsite/`. The preview uses the snapshots too.
3. Review the source, generated HTML tags and new files under `assets/runtime/` together. Include them in the same approved release. Do not edit generated files by hand. No changes to the deployment workflow are necessary.

A change in file contents creates a new URL. The generated CSS resolves its ester fallback beside it. A full SHA-256 integrity value also pins each script and stylesheet. Load order remains deterministic via deferred classic scripts. The builder leaves existing snapshots alone. Keep all published versions available, including across rollbacks, so an older document can still request its own assets. Give changed media distinct filenames when replacing project evidence or the résumé. Those stable, unchanged files are outside this generator.

## Migrating older browsers

Preserve the root URLs and their compatibility with the unversioned blueprint document from `6a92248`. Its existing tags may still fetch these files. For a future incompatible DOM change, freeze these root files and point the generator at new source files first. When the much older trefoil document fetches the new script, its unique markup triggers one same-origin navigation to a fresh document with the original hash. The query flag prevents loops.

GitHub Pages served the old URLs with a 600-second freshness lifetime during testing. A stale document using entirely cached scripts cannot execute the migration until it receives new bytes. An already-open tab can outlive that window. The new document never relies on those unversioned URLs. A 304 on the document can safely reuse its matching snapshots. A failed integrity check deliberately blocks that resource.

For regression testing, warm a browser with the preceding release. Switch the server to the candidate at the same origin without clearing storage. Check ordinary reload, cache-bypassing reload and a fresh context. Also revalidate cached old HTML with a 304 and let it fetch the candidate root assets. Inspect actual responses, fan positions, preview pixels, case navigation and turbine tip coordinates across multiple visits. A running animation clock alone does not establish rotation.
