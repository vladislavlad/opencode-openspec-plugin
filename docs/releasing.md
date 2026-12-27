# Release runbook

| Git branch | Git tags | npm package | npm tag |
| --- | --- | --- | --- |
| `main-opencode-v1` | `v1.x.y` | `@vladislavlad/opencode-openspec-plugin` | `latest` |
| `main` | `v2.x.y` | `@vladislavlad/opencode-v2-openspec-plugin` | `latest` |

Both branches use `.github/workflows/release.yml`. It checks the Git tag
against the manifest version and verifies that the npm package matches the
major version. A version already in the registry passes only when its
recorded Git revision matches the checked-out commit.

## First V2 publication

Trusted Publishing settings belong to an existing npm package. For the first
V2 release, publish from the reviewed, clean `main` checkout with an
authenticated npm account that owns the scope.

```sh
git switch main
git pull --ff-only
bun install --frozen-lockfile
npm login
npm publish --access public --tag latest
```

Wait for `npm view @vladislavlad/opencode-v2-openspec-plugin@latest version gitHead`
to show `2.0.0` and the checked-out commit. Then add a GitHub Actions trusted
publisher in the **V2 package** settings. Use owner `vladislavlad`, repository
`opencode-openspec-plugin` and workflow filename `release.yml`. Enable direct
publishing for that workflow.

```sh
git tag -a v2.0.0 -m "OpenCode 2 release"
git push origin refs/tags/v2.0.0
```

The workflow validates the release and verifies the existing npm package.
The first V2 version can also be created with npm staged publishing and
approved by the maintainer before pushing its tag.

## Later releases

Update the manifest version and release notes on the target branch. Wait for
CI before tagging and pushing the matching version. Use `main-opencode-v1` for
OpenCode 1 maintenance and `main` for OpenCode 2 releases.

For releases after the first V2 publication, GitHub Actions publishes to the
appropriate package using its Trusted Publishing configuration. Verify the
new version on that package's npm `latest` tag before updating installation
instructions that pin it.

```sh
npm view @vladislavlad/opencode-openspec-plugin dist-tags
npm view @vladislavlad/opencode-v2-openspec-plugin dist-tags
```

## Migration smoke test

Open a project with OpenCode 1.19.6 and the V1 package. In OpenCode 2.4.1
or newer, replace the migrated package entry in `cli.json` with
`@vladislavlad/opencode-v2-openspec-plugin@latest`, keeping any options.
Reopen the same project and check that its specs and workflow actions
are available. The V1 1.0.2 maintenance patch displays the new package name
in the update dialog.

## V2 sidebar smoke test

Run this checklist on OpenCode 2.4.1 and the target 2.x release. Use a disposable
profile, project and server. A location reload can affect other sessions on
the same server.

1. Run `bun run build` and `npm pack --ignore-scripts`. Extract the archive in a
   clean directory. Add the absolute path to the extracted `package` directory
   to the test profile's `cli.json` plugins array. OpenCode uses the package's
   `./tui` export. Check the local source with `opencode plugin list`.
2. Open a session with the sidebar visible. Check the OpenSpec header, Settings,
   Active Changes, Completed Changes and Specifications in a configured project.
   Switch to an empty project and confirm Init appears without old project data.
3. Run Init and Refresh with a test agent. Verify the project version, the
   native reload result and the first catalog response separately. If the
   catalog is late, wait one idle interval after it becomes ready. The warning
   should disappear. A rejected reload should keep Retry commands available.
4. Repeat against a remote server. Interrupt project reads and confirm the
   previous snapshot stays visible, stale actions are blocked and Retry reading
   recovers after reconnecting. A failed first read should withhold Init.
5. Open the same change using Expand and Open panel. Check file selection,
   both arrows, Diff, Proposed, narrow navigation and Escape from search.
   Verify /openspec-sidebar across a restart, open /openspec-view while hidden,
   and restore the sidebar. Switch sessions and verify search and selection
   stay isolated. Confirm the archived view offers no workflow actions.
6. Check agent status and context in the composer below the document. Open Explore and
   confirm the editor accepts typing immediately and Shift+Enter adds a line.
   Change the command to Propose and press Enter. Check that Build replaces
   Plan and requires a second confirmation. Cancel and verify the main draft
   is unchanged.
   Filter out all completed changes. The overview Archive action should
   disappear. Expand Archive in the left pane to browse history. The footer
   should have no Archive shortcut.
7. Use a test session with a pending single-choice form. Check the numbered
   choices, descriptions and absence of an activity spinner. Verify custom
   input when allowed, Escape to leave editing and Escape to dismiss the
   question. Check that agent status returns after the form clears.
8. Record the host and package versions and which steps ran. A rendered sidebar
   alone checks package loading. It does not verify a full agent turn or an npm
   registry install.
