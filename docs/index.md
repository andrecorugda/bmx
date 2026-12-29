---
layout: default
title: BMX
description: "Burxt Markup Language, Extensible — you write markdown, you get a page, and it tells you when the document is wrong."
landing: true
---

<!-- LANDING -->
<!-- The landing: a scene and a game, built in the same shape as burxt-lang.org's. The ember is
     the family's guide (cropped to the flame, so the bare b stays Burxt's alone). Every verdict in
     the game is real output from the tool, captured, and the page says so under it. -->
<div class="lp-hero">
<div class="lp-sparks" aria-hidden="true"><span style="--x:8%;--d:7s;--t:0s;--s:5px"></span><span style="--x:15%;--d:9s;--t:2.5s;--s:3px"></span><span style="--x:22%;--d:6.5s;--t:1s;--s:4px"></span><span style="--x:31%;--d:8s;--t:4s;--s:6px"></span><span style="--x:39%;--d:10s;--t:0.5s;--s:3px"></span><span style="--x:47%;--d:7.5s;--t:3s;--s:5px"></span><span style="--x:55%;--d:9s;--t:1.5s;--s:4px"></span><span style="--x:62%;--d:6s;--t:5s;--s:3px"></span><span style="--x:70%;--d:8.5s;--t:2s;--s:6px"></span><span style="--x:77%;--d:7s;--t:0.8s;--s:4px"></span><span style="--x:84%;--d:9.5s;--t:3.5s;--s:5px"></span><span style="--x:91%;--d:6.8s;--t:1.2s;--s:3px"></span></div>
<div class="lp-marks"><span class="lp-moon" aria-hidden="true"><span class="lp-ember"></span></span><img class="lp-lockup" src="{{ site.baseurl }}/assets/bmx-lockup.svg" alt="BMX" width="239" height="96"></div>
<p class="lp-eyebrow">Markdown that tells you when it is wrong</p>
<h1 class="lp-h1">Write a page that<br><span>cannot be quietly&nbsp;wrong.</span></h1>
<p class="lp-lede">BMX is markdown with one reading. When a document is broken, you get an error with a code, not a page that looks nearly right and ships anyway.</p>
<p class="lp-cta"><a class="lp-btn lp-fire" href="#play">Play: ship it or stop it</a> <a class="lp-btn lp-ghost" href="{{ site.baseurl }}/guide/01-your-first-document.html">Your first document</a></p>
<p class="lp-note">Free and open source · two implementations, one test suite · any language can host it</p>
</div>

