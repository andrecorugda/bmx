---
layout: default
title: Using a UI library
section: guide
description: The same page under Pico, Tailwind and Bootstrap, and the honest line where a stylesheet stops and a host begins.
---

{% raw %}
# 6. Using a UI library

## What this is for

You already have a UI library, or a team that picked one. The question is whether BMX gets in its
way. The answer is no, and this page shows it by taking the bakery page from
[chapter 5](05-your-first-page.html) and styling it **four ways**, without changing a word of
`page.bmx`.

Every block below is complete: copy it and it works. Every command was run exactly as written, and
every screenshot is that run, open in Chrome.

## The one fact that decides everything

BMX emits **plain semantic HTML with one class on the outside**: `<article class="bmx">`, then `<h1>`,
`<p>`, `<ul>`, `<blockquote>`, `<a>`. So:

- A library that styles **elements** works with nothing to configure.
- A library that styles **classes** works on anything *around* the document: the shell, a wrapper,
  the `.bmx` hook.
- Putting a library's class on something *inside* the document, such as a button class on one link,
  takes a **host**. BMX has no attribute syntax, on purpose, and section 3 shows what to do instead.

## Set-up: let the shell be chosen on the command line

Chapter 5's `render.bx` always read `shell.html` and wrote `page.html`. Change it to take both from
the command line, so one program serves every library:

```burxt
use "bmx/burxt/bmx.bx";
use "std/files.bx";
use "std/os.bx";
use "std/string.bx";

let shell: String = file_read(os_arg(1));
let output: String = os_arg(2);

let values: [Binding] = [
    bmx_bind("special.name", "Seeded spelt"),
    bmx_bind("special.price", "£4.20"),
];

match bmx_to_html(file_read("page.bmx"), values) {
    Error(reason) => {
        print_error(reason);
        exit(1);
    }
    Ok(html) => {
        let written: Int = file_write(output, string_replace(shell, "<!-- bmx -->", html));
        print("wrote " + output);
    }
}
```

Make a folder for the shells:

```sh
mkdir shells
```

## 1. A classless library: Pico

A classless stylesheet styles `h1`, `p`, `blockquote` and the rest directly, which is exactly what
BMX produces. Put this in `shells/pico.html`:

```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Harbour Lane Bakery</title>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@picocss/pico@2.1.1/css/pico.classless.min.css">
</head>
<body>
  <main>
    <!-- bmx -->
  </main>
</body>
</html>
```

```sh
burxt run render.bx -- shells/pico.html pico.html
```

```
wrote pico.html
```

<figure class="shot">
  <img src="/assets/examples/ui-library-pico.png" alt="The bakery page styled by Pico's classless stylesheet, shown as a dark card">
  <figcaption>Pico, with no configuration. It draws every <code>&lt;article&gt;</code> as a card, and the document arrives as one, so the card is free.</figcaption>
</figure>


Two things came for nothing. Pico centres `body > main`, which is why the shell wraps the
document in a `<main>`. And Pico follows the reader's light or dark setting, so the page goes dark
for a reader whose system is dark. The screenshot is exactly that: a Chrome set to dark, and no
line of the shell asking for it.

The URL names an exact version, `@2.1.1`. A URL without one moves when the library releases, and
your page changes on a day you did not choose.

## 2. Tailwind, with `@tailwindcss/typography`

Tailwind styles by putting classes on elements, and BMX puts none inside the document. That is what
the **typography plugin** is for: one `prose` class on a container styles every element inside it.
The class goes on the shell, never in `page.bmx`.

There are two ways to load it, and they are for different jobs.

### Quickest: the Play CDN, for trying things

```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Harbour Lane Bakery</title>
  <script src="https://cdn.tailwindcss.com/3.4.17?plugins=typography"></script>
</head>
<body class="bg-stone-50">
  <main class="prose prose-stone lg:prose-lg mx-auto px-6 py-12">
    <!-- bmx -->
  </main>
</body>
</html>
```

Save that as `shells/tailwind-play.html`:

```sh
burxt run render.bx -- shells/tailwind-play.html tailwind-play.html
```

```
wrote tailwind-play.html
```

**This is Tailwind 3, on purpose.** Tailwind 4's browser build cannot load the typography plugin.
Given `@plugin "@tailwindcss/typography"`, it stops with this in the console:

```
Error: The browser build does not support plugins or config files.
```

**And it is not for production**, which the script says itself, in the console of every page that
loads it:

```
cdn.tailwindcss.com should not be used in production. To use Tailwind CSS in production, install it as a PostCSS plugin or use the Tailwind CLI: https://tailwindcss.com/docs/installation
```

It compiles your classes in the visitor's browser, on every page view, from a script of about half
a megabyte. That is fine on your own machine and wrong on a public site.

