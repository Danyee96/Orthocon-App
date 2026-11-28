# ORTHOCON 2026 · Conference Web App + Admin Dashboard

An installable web app (PWA) for ORTHOCON 2026. On a laptop it opens as a normal website with a sidebar. On a phone it looks and works like a native app, and attendees can add it to the home screen. Content is edited in the built-in **Admin Dashboard** at `/admin`.

- **No build step, no database.** Plain HTML/CSS/JS + a little PHP. Edit in VS Code → push to Git → Hostinger deploys.
- **Content edits don't need a deploy.** Save in `/admin` and the app updates for everyone.
- **Works offline** once opened (handy when Wi-Fi at the venue is weak).

---

## 1. Project structure

```
index.html              App page (shell)
manifest.webmanifest    App name, icons, colours (used for "Install app")
sw.js                   Service worker: offline + update prompt (bump VERSION on code changes)
.htaccess               HTTPS redirect, caching, security
assets/
  css/app.css           All app styles (mobile first; laptop layout at ≥1024px)
  js/config.js          Settings (content URL, refresh interval)
  js/app.js             Layout, routes, navigation
  js/views/*.js         One file per group of screens (home, programme, people, research, expo, more)
  js/components.js      Shared cards (session card, speaker row…)
  icons/, fonts/        App icons + self-hosted fonts (offline-safe)
data/official.json          Official conference content (used until the first save in /admin)
api/content.php         Public read-only feed the app loads
admin/                  Admin Dashboard (login, editor, uploads, CSV import, backups)
storage/                LIVE content, admin login, backups  ← not in Git
uploads/                Images/PDFs uploaded via /admin      ← not in Git
```

`storage/` and `uploads/` are in `.gitignore`, so **deploying new code never overwrites the content** your team has entered.

---

## 2. Deploy to Hostinger (Git)

1. **Before the first push:** open `admin/config.php` and change `SETUP_CODE` to your own secret.
2. Create a **private** GitHub repo and push this folder:
   ```bash
   git init && git add . && git commit -m "ORTHOCON app v1"
   git branch -M main
   git remote add origin git@github.com:YOUR-ACCOUNT/orthocon-app.git
   git push -u origin main
   ```
3. In **hPanel → Websites → (domain) → Advanced → Git**:
   - Repository: your repo URL · Branch: `main`
   - Install path: an **empty** folder, e.g. `public_html/app` for `orthocon2026.com/app`, or the root folder of a subdomain such as `app.orthocon2026.com`.
   - For a private repo, add the SSH key hPanel shows to GitHub → *Settings → Deploy keys*.
   - Click **Deploy**. Turn on **Auto deployment** and add the webhook URL to GitHub (*Settings → Webhooks*) so every push goes live automatically.
4. Make sure **SSL is active** for that domain/subdomain (hPanel → Security → SSL). Installing the app on phones requires HTTPS.
5. Visit `https://YOUR-DOMAIN/admin/`, enter the setup code, and create the admin username + password.

> PHP 8.0+ is required (Hostinger default is fine). The `storage/` and `uploads/` folders are created automatically on first use.

---

## 3. Editing content (Admin Dashboard)

Go to `/admin` and sign in. Everything saves instantly and goes live.

| Section | What it controls in the app |
|---|---|
| Event settings | Name, theme, dates, venue, links, secretariat, **Full programme PDF** |
| Programme sessions | Day-wise programme, filters, My Agenda |
| Speakers & committee | Faculty pages; category *Committee* fills the Organizing Committee page |
| Abstracts & posters | Abstract list + PDF/e-poster files |
| Exhibitors / Sponsors | Exhibition & sponsor pages (logos supported) |
| Floor plans | Images on the Venue page |
| Announcements | Bell icon list (new ones show a red badge) |
| FAQs | FAQ page |
| CSV import | Bulk import from Excel / Google Sheets (download the template first) |
| Backups | Automatic copy before every change; restore with one click |

**Programme PDF workflow:** upload the new PDF in *Event settings → Full programme PDF*. For the interactive programme, put the sessions in a sheet using the CSV template and import it (choose *Replace* when a fully new programme arrives).

The bundled content is sourced from the official conference website and its linked timetable and workshop flyers.

---

## 4. Changing the app's code

1. Edit files in VS Code (e.g. `assets/css/app.css` for colours, `assets/js/views/home.js` for the home screen).
2. **Bump `VERSION` in `sw.js` and the matching asset URL versions** in `index.html`, JavaScript imports, and the service worker’s precache list. This signals an update and keeps browsers from mixing cached modules across releases.
3. `git commit` + `git push`. Hostinger deploys, and users see **"A new version is available → Update"**.

Test locally with PHP's built-in server:
```bash
php -S localhost:8080
# app:   http://localhost:8080
# admin: http://localhost:8080/admin
```

Change colours in the `:root` block at the top of `assets/css/app.css`. To change the app icon, replace the PNGs in `assets/icons/` with the same sizes.

---

## 5. How attendees install it

- **Android (Chrome):** share the app’s HTTPS address with `#/install` appended, for example `https://YOUR-DOMAIN/app/#/install`. Open it in Chrome, tap **Install app**, then confirm. If Chrome offers installation through its ⋮ menu, choose **Install app** or **Add to Home screen** there.
- **iPhone (Safari):** Share button → *Add to Home Screen* (the Profile tab shows this hint on iPhone).