<!-- THE STORY -->
<!-- Five beats, played as you scroll, in the same shape as burxt-lang.org's story: a planet of pages
     inside a printing-press ring. Every fact is in the HTML below; the 3D world behind it
     (assets/pressworld.js) is decoration, and the CSS picture in each beat is what a reader sees
     without JavaScript, without WebGL, with motion reduced, or with Save-Data.

     What each beat rests on, captured 2026-12-29 at BMX e7311ec:
     - the receipt: `render()` in reference/bmx.js with the three bindings named under it.
     - E001, E002, E003, R002: reference/bmx.js, and E001 also from burxt/examples/parse.bx built with
       Burxt 1.7.0, which printed the same line.
     - the script: `node reference/bmx.js --render` on the document shown. No raw HTML: SPEC.md §7 and
       ESCAPING.md ("BMX has no `{{{ raw }}}`"; a host grants raw by a named call, Burxt's html_raw).
     - "more than ninety documents", "two implementations", "one author", "1.0 when": docs/promise.md. -->
{% raw %}
<section class="pw-story" aria-label="What BMX does, in five scenes">

<div class="pw-shot" data-world="stream" data-shot>
<div class="pw-pic pw2" aria-hidden="true"><span class="pw2-src"></span><i class="pw2-doc s1"></i><i class="pw2-doc s2"></i><i class="pw2-doc s3"></i><span class="pw2-planet"></span><span class="pw2-ring"></span><i class="pw2-page o1"></i><i class="pw2-page o2"></i></div>
<div class="pw-words">
<p class="pw-line">Your AI already writes documents.</p>
<h2 class="pw-big">Now each one is a web&nbsp;page.</h2>
<p class="pw-sub">Ask an AI for a page and it answers in headings, lists and bold: a document. BMX reads
exactly that shape, with <code>{{ … }}</code> holes for your values, and makes the HTML. You write a
document; you get a page.</p>
<p class="pw-sub">What it adds is the thing markdown never had: <strong>it says no</strong>. Scroll on
and watch the press.</p>
</div>
</div>

<div class="pw-shot" data-world="press" data-shot>
<div class="pw-pic pw2" aria-hidden="true"><i class="pw2-doc big"></i><span class="pw2-gate"></span><i class="pw2-page big"></i></div>
<div class="pw-words">
<p class="pw-line">In goes a document.</p>
<h2 class="pw-big">Out comes a&nbsp;page.</h2>
<div class="pw-pair">
<pre class="pw-doc"># Receipt {{ order.reference }}

Thank you, **{{ customer.name }}**.
Your total is {{ order.total }}.</pre>
<div class="pw-page"><p class="pw-page-h">Receipt #1042</p><p>Thank you, <strong>Ada</strong>. Your total is £52.75.</p></div>
</div>
<pre class="pw-term is-ok">&lt;article class="bmx"&gt;&lt;h1&gt;Receipt #1042&lt;/h1&gt;&lt;p&gt;Thank you, &lt;strong&gt;Ada&lt;/strong&gt;. Your total is £52.75.&lt;/p&gt;&lt;/article&gt;</pre>
<p class="pw-sub">One reading, so the same document makes the same HTML in every tool that reads BMX, and
every value is escaped on its way into the page.</p>
<p class="pw-fine">Real output from BMX's reference parser, given <code>order.reference</code> = #1042,
<code>customer.name</code> = Ada and <code>order.total</code> = £52.75.</p>
</div>
</div>

<div class="pw-shot" data-world="torn" data-shot>
<div class="pw-pic pw2" aria-hidden="true"><i class="pw2-doc big torn"></i><span class="pw2-gate is-red"></span><b class="pw2-stop">✕</b></div>
<div class="pw-words">
<p class="pw-line">A document cut off halfway?</p>
<h2 class="pw-big">Stopped at the&nbsp;press.</h2>
<pre class="pw-doc"># Reminder

Dear <mark>{{ customer.name,</mark>

Your invoice is due.</pre>
<pre class="pw-term is-bad">BMX-E001 at 17: unterminated slot: no }} on this line, outside a quoted value</pre>
<p class="pw-sub">Markdown never refuses anything, so a broken document becomes a page that looks nearly
right and ships. BMX has one reading, and a document that does not fit it is <strong>an error with a
code</strong>. Nothing is half-printed.</p>
<p class="pw-sub">A hole with no value is turned back the same way, instead of a letter that begins
<em>“Dear ,”</em>: <code>BMX-R002 at 8: no binding for slot `customer.name`</code></p>
</div>
</div>

<div class="pw-shot" data-world="script" data-shot>
<div class="pw-pic pw2" aria-hidden="true"><i class="pw2-doc big"><b class="pw2-chip">&lt;script&gt;</b></i><span class="pw2-gate"></span><i class="pw2-page big"><em class="pw2-plain">&lt;script&gt;</em></i></div>
<div class="pw-words">
<p class="pw-line">An agent slipped in a script?</p>
<h2 class="pw-big">It prints as&nbsp;words.</h2>
<pre class="pw-doc"># Note

Please run &lt;script&gt;alert(1)&lt;/script&gt; now.</pre>
<pre class="pw-term is-ok">&lt;article class="bmx"&gt;&lt;h1&gt;Note&lt;/h1&gt;&lt;p&gt;Please run &amp;lt;script&amp;gt;alert(1)&amp;lt;/script&amp;gt; now.&lt;/p&gt;&lt;/article&gt;</pre>
<p class="pw-sub">BMX has no way to pass HTML through. A tag in a document, or in a value, reaches the
page as text a reader can see, never as markup a browser runs.</p>
<p class="pw-fine">A host can still grant raw HTML on purpose, by a named call a reviewer can search
for; Burxt spells it <code>html_raw</code>. The format itself has no switch for it.</p>
</div>
</div>

<div class="pw-shot" data-world="agree" data-shot>
<div class="pw-pic pw2" aria-hidden="true"><span class="pw2-planet l"></span><span class="pw2-ring l"></span><span class="pw2-planet r"></span><span class="pw2-ring r"></span><i class="pw2-page twin a"></i><i class="pw2-page twin b"></i><b class="pw2-ok">✓</b></div>
<div class="pw-words">
<p class="pw-line">Can you rely on it?</p>
<h2 class="pw-big">Two presses. One&nbsp;page.</h2>
<p class="pw-sub">BMX is written down twice: once as an explanation, and once as more than ninety
documents paired with exactly what each must produce. Two implementations, one written in
<a href="https://burxt-lang.org">Burxt</a> and a JavaScript reference, run against that folder and
against each other.</p>
<dl class="pw-agree">
<dt>JavaScript reference</dt><dd><code>BMX-E001 at 17: unterminated slot: no }} on this line, outside a quoted value</code></dd>
<dt>Burxt implementation</dt><dd><code>BMX-E001 at 17: unterminated slot: no }} on this line, outside a quoted value</code></dd>
</dl>
<p class="pw-fine">Both were written by the same author, so they catch mistakes, not ambiguity. BMX is
0.12, and it becomes 1.0 when someone who did not write the rules builds an implementation that passes.
<a href="implementing.html">Write one →</a></p>
</div>
</div>

