# Changelog

All notable changes to this fork are documented here. This project follows
the spirit of [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and
uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.4.0] - 2026-12-14

### Added

- **Concurrency cap (`maxConcurrentRequests`, settings > Concurrent requests).**
  The endpoint used to hand every request to the provider the instant it
  arrived, which is fine until a gateway meters concurrency itself. Some
  gateways truncate every completion past a fixed number in flight, and over a
  stream the overflow arrives as an ordinary SSE error frame rather than an
  HTTP status, so a caller never sees it coming. A positive value now puts a
  counting gate over the model path — requests beyond the cap
  wait in a short FIFO queue and continue as slots free up, instead of failing.
  `0` keeps the historic uncapped behaviour. The settings row reports live
  running/waiting counts, read from the bound listener.
- **Model exposure allow list (`restrictModels` + `exposedModels`, settings >
  Expose only these models).** The endpoint used to publish every model the
  profile could route to, which is wrong for a shared endpoint: credentials a
  profile holds for one model would serve another. Turning this on publishes
  only the checked subset — unchecked models disappear from `/v1/models` and a
  request naming one is refused. The list is read from the live catalog, so it
  can only offer models that exist. An id that matches nothing (renamed, or a
  bare id ambiguous across providers) is reported rather than silently exposing
  nothing. The restriction is enforced on every route, including the followed
  selection, so the endpoint can never default to a model it refuses to serve.
- **Request pacing (`maxRequestsPerMinute`, settings > Request start rate).**
  A concurrency cap alone does not stop a gateway that meters *rate* rather
  than simultaneous requests: a batch can sit entirely inside the cap and
  still trip a per-minute quota. A positive value spaces request starts
  evenly and makes extra callers wait in FIFO order, so a caller sees a
  slower answer instead of a failure. Pacing runs before a concurrency slot
  is taken, so a request waiting for its turn never holds one.

### Fixed

- **A settings change can no longer take the endpoint offline.** Rebinding the
  listener used to await `server.close()`, which only resolves once every
  connection has ended. One lingering keep-alive or half-open socket held it
  open forever, and because rebinds serialize through a single promise chain,
  the listener never bound again — the endpoint simply disappeared after any
  settings change, with `/health` reporting `stopped`. Shutdown now stops
  accepting at once and force-closes surviving sockets after a two-second
  grace period, so a rebind always completes.
- **A gateway throttle no longer reports as a 502.** Some adapters raise
  `RATE_LIMITED` (with a trailing D) while the status-code table only knew
  `RATE_LIMIT`. The throttling answer therefore fell through to the
  `upstream_error` default, so a caller's own retry policy never saw a reason
  to back off; it now maps to `429 rate_limit_exceeded` like the other spelling.
- **The business status a throttling gateway actually returns also maps to 429.**
  In practice the refusal arrives as a forwarded business code (for example
  `APIG.0203`), which the adapter classifies as a server fault, so it reached
  callers as `502 upstream_error` and suppressed their backoff. That code now
  maps to `429 rate_limit_exceeded` as well.

## [1.3.1] - 2026-12-10

Two comparisons that used to answer "up to date" when the honest answer was
"something is wrong with the published package".

### Fixed

- **A version newer than the published one no longer reads as current.** When
  the installed copy is ahead of the registry — a local build, or a release that
  was never published — the panel reported *up to date*, because `1.4.0 > 1.3.0`
  and nothing ranked the other way. It now reports **ahead** and says that
  `@latest` would move backwards.
- **A staging placeholder is no longer ranked as a release.** A staged
  `npm publish` reserves the package name with a stub manifest
  (`version: "0.0.0-stage"`, `stub: true`, no code). Semver ranked that stub
  below any real version, so a perfectly broken package read as *up to date* —
  which it did, for real, during this release. A `0.0.0`-with-prerelease version
  or a manifest that declares `stub: true` is now reported as **placeholder**,
  naming the actual problem instead of implying the install is fine.

## [1.3.0] - 2026-12-10

Published to npm, so an update is now a version number rather than a commit.

### Changed

- **The plugin is distributed through npm.** `npm install dsh-model-endpoint-fixed`
  resolves a version, the plugin market lists one, and an update reads
  `1.2.0 → 1.3.0` instead of two abbreviated commit hashes. The repository
  remains the source of truth; tags are the release points.
- **The update panel compares versions.** The installed version comes from this
  package's own `package.json` and the published one from the registry's
  `latest` dist-tag. Both sides are versions, so the comparison is semver, and
  the panel no longer reads the profile lockfile or asks GitHub for a commit.
