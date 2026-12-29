/** Visits by the owner and team stay out of the counts, in a browser that has once opened /?count=off. /?count=on undoes it. */
export function internal() {
  try {
    const set = new URLSearchParams(location.search).get('count')
    if (set === 'off') localStorage.setItem('detoxxx.uncounted', '1')
    if (set === 'on') localStorage.removeItem('detoxxx.uncounted')
    return localStorage.getItem('detoxxx.uncounted') === '1'
  } catch { return false }
}
