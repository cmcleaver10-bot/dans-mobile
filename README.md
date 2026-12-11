# Mobile Mechanic Dan — One-Page Website

A responsive, single-page website for **Mobile Mechanic Dan** serving **Lehigh County, Montgomery County, and Berks County, PA**.

## Files

- `index.html` — Page structure, hero section with the embedded **Request a Mobile Repair Quote** form at the top, credentials, services, service area, and Facebook reviews link.
- `styles.css` — Responsive dark/light automotive layout and form styling.
- `script.js` — Quote form validation, service pre-selection, email delivery via FormSubmit / Formspree, and `mailto:` + clipboard fallback.

## Connect Dan's Email Address

Open `script.js` and add Dan's email address to `QUOTE_EMAIL_CONFIG` at the top of the file:

```js
const QUOTE_EMAIL_CONFIG = {
  danEmail: 'dan@example.com',
  formspreeEndpoint: ''
};
```

- When hosted on a web server (GitHub Pages, Netlify, Cloudflare Pages, Firebase Hosting, etc.), FormSubmit emails every submission directly to `danEmail` with no backend needed. (On the first live submission, FormSubmit sends a one-time confirmation email to activate the address.)
- Alternatively, paste a [Formspree](https://formspree.io/) endpoint into `formspreeEndpoint`.
- If neither is set yet, submitting the form displays a formatted summary with an **Open in Email App to Send** (`mailto:`) button and a **Copy Details** button.

## Optional: Use an Existing Google Form Embed Instead

If Dan ever wants to embed his existing Google Form directly inside `#quote-card` in `index.html`, replace the `<form id="quote-form">...</form>` block with his Google Form `<iframe>` embed code.