- **The update command names a package, not a repository.** It is now
  `dsh plugin --profile <name> add dsh-model-endpoint-fixed@latest`. A copy
  installed from Git earlier can move to the published line with it.

### Added

- `prepublishOnly` runs a syntax check on both halves, so a release cannot be
  cut from a file that does not parse.

### Fixed — corrections to 1.2.0

- **A wrong statement about `pnpm update` is removed.** 1.2.0's panel and
  changelog said a plain `pnpm update` never moves a Git install. That is false
  on pnpm 11: for a dependency recorded as `git+https://…#<sha>`,
  `pnpm update <name>` re-resolves the ref and moves the pin. What does not work
  is a specifier carrying a `#semver:` fragment, which pnpm reports as
  "Already up to date" — and which it silently drops from `package.json` on the
  next `pnpm update` anyway. The misleading hint text is gone.
- **The `npm` fallback transport could never run on Windows.** The registry
  lookup falls back to `npm view` when Node's bundled CA set rejects a
  TLS-inspecting proxy. That fallback spawned `npm` as a bare executable, which
  Node refuses for a `.cmd` on Windows, so it failed every time with `ENOENT`
  and the check reported the aggregate failure instead. It now runs the command
  through a shell, and reports npm's own stderr line instead of only
  `Command failed`.

## [1.2.0] - 2026-12-10

### Added

- **Update check in the settings page.** A new panel at the bottom of the page
  compares the commit this install came from with the current commit on the
  source repository, and reports one of *up to date*, *update available*, or
  *unknown*. The installed commit is read from the profile's `pnpm-lock.yaml`,
  where pnpm pins a Git dependency to an exact sha; a plain `pnpm update` never
  moves that pin, which is why an update needs the specifier resolved again.
- **Check now button.** Re-asks the repository immediately, bypassing the
  ten-minute answer cache the page otherwise shares.
- **Check automatically** (`autoCheckUpdates`, default on). When the settings
  page opens, one HEAD lookup is made against the public repository. Off leaves
  the Check button available and stops the page from calling home on its own.
- **The exact update command**, shown only when an update is available, together
  with the reminder that DSH must be restarted for new code to load.

### Notes

- The panel reports *unknown* rather than *up to date* when the installed commit
  cannot be read, and a failed check is shown as a failure. Neither case claims
  the install is current, because that is the one wrong answer here.
- No credentials are used and nothing is installed from the page: installing a
  plugin rewrites the profile's dependency tree and needs a restart, so the
  panel prints the command instead of half-applying it.

## [1.1.0] - 2026-12-10

First public release of the community fork `dsh-model-endpoint-fixed`.
Based on `dsh-model-endpoint` commit `4865b8f`.

### Fixed

- **Streamed tool calls duplicated the tool name.** In streaming responses
  (`"stream": true`) the endpoint re-sent `function.name` on every
  `tool-call-delta` chunk. Clients that follow the OpenAI stream contract
  concatenate the incremental name, so `Bash` arrived as `BashBashBash…` and
  was rejected with "tool does not exist". The name is now emitted exactly
  once, on the first delta of each tool call; later deltas carry only
  `arguments` fragments. Non-streaming responses were already correct.
- **Image input was rejected outright.** Any `image_url` content part
  returned HTTP 400 `unsupported_content` ("this endpoint serves text-only
  models"), even when the selected model accepts images. Image parts are now
  decoded (from `data:` URLs), stored through the mounted attachment service,
  and forwarded as real image blocks. A vision-capable route receives the
  pixels; a text-only route degrades the image to a placeholder line instead
  of failing the whole request. Remote `http(s)` image URLs are still refused
  on purpose, so the endpoint never fetches the network on a caller's behalf.

### Added

- `imagesEnabled` setting (default `true`). Set it to `false` to restore the
  strict text-only behaviour, where an `image_url` part is a hard 400.

### Changed

- Plugin name and profile entry id are suffixed with `-fixed`
  (`dsh-model-endpoint-fixed`, entry id `model-endpoint-fixed`) so this fork
  can be installed alongside the original plugin without colliding on the
  settings namespace.
- `package.json` is publishable (`private: false`) and carries repository,
  author, and provenance metadata.

## Upstream baseline

This fork starts from `dsh-model-endpoint` at commit `4865b8f`
(https://github.com/Xxsttb/dsh-model-endpoint). Upstream history before that
point is not repeated here; see the original repository.
