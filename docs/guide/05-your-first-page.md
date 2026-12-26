---
layout: default
title: Your first page
section: guide
description: From an empty folder to a real page open in your browser, with values in it and a style of your own.
---

{% raw %}
# 5. Your first page

## What this is for

**A BMX file is a web page you write as a readable document.** Where HTML makes you write
`<h1>`, `<p>` and `<ul>`, you write a heading, a paragraph and a list, and you can read the file
the way you will read the page. It renders to clean, semantic HTML: the same `<h1>`, `<p>` and
`<ul>` you would have typed by hand. So any stylesheet or UI library styles it the way it styles
plain HTML, because plain HTML is what it gets.

When a page needs interactivity, such as buttons that change state or forms that answer, that is
[star-burxt](https://star.burxt-lang.org/), a component framework built on BMX, like Svelte or Vue.

The first four pages showed what BMX does. This one is the afternoon where you **use** it: an empty
folder at the start, a complete web page open in your browser at the end, and nothing on the way
that you would not do in a real project.

Every command below was run exactly as written, and every block of output is pasted from that run.

## What comes out

A handful of small files, each with one job, and this page:

<figure class="shot">
  <img src="/assets/examples/first-page-styled.png" alt="The Harbour Lane Bakery page, styled with a warm serif stylesheet, open in Chrome">
  <figcaption>The page this chapter ends on, screenshotted in Chrome. The document is plain text; everything you see came from rendering it and adding one stylesheet.</figcaption>
</figure>


## What you need

**Burxt**, which is how BMX gets rendered from a program. [Installing Burxt](https://burxt-lang.org/install/)
is one command on Linux and macOS. Check it is there:

```sh
burxt --version
```

```
burxt 1.7.0
```

Any release from 1.3.0 on will do; [Getting BMX](../install.html) says why that is the floor.

## Step 1: a folder and one dependency

BMX is a package you name, not something you install globally. Make a folder and tell Burxt you
want BMX in it:

```sh
mkdir my-site && cd my-site
```

Put this in a file called `burxt.package`:

```
name        my-site
version     0.1.0
dependency  bmx  https://github.com/andrecorugda/bmx  burxt-0.12.2
```

Then fetch it:

```sh
burxt fetch
```

```
fetched  bmx  burxt-0.12.2  d415bf145a26
wrote burxt.lock
```

`burxt.lock` records the exact commit you got, so the BMX your page was built with is a fact
somebody can check later. Commit it with the rest.

## Step 2: the document

Put this in `page.bmx`:

```bmx
# Harbour Lane Bakery

Sourdough, baked before the town wakes up.

## This week

- Country loaf, *still* the one people queue for
- Rye with caraway
- Cardamom buns on **Saturday only**

> The best bread in the county, and they never run out by ten.

[Order for collection](https://example.com/order)
```

Nothing in it is new if you read [page 1](01-your-first-document.html): headings, a paragraph, a
list, a quote and a link.

## Step 3: render it

A page is turned into HTML by a few lines of Burxt. Put this in `render.bx`:

```burxt
use "bmx/burxt/bmx.bx";
use "std/files.bx";

match bmx_to_html(file_read("page.bmx"), []) {
    Error(reason) => {
        print_error(reason);
        exit(1);
    }
    Ok(html) => { print(html); }
}
```

The `[]` is the list of values for the page's slots. This page has no slots yet, so it is empty.

```sh
burxt run render.bx
```

```
<article class="bmx"><h1>Harbour Lane Bakery</h1><p>Sourdough, baked before the town wakes up.</p><h2>This week</h2><ul><li>Country loaf, <em>still</em> the one people queue for</li><li>Rye with caraway</li><li>Cardamom buns on <strong>Saturday only</strong></li></ul><blockquote>The best bread in the county, and they never run out by ten.</blockquote><p><a href="https://example.com/order">Order for collection</a></p></article>
```

That is the whole of what BMX produces: **one `<article class="bmx">`** with the elements the
document means inside it. No `<html>`, no `<head>`, no stylesheet. Those belong to the page, and
the page is yours.

## Step 4: make it a whole page

A browser wants a doctype, a character set, a viewport line so phones do not zoom out, a title, and
usually a stylesheet. Write those once, as ordinary HTML, in `shell.html`. The comment marks where
the document goes:

```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Harbour Lane Bakery</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <!-- bmx -->
</body>
</html>
```

Now change `render.bx` so it puts the document into the shell and writes `page.html`, instead of
printing:

```burxt
use "bmx/burxt/bmx.bx";
use "std/files.bx";
use "std/string.bx";

let shell: String = file_read("shell.html");

match bmx_to_html(file_read("page.bmx"), []) {
    Error(reason) => {
        print_error(reason);
        exit(1);
    }
    Ok(html) => {
        let written: Int = file_write("page.html", string_replace(shell, "<!-- bmx -->", html));
        print("wrote page.html");
    }
}
```

```sh
burxt run render.bx
```

```
wrote page.html
```

```sh
cat page.html
```

```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Harbour Lane Bakery</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <article class="bmx"><h1>Harbour Lane Bakery</h1><p>Sourdough, baked before the town wakes up.</p><h2>This week</h2><ul><li>Country loaf, <em>still</em> the one people queue for</li><li>Rye with caraway</li><li>Cardamom buns on <strong>Saturday only</strong></li></ul><blockquote>The best bread in the county, and they never run out by ten.</blockquote><p><a href="https://example.com/order">Order for collection</a></p></article>
</body>
</html>
```

**Why a shell file rather than HTML inside the program:** the shell is the part a designer edits,
and the document is the part a writer edits. Neither has to open a `.bx` file to do it. The next
chapter swaps this one file to restyle the page four ways.

## Step 5: open it

Open `page.html` in your browser: double-click it, or drag it onto a window. `style.css` does not
exist yet, so you get the browser's own defaults, and that is fine. It is a real page.

## Step 6: put a value in

A bakery's special changes every week, and the document should not. Add a line with two
[slots](02-putting-values-in.html) to `page.bmx`, above the quote:

```bmx
# Harbour Lane Bakery

Sourdough, baked before the town wakes up.

## This week

- Country loaf, *still* the one people queue for
- Rye with caraway
- Cardamom buns on **Saturday only**

This week's special is **{{ special.name }}**, at {{ special.price }}.

> The best bread in the county, and they never run out by ten.

[Order for collection](https://example.com/order)
```

Run it before giving the slots any values:

```sh
burxt run render.bx
```

```
BMX-R002 at 215: no binding for slot `special.name`
```

**That is the feature, not a mistake in the tutorial.** A slot with no value stops the page rather
than printing *"This week's special is , at ."*. The `215` is the byte in `page.bmx` where the slot
starts, and `page.html` is left as it was.

Give them values. The `[]` becomes a list of bindings:

```burxt
use "bmx/burxt/bmx.bx";
use "std/files.bx";
use "std/string.bx";

let shell: String = file_read("shell.html");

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
        let written: Int = file_write("page.html", string_replace(shell, "<!-- bmx -->", html));
        print("wrote page.html");
    }
}
```

```sh
burxt run render.bx
```

```
wrote page.html
```

Reload the browser:

<figure class="shot">
  <img src="/assets/examples/first-page-unstyled.png" alt="The bakery page in the browser's default styles, with the special filled in">
  <figcaption>The browser's defaults, and the special filled in. Every value is escaped on the way in, so a name like <code>Tom &amp; &lt;Co&gt;</code> arrives as text, never as markup.</figcaption>
</figure>


In a real site the values come from wherever your data lives: a file, a database, a form. The
document does not change when they do.

## Step 7: a style of your own

Create `style.css`. Everything in it hangs off the one class BMX gives you, `.bmx`:

```css
body {
  margin: 0;
  background: #faf6ef;
  color: #2b2118;
  font: 1.05rem/1.6 Georgia, "Times New Roman", serif;
}

.bmx {
  max-width: 38rem;
  margin: 3rem auto;
  padding: 0 1.25rem;
}

.bmx h1 { font-size: 2.4rem; line-height: 1.1; margin-bottom: .25rem; }
.bmx h1 + p { font-style: italic; color: #7a5c3e; margin-top: 0; }
.bmx h2 { border-bottom: 2px solid #e4d5bf; padding-bottom: .2rem; }

.bmx blockquote {
  margin: 1.5rem 0;
  padding: .75rem 1rem;
  border-left: 4px solid #c8873a;
  background: #fff;
}

.bmx > p:last-child a {
  display: inline-block;
  padding: .6rem 1.1rem;
  border-radius: 6px;
  background: #c8873a;
  color: #fff;
  text-decoration: none;
}
```

Reload, and you have the page at the top of this chapter. No re-render was needed, because the HTML
did not change.

Two of those selectors are worth a second look. `h1 + p` is *"the paragraph straight after the
title"*, and `> p:last-child a` is *"the link in the last paragraph"*. BMX has no way to put a class
on a paragraph, deliberately, so the stylesheet reaches things **by where they are**. That works,
and it is brittle: add a paragraph after the button and the button stops being one.
[Styling the output](../styling.html#a-whole-page-bar-included) is the reference for this, and the
next chapter shows where to go when position is not enough.

## What you have

```
my-site/
  burxt.package   which BMX
  burxt.lock      exactly which BMX
  page.bmx        the words
  shell.html      the page around them
  style.css       how it looks
  render.bx       puts them together
  page.html       the result
```

Each file has one job and one kind of person who edits it. The writer never sees HTML; the designer
never sees a slot; and a missing value is a refusal instead of a page with a hole in it.

---

**Next:** [Using a UI library](06-using-a-ui-library.html): the same page under Pico, Tailwind
and Bootstrap, and what to reach for when you need components that do things.
{% endraw %}
