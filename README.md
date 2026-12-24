# Meteoric Media website

A static site: plain HTML, CSS and JavaScript. No build step and no libraries. Run it with any local server:

    python3 -m http.server 8000

## Things you will want to change

- **Booking link:** paste your Calendly URL into `BOOKING_URL` at the top of `js/main.js`. Until then, every "Book a call" button opens an email.
- **Words:** the home page is `index.html`; each service has its own page (`launches.html`, `podcasts.html`, `distribution.html`), and `audit.html` is the free podcast check (its questions and advice are in `js/main.js`). The header and footer are repeated in all five, so change them in each.
- **Footage:** every `.film` element shows a file from `assets/media`. It starts as the brand halftone and resolves into the picture. Swap a file, keep the name, and the effect still works.

## Credits

Launch, crowd and Earth footage: NASA (images.nasa.gov), used under NASA's media usage guidelines. NASA does not endorse this site.
Text is set in Inter (open licence in `assets/fonts`). The logo is always the supplied SVG, never typed.
