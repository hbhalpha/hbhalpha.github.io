# Bohan Hou — Personal Homepage

Static GitHub Pages site. No build step, framework, or font CDN.

- `index.html`: all content — hero, education and experience, updates, about, featured research, publications, honors, contact.
- `assets/site.css`: the whole design. Ink, paper and one blue accent; no gradients. Both themes are defined by the token blocks at the top: change `--accent` to re-tint the site, and `--p-far` / `--p-mid` / `--p-near` to re-color the hero model.
- `assets/site.js`: theme switch, navigation, publication filters and search, the `Ctrl K` quick search, paper counters, scroll reveals, the hero model, the robots and the backdrop marks.
- `assets/logos/ntu-crest.webp` and `sdu-seal.webp`: square crops of the university logos so the marks stay legible at small sizes.
- `assets/fonts/bohan-kai.woff2`: self-hosted three-glyph subset for 侯博涵, derived from [Ma Shan Zheng](https://github.com/google/fonts/tree/main/ofl/mashanzheng). The subset is renamed Bohan Kai; original copyright and SIL Open Font License are included in `bohan-kai-OFL.txt`.
- Featured-tile images taken from the official project pages and re-encoded: `assets/papers/rynnbrain-cover.jpg` (cover frame of the RynnBrain video, `RynnBrain.github.io/assets/fengmian.png`), `rynnunify-robot.webp` (poster of the RynnUnify real-robot film, `RynnUnify.github.io/assets/hero-robot-poster.webp`) and `rynnbrain11-real.webp` (real-robot results, `RynnBrain.github.io/assets1.1/real-robot-results.png`). Paper previews in `thumbs/` have blank margins trimmed.
- `assets/papers/`: original research figures. Responsive WebP previews in `thumbs/` link to these full-size originals. Keep the image width/height and source-set descriptors accurate when adding figures.

## Moving parts

- **Hero model**: a canvas point cloud that morphs through the four stages named in the tagline: perceive (sphere), reason (knot), imagine (terrain), act (robot arm). It pauses off screen and follows the pointer.
- **Rynn series row**: the four links under the hero are written by hand in `index.html` and jump to the matching `#paper-…` entries.
- **Robots**: one line-drawn robot, built in `site.js` (`makeBot`), in four roles — the greeter on the series line (eyes follow the pointer; click it for a line of text), the rider on the timeline, the walker on the footer line, and a puzzled one when a search has no results. Its phrases are the `lines` array.
- **Backdrop**: the site's own hand-swept cloud brushwork (`assets/flow.svg`, derived from the earlier `water-paper.svg` and used as a CSS mask) enters from the top-right corner and is echoed in the bottom-left — flowing gold on the night sky, flowing clouds of blue ink by day, with a slow glint (`--flow-dim`, `--flow-bright`). In the dark theme `initSky` in `site.js` draws stars on a canvas: they twinkle, shift with scrolling, brighten near the pointer, and now and then one falls.
- **Entrance motion**: elements with the `reveal` class animate in once when scrolled to — tiles rise, timeline and list rows slide in, figures are uncovered from the top, headings come up word by word.
- **Figures in dark mode**: diagrams sit on tinted paper (`--figure-bg`) and brighten on hover; photographs (`is-photo`) are shown as they are.

All of it is decorative: hidden from assistive technology, still under reduced motion, and the page reads fully without JavaScript.

The other stylesheets, scripts and SVG artwork in `assets/` (`daylight`, `folio`, `nocturne`, `refinement`, `publications`, `kinetic`, `interactions`, `image-loader`, the margin art) belong to the previous design and are no longer loaded.

Preview locally with `python -m http.server 8766`, then open `http://localhost:8766`.

## Adding a publication

Add an `<article class="paper-card">` to the list in `index.html`. The filters, counts and quick search all read these attributes at runtime:

- `data-topics`: `understanding`, `generation`, `agents`, or `robot` (space-separated for more than one).
- `data-author-role`: `first`, `co-first`, `core`, or `co-author`. The *First / Co-first* filter includes `core`.
- `data-venue` and `data-kind` (`conference`, `journal`, `preprint`, `challenge`): used for the NeurIPS and journal counts.
- `data-selected="true"`: shown in the default *Selected* view.

The static numbers in the HTML (filter counts and the counts beside the Publications heading) are fallbacks for visitors without JavaScript; update them too. Featured tiles in the *Research* section are written by hand.

## October 2026 papers and figure sources

- [RynnVLA-Latent](https://arxiv.org/abs/2610.34356): Figure 4, VLA pretraining/post-training architecture. Core-contributor markers follow the [official project page](https://alibaba-damo-academy.github.io/RynnVLA-Latent.github.io/).
- [RynnUnify](https://arxiv.org/abs/2610.32965): Figure 1, teaser. Core-contributor and project-leader markers follow the paper and [official project page](https://alibaba-damo-academy.github.io/RynnUnify.github.io/).
- [GPT-GEAR / Astra](https://arxiv.org/abs/2610.28259): Figure 1, teaser. Equal-contribution markers follow the [official project page](https://6uooon9.github.io/GPT-GEAR/).

RynnUnify, RynnBrain 1.1, RynnBrain, RynnValue, and RynnVLA-Latent are pinned at the beginning of the publication list. Pinning changes their display order, not their publication dates or contribution labels.
