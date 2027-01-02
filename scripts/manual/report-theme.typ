// HKStructViz Professional University Textbook Typst Theme (v0.22.0+)
// Academic navy/gold palette, dynamic running chapter headers, Hong Kong Traditional Chinese typography,
// and pedagogical textbook blocks (chapter opener, numbered equations, callout boxes, vector figures).

#let report-accent = rgb("#1a4b84")
#let textbook-gold = rgb("#b45309")
#let textbook-ink = rgb("#1e293b")
#let textbook-muted = rgb("#475569")
#let textbook-paper = rgb("#f8fafc")

#let report-rhythms = (
  report: (
    paragraph-gap: 0.72,
    leading: 0.78,
    first-line-indent: none,
    levels: (
      h1: (size: 1.50, before: 1.80, after: 0.85, weight: 700),
      h2: (size: 1.22, before: 1.35, after: 0.65, weight: 700),
      h3: (size: 1.08, before: 1.00, after: 0.50, weight: 650),
      h4: (size: 1.00, before: 0.80, after: 0.40, weight: 650),
    ),
  ),
  longform: (
    paragraph-gap: 0.62,
    leading: 0.76,
    first-line-indent: none,
    levels: (
      h1: (size: 1.48, before: 1.60, after: 0.75, weight: 700),
      h2: (size: 1.20, before: 1.25, after: 0.58, weight: 700),
      h3: (size: 1.06, before: 0.92, after: 0.45, weight: 650),
      h4: (size: 1.00, before: 0.75, after: 0.35, weight: 650),
    ),
  ),
)

#let report-theme(
  title: none,
  author: none,
  rhythm: "longform",
  body-size: 9.8pt,
  first-line-indent: none,
  paragraph-spacing: none,
  running-header: true,
  body,
) = {
  if title != none or author != none {
    set document(title: title, author: author)
  }

  let p = report-rhythms.at(rhythm)
  let paragraph-gap = if paragraph-spacing == none {
    p.paragraph-gap * body-size
  } else {
    paragraph-spacing
  }
  let indent = if first-line-indent == none {
    p.first-line-indent
  } else {
    first-line-indent
  }
  let h1 = p.levels.h1
  let h2 = p.levels.h2
  let h3 = p.levels.h3
  let h4 = p.levels.h4

  set page(
    paper: "a4",
    margin: (top: 2.1cm, bottom: 2.1cm, x: 1.85cm),
    numbering: "1",
    header: if running-header {
      context {
        let cur-page = here().page()
        let on-this-page = query(selector(heading.where(level: 1))).filter(h => h.location().page() == cur-page)
        if counter(page).get().first() > 1 and on-this-page.len() == 0 {
          let prev = query(selector(heading.where(level: 1)).before(here()))
          let ch-label = if prev.len() > 0 { prev.last().body } else { title }
          set text(size: 7.8pt, fill: luma(95))
          grid(
            columns: (1.35fr, 0.65fr),
            align(left)[#ch-label],
            align(right)[#title],
          )
          v(-0.55em)
          line(length: 100%, stroke: 0.45pt + rgb("#cbd5e1"))
        }
      }
    } else {
      none
    },
    footer: context {
      if counter(page).get().first() > 1 {
        set text(size: 8pt, fill: luma(100))
        line(length: 100%, stroke: 0.35pt + rgb("#cbd5e1"))
        v(-0.45em)
        grid(
          columns: (1fr, auto, 1fr),
          align(left)[HKStructViz · 香港屋宇署 CoP 專業結構設計教科書],
          align(center)[— #counter(page).display() —],
          align(right)[Design Aid Only · RSE Statutory Duty],
        )
      }
    },
  )

  set text(
    font: ("Libertinus Serif", "Noto Serif CJK HK", "Noto Serif CJK TC"),
    size: body-size,
    fill: textbook-ink,
    lang: "zh",
    region: "hk",
  )

  set par(
    justify: true,
    leading: p.leading * body-size,
    spacing: paragraph-gap,
    first-line-indent: if indent == none { 0pt } else { (amount: indent, all: false) },
  )

  set heading(numbering: none)
  show heading: set text(
    font: ("DejaVu Sans", "Noto Sans CJK HK", "Noto Sans CJK TC"),
    fill: report-accent,
  )

  show heading.where(level: 1): set text(size: h1.size * body-size, weight: h1.weight)
  show heading.where(level: 1): set block(
    above: h1.before * body-size,
    below: h1.after * body-size,
    sticky: true,
    breakable: false,
  )

  show heading.where(level: 2): set text(size: h2.size * body-size, weight: h2.weight)
  show heading.where(level: 2): set block(
    above: h2.before * body-size,
    below: h2.after * body-size,
    sticky: true,
    breakable: false,
  )

  show heading.where(level: 3): set text(size: h3.size * body-size, weight: h3.weight)
  show heading.where(level: 3): set block(
    above: h3.before * body-size,
    below: h3.after * body-size,
    sticky: true,
    breakable: false,
  )

  show heading.where(level: 4): set text(size: h4.size * body-size, weight: h4.weight)
  show heading.where(level: 4): set block(
    above: h4.before * body-size,
    below: h4.after * body-size,
    sticky: true,
    breakable: false,
  )

  show raw.where(block: true): it => block(
    fill: luma(246),
    inset: 8pt,
    radius: 4pt,
    width: 100%,
    text(size: 8.5pt, it),
  )
  show link: set text(fill: report-accent)
  show figure: set block(breakable: false)

  body
}

// ============================================================
// Textbook Pedagogical Components
// ============================================================

#let chapter-opener(part-label, ch-num, title-zh, title-en, subtitle, objectives, clauses) = {
  block(
    width: 100%,
    radius: 5pt,
    fill: rgb("#f7f9fc"),
    stroke: (left: 4pt + report-accent, rest: 0.6pt + rgb("#cbd5e1")),
    inset: 10pt,
    above: 0.3em,
    below: 0.9em,
    breakable: false,
  )[
    #text(size: 7.8pt, weight: "bold", fill: textbook-gold)[#part-label]
    #v(0.15em)
    #grid(
      columns: (auto, 1fr),
      gutter: 8pt,
      align(horizon)[
        #box(fill: report-accent, radius: 4pt, inset: (x: 7pt, y: 4pt))[
          #text(size: 11pt, weight: "bold", fill: white)[Ch.#ch-num]
        ]
      ],
      [
        #text(size: 12.2pt, weight: "bold", fill: report-accent)[#title-zh]
        #linebreak()
        #text(size: 8.6pt, style: "italic", fill: textbook-muted)[#title-en]
      ],
    )
    #v(0.25em)
    #text(size: 8pt, fill: textbook-muted)[#subtitle]
    #v(0.45em)
    #line(length: 100%, stroke: 0.4pt + rgb("#cbd5e1"))
    #v(0.4em)
    #grid(
      columns: (1fr, 1fr),
      gutter: 10pt,
      [
        #text(size: 8pt, weight: "bold", fill: report-accent)[學習目標 · Learning Objectives]
        #set text(size: 7.9pt, fill: textbook-ink)
        #v(0.15em)
        #objectives
      ],
      [
        #text(size: 8pt, weight: "bold", fill: textbook-gold)[核心屋宇署條文 · Key HK BD CoP Clauses]
        #set text(size: 7.8pt, fill: textbook-ink)
        #v(0.15em)
        #clauses
      ],
    )
  ]
}

