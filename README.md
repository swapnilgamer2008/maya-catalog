# Maya App Catalog Template

Publish this folder as a public GitHub repository named **`maya-catalog`** to serve verified, sandboxed apps to Maya's **Store → Apps → Catalog** section.

## Folder Structure

```text
maya-catalog/
├── catalog.json                  # Generated manifest with sha256 & sizeBytes
├── scripts/
│   └── build-catalog.mjs         # Rebuilds catalog.json from apps/*/
└── apps/
    └── study-timer/
        ├── app.json              # App metadata
        └── index.html            # Self-contained sandboxed HTML app (max 200 KB)
```

## How to Publish to GitHub

1. Create a new **public** repository on GitHub named `maya-catalog`.
2. Copy the contents of `catalog-template/` into your new repo directory:
   ```bash
   cp -r catalog-template/* /path/to/maya-catalog/
   cd /path/to/maya-catalog
   ```
3. Build (or rebuild) `catalog.json` to make sure SHA-256 hashes and file sizes are up to date:
   ```bash
   node scripts/build-catalog.mjs
   ```
4. Commit and push to the `main` branch:
   ```bash
   git init
   git add .
   git commit -m "Initial Maya app catalog"
   git branch -M main
   git remote add origin https://github.com/YOUR_USER/maya-catalog.git
   git push -u origin main
   ```
5. In your Maya app, open `src/config/catalog.ts` and replace `YOUR_USER` with your GitHub username:
   ```ts
   export const CATALOG_BASE_URL =
     'https://raw.githubusercontent.com/YOUR_USER/maya-catalog/main/';
   ```
6. Open **Store → Apps → Catalog** in Maya to browse, install, update, and remove apps.

## Adding or Updating an App

1. Create a folder `apps/<app-id>/` (lowercase letters, numbers, and hyphens only).
2. Add `app.json` with:
   ```json
   {
     "id": "my-app",
     "name": "My App",
     "description": "Short one-line description.",
     "version": "1.0.0",
     "category": "Productivity",
     "icon": "✨",
     "permissions": []
   }
   ```
   > **Note:** Only apps with `"permissions": []` are shown in Maya right now.
3. Add a single self-contained `index.html` (max **200 KB**, no external scripts/network calls, no `alert()`/`confirm()`/`prompt()`). Use `window.mayaStorage.get/set` for local persistence.
4. Run `node scripts/build-catalog.mjs` to recalculate `sha256` and `sizeBytes` in `catalog.json`.
5. Push the changes to `main`. If you bump `"version"`, Maya users who installed the app will see an **Update** button (saved app data is preserved).
