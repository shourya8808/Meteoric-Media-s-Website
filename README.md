# Meteoric Media website

A static site: plain HTML, CSS and JavaScript. No build step and no libraries. Run it with any local server:

    python3 -m http.server 8000

## Pages

- `index.html`: home. The opening particles become a microphone or a rocket, one for each service.
- `podcasting.html` and `launch.html`: the two services. Launch covers launch video and X amplification.
- `blog.html` and `blog-*.html`: the blog. To add a post, copy a `blog-*.html` file, link it from `blog.html`, and add its file name to `mine` in `js/main.js`.
- `audit.html`: the free podcast check. Its questions and advice are in `js/main.js`.

The header and footer are repeated on every page, so change them in each.

## Things you will want to change

- **Booking link:** paste your Calendly URL into `BOOKING_URL` at the top of `js/main.js`. Until then, every "Book a call" button opens an email.
- **Footage:** every `.film` element shows a file from `assets/media`. It starts as the brand halftone and resolves into the picture. Swap a file, keep the name, and the effect still works.
- **Particles:** the shapes live in `assets/points`. Each is a cloud of 50,000 points packed into a PNG.

## Credits

Launch, crowd and Earth footage: NASA (images.nasa.gov), used under NASA's media usage guidelines. NASA does not endorse this site.
Text is set in Inter (open licence in `assets/fonts`). The logo is always the supplied SVG, never typed.
