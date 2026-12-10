# Changelog

All notable changes to this fork are documented here. This project follows
the spirit of [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and
uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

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
