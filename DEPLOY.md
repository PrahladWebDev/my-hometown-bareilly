# Deploy Bareilly 3D on your VPS

For the VPS that already runs your other projects. Nothing here stops Nginx, touches another site or changes the firewall.

| What | Value |
|---|---|
| VPS | `prahlad@50.6.44.245` |
| Site | `https://bareilly.prahladsingh.in` |
| GitHub repo | `https://github.com/PrahladWebDev/my-hometown-bareilly` |
| Code on VPS | `/var/www/projects/my-hometown-bareilly` |
| Served from | `/var/www/projects/my-hometown-bareilly/site` (plain files, by Nginx) |
| Port, PM2, Node, database, `.env` | None. It is a static site, so it uses almost no memory on the VPS |

Steps 1 and 2 are done. Steps 3–6 are one-time. After step 7, every `git push` to `main` deploys by itself.

> **Laptop** = your Windows PC, in PowerShell (one command per line, no `&&`).
> **VPS** = after `ssh prahlad@50.6.44.245`.

---

## 1. DNS: already done

The A record `bareilly` → `50.6.44.245` is in Hostinger. Check it on the laptop:

```powershell
nslookup bareilly.prahladsingh.in
```

It must show `50.6.44.245`.

## 2. GitHub: already done

The code is on `main` in `PrahladWebDev/my-hometown-bareilly`. To work on it, get it on your laptop once:

```powershell
cd $HOME\Downloads
git clone https://github.com/PrahladWebDev/my-hometown-bareilly.git
cd my-hometown-bareilly
```

The first push already started the GitHub workflow. It only runs the tests until you add the secrets in step 7. That is fine.

## 3. Get the code on the VPS (VPS)

```bash
ssh prahlad@50.6.44.245
```

```bash
cd /var/www/projects
git clone https://github.com/PrahladWebDev/my-hometown-bareilly.git
cd my-hometown-bareilly
bash deploy/update.sh
ls site
```

The script should end with `Files are ready. The site does not answer yet`. That is correct at this stage. `ls site` should show `index.html`, `city.json`, `fonts` and `vendor`.

If the repo is private, the clone asks for a login. Use the same method as your other private repos, because `git pull` must later work without asking.

## 4. Nginx (VPS)

```bash
cd /var/www/projects/my-hometown-bareilly
sudo cp deploy/nginx.conf /etc/nginx/sites-available/bareilly.prahladsingh.in
sudo ln -s /etc/nginx/sites-available/bareilly.prahladsingh.in /etc/nginx/sites-enabled/
sudo nginx -t
```

`nginx -t` **must** print `syntax is ok` and `test is successful`. Only then:

```bash
sudo systemctl reload nginx
curl -s -H "Host: bareilly.prahladsingh.in" http://127.0.0.1/ | grep -o "<title>.*</title>"
```

It should print `<title>Bareilly 3D</title>`.

If `nginx -t` fails, do not reload. Remove the link and look at the error:

```bash
sudo rm /etc/nginx/sites-enabled/bareilly.prahladsingh.in
```

## 5. SSL (VPS)

```bash
sudo certbot --nginx -d bareilly.prahladsingh.in
```

If it asks about redirecting HTTP to HTTPS, choose redirect. Certbot adds HTTPS to that Nginx file and sets up renewal. **Don't copy `deploy/nginx.conf` over it again later**, or you lose the HTTPS part.

### Live weather on a server set up before December 2026

The page reads the weather from Open-Meteo, so Nginx must allow that one address. Run this once:

```bash
sudo sed -i "s|connect-src 'self';|connect-src 'self' https://api.open-meteo.com;|" /etc/nginx/sites-available/bareilly.prahladsingh.in && sudo nginx -t && sudo systemctl reload nginx
```

Without it the site still works: day, evening and night follow the real sun, but there is no rain, fog or temperature.


### Unique visitor count (once)

```bash
bash /var/www/projects/my-hometown-bareilly/deploy/setup-visits.sh
```

It asks for your sudo password, adds two small addresses to this site's Nginx file, tests Nginx before reloading (and undoes the change if the test fails), and adds one cron line. It also does the live weather step above if that is still missing. No app stays running.

- Each browser is counted once with a random number. No IP address or name is kept.
- A visit counts as soon as the page opens. `https://bareilly.prahladsingh.in/visits.json` also shows `loaded` (the city started) and `failed` (it could not start on that device). Up to 30 December 2026 only visitors whose city had loaded were counted.
- The site shows the count only from 200 visitors (`n<200` in `public/index.html`). Below that, see `visits.json`.
- The same person on a phone and a laptop counts as 2. Clearing the browser data counts them again.
- The list is in `data/visits.log`. To start again from zero: `: > /var/www/projects/my-hometown-bareilly/data/visits.log`
- To remove it: delete the `include snippets/bareilly-visits.conf;` line from the Nginx file, reload Nginx, and delete the line in `crontab -e`.

