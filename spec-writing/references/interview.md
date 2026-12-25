# The interview

What to learn from the user before anything is written, in the order to ask it: an earlier answer changes what a later question offers. Skip what the brief already answers, and put every question in a questionnaire, as SKILL.md's "How to ask" says.

## Contents
- [The product](#the-product)
- [Names and place](#names-and-place)
- [The stack and its optional parts](#the-stack-and-its-optional-parts)
- [The look and the landing page](#the-look-and-the-landing-page)
- [Facts, and how the work is done](#facts-and-how-the-work-is-done)
- [Git](#git)

## The product

- what we're building;
- the problem it solves, which is often not the one the request names first;
- who asked for it, and their own words where there are any (quotes justify decisions later);
- constraints: timeline, market and region, languages, devices, dependencies, launch target.
- **The product's open choices.** Every decision the brief implies but doesn't settle, each as a question with the likely answers as options. For example:
  - who holds the subscription;
  - what an AI feature produces;
  - which vendor sits behind a capability;
  - how credits reset;
  - what's private and what's shared.

## Names and place

- the app name, in kebab-case, which gives `<app>` and its other casings (spec-template.md's Names);
- the product's word for a tenant, what it calls an organization (a clinic, a workspace, a store), which gives `<tenant>`;
- the author, from `git config user.name`;
- the npm scope the user owns, which gives `@<scope>/<app>-plugin` and `@<scope>/<app>-ui`. Suggest one from the brief or the git remote's owner. It's the new project's own scope, never one the libraries publish under;
- the project directory: by default `<app>` inside the current directory, or the current directory itself when it's empty.

## The stack and its optional parts

- **Framework.** Offer the options [frameworks.md](frameworks.md) lists. If the user picks a framework that can't render the UI kits, ask what that file says to ask.
- **Optional parts in scope.** Which of these the product needs: **billing** (subscriptions), **portal** (for end users), **files** (storage), **platform admin**, **audit**. Infer them from the brief, and confirm. architecture.md tags what each brings by these names. The docs site isn't a question: it's off unless the user brings it up.
- **Social sign-in.** Which providers users can sign in with beside email and password, with `multiSelect`: the two or three that suit the product's users best (Google, GitHub, Microsoft, Apple…), and "None: email and password only". The user names another through "Other". Any provider brings the parts architecture.md tags *(if social sign-in)*.
- **Credentials.** Whether the product holds credentials for other services, such as a payment provider's keys or a vendor's token, and who stores them, with `multiSelect`. Skip it when the brief leaves no doubt.
  - "Platform admins": the operator's own keys, managed in the admin area, which needs platform admin in scope;
  - "Users": each user's own keys, such as a clinic owner's messaging account, managed on a page of their own. It brings the parts tagged *(if user secrets)*;
  - "None": the product holds no one's credentials.
- **Example app.** Whether the product gets `examples/<app>-ui-example`: a showcase in the workspace, which depends on both packages as `workspace:*`, with a route per page and a gallery of each component's states. Ask it in the same questionnaire as the optional parts, with two options:
  - "No example app (Recommended)": the host app's e2e mode already serves every page over seeded data, and the browser tests drive the host app either way;
  - "An example app": worth it when others will build on the packages and need to see them used outside the host app, at the cost of a second app to keep in step with every page.
  
  It's off unless the user chooses it. architecture.md tags what it brings *(if example app)*.

## The look and the landing page

- **Skin.** The look every screen wears: one of ui-kit's skins, which [building-blocks.md](building-blocks.md#skins) lists with what each looks like. `ui-sdk`, ui-kit's default, is the plain choice. Ask two questions in one questionnaire:
  - **which skin:** offer the three or four that suit the product, its users and its mood best (a playful consumer app and a clinic's records want different looks), with "ui-sdk: ui-kit's default look" among them when it fits; describe each option's look in the words of that table, and what it says about the product. The user names another skin through "Other";
  - **whether users may switch:** "One skin for everyone (Recommended)", which keeps the product's look its own, or "Users choose", which adds ui-kit's `SkinRadioGroup` with all of ui-kit's skins to the account page and builds a stylesheet per skin, of which a page loads only the one it shows.
  
  Ask it before the landing page, whose style builds on it.
- **Landing page.** The public page at `/` that sells the product to a buyer. [knowledge/landing-page.md](../assets/project/knowledge/landing-page.md) names the patterns (its §2) and says how the page is built. Ask one questionnaire of four questions, with the options taken from §2's tables and your recommendation from its rule of thumb, fitted to the product, its buyer and its business model:
  - **the hero:** the layout of the first screen, with an ASCII wireframe of each option in its `preview`;
  - **the sections** that follow the hero, with `multiSelect`;
  - **the business model,** which sets the primary action: developer-first, sales-led, product-led or pricing-forward;
  - **the style:** minimal, dark modern tech, illustrated, long-scroll narrative or one screen. The page wears the chosen skin like every other screen, so recommend the style that extends it ("lean into the <skin> skin"), and say in an option's description when a style would fight it.
  
  Each table has more patterns than a question has room for, so offer the three or four that fit best; the user names another through "Other". When the brief suggests the product may need no public page (an internal tool, or a product behind a parent site), the hero question's last option is "No landing page: `/` goes to sign-in", and the other three questions are skipped if it's chosen. Then ask what the brief leaves open about the page: where the primary action leads (auth-ui's sign-up, a demo-booking link, a waitlist the spec designs), and what proof exists today (customers who can be quoted, real numbers, standards met). Proof that doesn't exist yet is a slot, never an invented quote.

## Facts, and how the work is done

- **Facts only the user has.** What a later slice can't be finished without, asked now since it takes days to get: the country of the first customers, when laws, taxes or units depend on it; the vendor accounts that exist, by name, never their keys; and who will check expert rules, when the product relies on any (medical, legal, financial, safety), with "Nobody yet: the app ships with them turned off" among the options. An answer that isn't there yet is an open question in §13.4, with the slice it blocks.
- **How the work is done.** One questionnaire, whose answers go in §13.2:
  - **how often the build is reviewed when it runs on its own:** "About every five slices (Recommended)", "After every slice", which is the slowest and catches a mistake soonest, "About every ten slices", where one can spread further, or "Once, at the end", the fastest, with the longest list to fix at once. Say in the question that what touches money, safety, privacy or sign-in is reviewed at once whichever they pick, and that nothing reaches real users before its review;
  - **the kits they already trust,** with `multiSelect`, whose components the reviews don't test again;
  - **the ports and addresses kept for them,** such as the one where they try the app, which no agent uses.
  
  Read the computer's memory yourself (`free -g`, or `sysctl hw.memsize` on macOS) and say in the report what it means: about one track at a time under 16 GB, two to three at 32 GB. Tests, builds and browsers are what fill it, not the agents writing.

## Git

- **Git.** Options:
  - "Commit locally only";
  - "Push to <the remote you found>" when an existing checkout or the brief names one.
