import './style.css'
async function host() {
  await import('./main.ts')
}
if (new URLSearchParams(location.search).get('screen') === 'wall') void import('./wall.ts')
else if (navigator.locks) {
  void navigator.locks.request('duo-found-host', { ifAvailable: true }, async (lock) => {
    if (!lock) {
      document.querySelector('main')!.innerHTML =
        '<h2>HOST ALREADY OPEN</h2>Return to the active station or close it and reload.'
      return
    }
    await host()
    await new Promise<void>((resolve) =>
      addEventListener('pagehide', () => resolve(), { once: true }),
    )
  })
} else void host()
