(() => {
  const accessKey = '89f23d9c-5876-42b4-8733-d118645155c8';
  const endpoint = 'https://api.web3forms.com/submit';

  const searchParams = new URLSearchParams(location.search);
  const fromClaudeArticle = searchParams.get('bron') === 'claude-artikel';

  if (fromClaudeArticle) {
    document.querySelectorAll('[data-grip-scan-aanvraag]').forEach((link) => {
      const url = new URL(link.href);
      url.searchParams.set('bron', 'claude-artikel');
      link.href = url.href;
    });
  }

  document.querySelectorAll('form[data-web3]').forEach((form) => {
    const success = form.querySelector('.form-success');
    const error = form.querySelector('.form-error');
    const button = form.querySelector('button[type="submit"]');
    const buttonLabel = button.textContent;

    const topic = form.querySelector('[data-contact-topic]');
    if (topic) {
      const heading = document.querySelector('[data-contact-heading]');
      const defaultHeading = heading.textContent;
      const help = form.querySelector('[data-scan-help]');
      const message = form.querySelector('[data-contact-message]');
      const messageDescription = message.getAttribute('aria-describedby');
      const subject = form.elements.namedItem('subject');
      const language = form.elements.namedItem('language').value;
      const topicParameter = language === 'en' ? 'topic' : 'onderwerp';
      const otherParameter = language === 'en' ? 'onderwerp' : 'topic';
      const requestedTopic = searchParams.get(topicParameter);
      const switches = [...document.querySelectorAll('.language-switch a')].map((link) => ({
        link,
        destination: new URL(link.href),
      }));

      if ([...topic.options].some((option) => option.value === requestedTopic)) {
        topic.value = requestedTopic;
      }

      function updateTopic() {
        const option = topic.selectedOptions[0];
        heading.textContent = option.dataset.heading || defaultHeading;
        subject.value = '[' + language.toUpperCase() + '][' + option.value + '] ' + option.textContent.trim();
        const isAttributedScan = fromClaudeArticle && option.value === 'quickscan';
        if (isAttributedScan) subject.value += ' [bron: claude-artikel]';

        help.hidden = option.value !== 'quickscan';
        const descriptions = [messageDescription, help.hidden ? null : help.id].filter(Boolean);
        if (descriptions.length === 0) {
          message.removeAttribute('aria-describedby');
        } else {
          message.setAttribute('aria-describedby', descriptions.join(' '));
        }
        for (const { link, destination } of switches) {
          const url = new URL(destination);
          if (option.value !== 'intro' || location.hash === '#' + heading.id) {
            url.searchParams.set(otherParameter, option.value);
            if (fromClaudeArticle) url.searchParams.set('bron', 'claude-artikel');
            url.hash = language === 'en' ? 'contactformulier' : 'contact-form';
          }
          link.href = url.href;
        }
      }

      topic.addEventListener('change', updateTopic);
      updateTopic();
    }

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (button.disabled || !form.reportValidity()) return;

      error.classList.remove('show');
      button.disabled = true;
      button.textContent = form.dataset.sending || 'Versturen…';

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
        if (!response.ok || !(await response.json()).success) throw new Error('Form submission rejected');

        for (const child of form.children) {
          if (child !== success) child.hidden = true;
        }
        success.classList.add('show');
        success.focus();
      document.dispatchEvent(new CustomEvent('site:form-accepted', {
        detail: { kind: form.dataset.analyticsForm, topic: topic ? data.get(topic.name) : null },
      }));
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