### For production: the real build

This needs Node. Install Tailwind 4, its command-line tool and the plugin into the project:

```sh
npm install --save-dev tailwindcss@4.3.5 @tailwindcss/cli@4.3.5 @tailwindcss/typography@0.5.20
```

```
added 32 packages in 2s

7 packages are looking for funding
  run `npm fund` for details
```

`input.css` is the whole configuration:

```css
@import "tailwindcss";
@plugin "@tailwindcss/typography";
```

`shells/tailwind.html` links the built file instead of loading a script:

```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Harbour Lane Bakery</title>
  <link rel="stylesheet" href="tailwind.css">
</head>
<body class="bg-stone-50">
  <main class="prose prose-stone lg:prose-lg mx-auto px-6 py-12">
    <!-- bmx -->
  </main>
</body>
</html>
```

Build the stylesheet, then the page:

```sh
npx @tailwindcss/cli -i input.css -o tailwind.css --minify
```

```
≈ tailwindcss v4.3.5

Done in 158ms
```

```sh
burxt run render.bx -- shells/tailwind.html tailwind.html
```

```
wrote tailwind.html
```

<figure class="shot">
  <img src="/assets/examples/ui-library-tailwind.png" alt="The bakery page styled by Tailwind's typography plugin, on a warm grey background">
  <figcaption>The production build: a 29 KB stylesheet, made once, with nothing running in the reader's browser. The Play CDN version renders the same page, in Tailwind 3's slightly different system font.</figcaption>
</figure>


