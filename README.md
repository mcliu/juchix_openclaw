# Juchix OpenClaw Local Setup

This repository captures the shareable parts of the local OpenClaw setup:

- OpenClaw configuration shape in `openclaw.example.json`
- Local ACP wrapper configuration under `acpx/`
- Local extensions under `extensions/`
- Local skills under `skills/`

Runtime state, credentials, chat/session logs, device pairing files, SQLite
databases, installed dependencies, and agent workspaces are intentionally
ignored. To recreate a local configuration, copy `openclaw.example.json` to
`openclaw.json` and fill in provider keys and gateway credentials locally.
