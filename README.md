# 📦 Stock Check — NOMA Projects

App for doing the cleaning products stock check from your phone. You type in
the amounts, the app works out what has to be ordered and builds the Excel in
the same format as the official checklist, plus the text of the email.

It installs on the phone like any other app and **works with no connection**:
whatever you count is saved on the phone, so if the signal drops or the app is
closed, nothing is lost.

## What is in each folder

```
inventario_noma/
│
├── docs/                    ← THE APP (this folder is the one published)
│   ├── index.html           the screen
│   ├── styles.css           the colours and the layout
│   ├── calculations.js      the numbers: what is short, what to order, the email
│   ├── app.js               draws the screen and builds the Excel
│   ├── sw.js                makes the app work with no connection
│   ├── manifest.json        makes it install as an app
│   ├── exceljs.min.js       library that builds the Excel
│   ├── products.json        the 20 products (generated, not edited by hand)
│   ├── config.js            ← where the email goes (see "Sending the email on its own")
│   ├── icon-*.png           the icon that sits on the phone
│   └── photos/              copy of photos/
│
├── products.xlsx            ← THIS ONE IS EDITED: products, minimums, ideals
├── photos/                  the photo of each product
├── original_photos/         the photos straight off the phone (.HEIC)
├── web_photos/              the converted photos, not assigned yet
│
├── send_email.gs            the one that sends the email, pasted into Google
│
├── build_master.py          rebuilds products.xlsx from scratch
├── convert_photos.py        turns the phone photos into small .jpg files
├── generate_data.py         copies the Excel and the photos into docs/
├── generate_icons.py        draws the app icon (the NOMA logo)
│
├── test.js                  checks that the numbers come out right
└── test_sw.mjs              checks that it survives losing the signal
```

## To see it

```bash
python3 -m http.server 8777 --directory docs
```

And go to http://localhost:8777

To see it on the phone, with both on the same WiFi: find the computer's IP with
`ipconfig getifaddr en0` and open `http://THAT-IP:8777` on the phone.

## To check everything is still fine

```bash
node test.js      # the numbers and the data (34 checks)
node test_sw.mjs  # that the app survives losing the signal (12 checks)
```

If any come out with ✗, something broke. Nothing needs installing.

The second one matters: it checks that if something fails while saving the app
onto the phone (the signal drops, a photo does not download, the login session
expires) the app still opens with whatever it had saved, instead of ending up
broken.

## Changing products, minimums or ideals

1. Open `products.xlsx` (sheet **Products**) and edit.
2. `python3 generate_data.py`
3. `node test.js` to confirm it came out right.

## Adding a product photo

1. Copy the phone photos into `original_photos/`.
2. `python3 convert_photos.py` → they end up in `web_photos/`.
3. Look at which is which and copy it into `photos/` with the name listed in
   the **Photo** column of the Excel. For example:
   ```bash
   cp web_photos/IMG_2050.jpg photos/rinse-aid.jpg
   ```
4. `python3 generate_data.py`

If a product has no photo yet, the app shows a 📦 and works just the same.

Watch out for two names that do not match the label on the container:

- **Ultraclean ECO** → the drum says *PrimeSource · Maskinopvask u/klor Alu*.
  On top of that the checklist notes it as 20L and the container is 10 L.
- **Red / Blue pill Rational** → the labels say *Cleaner tab P-free*
  (the red one) and *Care tabs* (the blue one).

## Where the data comes from

From the official checklist **NOMA PROJECTS · Edition 1 · Validation
14-07-2026** (the photo is in `original_photos/IMG_2016.HEIC`). 20 products.

The Excel the app builds copies that format: same header, same columns, and the
rows below the minimum come out in red.

## The logo

The NOMA house shows up in two places: the icon that sits on the phone's screen
and the app header.

The original logo (`original_photos/logo_noma.jpg`) is 200x200 px, far too
small for the 512 icon. So instead of blowing it up —which would look blurry—
it is redrawn using its own measurements, in two places:

- `generate_icons.py`, for the icon's four images. Run
  `python3 generate_icons.py` if the design ever changes.
- `docs/index.html`, inside the header's `<svg class="logo">`. It is written in
  there on purpose: one file less to download, which is one problem less when
  there is no signal.

If the logo ever changes, both have to be touched.

## Sending the email on its own

Once the check is finished, the app can send the manager the email with the
Excel attached, without opening the Mail app or copying anything.

It has to be set up once. **While it is not set up the app works just the
same**: instead of the send box it shows the text to copy and paste, as always.

A phone cannot send an email on its own. That is why the sending is done by a
script that lives on Google (`send_email.gs`) and sends from your own account.

### The steps