#let eq-box(eq-no, label-text, math-body) = {
  block(
    width: 100%,
    radius: 4pt,
    fill: rgb("#f8fafc"),
    stroke: 0.55pt + rgb("#cbd5e1"),
    inset: (x: 9pt, y: 6pt),
    above: 0.4em,
    below: 0.45em,
    breakable: false,
  )[
    #text(size: 7.6pt, weight: "semibold", fill: textbook-muted)[#label-text]
    #v(-0.15em)
    #grid(
      columns: (1fr, auto),
      gutter: 8pt,
      align(center + horizon)[#text(size: 9.8pt, fill: rgb("#0f172a"))[#math-body]],
      align(right + horizon)[#text(size: 8pt, weight: "bold", fill: report-accent)[(#eq-no)]],
    )
  ]
}

#let callout-box(kind, badge, title-text, body-zh, body-en) = {
  let (bg, border, title-col) = if kind == "principle" {
    (rgb("#eef4fb"), report-accent, report-accent)
  } else if kind == "cop" {
    (rgb("#fffbeb"), textbook-gold, rgb("#92400e"))
  } else {
    (rgb("#fef2f2"), rgb("#b91c1c"), rgb("#991b1b"))
  }
  block(
    width: 100%,
    radius: (right: 4pt),
    fill: bg,
    stroke: (left: 3.5pt + border, rest: 0.4pt + border.lighten(55%)),
    inset: 8pt,
    above: 0.45em,
    below: 0.5em,
    breakable: false,
  )[
    #text(size: 7.5pt, weight: "bold", fill: title-col)[#badge]
    #linebreak()
    #text(size: 8.8pt, weight: "bold", fill: textbook-ink)[#title-text]
    #v(0.2em)
    #text(size: 8.3pt, fill: textbook-ink)[#body-zh]
    #v(0.12em)
    #text(size: 7.6pt, fill: textbook-muted)[#body-en]
  ]
}

#let figure-box(img-path, cap-zh, cap-en) = {
  block(
    width: 100%,
    radius: 4pt,
    fill: white,
    stroke: 0.55pt + rgb("#cbd5e1"),
    inset: 6pt,
    above: 0.45em,
    below: 0.55em,
    breakable: false,
  )[
    #align(center)[#image(img-path, width: 96%)]
    #v(0.25em)
    #text(size: 7.9pt, weight: "bold", fill: report-accent)[#cap-zh]
    #if cap-en != "" [
      #linebreak()
      #text(size: 7.3pt, fill: textbook-muted)[#cap-en]
    ]
  ]
}
