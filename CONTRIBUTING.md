# Contributing to totalmod examples

New examples and fixes are welcome. A few things first:

1. **Sign the CLA.** Before your first pull request can be merged, the CLA bot asks you to sign the [Contributor License Agreement](CLA.md) by posting a comment. It lets your example be reused in totalmod, its docs and posts, and relicensed. You keep the copyright in your work.
2. **Commit under your own GitHub account.** Keeping `Co-Authored-By: Claude` on AI-assisted commits is fine, but a PR whose commits are all authored by Claude or a bot can't be signed for and fails the check.
3. **Follow the example conventions** in the [README](README.md#adding-an-example): one app per folder under `examples/`, fictional companies and people, dates relative to today, and real counts only in "What happened in our runs".
4. **One example or fix per PR.** Open an issue first for anything larger than a fix, so we can agree on the approach.
5. **Before you push:** `pnpm lint && pnpm check:examples && pnpm typecheck && pnpm test`. CI runs the same, plus `pnpm build`.

## Workflows on `pull_request_target`

The CLA workflow runs on `pull_request_target`, so it gets a write token and the repo's secrets even for fork PRs. A workflow on that trigger must never check out, install, build, test or run anything from the PR's code, and its `permissions:` must not be widened. Anything that needs the PR's code runs on `pull_request`.