</section>
{% endraw %}
<script>
/* The story's words arrive as each beat comes into view. The page holds every beat finished; this
   cues a beat (its first frame) only where it can also play it, so without JavaScript, or with
   motion reduced, every word is simply there. */
(function () {
  if (!('IntersectionObserver' in window)) return;
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var shots = document.querySelectorAll('.pw-story [data-shot]');
  shots.forEach(function (s) { s.classList.add('cued'); });
  var io = new IntersectionObserver(function (seen) {
    seen.forEach(function (e) {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      requestAnimationFrame(function () { e.target.classList.add('rolling'); });
    });
  }, { threshold: 0.2 });
  shots.forEach(function (s) { io.observe(s); });
})();
/* The press world. A three.js scene drawn in the family's hand sits behind the story and the camera
   moves through it as you scroll. It is only decoration: every word and document stays in the HTML.
   It loads only when the story comes near, only with WebGL, never with motion reduced, never with
   Save-Data, and not on a small screen without WebGL2. Anything else keeps the CSS pictures. */
(function () {
  if (!('IntersectionObserver' in window) || !window.matchMedia) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (navigator.connection && navigator.connection.saveData) return;
  var probe = document.createElement('canvas'), gl2 = null, gl = null;
  try { gl2 = probe.getContext('webgl2'); gl = gl2 || probe.getContext('webgl'); } catch (e) { return; }
  if (!gl) return;
  if (!gl2 && matchMedia('(max-width: 700px)').matches) return;
  var lose = gl.getExtension('WEBGL_lose_context'); if (lose) lose.loseContext();
  var story = document.querySelector('.pw-story');
  if (!story) return;
  var io = new IntersectionObserver(function (seen) {
    if (!seen[0].isIntersecting) return;
    io.disconnect();
    import('{{ site.baseurl }}/assets/pressworld.js?v={{ site.time | date: "%s" }}')
      .then(function (m) { m.start(); })
      .catch(function (e) { if (window.console) console.warn('press world not started:', e); });
  }, { rootMargin: '600px 0px' });
  io.observe(story);
})();
</script>

<section class="lp-cinema" aria-labelledby="try-now">
<div class="lp-cinema-in">
<div class="lp-cinema-copy">
<h2 id="try-now" class="lp-try" data-type="Try it now.">Try it now.</h2>
<p class="lp-cinema-lede">Write a document and watch the page follow as you type. BMX checks every keystroke. Nothing to install.</p>
<a class="lp-btn lp-fire big" href="https://play.burxt-lang.org">Open the playground</a>
<p class="lp-cinema-proof">Even this playground is built with <strong>Burxt alone</strong>: its server is a Burxt program, its page is <a href="https://star.burxt-lang.org">star-burxt</a> compiled to WebAssembly, and it previews BMX with the same parser you install. No Node, no React, no JavaScript framework.</p>
</div>
<div class="lp-cinema-shot">
<div class="lp-win">
<div class="lp-win-bar" aria-hidden="true"><i></i><i></i><i></i></div>
<img src="{{ site.baseurl }}/assets/playground.webp" width="1600" height="950" loading="lazy" alt="The Burxt playground with a BMX document on the left and the page it renders on the right, with no problems reported">
</div>
</div>
</div>
</section>
<script>
/* "Try it now." types itself when the band first comes into view. The full text is in the HTML, so
   a reader without JavaScript, or who asked for less motion, simply sees it. */
