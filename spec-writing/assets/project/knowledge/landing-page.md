# The landing page

How the product's landing page is designed and built. Read it before adding or changing anything on it. `<app>` is the product's name in kebab-case, as in package names and paths, and `<App>` the same name in PascalCase, as `SPEC.md`'s header gives them.

The landing page is the public page at `/` of `apps/<app>-app`. It has one job: a buyer who has never heard of `<App>` understands what it is, who it's for and why it beats what they do today, and takes the next step. It's the first thing anyone sees of the product, so it's built to be the best page in the repository: beautiful, creative, about this product and nothing generic, and convincing enough that a buyer acts.

SPEC §5's landing page subsection holds this product's choices: the buyer, the promise, the patterns picked from [§2](#2-the-patterns), the sections in order, the primary action and where it leads, the proof, and the visual direction. This file says how to turn them into the page. Where the two differ, the spec holds.

It's not the docs site: the docs site's `landing/` folder, when the spec has one, renders the docs, and this page links to it. When the spec's Decisions table records the landing page as off, this file doesn't apply, and `/` sends a visitor to sign in.

## Contents
- [1. The bar](#1-the-bar)
- [2. The patterns](#2-the-patterns)
- [3. The message](#3-the-message)
- [4. Show the product](#4-show-the-product)
- [5. The design](#5-the-design)
- [6. Where it lives](#6-where-it-lives)
- [7. Fast, accessible and found](#7-fast-accessible-and-found)
- [8. Look at it, then make it better](#8-look-at-it-then-make-it-better)
- [9. Before it ships](#9-before-it-ships)

## 1. The bar

- **The five-second test.** Someone who sees the first screen for five seconds can say what the product does, who it's for and what to click. If they can't, nothing below the fold matters.
- **About this product, not any product.** Swap in another product's name and the page should stop making sense. Generic lines ("Supercharge your workflow", "All-in-one platform", "Built for teams") and generic art (an abstract dashboard, a stock photo, a blob) fail this.
- **Designed, not assembled.** The page has a visual idea of its own, drawn from the domain, carried through every section ([§5](#5-the-design)). A row of identical cards under a centered headline, with a purple gradient and emoji icons, is a template, and a buyer has seen it a thousand times.
- **Convincing, not decorated.** Every section moves the buyer one step: from "what is this" to "this is for me", to "this works", to "I trust it", to "I'll try it". A section that moves no one is cut, however good it looks.
- **True.** Every claim is something the app does today, of what v1 holds (SPEC §5), and every piece of proof is real ([§3](#3-the-message)).

## 2. The patterns

The spec picks one hero, the sections that follow, the business model the primary action serves, and a style. These are the names it uses.

**Hero layouts.**

| Pattern | What it is | Fits |
| --- | --- | --- |
| Classic centered hero | Headline, subhead, one primary action, and a product screenshot below | Most B2B tools; the default |
| Split hero | Copy and action on one side, the product visual on the other | A visual that needs room to explain itself |
| Product in the hero | The real UI, a live demo or an animation front and center, to try before signing up | Dev tools, design tools, anything that sells itself once touched |
| Video hero | A looping background video or an explainer clip | A product that's hard to show in a still |
| Email-capture hero | The only action is typing an email | A waitlist, an early-stage or pre-launch product |

**Content structures.**

| Pattern | What it is | Fits |
| --- | --- | --- |
| Feature grid, or bento | Cards of different sizes, each a feature at a glance | Several strong features that each show well in a small frame |
| Problem → solution | The pain, the shift, then the product, as the visitor scrolls | A product that must convince before it explains |
| Use cases, or personas | Tabs or sections: for clinics, for labs, for owners | A broad tool that serves different audiences |
| Social proof first | Logos, testimonials or numbers at the top | Enterprise buyers, for whom trust is the barrier |
| Comparison | Us against the old way, or against named competitors, often as a table | A crowded market, or a buyer replacing something |
| Templates, or a gallery | Outputs people can start from | A product whose results are its best argument |

**Business model**, which decides the primary action.

| Pattern | Primary action | The page adds |
| --- | --- | --- |
| Developer-first | "Get started", with `npm install` or `curl` in the hero | Code samples, a terminal, API examples, docs close by |
| Enterprise, or sales-led | "Book a demo" | Security and compliance, case studies, little or no self-serve pricing |
| Product-led growth | "Start free", no credit card | Pricing early, the product shown working |
| Pricing-forward | "Choose a plan" | The pricing table on or near the page |

**Style.**

| Pattern | What it is |
| --- | --- |
| Minimal, typographic | Little imagery, big type, a lot of whitespace |
| Dark, gradient-heavy modern tech | Glows, gradients and dark backgrounds, common in AI and dev tools |
| Illustrated, playful | Custom illustrations and friendly branding |
| Long-scroll narrative | Sections that unfold and animate as the visitor scrolls |
| One screen | Everything in one viewport, for a very simple product or a launch |

**The rule of thumb**, where the spec leaves a choice open:
- a simple, self-serve product: a centered hero with a live demo or a screenshot, and "Start free";
- a complex or enterprise product: social proof, use cases, and "Book a demo";
- a technical audience: a code-first hero, with the docs close by;
- early stage or pre-launch: email capture, with a strong one-line promise.

The patterns are a starting point, not a mold. Combine them as the spec says, and bend them where the product needs it.

## 3. The message

Write the words before designing anything. A beautiful page with a weak message loses to a plain page with a strong one.

- **The headline** says the outcome the buyer gets, in their own words: SPEC §2's quotes and pain points are where those words come from. Concrete beats clever: "Every prescription signed, sent and tracked in one place" over "Healthcare, reimagined".
- **The subhead** says what the product is and how it gets that outcome, in one or two sentences.
- **One primary action**, the same words and the same place it leads every time it appears: in the hero, after the strongest proof, and at the end. Everything else is a secondary action, styled as one. A signed-in visitor sees "Open `<App>`" in its place.
- **Each feature section sells an outcome, then shows the feature.** The heading is what the buyer gets; the body and the visual are how. Each traces to a module of SPEC §5, so nothing is promised that v1 doesn't build, and it goes on the page once that module works ([How it grows](#how-it-grows)).
- **Answer the objections before they're raised:** what it costs, whether their data is safe, how long it takes to start, how they move from what they use now, what happens if they leave. A short FAQ catches the rest.
- **Proof is real or absent.** Never invent a customer, a logo, a testimonial, a rating or a number. Use what's true today: the product itself shown working, what it replaces, the standards it meets, the founder's own story. Where real proof will come later (the first customers' quotes), the spec names the slot, and the page ships without it rather than with a fake. An empty slot is an item in `BACKLOG.md`, since only the user can supply the proof.
- **Plain and short.** Short sentences, active voice, the buyer's words over the product's jargon. `knowledge/ui-copy.md` applies, its §3 and §5 above all.

## 4. Show the product

The product is the best argument for itself. Show it, real and working, more than you describe it.

- **Real screens, not mockups of screens.** Render the product's own components from `<app>-ui` with seeded demo data, or use screenshots captured with Playwright from the host app in its e2e mode, over its seeded data. A hand-drawn imitation of the UI drifts from the product and looks like every other.
- **Real demo data.** Names, amounts and records a buyer in the domain would recognize, written for the page, never lorem ipsum or "John Doe". It's the seed script's demo tenant, or a fixture beside it.
- **Show the moment that matters.** Crop and frame each visual on the one thing its section claims: the conflict caught, the invoice sent, the chart that answers the question. A full screen at thumbnail size shows nothing.
- **Interactive where it convinces.** With the product-in-the-hero pattern, the demo runs the real components against the fake API `<app>-ui` tests with, from `@<scope>/<app>-ui/testing`, in the browser, so it needs no account and writes nothing.
- **Kept current.** The host app's `screenshots` script regenerates the screenshots, so a change to a screen reaches the page in one command, not a redesign.

## 5. The design

Before writing a component, settle the direction, and write it at the top of `apps/<app>-app/src/landing/README.md`: the concept in one sentence, the palette, the type, the motif, and the motion. Build from that, and check each section against it.

- **The skin and the product's design direction are the starting point** (SPEC §9, `knowledge/ui-design.md` §2). The page wears the ui-kit skin the spec names, like every screen, so the page and the product feel like one thing. Extend its language (its borders, shadows, shapes, type and surface) into the page's own visuals; don't paint over it with a look of another kind.
- **One idea, from the domain.** A clinic's page might take its rhythm from a calendar's grid; a logistics product from routes and maps; a finance tool from ledger lines. The idea sets the motif, the shapes, the illustrations and the motion, so the page feels made for this product.
- **Typography carries it.** A display face with character for headlines, paired with a readable text face, both self-hosted. A clear scale, with the headline large enough to own the first screen, and line lengths of 60 to 75 characters for reading.
- **A restrained palette, one accent.** The accent marks what to click and what matters most. Gradients, glows and texture, where the style calls for them, serve the idea, not fill space.
- **Space and rhythm.** Generous whitespace, a consistent grid, and sections that vary their layout (wide visual, split, grid, full-bleed quote) so the scroll has a rhythm rather than a repeat.
- **Hierarchy decides the eye's path.** On each screen, one thing is seen first, one second, one third. If everything is bold, nothing is.
- **Motion with a purpose.** Entrances that reveal a section's point, a demo that plays the product's moment, hover states that answer. Under `prefers-reduced-motion`, everything shows at once and nothing moves.
- **Details are the craft.** Aligned edges, optical balance, consistent radii, real hover and focus states, crisp images at every density, and a favicon and social image that match.
- **Light and dark** both designed, from the same tokens.

## 6. Where it lives

```
apps/<app>-app/src/landing/
├── README.md        the design direction (§5)
├── content.ts       every word on the page, in one place
├── sections/        a component per section: hero.tsx, problem.tsx, features.tsx, pricing.tsx, faq.tsx, final-cta.tsx…
├── visuals/         the product frames, demo wiring, illustrations and motifs
└── landing-page.tsx the page: the sections in SPEC §5's order
```

- The route at `/` renders `landing-page.tsx`. It's public, and needs no session; the only thing it reads is whether a visitor is signed in, to swap the primary action for "Open `<App>`".
- **It's the host app's, not `<app>-ui`'s.** The UI package holds the screens other hosts install; the landing page is this product's own marketing. It imports `<app>-ui`'s components only to show them, never to change them.
- **Built from ui-kit's primitives**, and from the theme's tokens, as `knowledge/ui-writing.md` §2 and §11 say. A color, gradient, font or shadow the page needs and the theme lacks is a new token in the host app's theme, named for its role and set in both themes, never a value written in a component.
- **Links are core `PageLink`,** and one that looks like a button `PageLinkButton`, as `knowledge/ui-writing.md` §5 says: the nav, a section's link (`#pricing`) and the primary action alike. Never a plain `<a>`.
- **Every word in `content.ts`**, so the copy is reviewed in one file and the sections hold only layout. With more than one language, it's the host app's locale files instead, as `knowledge/ui-writing.md` §12 says.
- **The pricing section reads the plans** from the same source billing does, when the spec has billing, so a price is never written twice.
- **The primary action's target** is the one the spec names: auth-ui's sign-up page, a demo-booking link from an environment variable, or the email capture the spec designs. The page never stores an email or calls a vendor of its own.

### How it grows

The page is designed in Phase 0 and changes with the app. After every round, it's a finished page for what the app is that day.

- **Phase 0 designs it for real:** the direction, the hero and the sections that are already true. With no product screens yet, its visuals come from the domain and the page's motif, never from an imitation of the UI.
- **Every later round updates it,** in the same worktree as the feature. A new feature adds its section or its place in one, a changed feature changes its words and visuals, and a removed one leaves the page. When a round changes nothing a buyer cares about, the page stays as it is, and the hand-over says so.
- **Only what works is on it.** The headline may say the outcome the whole product is for. Every other claim, section and link waits for the round that makes it true, with no "Coming soon". The primary action is "Sign in" until its target in SPEC §5 exists.
- **Real screens replace drawn visuals** as soon as there are screens worth showing.
- **Fit the new section into the whole.** Read the headings in order, and look at the sections beside it. Reorder, merge or cut, so the page never becomes a list of features in the order they were built.
- **The final polish,** a late slice of Phase 2, takes the page as one piece: its story, its rhythm, visuals retaken from the finished screens, and [§7](#7-fast-accessible-and-found)'s targets.

## 7. Fast, accessible and found

- **Fast.** Server-rendered or prerendered, as the framework allows. On a mid-range phone over 4G: LCP under 2.5 s, INP under 200 ms, CLS under 0.1. Images in AVIF or WebP at their displayed size, lazily loaded below the fold; the hero's image preloaded; fonts subset and preloaded; no script that the first screen doesn't need. Videos are short, muted, compressed, and have a poster.
- **Accessible** to WCAG 2.2 AA, as `knowledge/ui-writing.md` §9 says: one `h1`, headings in order, landmarks, alt text that says what an image shows, contrast on every gradient and image, a visible focus, the whole page usable by keyboard, and readable at 320 CSS pixels wide and at 200 % text size.
- **Found.** A title and description written for search, Open Graph and Twitter images and tags, a canonical URL, `robots.txt` and a sitemap, and structured data for the product (`SoftwareApplication`, and `FAQPage` for the FAQ).

## 8. Look at it, then make it better

A page isn't designed until it's been looked at. Code that compiles says nothing about whether it's beautiful.

1. **Screenshot it.** With Playwright, capture the whole page at 1440, 1024, 768 and 375 pixels wide, in light and dark, and the first screen alone at each width.
2. **Look at every screenshot** as a buyer seeing it for the first time, and as a designer. Run the five-second test on the first screen. Find what's off: weak hierarchy, cramped or uneven spacing, misaligned edges, a section that looks like the one before it, text over an image that's hard to read, anything generic.
3. **Fix the weakest thing, and look again.** Repeat until a pass finds nothing worth changing. Most of the quality comes from these passes, not from the first draft.
4. **Check the message** against [§3](#3-the-message): read only the headings in order, and they should tell the whole story.

## 9. Before it ships

- [ ] **The five-second test** passes on the first screen at every width.
- [ ] **This product only:** no line or visual would fit another product unchanged.
- [ ] **The direction** in `README.md` shows in every section.
- [ ] **One primary action**, the same words and target everywhere; "Open `<App>`" for a signed-in visitor.
- [ ] **Up to date:** it shows what the app does today, nothing that isn't built, and nothing that has changed since ([How it grows](#how-it-grows)).
- [ ] **Every claim** is a feature of SPEC §5 that works, and **every proof** is real; empty proof slots are in `BACKLOG.md`.
- [ ] **The product is shown**, from real components or regenerated screenshots, with domain demo data.
- [ ] **Tokens only:** no color, font or shadow value in a component; light and dark both designed.
- [ ] **Words** are all in `content.ts` (or the locale files).
- [ ] **Links** are all `PageLink` or `PageLinkButton`, none a plain `<a>`.
- [ ] **Core Web Vitals** meet [§7](#7-fast-accessible-and-found)'s targets on a throttled mobile run.
- [ ] **Accessibility:** keyboard, focus, contrast, headings, alt text, 320 px, 200 % text, reduced motion.
- [ ] **Search and sharing:** title, description, social images, canonical, sitemap, structured data.
- [ ] **Screenshots** reviewed at every width in both themes, and the last pass found nothing to fix.
