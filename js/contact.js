(function () {
  const form = document.getElementById('contactForm');
  if (!form) return;
  const statusEl = document.getElementById('contactStatus');
  const submitBtn = document.getElementById('contactSubmit');

  function showStatus(type, msg) {
    statusEl.className = 'form-status show ' + type;
    statusEl.textContent = msg;
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = form.name.value.trim();
    const email = form.email.value.trim();
    const phone = form.phone.value.trim();
    const subject = form.subject.value.trim();
    const message = form.message.value.trim();

    if (!name || !email || !message) {
      showStatus('error', I18n.t('contact.error'));
      return;
    }
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    if (!emailOk) { showStatus('error', I18n.t('contact.error')); return; }

    submitBtn.disabled = true;
    submitBtn.querySelector('span').textContent = I18n.t('contact.sending');
    statusEl.className = 'form-status';

    try {
      await DB.sendMessage({ name, email, phone, subject, message, source: 'contact-page' });
      form.reset();
      showStatus('success', I18n.t('contact.success'));
    } catch (err) {
      console.error(err);
      showStatus('error', I18n.t('contact.error') + (err && err.message ? ' (' + err.message + ')' : ''));
    } finally {
      submitBtn.disabled = false;
      submitBtn.querySelector('span').textContent = I18n.t('contact.send');
    }
  });
})();