(function () {
  var h = document.querySelector('.lp-try');
  if (!h || !('IntersectionObserver' in window)) return;
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var text = h.getAttribute('data-type');
  h.setAttribute('aria-label', text);
  h.classList.add('typed-js');
  h.innerHTML = '<span class="typed-text" aria-hidden="true"></span><span class="caret" aria-hidden="true"></span>';
  var out = h.querySelector('.typed-text');
  var io = new IntersectionObserver(function (seen) {
    if (!seen[0].isIntersecting) return;
    io.disconnect();
    var i = 0;
    (function next() {
      out.textContent = text.slice(0, ++i);
      if (i < text.length) setTimeout(next, text[i - 1] === ' ' ? 180 : 110);
      else h.classList.add('typed-done');
    })();
  }, { threshold: 0.5 });
  io.observe(h);
})();
</script>

<div class="lp-band" id="play">
<p class="lp-kicker">60-second game</p>
<h2 class="lp-title">Ship it or stop it</h2>
<p class="lp-intro">An AI wrote five documents for your site. Each one <strong>looks fine at a glance</strong>. Publish or stop each one, then see what BMX said.</p>
<div class="lp-game" data-lp-game>
<div class="lp-top"><span class="lp-pips" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span><span class="lp-score" aria-live="polite">Round 1 of 5</span></div>
<div class="lp-body">
<div class="lp-host"><span class="lp-ember small" aria-hidden="true"></span><p class="lp-bubble" aria-live="polite"></p></div>
<div class="lp-card"><div class="lp-cardhead"><span data-file></span><span class="lp-okay">✓ looks fine</span></div><pre class="lp-doc" data-doc></pre></div>
<p class="lp-choose"><button type="button" class="lp-btn lp-ghost dark" data-pick="yes">Publish</button> <button type="button" class="lp-btn lp-stop" data-pick="no">Stop it</button></p>
<div class="lp-reveal" hidden><p class="lp-said"><code>bmx</code> said:</p><pre class="lp-term" data-said></pre><p class="lp-why" data-why></p><button type="button" class="lp-btn lp-blue" data-next>Next →</button></div>
</div>
<div class="lp-end" hidden><span class="lp-ember big" aria-hidden="true"></span><p class="lp-final" data-final></p><p class="lp-endsub">BMX stopped all four broken documents and rendered the good one, before any page existed.</p>
<p class="lp-cta"><a class="lp-btn lp-blue" href="{{ site.baseurl }}/guide/03-when-bmx-says-no.html">How it works</a> <a class="lp-btn lp-ghost dark" href="{{ site.baseurl }}/guide/01-your-first-document.html">Your first document</a> <button type="button" class="lp-btn lp-ghost dark" data-again>Play again</button></p></div>
<p class="lp-fine">Every verdict is real output from BMX's reference parser, captured. Nothing runs in your browser here.</p>
</div>
</div>
{% raw %}
<script type="application/json" id="lp-rounds">[{"task": "Write the customer's statement.", "file": "statement.bmx", "answer": "no", "doc": "# Statement\n\nYour balance is **£240.00", "said": "BMX-E002 at 29: unterminated strong", "why": "The closing ** never arrived. Markdown would print the two stars on the page and publish it."}, {"task": "Write the payment reminder.", "file": "reminder.bmx", "answer": "no", "doc": "# Reminder\n\nDear {{ customer.name,\n\nYour invoice is due.", "said": "BMX-E001 at 17: unterminated slot: no }} on this line, outside a quoted value", "why": "The name slot was cut off. The letter would have gone out with a brace where the name should be."}, {"task": "List what was ordered.", "file": "order.bmx", "answer": "no", "doc": "# Order\n\n:for: line in order.lines\n- {{ line.sku }}", "said": "BMX-E031 at 9: unterminated block: no `:!for:`", "why": "The generator stopped mid-document. BMX refuses half a document instead of rendering what arrived."}, {"task": "Write the receipt.", "file": "receipt.bmx", "answer": "yes", "doc": "# Receipt {{ order.reference }}\n\nThank you, **{{ customer.name }}**. Your total is {{ order.total }}.", "said": "<article class=\"bmx\"><h1>Receipt #1042<\/h1><p>Thank you, <strong>Ada<\/strong>. Your total is £52.75.<\/p><\/article>", "why": "A good document. BMX renders it, and every value is escaped on the way out."}, {"task": "Write the setup instructions.", "file": "setup.bmx", "answer": "no", "doc": "# Setup\n\n```sh\nburxt run app.bx\n\nThat is all you need.", "said": "BMX-E003 at 9: unterminated code fence", "why": "The fence was never closed. In markdown, everything after it becomes code, to the end of the page."}]</script>
<script>
(function () {
  var data = document.getElementById('lp-rounds');
  var game = document.querySelector('[data-lp-game]');
  if (!data || !game) return;
  var R = JSON.parse(data.textContent), q = function (s) { return game.querySelector(s); };
  var i = 0, right = 0, pips = game.querySelectorAll('.lp-pips i');
  function show() {
    var r = R[i];
    q('.lp-host .lp-bubble').innerHTML = 'The agent was asked: <strong></strong>';
    q('.lp-host .lp-bubble strong').textContent = r.task;
    q('[data-file]').textContent = r.file;
    q('[data-doc]').textContent = r.doc;
    q('.lp-score').textContent = 'Round ' + (i + 1) + ' of ' + R.length;
    q('.lp-choose').hidden = false; q('.lp-reveal').hidden = true;
    game.classList.remove('was-right', 'was-wrong');
  }
  function pick(c) {
    var r = R[i], ok = c === r.answer;
    if (ok) right++;
    pips[i].className = ok ? 'hit' : 'miss';
    game.classList.add(ok ? 'was-right' : 'was-wrong');
    q('.lp-host .lp-bubble').textContent = ok
      ? (r.answer === 'no' ? 'Caught it! The tool agrees.' : 'Right: that one was fine.')
      : (r.answer === 'no' ? 'That one got past you. The tool stopped it.' : 'That one was fine. The tool passed it.');
    q('[data-said]').textContent = r.said;
    q('[data-why]').textContent = r.why;
    q('[data-next]').textContent = i + 1 < R.length ? 'Next →' : 'See your score →';
    q('.lp-choose').hidden = true; q('.lp-reveal').hidden = false;
  }
  game.querySelectorAll('[data-pick]').forEach(function (b) {
    b.addEventListener('click', function () { pick(b.getAttribute('data-pick')); });
  });
  q('[data-next]').addEventListener('click', function () {
    i++;
    if (i < R.length) { show(); return; }
    q('.lp-body').hidden = true; q('.lp-end').hidden = false;
    game.classList.remove('was-right', 'was-wrong');
    q('.lp-score').textContent = 'Done';
    q('[data-final]').textContent = right === R.length ? 'You caught all ' + R.length + '.' : 'You got ' + right + ' of ' + R.length + ' right.';
  });
  q('[data-again]').addEventListener('click', function () {
    i = 0; right = 0; pips.forEach(function (p) { p.className = ''; });
    q('.lp-body').hidden = false; q('.lp-end').hidden = true; show();
  });
  show();
})();
</script>
{% endraw %}
<!-- /LANDING -->

