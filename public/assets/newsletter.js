const form = document.getElementById('newsletter-form');
if (form) {
  const status = document.getElementById('newsletter-status');
  const button = form.querySelector('button');
  let apiUrl = '';
  form.hidden = false;
  button.disabled = true;
  status.textContent = 'Connecting to signup…';
  fetch('/mailing-config.json', { cache: 'no-store' })
    .then(response => { if (!response.ok) throw Error(); return response.json(); })
    .then(config => {
      if (!config.apiUrl?.startsWith('https://')) throw Error();
      apiUrl = config.apiUrl;
      button.disabled = false;
      status.textContent = '';
    }).catch(() => {
      status.textContent = 'Signup is unavailable here. Visit ravello.rocks to subscribe.';
      const link = document.createElement('a'); link.href = '/#updates'; link.textContent = 'Open signup';
      status.append(' ', link);
    });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (!apiUrl || button.disabled) return;
    button.disabled = true; status.textContent = 'Signing up…';
    try {
      const response = await fetch(apiUrl + '/subscribe', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: document.getElementById('newsletter-email').value,
          consent: true, website: document.getElementById('newsletter-website').value })
      });
      if (!response.ok) throw Error();
      form.reset(); status.textContent = 'Thanks! Your signup has been received.';
    } catch { status.textContent = 'Signup failed. Please try again.'; }
    finally { button.disabled = false; }
  });
}
