(() => {
  const accessKey = '89f23d9c-5876-42b4-8733-d118645155c8';
  const endpoint = 'https://api.web3forms.com/submit';

  document.querySelectorAll('form[data-web3]').forEach((form) => {
    const success = form.querySelector('.form-success');
    const error = form.querySelector('.form-error');
    const button = form.querySelector('button[type="submit"]');
    const buttonLabel = button.textContent;

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (button.disabled || !form.reportValidity()) return;

      error.classList.remove('show');
      button.disabled = true;
      button.textContent = 'Versturen…';

      const data = new FormData(form);
      data.set('access_key', accessKey);
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 20000);

      try {
        const response = await fetch(endpoint, {
          method: 'POST',
          body: data,
          headers: { Accept: 'application/json' },
          signal: controller.signal,
        });
        if (!response.ok || !(await response.json()).success) throw new Error('Formulier geweigerd');

        for (const child of form.children) {
          if (child !== success) child.hidden = true;
        }
        success.classList.add('show');
        success.focus();
      } catch {
        error.classList.add('show');
        button.disabled = false;
        button.textContent = buttonLabel;
        error.focus();
      } finally {
        clearTimeout(timeout);
      }
    });

    form.hidden = false;
  });
})();
