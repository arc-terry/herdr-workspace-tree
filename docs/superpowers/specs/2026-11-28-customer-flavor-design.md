# Herdr Customer Flavor Design

## Intent

Create a small, version-controlled project for customer-specific Herdr configuration and mods without modifying the user's normal `~/.config/herdr-app` installation.

## Goals

- Keep customer-owned `mods/`, `layouts/`, and `themes/` in source control.
- Develop against the project-local `.herdr-dev/` app home via `HERDR_APP_HOME`.
- Provide repeatable commands to sync artifacts, start Herdr, validate a selected mod, inspect runtime status, and capture a screenshot.

## Non-goals

- Implement a particular customer UI or workflow.
- Fork Herdr or edit its shipped modules.
- Add a package manager, build system, or UI-test framework.

## Approach

Use POSIX shell scripts and the installed `herdr-app` CLI. The project source remains separate from the ignored `.herdr-dev/` runtime home. Sync copies only the customer artifact directories into that home; testing uses Herdr's built-in `check`, `status`, and `shot` commands.

Other approaches considered: developing directly in `~/.config/herdr-app` risks changing the personal app; symlinking source into the app home is not used because Herdr's symlink watch behavior has not been verified.

## Constraints

- Do not modify `~/.config/herdr-app` during development.
- Do not edit generated Herdr declarations or shipped mods.
- `herdr-app check` is required after every mod change.
- `init()` side effects in future mods must be guarded with `checking()`.
