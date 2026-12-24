<div align="center">
  <a href="https://prayushdesai.com">
    <img src="favicon.svg" alt="pd" width="64" height="64">
  </a>
  <h1>prayushdesai.com</h1>
  <p>
    Source for my personal website. A single page of hand-written HTML and CSS,<br>
    hosted on <a href="https://pages.github.com">GitHub Pages</a>.
  </p>
  <p>
    <a href="https://prayushdesai.com"><strong>Visit the site →</strong></a>
  </p>
</div>

<br>

<a href="https://prayushdesai.com">
  <img alt="Screenshot of prayushdesai.com" src="assets/preview.png">
</a>

## Stack

- **Markup & styles:** plain HTML and CSS, nothing to build
- **Game:** *1,000 monkeys*, a one-button trading game. Hold to own the stock, let go to sell. After 25 seconds, 1,000 monkeys make your trades (as many, each held as long) at random times on the same chart. That's a permutation test, so the p-value says whether you were good or just lucky. Vanilla JavaScript on a `<canvas>`.
- **Type:** [Schibsted Grotesk](https://fonts.google.com/specimen/Schibsted+Grotesk), one typeface for everything
- **Palette:** one warm paper tone, near-black ink, and UW red for hover states
- **Hosting:** GitHub Pages
- **Domain & DNS:** Cloudflare

## Structure

```
.
├── index.html      # the homepage: markup and styles
├── game.js         # the game: input, drawing and sound
├── market.js       # the made-up market and the monkey statistics
├── test.mjs        # checks that luck looks like luck and skill pays: node test.mjs
├── 404.html        # served by GitHub Pages for unknown paths
├── favicon.svg
├── assets/         # project pictures, social preview image and README screenshot
├── robots.txt
├── sitemap.xml
└── CNAME           # points GitHub Pages at prayushdesai.com
```

## Running locally

There's no build step. Clone it and serve the folder:

```sh
git clone https://github.com/prayush27/prayushdesai.com.git
cd prayushdesai.com
python3 -m http.server 8000
```

Then go to [localhost:8000](http://localhost:8000).

## Using this code

You're welcome to borrow from it. The code is MIT-licensed, so take what's useful. If you base your own site on the design, a link back to [prayushdesai.com](https://prayushdesai.com) would be appreciated. Please don't publish my name, photos or writing as your own.

## Contact

[pdesai25@wisc.edu](mailto:pdesai25@wisc.edu) · [LinkedIn](https://linkedin.com/in/prayushdesai)
