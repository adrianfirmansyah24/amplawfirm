(() => {
  'use strict';
  const chatIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M20 11.5a8 8 0 0 1-8 8H5l-4 3 1.8-6A8 8 0 1 1 20 11.5Z" transform="translate(1 -1) scale(.95)"/><path d="M7 10h10M7 14h6"/></svg>';
  const widget = document.createElement('div');
  widget.id = 'amp-chat-widget';
  // Only fixed application markup is inserted as HTML. All chat text uses textContent.
  widget.innerHTML = `
    <button class="amp-chat-launcher" type="button" aria-label="Buka Asisten AMP" aria-haspopup="dialog" aria-controls="amp-chat" aria-expanded="false">${chatIcon}<span>Asisten AMP</span></button>
    <div class="amp-chat-backdrop" hidden></div>
    <section class="amp-chat" id="amp-chat" role="dialog" aria-modal="true" aria-labelledby="amp-chat-title" hidden>
      <div class="amp-chat-header">
        <div class="amp-chat-mark" aria-hidden="true">AMP</div>
        <div class="amp-chat-heading"><h2 id="amp-chat-title">Asisten AMP</h2><p>ALFIAN MAHENDRA &amp; PARTNERS · AI</p></div>
        <button type="button" class="amp-chat-close" aria-label="Tutup percakapan"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button>
      </div>
      <div class="amp-chat-messages" role="log" aria-live="polite" aria-relevant="additions" aria-label="Percakapan dengan Asisten AMP"></div>
      <p class="amp-chat-status" role="status"></p>
      <a class="amp-chat-contact" href="https://wa.me/6281289449052" target="_blank" rel="noopener noreferrer">Bicara dengan tim melalui WhatsApp ↗</a>
      <form class="amp-chat-form">
        <textarea class="amp-chat-input" aria-label="Pesan untuk Asisten AMP" placeholder="Tulis pertanyaan Anda…" rows="1" maxlength="1500" required></textarea>
        <button class="amp-chat-send" type="submit" aria-label="Kirim pesan" disabled><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m3 3 18 9-18 9 4-9-4-9Zm4 9h14"/></svg></button>
      </form>
      <p class="amp-chat-note">Asisten AI untuk informasi awal. Hindari mengirim data sensitif.</p>
    </section>`;
  document.body.append(widget);
  const launcher = widget.querySelector('.amp-chat-launcher');
  const panel = widget.querySelector('.amp-chat');
  const backdrop = widget.querySelector('.amp-chat-backdrop');
  const close = widget.querySelector('.amp-chat-close');
  const log = widget.querySelector('.amp-chat-messages');
  const form = widget.querySelector('form');
  const input = widget.querySelector('textarea');
  const send = widget.querySelector('.amp-chat-send');
  const status = widget.querySelector('.amp-chat-status');
  const history = [];
  let busy = false;
  function message(role, text) {
    const item = document.createElement('p');
    item.className = 'amp-chat-message';
    item.dataset.role = role;
    item.textContent = text;
    log.append(item);
    log.scrollTop = log.scrollHeight;
    return item;
  }
  message('assistant', 'Selamat datang di AMP Lawfirm. Saya Asisten AMP. Saya dapat membantu menjawab pertanyaan seputar layanan AMP Lawfirm dan permasalahan hukum. Untuk konsultasi langsung, segera hubungi tim kami melalui WhatsApp di nomor +62 812-8944-9052.');
  const suggestions = document.createElement('div');
  suggestions.className = 'amp-chat-suggestions';
  ['Layanan hukum apa saja?', 'Bagaimana cara konsultasi?', 'Di mana kantor AMP?'].forEach(text => {
    const button = document.createElement('button');
    button.type = 'button'; button.textContent = text;
    button.addEventListener('click', () => submit(text));
    suggestions.append(button);
  });
  log.append(suggestions);
  function openChat() {
    panel.hidden = false; backdrop.hidden = false; launcher.hidden = true;
    document.body.classList.add('amp-chat-open');
    launcher.setAttribute('aria-expanded', 'true');
    // Focus the close control first so a phone keyboard does not cover the welcome screen.
    close.focus({ preventScroll: true });
  }
  function closeChat() {
    panel.hidden = true; backdrop.hidden = true; launcher.hidden = false;
    document.body.classList.remove('amp-chat-open');
    launcher.setAttribute('aria-expanded', 'false');
    launcher.focus({ preventScroll: true });
  }
  launcher.addEventListener('click', openChat);
  close.addEventListener('click', closeChat);
  backdrop.addEventListener('click', closeChat);
  document.addEventListener('keydown', event => {
    if (panel.hidden) return;
    if (event.key === 'Escape') { event.preventDefault(); closeChat(); }
    if (event.key === 'Tab') {
      const items = [...panel.querySelectorAll('button:not([disabled]),a[href],textarea')].filter(e => !e.closest('[hidden]'));
      const first = items[0], last = items.at(-1);
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
  });
  input.addEventListener('input', () => { send.disabled = busy || !input.value.trim(); });
  input.addEventListener('keydown', event => {
    if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) { event.preventDefault(); form.requestSubmit(); }
  });
  form.addEventListener('submit', event => { event.preventDefault(); submit(input.value); });
  async function submit(value) {
    const text = value.trim();
    if (!text || text.length > 1500 || busy) return;
    busy = true; send.disabled = true; suggestions.hidden = true;
    input.value = '';
    message('user', text);
    status.textContent = 'Asisten AMP sedang menyiapkan jawaban…';
    log.setAttribute('aria-busy', 'true');
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 28000);
    try {
      const response = await fetch('/api/chat', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text, history: history.slice(-10) }), signal: controller.signal
      });
      const data = await response.json();
      if (!response.ok || typeof data.reply !== 'string' || !data.reply.trim()) throw new Error(data.error || 'Asisten sedang tidak tersedia. Silakan coba lagi atau hubungi tim melalui WhatsApp.');
      message('assistant', data.reply);
      history.push({ role: 'user', text }, { role: 'assistant', text: data.reply });
      if (history.length > 10) history.splice(0, history.length - 10);
      status.textContent = '';
    } catch (error) {
      message('error', error.name === 'AbortError' ? 'Jawaban membutuhkan waktu lebih lama. Silakan coba lagi atau hubungi tim melalui WhatsApp.' : (error instanceof SyntaxError || error instanceof TypeError ? 'Koneksi belum tersedia. Silakan coba lagi atau hubungi tim melalui WhatsApp.' : error.message));
      input.value = text;
      status.textContent = 'Pesan belum terkirim. Anda bisa mencoba lagi.';
    } finally {
      clearTimeout(timeout); busy = false; send.disabled = !input.value.trim();
      log.removeAttribute('aria-busy');
      // Keep focus where the visitor put it; do not reopen a closed panel or the phone keyboard.
    }
  }
})();
