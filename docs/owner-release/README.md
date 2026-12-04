# Contributor releases to Vercel

This documentation-only change is also an end-to-end release smoke test.
It does not change application code, dependencies, or deployment configuration.

## How the method works

1. A contributor opens a pull request. GitHub Actions runs the PR checks.
2. The contributor change merges into `main`.
3. For a non-owner-authored commit, CI runs the application checks and build.
4. After those checks succeed, the release helper verifies that remote `main`
   still points at the exact checked source commit.
5. The helper creates one repository-owner-attributed commit changing only
   `vercel-release.json`, then pushes it without force or rebase.
6. Vercel's native Git integration deploys that owner-attributed commit.
7. Owner-authored pushes skip the heavy checks and follow-up release to avoid
   a recursive release loop. Pull request checks remain enabled.

## Limits and concurrent pushes

A contributor's direct Vercel check or PR preview may remain blocked because
of Vercel project access. This method targets releases from `main`, not previews.

If `main` advances during CI, the helper returns `stale` without pushing a
release for the older source. A successful GitHub workflow can therefore mean
that a release was safely skipped, not that Vercel deployed anything.

Never force-push, rebase a newer commit into the release, or treat green CI
alone as proof of deployment.

## Smoke-test acceptance criteria

- Merge this documentation change as a non-owner contributor.
- Avoid additional pushes to `main` until the test completes.
- Confirm the source commit passes the full contributor CI checks.
- Confirm the release helper reports `pushed`, not `stale` or `owner-skip`.
- Confirm exactly one owner-attributed marker commit directly follows the source.
- Confirm the marker references the source SHA and changes only the marker file.
- Confirm Vercel reports deployment completion on that exact release SHA.
- Confirm no recursive owner-marker commits appear.

The test is not complete until these outcomes are observed. It does not verify
signed-in application features or contributor preview deployments.
