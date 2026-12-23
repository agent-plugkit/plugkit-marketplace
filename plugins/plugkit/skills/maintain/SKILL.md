---
name: maintain
description: "Create, edit, validate and build plugins in an agent-plugkit marketplace repository, and register it with agent clients. Use when adding or editing skills, MCP servers or hooks, adding something only one client supports (Claude agents, LSP servers), listing a plugin from another repository, or running agent-plugkit new, validate, build, update or install. Installing, updating or removing the CLI itself belongs to setup."
argument-hint: "<plugin-name-or-task>"
---

# maintain

You edit `marketplace.yaml`, which lists the published plugins, and the plugins themselves, which are standard [Agent Plugins](https://agent-plugins.org/specification) packages. `generated/`, the client marketplace indexes and `dsh-market.json` are build output: change the source, then rebuild.

## Change a plugin

1. Create a new plugin with `npx agent-plugkit new <name>`, adding `--hooks` if it needs hooks. This also lists it in `marketplace.yaml`. Extend an existing plugin by adding files to it.
2. Put each piece where its audience is:

   | Content | Location in the plugin | Used by |
   | --- | --- | --- |
   | Skill | `skills/<name>/SKILL.md` | every client |
   | MCP server | `mcp.json` | every client |
   | Hook | `hooks.json` | every client that runs hooks |
   | One client's native features: agents, commands, LSP servers, extra hooks or manifest fields | `io.github.agent-plugkit/<client>/`, laid out like that client's own plugin directory | that client |
   | DSH bundle settings | `io.github.agent-plugkit/dsh.json` | DSH |

   `<client>` is `claude`, `codex`, `cursor`, `grok` or `copilot`. JSON files there are merged over the generated ones, hooks are appended, and other files are copied.
3. Bump `version` in `plugin.json`. A client may keep its installed copy while the version stays the same.
4. Run `npx agent-plugkit validate` until it exits 0. It also prints what each client will not do with the plugin. Tell the user about every gap that affects what the plugin is for.
5. Run `npx agent-plugkit build` and commit its output together with the source.

Done when `npx agent-plugkit build --check` exits 0.

## Rules behind the format

- **Spec version**: declare 1.0.0 unless the plugin has `hooks.json`, which needs 1.1.0 in `plugin.json`, `mcp.json` and `hooks.json` alike. Codex only loads 1.0.0, so every 1.1.0 plugin costs it an adapted copy.
- **Codex display fields** (icon, display name, category) go in `plugin.json` under `extensions["com.openai"].interface`. Once that exists, Codex ignores the standard fields for display, so repeat the description there as `shortDescription` and the author as `developerName`.
- **Hooks fail open**: a handler reads one JSON event on stdin and prints one JSON result, or nothing when it has no opinion. A crash, a timeout or invalid output counts as no opinion. Write a policy that must block on failure as native hooks under `io.github.agent-plugkit/<client>/`.
- **Working directory**: hook handlers and local MCP servers start in the plugin root. Keep state in the directory named by `PLUGIN_DATA`, because the plugin directory is replaced on update.
- **Secrets**: `mcp.json` is published as is, so `env` and `headers` must hold nothing private.

## List a plugin from another repository

Add an entry to `marketplace.yaml`:

```yaml
- source: github:owner/repo # or an HTTPS or SSH Git URL
  path: plugins/foo         # leave out when the repository root is the plugin
  ref: v1.4.0               # leave out to follow the default branch
```

`npx agent-plugkit update` locks it to a commit by writing `sha`; later, `npx agent-plugkit update foo` moves it forward. For clients that cannot use the plugin from its own repository, `build` copies it into `generated/` and names every copy. Before committing a copy of a private plugin where other people can read it, ask the user.

## Register the marketplace with clients

This changes the user's own client configuration, so run it only when the user asks:

```bash
npx agent-plugkit install <source> --agent claude --agent codex
npx agent-plugkit install <source> --agent claude --plugin <plugin>
```

`<source>` is a local marketplace directory, `owner/repo`, or an HTTPS or SSH Git URL. Clients read a Git source from the remote, so it has to be pushed first. DSH has no registration step and always needs `--plugin`.

Report each target by its result line. Only `[完成]` means it worked; for `[需手动]` and `[缺少 CLI]`, pass on the next step it prints. The exit code is 0 when every target completed, 2 for some, 1 for none and 130 when interrupted.
