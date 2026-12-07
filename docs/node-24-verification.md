# Node 24 upgrade verification

December 6, 2026. **Local compatibility verified; subsequent deployment and a
partial live smoke check reported by the user. The dependency security audit is
improved but not clean.**

## Configuration and scope

- `.nvmrc` pins Node **24.18.1** for `nvm install` / `nvm use` in this project.
- `package.json` declares Node **24.x**. Other projects and the machine's default
  Node installation were not changed. New shells must activate the project version.
- `netlify.toml` sets `build.environment.NODE_VERSION` to **24.18.1**. Keep the
  exact build pin and `.nvmrc` synchronized. npm **11.16.0** was used for verification.
- The lockfile preserves Stripe **11.5.0** and dotenv **16.0.3**. Payment source,
  frontend behavior, API version selection, credentials, PDFs, and hosting were not
  changed. The generated `lambda/payment.js` was regenerated through the build.

The original locked Webpack **4.46.0** failed on Node 24 with
`ERR_OSSL_EVP_UNSUPPORTED`. Updating the existing tooling within compatible ranges
selected `netlify-lambda` **2.0.16** and Webpack **4.47.0**, which supports the newer
Node hashing environment. Non-breaking audit fixes updated additional transitive
packages. No `--force` dependency upgrade, OpenSSL legacy-provider flag, or custom
crypto workaround was used. See [Webpack's patch release](https://github.com/webpack/webpack/releases/tag/v4.47.0).

## Checks completed

| Check | Result |
| --- | --- |
| `nvm use` | Selects Node 24.18.1 / npm 11.16.0 from the project pin. |
| `npm ci --include=dev --no-audit --no-fund` | Clean install succeeds from the updated lockfile; legacy-package deprecation warnings remain. |
| `npm ls --all` | Full installed dependency tree passes without missing/invalid dependency errors. |
| `npm run lambda-build` | Passes with Webpack 4.47.0; regenerates `lambda/payment.js`. |
| `npm run lambda-serve -- --port 19000` | Builds, starts, and serves the local payment function. GET and incomplete POST checks return the existing expected responses without calling Stripe. |
| JavaScript syntax | `node --check` passes for all four frontend scripts, payment source, and generated payment bundle. |
| Mocked handler checks | Source and generated bundle both pass GET, missing input, successful charge, and declined charge checks. Assert integer amount, USD currency, synthetic reference/description, receipt email, token, and idempotency header are preserved. |
| Static HTTP checks | Home, Payment Plans, shared CSS, and payment JavaScript return HTTP 200 with expected content from a local server. |

Mocked checks used a dummy test key and synthetic values, intercepted the Stripe
HTTPS transport, and blocked unexpected network connections. Temporary local
servers were stopped after verification. No real Stripe request, payment, financing
application, browser interaction audit, or production deployment was performed by
the agent during those checks.

The smoke scripts and raw logs were temporary `/tmp` artifacts; the durable record
is the checks and outcomes above. This task did not add a maintained test suite.
`npm test` is still the existing failing placeholder. Browser/axe regression tests
and payment-migration tests remain planned work.

## User-reported deployment smoke check

After the local verification, the user reported that the build appeared to have
completed and deployed, and that the live site's payment popup opened and payment
could be initiated without completing it. This is useful evidence of the deployed
frontend's payment entry/checkout initiation, not an independently observed full
payment test. No completed payment was reported.

The exact build Node version, deployed function runtime, charge creation,
reconciliation reference, and final success/failure feedback remain unverified in
that deployment. Confirm Node selection in the deployment logs; exercise completed
payment scenarios in an isolated Stripe test environment rather than using live
payments as routine tests. No accessibility finding is closed by this smoke check.

## Remaining dependency findings

The full `npm audit` results changed as follows. These are npm dependency/advisory
counts, not demonstrated exploitable vulnerabilities in the public site:

| Severity | Original lockfile | Updated lockfile |
| --- | --- | --- |
| Critical | 6 | 0 |
| High | 23 | 12 |
| Moderate | 13 | 7 |
| Low | 5 | 5 |
| Total | 47 | 24 |

All remaining findings trace to `netlify-lambda` and its build/development dependency
chain: Webpack, watchers/glob matching, source-map decoding, serialization,
browser crypto shims, and TOML parsing. No advisory was reported against the
installed Stripe or dotenv packages in this check. This does not establish that
all runtime code is secure or that build-tool advisories are harmless.

The current build uses trusted repository source/configuration, but exposure was
not exhaustively assessed. All three direct packages are currently declared under
`devDependencies`, including the packages bundled into the payment function, so
`npm audit --omit=dev` would be misleading as a complete security assessment.
Some remaining transitive ranges cannot take the available fixes without broader
tooling changes; repeating non-breaking `npm audit fix` did not resolve them.

`netlify-lambda` is [deprecated by Netlify](https://github.com/netlify/netlify-lambda).
Replace this legacy backend packaging/development chain in a focused follow-up,
verify equivalent function behavior, and rerun the full audit. The existing build
was retained for this Node compatibility task; the 24 findings remain open.

## Netlify deployment boundary

Netlify supports the version-controlled `NODE_VERSION` setting and `.nvmrc` for
build selection. Its function runtime normally follows a supported build Node
major, while an account-level `AWS_LAMBDA_JS_RUNTIME` can override that choice.
That runtime override cannot be set in `netlify.toml`; inspect it through the
Netlify UI/CLI/API before deployment. See [build version selection](https://docs.netlify.com/build/configure-builds/manage-dependencies/#node-js-and-javascript)
and [function runtime selection](https://docs.netlify.com/build/functions/configuration/#nodejs-version-for-runtime).

The repository pins the build version, not a deployed runtime patch: Netlify/AWS
manage function-runtime patch releases. Remote account overrides, build-image
compatibility, and actual deployment/runtime selection have not been inspected or
verified here. Validate an isolated deployment before releasing to the primary
Netlify site, whose payment endpoint is also used by HostGator production.

See [hosting and payment test notes](deployment.md). Existing production keys,
HostGator files, DNS, and email remain untouched.
