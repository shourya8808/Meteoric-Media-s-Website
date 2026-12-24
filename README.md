# Meteoric Media website

A static site: plain HTML, CSS and JavaScript. No build step and no libraries. Run it with any local server:

    python3 -m http.server 8000

## Pages

- `index.html`: home. One particle world that changes shape as you scroll.
- `podcasting.html` and `launch.html`: the two services. Launch covers launch video and X amplification.
- `blog.html` and `blog-*.html`: the blog. To add a post, copy a `blog-*.html` file, link it from `blog.html`, and add its file name to `mine` in `js/main.js`.
- `audit.html`: the free podcast check. Its questions and advice are in `js/main.js`.

The header and footer are repeated on every page, so change them in each.

## Things you will want to change

- **Booking link:** paste your Calendly URL into `BOOKING_URL` at the top of `js/main.js`. Until then, every "Book a call" button opens an email.
- **Scenes:** every `.sc` section names a shape and where it sits: `data-shape="rocket" data-at="x,y,z,scale"` (`data-phone` for phones). Shapes: mark, mic, rocket, globe, galaxy, wave, frames, film, xlogo, net, bars, chip.
- **Particles:** mark, mic, rocket and globe are clouds of 50,000 points packed into PNGs in `assets/points`. The other shapes are drawn in code, in `make` in `js/main.js`.

## Credits

The Earth shape is based on NASA imagery. Text is set in Inter (open licence in `assets/fonts`). The logo is always the supplied SVG, never typed.
