# Vitaplan (free, no server, no business account)

Enter a customer's name, WhatsApp number, age, gender, height, weight and activity level.
Vitaplan works out BMI (Underweight / Normal / Overweight / Obese) and daily calories, builds a
private personal page for the customer, and makes a QR code that opens it. The QR works for anyone,
on any phone or network, once the site is online.

**How it works:** it is a static website. The customer's plan is stored *inside the link* (and so inside
the QR code), not in a database. So there is nothing to host except these files, nothing to pay for,
no customer data stored anywhere, and every QR you ever make keeps working.

## 1. Try it on your computer
```bash
cd vitaplan-static
python3 -m http.server 8000
```
Open http://localhost:8000, fill in the form and click **Create plan and QR code**.
(A QR made on localhost only opens on your own computer. That is expected. Step 3 fixes it.)

Optional check (needs Node.js): `node tests/test_calc.js`

## 2. Put it online for free (GitHub Pages)
1. Create a free account at github.com and make a **new public repository** named `vitaplan`
   (the code has no customer data in it, so public is fine).
2. In Terminal:
```bash
cd vitaplan-static
git init
git add .
git commit -m "Vitaplan"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/vitaplan.git
git push -u origin main
```
3. On GitHub open the repo: **Settings > Pages > Build and deployment > Deploy from a branch >
   main / (root) > Save**.
4. After about a minute your site is live at `https://YOUR_USERNAME.github.io/vitaplan/`.

(Other free options that work the same way: Netlify and Cloudflare Pages. Upload the folder, done.)

## 3. Use the online site
Open `https://YOUR_USERNAME.github.io/vitaplan/` and create a customer. The QR now points to the online
page, so anyone can scan it. Test it with your phone on mobile data (Wi-Fi off).

If you want to create plans from your own computer while testing, open `js/config.js` and set
`baseUrl` to your online address (with a trailing slash). Leave it empty once you use the online site.

## 4. Sending on WhatsApp (free)
After you create a plan you get:
- **Send on WhatsApp**: opens a chat with the customer's number, with the message and personal link
  already written. You press send. (Fully automatic sending needs Meta's paid WhatsApp Business API,
  and unofficial tools that fake it can get your number banned, so this is the safe free way.)
- **Share QR image** (on phones): shares the QR picture straight into WhatsApp.
- **Download QR**: saves the QR as a PNG.

On the customer's personal page they can also **Save as PDF** and download the QR.

## Files
| File | Job |
|---|---|
| `index.html`, `js/app.js` | The form, live BMI gauge, QR, WhatsApp buttons |
| `plan.html`, `js/plan.js` | The customer's personal blog page |
| `js/calc.js` | BMI, categories, calories (Mifflin-St Jeor), macros, link encoding |
| `js/qr.js`, `vendor/qrcode.js` | QR drawing (library is MIT licensed, bundled, works offline) |
| `css/style.css` | All styling |

## Good to know
- Calorie target = maintenance + 500 (underweight), +0 (normal), -500 (overweight), -750 (obese), never below
  1500 kcal (men) or 1200 kcal (women). Customers must be 18+, because BMI categories for under 18s use different charts.
- Anyone who has the link can read the plan (that is what makes the QR scannable by anyone). The phone number
  is never put in the link. The link holds only name, age, gender, height, weight and activity level.
- This is general guidance, not medical advice.
