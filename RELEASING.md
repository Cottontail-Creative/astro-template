# Releasing the template

This repository is copied once into new sites. It is not published to npm and does not deliver template changes to existing sites. Shared plumbing changes belong in `astro-kit` or `ci`; their releases reach sites through Renovate.

Use strict semantic versioning for template releases. A change requiring consuming site code changes is a major release, even before 1.0. Stay below 1.0 for the initial kit validation work. Never move or reuse a published tag.

## Initial v0.1.0 handoff

1. Confirm `gh auth status` shows `aidanweltner` active. Work inside this repository, following workspace and repo instructions.
2. Wait until the validated `astro-kit` and `ci` repositories both have their immutable `v0.1.0` tags.
3. Change the kit dependency to `github:Cottontail-Creative/astro-kit#semver:^0.1.0` and the reusable workflow reference to `@v0.1.0`. Update the README's release-status text and mirror dependency example; remove the workflow's temporary-tag comment.
4. Run `nvm use`, `pnpm update @cottontail/astro-kit`, and `pnpm install --frozen-lockfile`. Confirm the lockfile resolves the intended tagged kit revision.
5. Run `pnpm lint`, `pnpm check`, and `pnpm test`. The test suite builds all three environment states; inspect any failures before proceeding.
6. Repeat the install and checks from a fresh clone. Verify the mirror example in a separate empty folder, with the tagged kit and both preview and production builds.
7. Move the Unreleased notes to a dated `0.1.0` heading in `CHANGELOG.md`. Commit the release changes and push through the configured `aidanweltner:` SSH origin according to the active orchestration instructions.
8. Wait for every GitHub CI job to pass, including the production audit. Confirm the repository is still marked as a GitHub template. Create a temporary private site through GitHub's template-copy flow and verify its install/build if the release handoff has not already done so; any repo cleanup is Aidan's decision.
9. Only the release owner tags the verified commit: `git tag v0.1.0`, then `git push origin v0.1.0`. During an orchestrated build, leave tagging to the orchestrator.

For later releases, update dependencies and the changelog, repeat fresh-copy checks and hosted CI, and tag the verified commit with a new version. Existing sites keep their own content and layouts; do not copy template files over them.
