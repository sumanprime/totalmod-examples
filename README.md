# totalmod examples

Example apps wired to [totalmod](https://github.com/sumanprime/totalmod), the kit that lets your users ask for a feature, has an AI coding agent build it, and leaves the merge to you. Each example is a small, realistic app with mock data, so you can see the whole loop on something that looks like a real product.

## Examples

| Example                                     | What it is                                                                                  | Stack                               |
| ------------------------------------------- | ------------------------------------------------------------------------------------------- | ----------------------------------- |
| [maintenance-ops](examples/maintenance-ops) | Work orders, assets and preventive maintenance for a fictional fleet and facilities company | Next.js App Router, Postgres/PGlite |

More examples will be added here over time.

## Run one

Needs Node 24 or later and pnpm.

```bash
git clone https://github.com/sumanprime/totalmod-examples
cd totalmod-examples
pnpm i
pnpm --filter @totalmod-examples/maintenance-ops dev
```

Each example's README has its own steps, the requests to try, and what happened when we ran them.

## Layout

```text
examples/<name>/      one app per folder, its own package.json, README and totalmod.config.yaml
.github/workflows/    CI for every example, and the totalmod build and release workflows
scripts/              repo tooling, such as the example checker
```

The examples share one pnpm workspace and one lockfile. They depend on the published `@totalmod/*` packages from npm, so each one shows what an install looks like in your own app.

## Adding an example

1. Create `examples/<name>` with a `package.json` named `@totalmod-examples/<name>`, and `dev`, `build`, `typecheck` and `test` scripts.
2. Use fictional companies and people in the seed data, and dates relative to today.
3. Keep the build agent's allowed paths in `totalmod.config.yaml` to pages, components and view helpers. Write them from the repository root (`examples/<name>/...`), because the GitHub Actions run from there.
4. Write a README with: a one-line summary, how to run it, the requests to try, what happened in real runs (real counts only), and how it is wired.
5. Add a row to the table above.

`pnpm check:examples` checks steps 1, 3 and 5, that each example has a README, and that the workflows' `config_dir` names an example folder. CI runs it on every pull request.

The totalmod build and release workflows point at one example through `config_dir`. While there is one example, that's `examples/maintenance-ops`.

## Contributing

New examples are welcome. Contributions need a signed [CLA](CLA.md), which lets them be reused in totalmod, its docs and posts; see [CONTRIBUTING.md](CONTRIBUTING.md). `pnpm lint`, `pnpm check:examples`, `pnpm typecheck` and `pnpm test` from the root check every example. CI runs them, plus `pnpm build`, on every pull request.

## License

[AGPL-3.0](LICENSE), like the totalmod packages the examples use. For a closed-source product, see totalmod's [commercial license](https://github.com/sumanprime/totalmod/blob/main/COMMERCIAL-LICENSE.md).
