# Meteoric Media website

A static site: plain HTML, CSS and JavaScript, no build step. Open `index.html` through any local server:

    python3 -m http.server 8000

## Things you will want to change

- **Booking link:** paste your Calendly URL into `BOOKING_URL` at the top of `js/main.js`. Until then, every "Book a call" button opens an email.
- **Words:** everything is in `index.html`, except the episode format picker, which is the `formats` list in `js/main.js`.
- **Colours:** the brand palette is at the top of `css/styles.css`.

Text is set in Inter (`assets/fonts`, open licence). The logo is always the supplied SVG, never typed.