<!-- **The mark, then the tagline as the heading** — star-burxt's arrangement, which Andre asked for by
     pointing at it: *"follow star where the tag line is big Build a front end by writing a document."*

     Their page reads mark → big `h1` sentence → explanatory paragraph, and the `h1` does not contain the
     product's name at all. That is the part worth copying: **a landing heading should say what you get,
     not what the thing is called.** The name is already in the mark above it, in the tab title, and in the
     paragraph below, so spending the one big line on it says nothing a visitor did not already know.

     So the mark stays out of the `h1` and the heading is the claim. Since the landing scene above
     (2026-12-23, the same shape as burxt-lang.org's front page), the mark sits beside the ember in that
     scene rather than in a `<p class="lockup">` here; `alt="BMX"` still carries the name for anyone
     without images.

     **The tagline is `SPEC.md` §1, not copy.** *"It always fails loudly… never output that looks nearly
     right."* Every word of "cannot be quietly wrong" is that sentence, which is the one thing BMX has that
     markdown does not — and the reason it is worth a heading is that it is the only claim here a reader
     cannot get from any other markdown dialect. -->

{% raw %}

**Burxt Markup Language, Extensible.** You write markdown. You get a page.

{% endraw %}{% include showcase.html %}{% raw %}

The difference from markdown is that **BMX tells you when the document is wrong**, instead of
printing something that looks nearly right.

```bmx
# Receipt {{ order.reference }}

Thank you, **{{ customer.name }}**. Your total is {{ order.total }}.

- Delivery: {{ order.delivery }}
- Paid: {{ order.paid_at }}
```

That is a whole document. If you have written a README you can already write BMX — the `{{ … }}`
holes are the only new idea, and page 2 of the guide is about those.

And when a page needs to repeat, branch, or be built from reusable pieces, there is exactly one
more thing to learn:

```bmx
:for: line in order.lines
  - {{ line.sku }} × {{ to_string(line.qty) }}
:!for:
```

One construct — a **block** — which also gives you `:if:` and components you declare yourself.
BMX does not know what `for` means; the host does.

## Start here

**[1. Your first document](guide/01-your-first-document.html)** — write one, render it, see the
HTML that comes out. Five minutes.

Then:

- **[2. Putting values in](guide/02-putting-values-in.html)** — slots, and the form letter that
  posts *"Dear ,"*
- **[3. When BMX says no](guide/03-when-bmx-says-no.html)** — autocorrect versus spellcheck
- **[4. Views that check themselves](guide/04-views-that-check-themselves.html)** — the recipe
  card and the order ticket
- **[5. Your first page](guide/05-your-first-page.html)** — from an empty folder to a real page in
  your browser
- **[6. Using a UI library](guide/06-using-a-ui-library.html)** — the same page under Pico,
  Tailwind and Bootstrap

## Or just look up what you need

| | |
|---|---|
| [In your editor](editor.html) | colour, a live preview, and mistakes underlined as you type |
| [How do I…?](how-do-i.html) | short answers — a list, a component, a class for CSS, a click |
| [Writing a document](syntax.html) | every construct, with the HTML it produces |
| [Styling the output](styling.html) | the tags you get, and how CSS, Tailwind and SCSS attach |
| [When it refuses](errors.html) | every message, with the input that causes it and the fix |

## Why it exists

Two reasons, and neither is the syntax.

### It tells you when a document is wrong

Markdown never fails. Whatever you give it, something comes out — which is lovely in a comment box
and dangerous when the document was generated, truncated, or written in a hurry.

```bmx
Your balance is **£240.00
```

Markdown prints that with two stray asterisks and the page ships. BMX says:

```
BMX-E002 at 16: unterminated strong
```

Autocorrect quietly changes what you meant. Spellcheck stops and points. **BMX is spellcheck.**

### The blanks can be checked before the page exists

`{{ … }}` is a hole, and BMX deliberately has no opinion about what goes in it — that belongs to
whatever language is doing the rendering. Which means a language with types can check it:

| | What happens to a typo like `{{ order.custmer }}` |
|---|---|
| Most template languages | prints nothing; the page ships |
| **BMX, rendering** | **refuses; nothing renders** |
| **BMX, compiled** | **a build error naming the field, and what the fields actually are** |

**A template is the last place in most programs where nothing is checked.** The database checks
your data, the API checks it, your code checks it — and then the template prints whatever it is
handed. That is the gap BMX closes.

In [Burxt](https://burxt-lang.org) it goes further: a money value keeps its rounding rule all the
way to the tag, so a template cannot quietly round `£4.947525` to two places on your behalf.

## Can you rely on it?

**Your document means the same thing in every tool that reads BMX**, and that is checked rather than
promised — more than ninety documents paired with exactly what each should produce, plus two
independent implementations run against each other.

BMX is **0.12**, and honest about what that means: both implementations have one author, so they
catch mistakes and not ambiguity. [Why documents agree](promise.html) is the short version, and it
says plainly what would have to happen for this to be 1.0 — which is an implementation by somebody
who did not write the rules. If that sounds like you, [writing an
implementation](implementing.html) is a suite that takes any command and an afternoon.

Free to use, MIT or Apache-2.0.
{% endraw %}
