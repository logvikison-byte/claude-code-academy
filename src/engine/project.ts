/** The learner's page is parsed for structure only. It is previewed in a sandboxed frame with scripts off. */
export const STARTER = `<!DOCTYPE html>
<html lang="en">
<head>
  <title>My page</title>
  <style>
    body {
      font-family: Georgia, serif;
      background: white;
      color: black;
      padding: 24px;
    }
  </style>
</head>
<body>
  <h1>Your title here</h1>

</body>
</html>
`
const txt = (e: Element | null) => (e?.textContent ?? '').trim()
export const CHECKS: { name: string; how: string; prompt: string; test: (d: Document, src: string) => boolean }[] = [
  { name: 'A title of your own', how: 'Change the words between <h1> and </h1>.', prompt: 'In index.html, change the main heading to "Sam\'s Garden Notes". Do not change anything else.', test: (d) => txt(d.querySelector('h1')).length > 1 && txt(d.querySelector('h1')) !== 'Your title here' },
  { name: 'A paragraph', how: 'Under the heading, add <p>, then a sentence or two, then </p>.', prompt: 'Under the heading in index.html, add a short paragraph that says this site is about growing vegetables in small spaces.', test: (d) => [...d.querySelectorAll('p')].some((e) => txt(e).length >= 20) },
  { name: 'A list of three things', how: 'Start with <ul>, add three lines like <li>Tomatoes</li>, end with </ul>.', prompt: 'Below the paragraph, add a bulleted list of three vegetables: tomatoes, beans and chard.', test: (d) => [...d.querySelectorAll('ul,ol')].some((l) => [...l.children].filter((c) => c.tagName === 'LI' && txt(c)).length >= 3) },
  { name: 'A working link', how: 'Add <a href="https://example.com">Words to press</a> with a real address.', prompt: 'Add a link with the text "Planting calendar" that goes to https://example.com. Check that the address is complete.', test: (d) => [...d.querySelectorAll('a[href]')].some((a) => /^https?:\/\/[^\s/]+\.[a-z]{2,}/i.test(a.getAttribute('href') ?? '') && txt(a).length > 1) },
  { name: 'Your own colours', how: 'In the <style> part, change the background from white to another colour, such as #fdf3e3.', prompt: 'Change the page background to a warm cream and keep the text easy to read against it. Only change the colours in the style section.', test: (d) => { const m = [...d.querySelectorAll('style')].map((s) => s.textContent).join().match(/background(?:-color)?\s*:\s*([^;}]+)/i); return !!m && !/^(white|#fff(fff)?)$/i.test(m[1].trim()) } },
  { name: 'A name for the browser tab', how: 'Change the words between <title> and </title> near the top.', prompt: 'Set the browser tab title to match the main heading.', test: (d) => d.title.trim().length > 1 && d.title.trim() !== 'My page' },
]