Tailwind finds the classes it needs by reading your files. Here every class is in a shell, so it
finds them all, and `page.bmx` stays free of them. Keep it that way: a document that carries
styling is a document you cannot restyle. [Styling the output](../styling.html#tailwind) has the
other way to do it, `@apply` on `.bmx` itself, so even the shell needs no `prose`.

## 3. Bootstrap

### The wrapper and the hook

Bootstrap styles plain elements too, through its *reboot*, and gives its look to anything inside a
`.container`. So the shell does most of the work. Put this in `shells/bootstrap.html`:

```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Harbour Lane Bakery</title>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.9/dist/css/bootstrap.min.css">
  <style>
    .narrow { max-width: 44rem; }
    .bmx > h1 + p   { font-size: 1.25rem; font-weight: 300; }
    .bmx blockquote { font-size: 1.25rem; padding-left: 1rem;
                      border-left: .25rem solid var(--bs-border-color); }
  </style>
</head>
<body>
  <nav class="navbar bg-body-tertiary mb-4">
    <div class="container narrow"><span class="navbar-brand">Harbour Lane</span></div>
  </nav>
  <main class="container narrow">
    <!-- bmx -->
  </main>
</body>
</html>
```

```sh
burxt run render.bx -- shells/bootstrap.html bootstrap.html
```

```
wrote bootstrap.html
```

<figure class="shot">
  <img src="/assets/examples/ui-library-bootstrap.png" alt="The bakery page under Bootstrap, with a navigation bar above it">
  <figcaption>Bootstrap's type, spacing and navbar. The bar is the shell's; the document is unchanged.</figcaption>
</figure>


The `<style>` block is where the one hook earns its keep. Bootstrap draws a lead paragraph and a
styled quote only when they carry its classes, `.lead` and `.blockquote`. BMX puts no class on a
paragraph, so a few lines under `.bmx` reach them by position instead: the lead's size and weight
are Bootstrap's own, and the rule beside the quote is ours.

### Where a stylesheet stops

Now the honest part. Two things in Bootstrap cannot be reached from CSS at all:

- **A button.** `btn btn-primary` has to be *on* the `<a>`. Chapter 5 styled the last link by
  position; that copies Bootstrap's look into your stylesheet rather than using Bootstrap's class.
- **A card.** `card` needs a `<div>` *around* the list, and the document has no such element.

BMX's answer to both is a **block**, `:card:` around the list and `::btn[…]::` in the sentence. But
a block means *"a component I declared"*, and `render.bx` uses the level-1 renderer, which declares
none. Put `:card: This week` around the list in `page.bmx` and it says so:

```sh
burxt run render.bx -- shells/bootstrap.html bootstrap.html
```

```
BMX-R003 at 67: this renderer declares no blocks, and `card` is one. Compile the document instead.
```

It refuses rather than guessing. *Compile the document instead* is the way through.

### Blocks, given classes by a host

[Chapter 4](04-views-that-check-themselves.html) compiled a document into a Burxt function. Do the
same here, and every block becomes a call to a function **you** write, which can put any class it
likes on anything. Write the document as `menu.bmx`:

```bmx
:props: special: Special
:!props:

# Harbour Lane Bakery

Sourdough, baked before the town wakes up.

:card: This week
  - Country loaf, *still* the one people queue for
  - Rye with caraway
  - Cardamom buns on **Saturday only**
:!card:

This week's special is **{{ special.name }}**, at {{ special.price }}.

::order_button["https://example.com/order", "Order for collection"]::
```

The two components, with Bootstrap's classes, in `components.bx`:

```burxt
use "std/html.bx";

class Special { name: String, price: String }

pure function card(title: String, kids: [Html]) -> Html {
    return html_element("div", [html_attr("class", "card mb-4")], [
            html_element("div", [html_attr("class", "card-header")], [html_text(title)]),
            html_element("div", [html_attr("class", "card-body")], kids),
    ]);
}

pure function order_button(href: String, label: String) -> Html {
    return html_element("a", [html_attr("class", "btn btn-primary"), html_attr("href", href)], [html_text(label)]);
}
```

A block's head arrives as **text** (`card` gets `"This week"`), and an inline block's head is
**code**, so `order_button` gets two strings. Then a program to put them on the Bootstrap shell, in
`build.bx`:

```burxt
use "components.bx";
use "menu_view.bx";
use "std/files.bx";
use "std/string.bx";

let special: Special = Special { name: "Seeded spelt", price: "£4.20" };
let html: String = html_render(menu_view(special));
let shell: String = file_read("shells/bootstrap.html");
let written: Int = file_write("bootstrap-components.html", string_replace(shell, "<!-- bmx -->", html));
print("wrote bootstrap-components.html");
```

Build the generator that ships with BMX, generate the view, and build the page:

```sh
burxt build "$(burxt where bmx/burxt/examples/generate.bx)" -o bmx-generate
./bmx-generate menu.bmx menu_view "" > menu_view.bx
burxt run build.bx
```

```
compiled /…/my-site/.burxt/packages/https---github-com-andrecorugda-bmx-burxt-0-12-2/burxt/examples/generate.bx -> bmx-generate
wrote bootstrap-components.html
```

(The first line names the path in your own folder; it is shortened here.)

<figure class="shot">
  <img src="/assets/examples/ui-library-bootstrap-components.png" alt="The bakery page with the list inside a Bootstrap card and a blue Bootstrap button">
  <figcaption>A real Bootstrap card and a real <code>btn btn-primary</code>. The classes are in <code>components.bx</code>; the document only says <em>card</em> and <em>order button</em>.</figcaption>
</figure>


You also get chapter 4's checking. Misspell the price as `{{ special.prcie }}` in `menu.bmx`,
generate again, and the build stops before a page exists:

```
error: `Special` has no field named `prcie`. Its fields are: name: String, price: String.
  --> menu_view.bx:15:179
```

**One thing moves to you.** BMX refuses a `javascript:` link target in a document's own
`[text](target)` links. `order_button` takes its target as an ordinary string, so checking that
string is now the component's job. A host that hands out classes also holds that check.

## 4. Components that do things: star-burxt

Everything above is a page that **looks** right. A cart that adds up, a form that answers, a button
that changes what is on the screen: those need components with state and events, and that is not
BMX's job. BMX is a format; it has no runtime and will not grow one.

**[star-burxt](https://star.burxt-lang.org/)** is the framework built on BMX for exactly this,
like Svelte or Vue. A component is one file: BMX markup and Burxt logic together, with the
compiler checking what your buttons do. Its guide starts at
[Your first component](https://star.burxt-lang.org/guides/your-first-component.html).

star-burxt is also the host that section 3 was missing. A star component can write a library's
classes on its own elements (`:div: class=…`), so Bootstrap's `btn` or a Tailwind utility goes where
the library's documentation says it goes, and there is no list of supported libraries to be on.
[Its guide to UI libraries](https://star.burxt-lang.org/guides/ui-libraries.html) has working Tailwind,
Bootstrap and Shoelace apps.

## Which to reach for

| You want | Use | BMX needs |
|---|---|---|
| a good-looking page, today, with no build | a classless library such as Pico | nothing |
| your Tailwind design system | `@tailwindcss/typography`, built with the CLI | a `prose` class on the shell |
| Bootstrap's type and layout | Bootstrap, plus a few lines under `.bmx` | a wrapper in the shell |
| Bootstrap's cards and buttons inside the content | blocks, compiled, with components you write | a host: level 2, or a framework |
| things that respond to clicks | [star-burxt](https://star.burxt-lang.org/) | a framework |

None of these needed anything from BMX but its output. That is the point of emitting plain HTML:
**the library is your choice, and BMX never has to be told which one you made.**

---

That is the guide. From here: [Styling the output](../styling.html) is the CSS reference,
[Turning it into a page](../rendering.html) covers both levels in full, and
[Building on BMX](../building-on.html) is for people writing a framework of their own.
{% endraw %}