1. Open [script.google.com](https://script.google.com) → **New project**.
2. Delete whatever comes with it and paste all of `send_email.gs`.
3. On the `KEY` line, replace the text with a long made-up key. It is not a
   serious password: it is there so that if somebody finds out the script's
   address, they still cannot use it to send emails.
4. **Deploy → New deployment** → type **Web app**.
   - *Execute as*: **Me**
   - *Who has access*: **Anyone**
5. Google asks for permission to send emails on your behalf. It has to be given.
6. Copy the address you end up with, the one ending in `/exec`.
7. Paste it into the browser. It has to answer
   `{"ok":true,"message":"The email sender is up and running."}`.
   If it answers something else, something in step 4 went wrong.
8. Fill in `docs/config.js` with that address, the same key from step 3, and
   the manager's email.
9. `git push`. Done.

The *Anyone* in step 4 sounds worse than it is: without the key the script
sends nothing, and the key only lives inside the app, which sits behind
Cloudflare Access.

### If something fails

The app says so on the same screen and **never loses the count**: you can try
again, or download the Excel and send it by hand.

| What it says | What happened |
|---|---|
| No signal | You are offline. Sending needs internet. |
| We could not talk to Google | The signal, or the address in `config.js` typed wrong. |
| The key does not match | The one in `config.js` and the one in the *deployed* script are different — see "Changing the script later". |

### Changing the script later

Saving in the editor is not enough: the `/exec` address keeps serving whatever
version was last deployed. To publish an edit **without changing the address**:

**Deploy → Manage deployments** → pick the deployment → **pencil** (edit) →
open the **Version** dropdown and choose **New version** → **Deploy**.

That dropdown is the trap. It opens with the current version already selected,
so if you hit Deploy without touching it, Google republishes the same code and
says nothing. If it worked, the version number goes up by one.

*New deployment* also works, but it hands you a different `/exec` address, and
then `docs/config.js` has to be updated to match.

If sending starts answering *"The key does not match"*, it is almost always
this: the editor has the new code but the deployment is still on an old
version.

Gmail allows 100 emails a day, so that is not a problem here.

## Where it is published

At https://control-stock.agustin-carpenco.workers.dev, on Cloudflare.
It republishes itself with every `git push`: `wrangler.jsonc` tells it the app
is in `docs/`.

## What is left

- [ ] Cut the background out of every photo so only the container is left.
      Besides looking tidier, it stops the storage room showing up in the
      background on the published page.

Already done: the login, the publishing, the NFC tag, the photos of all 20
products, and the Apps Script sending emails on its own (deployed and tested
end to end on 14-08-2026, attachment included).

## About privacy

The repository is **private**: the code, the Excel and the photos are not
visible from outside.

The published app sits behind **Cloudflare Access**: only whoever is on the
list of authorised emails gets in, with a one-time code. It also carries
`noindex` and a `robots.txt`, so it does not show up in search engines.

`original_photos/` is never uploaded: that is where the photo of the original
checklist lives, and it stays on the computer only.

## Letting someone new in

The list of who gets in lives on Cloudflare, not in the code:

[one.dash.cloudflare.com](https://one.dash.cloudflare.com) → **Access** →
**Policies** → **control-stock - Production**. It has two rules, and meeting
either one is enough:

- **Emails**: full addresses, one by one. For anyone outside NOMA.
- **Emails ending in**: `@nomaprojects.com`. Everybody at NOMA is already in,
  nobody has to be added.

To add someone: type their email in **Emails**, press Enter so it turns into a
tag, and **Save** at the bottom. It works straight away.

**The trap: Cloudflare never says the email is wrong.** If the address is not
on the list, the login screen still says "we sent you a code", but it sends
nothing — not even to spam. It does that on purpose, so a stranger cannot find
out which emails are allowed. So if the code does not arrive, it is almost
always a letter off: either in the list or in what the person typed on the
login screen. Ask them for the address exactly as it is, and copy it.

The code comes from `noreply@notify.cloudflare.com`. In Gmail it can land in
Promotions or Updates.

To see who has got in already: open the policy → **Policy tester** → the arrow.
It only lists people who have logged in at least once.

Do not swap the rules for **Everyone**. `config.js` holds the key of the email
sender, and anyone who got in could read it and send emails from your Gmail.

## Writing a new NFC tag

If the tag gets lost, any blank NFC tag will do. What goes on it is just the
app's address:

```
https://control-stock.agustin-carpenco.workers.dev
```

1. Install **NFC Tools** on the phone (free; iPhone XS or newer, or Android).
2. **Write** → **Add a record** → **URL / URI** → paste the address. Check that
   `https://` is not there twice: the app sometimes already has it in a
   dropdown.
3. **Write** and hold the tag against the top of the phone.
4. Test it: lock the phone, unlock it, bring the tag close. The notice to open
   the app has to show up.

The count saved on the phone is not lost: the address is the same as before.

Do not lock the tag ("make read-only") straight away: it **cannot be undone**.
Wait until it has worked for a few days.

A lost tag is not a risk: all it holds is the address, and getting in still
needs an email on the list.

## About the iPhone

Two things about iOS worth keeping in mind:

**The NFC tag opens the browser, not the installed app.** iOS does not know how
to hand a link to an app on the home screen. And since the two save their data
separately, it is better to always use the same way in: either the tag or the
icon, but not both.

**It has to be Safari.** Chrome on the iPhone does not support the mechanism
that makes the app work with no connection — Apple only enables it in Safari
and in installed apps. If the default browser is Chrome, the app works but does
not open without signal. On Android none of this happens.
