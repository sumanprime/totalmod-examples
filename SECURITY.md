# Security policy

## Reporting a vulnerability

Please don't open a public issue for a security problem.

Report it privately through [GitHub's vulnerability reporting](https://github.com/sumanprime/totalmod-examples/security/advisories/new). If you can't use that, email **[ama@sumansarkar.com](mailto:ama@sumansarkar.com)** with "totalmod examples security" in the subject.

Include what you found, which example it's in, how to reproduce it, and what an attacker could do with it. You'll get a reply within 3 working days. Once a fix is merged, you'll be credited in the advisory unless you'd rather not be.

## Supported versions

Only the `main` branch gets security fixes. The examples aren't released or versioned.

## In scope

The examples are demo apps with fictional data, meant to show how totalmod is wired in. These are the reports we most want:

- an example's mock-data preview reaching production data or credentials, or not throwing when it reads `DATABASE_URL`;
- an example's `totalmod.config.yaml` letting the build agent change paths it should block, such as auth, the schema or the API;
- an API route returning data it shouldn't, such as another tenant's records or a technician's contact details;
- a workflow in `.github/workflows` that runs pull request code with write access or secrets, or exposes a secret;
- real personal data, customer data or credentials committed to the repository.

## Out of scope

- Problems in the totalmod packages, the CLI or the GitHub Action. Report those to [totalmod](https://github.com/sumanprime/totalmod/security/advisories/new).
- The demo sign-in, which picks a seeded user or accepts any name by design. It isn't real authentication, and each example's README says so.
