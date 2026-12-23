# Writing the product's words

How every word a user reads is written: labels, buttons, empty states, errors, confirmations, notifications and emails, in every language. Read it before adding or changing any of them. `<app>` is the product's name in kebab-case, as in package names and paths, and `<App>` the same name in PascalCase, as `SPEC.md`'s header gives them.

[ui-writing.md](ui-writing.md) §12 says where the words live, how keys are named, and how action labels, numbers and plurals are formed. [docs-writing.md](docs-writing.md) covers the docs, and [landing-page.md](landing-page.md) §3 what the landing page says.

## Contents
- [1. The voice](#1-the-voice)
- [2. Each kind of text](#2-each-kind-of-text)
- [3. What never appears](#3-what-never-appears)
- [4. The glossary](#4-the-glossary)
- [5. Other languages](#5-other-languages)
- [6. The kits' words](#6-the-kits-words)
- [7. Read it as a user](#7-read-it-as-a-user)
- [8. Before it ships](#8-before-it-ships)

## 1. The voice

Write what a helpful colleague who knows the work would say, standing beside the user.

- **Say it aloud.** If nobody would say the sentence to another person, rewrite it.
- **Use the user's words,** the ones the domain uses every day, not the code's or the database's.
- **Be specific.** "Invoice 1042 was sent to Maya Chen" tells more than "Operation successful".
- **Be short, then stop.** Cut what the screen already shows. A title that says it all needs no description under it.
- **Match the moment.** Plain and calm when something went wrong or can't be undone. A little warmth on a first screen is fine. Jokes aren't.
- **Use contractions, active voice and sentence case.** Address the user as "you".

## 2. Each kind of text

| Kind | Rule | Not | But |
| --- | --- | --- | --- |
| **Button** | The verb for what happens, as ui-writing.md's Action labels says | "Submit", "OK", "Proceed" | "Send invoice" |
| **Page title** | The name of the thing | "Order management" | "Orders" |
| **Field label** | A noun, no colon | "Please enter your email address:" | "Email" |
| **Help under a field** | Only what the label can't say | "Enter the name of the clinic." | "Patients see this name on their invoices." |
| **Placeholder** | An example of the value, never the label or an instruction users need | "Enter phone number" | "+1 555 010 0199" |
| **Empty state** | What will be here, and how to start | "No data available" | "No orders yet. Create one, or import them from a spreadsheet." |
| **No results** | What was looked for | "0 results found." | "No orders match “chen”." |
| **Error** | What happened, then what to do | "Oops! Something went wrong." | "The invoice wasn't sent because Maya Chen has no email address. Add one and try again." |
| **Unknown error** | What's known, and what's safe | "An unexpected error has occurred." | "We couldn't save the order. Your changes are still here. Try again in a moment." |
| **Validation** | What a valid value is | "Invalid input" | "Enter a date after June 1." |
| **Confirmation** | The title asks about the act, the body says what follows, the button repeats the verb | "Are you sure?" / "Yes" | "Delete order 1042?" / "Its invoice stays in Billing." / "Delete" |
| **Success** | What was done, in the past tense | "Success!" | "Order created" |
| **Not allowed** | Who can | "Access denied" | "Only owners can change the plan." |
| **Email subject** | What it is and who it's from | "Action required!" | "Maya Chen invited you to Northside Clinic" |

An error never blames the user, never shows a code alone, and never promises what the app doesn't know, such as "Your data is safe".

## 3. What never appears

- **Filler:** "please note", "in order to", "successfully", "simply", "just", "easily", a "please" on every request.
- **Sales talk inside the app:** "seamless", "powerful", "effortless", "unlock", "elevate", "supercharge", "streamline", "take control of", "your journey", "all in one place".
- **Greetings and cheer nobody asked for:** "Welcome back, Maya! Ready to be productive?", "Awesome!", "Oops!", "Uh-oh", exclamation marks and emoji.
- **The machine showing through:** "entity", "record", "instance", "null", "invalid payload", "the operation", an id where a name exists.
- **Generated patterns:** three adjectives in a row, "not just X, but Y", a heading followed by a sentence that repeats it, every empty state built on the same sentence.
- **Unfinished text:** lorem ipsum, "TODO", "Description goes here", a raw translation key.

## 4. The glossary

SPEC §9's UI architecture holds the product's glossary: each term users see, what it means, the words not to use for it, and its form in each language.

- **One thing has one name** on every screen, in every email and in the docs. If it's an "order" in the list, it isn't a "request" in the confirmation.
- **One action has one verb.** "Remove" takes a thing out of a place and "delete" ends it. Don't swap them for variety.
- **A new term** joins the glossary in the change that first shows it.

## 5. Other languages

Each language is written, not converted. The reader should never suspect the product was made in another one.

- **Start from the meaning and the moment,** not from the English sentence. Say what a native speaker would expect on that button in software they use daily. Change the order, the length and the figure of speech freely.
- **Settle the register first,** in the glossary: formal or informal address ("Sie" or "du", "vous" or "tu"), and how the product speaks to a user without assuming their gender. Then keep to it everywhere.
- **Use the terms the domain uses in that country,** which are often not the dictionary's. A clinic, an invoice and a tax number have local names.
- **Follow the language's own rules** for capitals, quotation marks, punctuation and spacing. German and French buttons aren't in title case.
- **Read the language alone,** screen by screen, without the English beside it. What sounds translated is rewritten.
- **A native speaker reads each language before launch.** An agent's reading doesn't replace that. Until it's done, the language is an item in `BACKLOG.md`, since only the user can arrange it, and a phase's hand-over says which languages are still unread.

## 6. The kits' words

Users don't know which screens come from a kit, so the kits' words meet the same bar.

- **Read them on the screen,** in every language the product offers.
- **A word that's right for a kit and wrong for this product,** such as "Organization" where the product says "Clinic", is changed through the component's props and children, never by writing keys into its namespace ([ui-writing.md](ui-writing.md) §12).
- **A sentence that's clumsy in any product,** a word no prop reaches, or a language the kit lacks is fixed in the kit, as one of SPEC §13.3's dependencies.

## 7. Read it as a user

Read the words where they show, in the screenshots `bun run screens` takes ([ui-design.md](ui-design.md) §7), not in the locale file. A list of keys hides a title and a description that say the same thing.

1. Read each screen aloud, top to bottom. Rewrite whatever you stumble on.
2. Cover the layout and read only the buttons. Can you tell what each one does?
3. Delete a sentence. If nothing is lost, leave it out.
4. Set off the errors and the empty states, and read those too. They get the least attention and matter most to the person seeing them.

## 8. Before it ships

- [ ] **Natural:** each sentence is one a person would say.
- [ ] **Specific:** each button names what it does, and each message what happened.
- [ ] **Useful errors:** each says what happened and what to do next.
- [ ] **Nothing from [§3](#3-what-never-appears).**
- [ ] **One name per thing,** as the glossary has it, on every screen and in every email.
- [ ] **Every language** written from the meaning, in its register, and read on its own.
- [ ] **The kits' words** on the screens touched were read, and fixed where they fell short.
- [ ] **Unread languages** are in `BACKLOG.md` until a native speaker has read them.
