# Designing the screens

How the product's screens are designed, and how a screen is judged before the user sees it. Read it before designing or changing a screen, a layout or the navigation. `<app>` is the product's name in kebab-case, as in package names and paths, and `<App>` the same name in PascalCase, as `SPEC.md`'s header gives them.

[ui-writing.md](ui-writing.md) says how a component is built, and [ui-copy.md](ui-copy.md) how its words are written. This file says how a screen looks and what it leads the eye to. The landing page has rules of its own on top, in [landing-page.md](landing-page.md).

## Contents
- [1. The bar](#1-the-bar)
- [2. The direction](#2-the-direction)
- [3. Before you build a screen](#3-before-you-build-a-screen)
- [4. The craft](#4-the-craft)
- [5. Every state is designed](#5-every-state-is-designed)
- [6. The kits' screens](#6-the-kits-screens)
- [7. Look at it, then make it better](#7-look-at-it-then-make-it-better)
- [8. Before it ships](#8-before-it-ships)

## 1. The bar

A professional product designer would put the screen in their portfolio. That comes down to four things:

- **Clear at a glance.** Someone new to the screen can say within five seconds what it's for and what to do next.
- **Made for this product.** The screen is shaped by the task and the domain's own data. A row of stat cards over a table, whatever the product, is a template.
- **One hand drew it.** Every screen, from a kit or from `<app>-ui`, has the same spacing, type, density and behavior.
- **Finished.** The empty list, the long name, the failed request and the phone are designed with the same care as the full screen on a laptop.

Decoration doesn't get a screen there. A gradient, a glow, an extra card or an animation that helps nobody do the task is removed.

## 2. The direction

SPEC §9's UI architecture holds the product's design direction: the idea in one sentence, the mood, the density, the palette, the type, and the one or two details that make `<App>` recognizable. Every screen follows it, and so does the landing page.

- **It works through the skin, never around it.** The skin draws the controls. The direction sets the theme's token values in the host app, the layouts, the density, the type and the imagery ([ui-writing.md](ui-writing.md) §11).
- **The user approves it on real screens,** at the end of Phase 1. When the spec has a landing page, they get a first look on it at the end of Phase 0. When the build runs toward a goal, the round's review judges it then (`AGENTS.md`, Working toward a goal), and the user approves it at the hand-over. A change after that is a decision in SPEC §13.5, and reaches every screen in one round.
- **Where a screen would look better by breaking it,** the direction is wrong or the screen is. Settle which, rather than making an exception.

## 3. Before you build a screen

Answer these from SPEC §5 and §6. If an answer is missing, the screen isn't ready to build:

1. **Who opens it, when, and to do what?** A clerk with a queue of forty needs a different screen from an owner who looks once a week.
2. **What must they notice first?** One thing. Then second, and third.
3. **What's the primary action?** One per screen. The rest are secondary or sit in a menu.
4. **What can be left out,** or kept a step away?
5. **Where do they come from, and where do they go next?**

Then sketch two or three layouts that differ in structure, not in styling, and pick the one that gets the task done with the least reading. A list, a split view, a timeline, a board, a calendar and a single focused form each suit different work.

## 4. The craft

**Hierarchy**
- Size, weight, color and space say what matters. Use one or two of them at a time: a heading that's larger, bolder, colored and boxed shouts.
- Labels are quieter than the values they name. Metadata is quieter still.
- If everything on a screen stands out, nothing does.

**Space and alignment**
- Space groups things. What belongs together sits closer than what doesn't, so most borders and cards aren't needed.
- Use the spacing scale's steps, and the same step for the same relationship on every screen.
- Edges line up: headings, text, fields and buttons share a small number of vertical lines.
- Never put a card inside a card. A single block of content doesn't need a card at all.
- Text keeps a readable measure, about 60 to 75 characters. A form isn't stretched across a wide screen.

**Type**
- Few sizes and two or three weights, the same role always in the same size.
- Numbers that are compared are aligned at the end of the column and use tabular figures (`tabular-nums`).

**Color**
- Mostly neutral. The primary color marks the primary action and what's selected, and little else.
- A status color means the same thing everywhere, and never carries the meaning alone.
- Light and dark are both designed. Dark isn't light inverted: check contrast, borders and raised surfaces in it.

**Density**
- It follows the work. A screen used all day shows more at once. A screen seen once, such as onboarding, shows one thing at a time.

**Icons and images**
- One icon set, one size per role. An icon stands beside a word unless everyone knows it on sight, such as search or close.
- No emoji as icons, and no stock illustration that could belong to another product.

**Motion**
- It shows where something came from or that an action took. It's short, and it stops under `prefers-reduced-motion`.

**The small screen**
- It's designed, not squeezed: decide what comes first on a phone, what moves into a sheet, and that the primary action is within a thumb's reach.

## 5. Every state is designed

| State | What it does |
| --- | --- |
| **First use** | Says what will be here and offers the action that starts it. It's often the first thing a new user sees, so it gets a real design |
| **No results** | Says nothing matched, and offers to clear the search or the filters |
| **Loading** | Holds the shape of what's coming, so nothing jumps ([ui-writing.md](ui-writing.md) §16) |
| **Error** | Says what happened and offers the way out, beside what failed, with the rest of the screen still usable |
| **Not allowed** | Hides what the user can't do. Where they'd look for it, says who can |
| **Read-only or used up**, when the spec has billing | Says why, and what brings it back |
| **Done** | Shows the result in place. A toast is for what happened out of view |
| **Too much** | A forty-character name, a list of thousands, an amount with nine digits: the layout holds |

## 6. The kits' screens

The kits' pages are the product's pages too. Phase 1 makes them one product:

- **The shell comes first:** the navigation, the page header, the account menu, the organization switcher and the layout on a phone. It's on every screen, so it gets the most care.
- **Navigation follows the user's work,** not the list of kits. Group what's used together, in the order it's needed, and keep settings and administration out of the way of daily work.
- **Only what works is in it.** A page that isn't built has no link, no disabled item and no "Coming soon".
- **Each kit page is set up for this product** through its props, callbacks and parts: columns nobody needs are off, defaults fit the users, and its words are the product's ([ui-copy.md](ui-copy.md) §6).
- **A look a kit gets wrong** is fixed in the kit, as an upstream dependency, never with an override here.

## 7. Look at it, then make it better

A screen isn't designed until it's been looked at. `bun run screens` starts the host app in its e2e mode, signs in the seeded accounts and captures every screen in its main states, at 375 and 1440 pixels wide, in light and dark, into `e2e/.screens/`. A new screen or state is added to its list in the same change.

1. **Capture, and open every image the change touches.** Seeded records are ones the domain would recognize, with some long names, some empty fields and enough rows to look lived in.
2. **Look as the user,** with the five-second test of [§1](#1-the-bar). Then look **as a designer** who didn't make it: what's seen first, uneven gaps, edges that almost align, type that's too much of one size, crowding, emptiness, anything generic.
3. **Compare it with the screens beside it.** Do they look like one product?
4. **Name the weakest thing, fix it, and capture again.** Repeat until a pass finds nothing worth changing. The first draft is never the last.
5. **Use it.** Do the task in the running app with the pointer, then the keyboard, then at phone width. A still image doesn't show a jump, a lost focus or a slow response.

Where subagents are available, give the images and SPEC's design direction to a fresh one, and ask what a demanding designer would change. Don't tell it what you think of them.

## 8. Before it ships

- [ ] **Five seconds:** what the screen is for and what to do next are clear at a glance.
- [ ] **One primary action,** and one thing seen first.
- [ ] **The direction** of SPEC §9 shows, through the skin and the theme's tokens.
- [ ] **One product:** spacing, type and density match the screens beside it, the kits' among them.
- [ ] **Every state** of [§5](#5-every-state-is-designed) that can happen here is designed.
- [ ] **Both themes and both widths** captured and looked at, and the longest language and a right-to-left one where the product has them.
- [ ] **Nothing unfinished:** no dead link, disabled placeholder, lorem ipsum or "Coming soon".
- [ ] **Nothing decorative** that could be removed without losing anything.
- [ ] **The last pass** over the screenshots found nothing to fix.
