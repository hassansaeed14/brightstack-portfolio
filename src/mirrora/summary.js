// Numbers for one experiment run, computed only from the recorded results.
export function median(xs) {
  if (!xs.length) return null
  const s = [...xs].sort((a, b) => a - b), m = s.length >> 1
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}

export function summarize(results) {
  const done = results.filter(r => r.outcome)
  const count = k => done.filter(r => r.outcome === k).length
  const completed = count('completed')
  const issues = {}
  done.forEach(r => r.issueTypes.forEach(t => { issues[t] = (issues[t] || 0) + 1 }))
  return {
    total: results.length,
    finished: done.length,
    completed,
    abandoned: count('abandoned'),
    failed: count('failed') + count('error') + count('timeout'),
    completionRate: done.length ? completed / done.length : null,
    medianSeconds: median(done.filter(r => r.outcome === 'completed').map(r => r.seconds)),
    medianActions: median(done.map(r => r.actions)),
    issues,
  }
}

export const pct = x => (x == null ? '—' : `${Math.round(x * 100)}%`)
