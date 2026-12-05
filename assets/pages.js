(() => {
  'use strict';

  const form = document.querySelector('[data-contact-form]');
  if (!form) return;

  form.addEventListener('submit', event => {
    event.preventDefault();
    const data = new FormData(form);
    const name = String(data.get('name') || '').trim();
    const email = String(data.get('email') || '').trim();
    const order = String(data.get('order') || '').trim();
    const message = String(data.get('message') || '').trim();
    const subject = order ? `Website enquiry - order ${order}` : 'Website enquiry';
    const body = [
      `Name: ${name}`,
      `Email: ${email}`,
      order ? `Order number: ${order}` : '',
      '',
      message
    ].filter(Boolean).join('\n');
    const mailto = `mailto:hello@hastings-ego.co.za?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    window.location.href = mailto;
    const status = form.querySelector('[data-contact-message]');
    if (status) status.textContent = 'Your email app should open with your message ready. If it does not, email hello@hastings-ego.co.za directly.';
  });
})();
