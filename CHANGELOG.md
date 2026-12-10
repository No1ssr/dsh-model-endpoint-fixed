# Changelog

All notable changes to this fork are documented here. This project follows
the spirit of [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and
uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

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