## 6. Check it

On the VPS, run the script again. Now it must end with `Live: https://bareilly.prahladsingh.in`:

```bash
bash /var/www/projects/my-hometown-bareilly/deploy/update.sh
```

Then in a browser:

1. Open `https://bareilly.prahladsingh.in`. The first visit downloads about 4 MB.
2. Tap **Jhumka Tiraha**, then **Bareilly Junction**. A train should come in.
3. Tap **Sound off** to turn the sound on.
4. Open it on your phone too, on mobile data.

## 7. Automatic deploy (GitHub Actions)

The repo has `.github/workflows/deploy.yml`. On every push to `main` it:

1. **On GitHub:** checks the files, then opens the real page in a browser and waits until the city is built. If anything fails, nothing is deployed.
2. **On the VPS:** runs `deploy/update.sh`, which does `git pull`, prepares a new `site` folder and swaps it in. If the site stops answering after the swap, the old version is put back.

It needs the same secrets as your other repos. GitHub → **my-hometown-bareilly** repo → **Settings** → **Secrets and variables** → **Actions** → **New repository secret**:

| Secret | Value |
|---|---|
| `VPS_HOST` | `50.6.44.245` |
| `VPS_USER` | `prahlad` |
| `VPS_SSH_KEY` | the same private deploy key you use for PDF Jugaad / Ansuljhi, including the BEGIN and END lines |
| `VPS_PORT` | only if SSH is not on port 22 |

GitHub never shows a saved secret again, so take the private key from where you first saved it.

Test it now: GitHub → **Actions** → **Test and deploy** → **Run workflow**. Both `test` and `deploy` should turn green, and the last line of the deploy step should say `Live: https://bareilly.prahladsingh.in`.

- **Without the secrets,** the workflow still tests every push and shows a note that nothing was deployed. It does not fail.
- **Before step 3 is done,** the deploy step stops with "First-time setup is not done", and nothing changes on the server.

From now on, deploying is just this on the laptop:

```powershell
git add .
git commit -m "What changed"
git push
```

## Updating the 3D city later

A new version of the city changes `public/index.html` and `public/city.json`. Replace them in your folder, run `npm run pack` (it makes the small `city.bin` and `city.bin.gz` that visitors download), then push as above.

To see it on the laptop first (needs Node):

```powershell
npm start
```

Then open `http://localhost:5180`. Double-clicking `index.html` does not work, because browsers block loading the city data that way.

## Updating by hand (VPS)

The same script the workflow uses:

```bash
bash /var/www/projects/my-hometown-bareilly/deploy/update.sh
```

## Going back to the previous version

Quick, straight on the VPS:

```bash
cd /var/www/projects/my-hometown-bareilly
mv site site-bad
mv site-old site
rm -rf site-bad
```

Then undo the change in Git on the laptop, or the next push brings it back:

```powershell
git revert HEAD
git push
```

## Backups

Everything is in Git except the visitor list. To keep that safe, copy `data/visits.log`.

## Troubleshooting

| Problem | Cause / fix |
|---|---|
| 403 Forbidden or 404 | `site` is missing. Run `bash deploy/update.sh`. Details: `sudo tail -20 /var/log/nginx/error.log` |
| Another of your sites opens | The link in step 4 is missing, or Nginx was not reloaded |
| `nginx -t` says `unknown directive "gzip_static"` | Your Nginx was built without that module. Delete the `gzip_static on;` line in the copied file and add `gzip on; gzip_types application/json text/css application/javascript;` |
| `certbot` DNS / NXDOMAIN error | Check `nslookup bareilly.prahladsingh.in`, wait a few minutes and try again |
| Page stays on "Loading the city" | Open `https://bareilly.prahladsingh.in/city.bin`. If it gives 404, run `bash deploy/update.sh` |
| `git pull` says "Not possible to fast-forward" or "local changes" | Files were edited on the VPS. Run `git status` there. If you don't need those edits: `git checkout .` |
| Action: `Permission denied (publickey)` | `VPS_SSH_KEY` is wrong or incomplete, or its public key is not in `~/.ssh/authorized_keys` of `prahlad` |
| Action: "First-time setup is not done" | Do step 3 once on the VPS |
| Action: `git pull` asks for a username | The repo is private and the VPS has no saved access. Set up a GitHub deploy key on the VPS, or make the repo public |
| Old version still shows | Press `Ctrl + F5` |
| Another site broke after step 4 | `sudo rm /etc/nginx/sites-enabled/bareilly.prahladsingh.in`, then `sudo systemctl reload nginx` |
