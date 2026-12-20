# Server Scout

A responsive Roblox private-server directory companion. The home screen is a curated set of games linked directly to their RBXServers listing pages; the **Live game directory** links to `https://rbxservers.xyz/discover` for the complete, current catalog, including newly added games.

## Run locally

Serve this folder with any static web server. For example:

```sh
python3 -m http.server 8000 --bind 0.0.0.0
```

Then open `http://localhost:8000`.

## Publish on GitHub Pages

A GitHub Actions workflow in `.github/workflows/pages.yml` deploys this static site after pushes to `main` or the active work branch. In the repository, confirm **Settings → Pages → Build and deployment → Source: GitHub Actions** is selected. Once the first deployment succeeds, the project site is available at `https://yawi20844-coder.github.io/Yawi-/`.

## Link behavior and freshness

- Game cards open the RBXServers game page in a new tab with `noopener`/`noreferrer`. The source page can update its listings independently of this companion.
- From there, use the source's Roblox join action. Its HTTPS link is left intact so Android/browser universal-link handling can hand off to the Roblox app when installed; the Roblox web page remains the fallback.
- Saved games are stored locally in the browser; invalid or unavailable local storage will not stop the directory from loading.
- The private-link checker validates recognized Roblox HTTPS invite formats, creates a clean official Roblox URL, and offers a copy fallback if the app handoff does not happen. It does not claim to verify that a server is active or that a user has access—only Roblox can check that after opening the invite.
- This starter repository has no backend or documented RBXServers catalog API. The curated home-screen set is not automatically synchronized, and the companion cannot promise a join for unavailable, expired, private, or Roblox-restricted servers. The live directory link is the route to the upstream current catalog. Do not proxy or rewrite join URLs to bypass Roblox restrictions.
