---
name: setup
description: "Install, update or remove the agent-plugkit CLI, and turn a repository into a plugin marketplace. Use when marketplace.yaml does not exist yet, or when the CLI is missing or outdated. Work on the plugins themselves belongs to maintain."
argument-hint: "<install|update|uninstall>"
---

# setup

## Install

1. Pin the CLI in the repository: `npm install --save-dev --save-exact agent-plugkit`. Run it as `npx agent-plugkit`.
2. If the repository root has no `marketplace.yaml`, run `npx agent-plugkit init <name> --owner "<owner>"`. Users install plugins as `<plugin>@<name>`, so agree on the name with the user before anything is published. This also adds the official `plugkit` plugin; pass `--no-plugkit` to leave it out.
3. Run `npx agent-plugkit build` and commit everything it writes, `generated/` included. Clients install straight from the repository.
4. If the repository has CI, add `npx agent-plugkit build --check` there, so outdated output fails the run.

Done when `npx agent-plugkit build --check` exits 0.

## Update

1. Run `npm install --save-dev --save-exact agent-plugkit@latest`.
2. Run `npx agent-plugkit build` and go through the diff with the user: a new version can change what each client receives.
3. To refresh the bundled `plugkit` plugin, compare `plugins/plugkit/` with `node_modules/agent-plugkit/resources/plugkit/`. `init` leaves an existing copy alone.

Copies already installed in a client are updated through that client.

## Uninstall

`npm uninstall agent-plugkit` removes only the CLI. Keep `marketplace.yaml`, the plugins, `generated/` and the marketplace indexes, because clients that registered this marketplace still read them. Delete them only when the user asks to take the marketplace down.
