// Runs the student's own JavaScript in their browser, never on the server.
// The frame has a separate origin and no network access; the worker lets an endless loop be stopped.
const PAGE = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' blob:; worker-src blob:">
<script>
const work = 'onmessage = (e) => postMessage(e.data.calls.map((call) => { try { return { value: JSON.stringify(new Function(e.data.code + "\\\\n;return (" + call + ")")()) } } catch (err) { return { error: String(err) } } }))'
addEventListener('message', (e) => {
  const worker = new Worker(URL.createObjectURL(new Blob([work])))
  const done = (results) => { clearTimeout(timer); worker.terminate(); parent.postMessage(results, '*') }
  const timer = setTimeout(() => done(e.data.calls.map(() => ({ error: 'Stopped: took too long. Check for an endless loop.' }))), 2000)
  worker.onmessage = (m) => done(m.data)
  worker.onerror = (m) => done(e.data.calls.map(() => ({ error: m.message })))
  worker.postMessage(e.data)
})
</script>`

export const compare = (tests, results) => tests.map((t, i) => ({
  call: t.call,
  expected: JSON.stringify(t.expect),
  got: results[i]?.error ?? results[i]?.value ?? 'undefined',
  passed: results[i]?.value === JSON.stringify(t.expect),
}))

export default function runTests(code, tests) {
  return new Promise((resolve, reject) => {
    const frame = document.createElement('iframe')
    frame.setAttribute('sandbox', 'allow-scripts')
    frame.hidden = true
    const finish = () => { window.removeEventListener('message', receive); clearTimeout(timer); frame.remove() }
    const receive = (e) => {
      if (e.source !== frame.contentWindow || !Array.isArray(e.data)) return
      finish()
      resolve(compare(tests, e.data))
    }
    const timer = setTimeout(() => { finish(); reject(new Error('The code runner did not respond')) }, 5000)
    window.addEventListener('message', receive)
    frame.onload = () => frame.contentWindow.postMessage({ code, calls: tests.map(t => t.call) }, '*')
    frame.srcdoc = PAGE
    document.body.appendChild(frame)
  })
}
