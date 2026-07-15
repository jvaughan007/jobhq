# Publishing JobHQ as a public repository

The working tree is white-labeled, but **the git history of a personal JobHQ
repo is not**. Old commits contain screenshots of a real pipeline, personal
search configs, application documents referenced in messages, and author
identity. **Never push a personal repo's history to a public remote.**

## The only safe way to publish

A ready-made **`public-release`** orphan branch exists in this repo: one clean
commit, internal plans excluded, swept for PII (zero hits across the whole
tree). Publish it to a **brand-new** public repository — do not flip the
existing private repo public (its master branch history predates the scrub):

```bash
gh repo create <you>/jobhq --public --confirm     # a NEW repo
git push <new-remote> public-release:main
```

To regenerate the branch after more work on `feat/desktop-pivot`:

```bash
git branch -D public-release
git checkout --orphan public-release
git rm -r --cached docs/superpowers/plans
git commit -m "JobHQ — initial public release"
git checkout -f feat/desktop-pivot
```

## Pre-publish checklist

1. **Zero-PII sweep** — must return no hits in tracked files:
   ```bash
   git ls-files | xargs grep -ilE 'your-name|your-email|your-phone|your-city' 2>/dev/null
   ```
   (Substitute your own identifiers. For this repo's original author the terms
   were checked in the release process; run the sweep with YOUR identifiers if
   you forked and used it personally.)
2. **Untracked personal files stay untracked** — verify `.gitignore` covers:
   `.env`, `data/`, `applications/`, `scout/searches.json`, `scout/logs/`.
3. **Screenshots** — anything under `docs/screenshots/` must show mock data
   only. If you retook screenshots while using the app with real data, delete
   or re-shoot them.
4. **Internal working docs** — `docs/superpowers/plans/` holds engineering
   plans; review or drop the folder on export (`git rm -r --cached docs/superpowers/plans`
   on the orphan branch) if you don't want internal process docs public.
5. **Git identity** — commits on the orphan branch carry your `git config
   user.name/user.email`; set them to what you want public before committing.
6. Run `npm test` and `npm run build` on the exported tree.
