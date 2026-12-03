# Putting the site online (preview)

This gets the site onto a free Netlify address, such as `three35-studios.netlify.app`, so you can test the real contact form and check it on other browsers and your phone.

While the domain in `src/site.config.ts` is still a placeholder, the site runs in **preview mode**: every page tells search engines not to index it, and `robots.txt` blocks crawlers. Preview mode switches off by itself once you set the real domain.

Netlify and GitHub change their screens from time to time, so a button may be worded slightly differently from what's written here.

## 1. Create the GitHub repository

1. Go to **github.com** and sign in (the same account as the Paddock Pit Wall).
2. Click **+** (top right) → **New repository**.
3. Repository name: `three35-site`.
4. Choose **Private**.
5. Leave everything else empty: **no** README, **no** .gitignore, **no** licence. The project already has these.
6. Click **Create repository**, then copy the address it shows, which looks like `https://github.com/JonerF1/three35-site.git`.

## 2. Upload the code

Claude can do this step: give it the address from step 1. Or run these yourself in PowerShell:

```powershell
cd "C:\Users\rands\Desktop\Three-35 Designs\Website\three35-site"
git remote add origin https://github.com/JonerF1/three35-site.git
git push -u origin main
```

The first time, a GitHub sign-in window may open. Sign in there to allow the upload.

## 3. Connect Netlify

1. Go to **app.netlify.com** and sign up or sign in. **Sign in with GitHub** is easiest.
2. **Add new site** (or **Add new project**) → **Import an existing project** → **GitHub**.
3. Allow Netlify to see your repositories. You can limit it to just `three35-site`.
4. Pick `three35-site`. The build settings fill in from `netlify.toml` (build command `npm run build`, publish folder `dist`). Don't change them.
5. Click **Deploy**. The first build takes a minute or two.
6. Optional: **Site configuration** → **Change site name** → `three35-studios`, so the address becomes `three35-studios.netlify.app`.

## 4. Turn on the contact form

New Netlify sites have form detection switched off, so the form won't work until you do this:

1. In the site, open **Forms** → **Enable form detection**.
2. Go to **Deploys** → **Trigger deploy** → **Deploy site**, so Netlify picks up the form.
3. Back in **Forms**, the form named **contact** should now be listed.
4. **Forms** → **Form notifications** (or **Site configuration → Notifications → Emails and webhooks**) → **Add notification** → **Email notification**. Use your personal email for now, and choose the **contact** form.

## 5. Test

- Send a message through the form on the live preview. It should show "Thanks, message sent", appear under **Forms** in Netlify, and arrive in your inbox. Check spam the first time.
- Open the preview in Safari (Mac and iPhone), Chrome and Firefox, and on an Android phone if you have one.

## Later: launching on your own domain

1. Buy the domain and set up the email address on it.
2. Put the real values in `src/site.config.ts`: domain, email, reply time, prices, scheduling link, analytics.
3. In Netlify: **Domain management** → **Add a domain**, and follow its DNS steps. HTTPS is set up automatically.
4. Switch the form notification to the new email address.
5. Every change pushed to GitHub redeploys the site automatically.
