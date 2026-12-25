import { config } from './config.js';

const checks = {
  name: (v) => (v.length < 2 ? 'Please tell us your name.' : ''),
  email: (v) => {
    if (!v) return 'Please add your email so we can reply.';
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? '' : "That email doesn't look right. Try something like name@example.com.";
  },
  project: (v) => (v ? '' : "Please choose what you'd like to make."),
};

// Everything is built from DOM nodes, so what a visitor types is only ever treated as text.
const node = (tag, props = {}, text = '') => {
  const el = Object.assign(document.createElement(tag), props);
  el.textContent = text;
  return el;
};
const emailLink = () => node('a', { href: `mailto:${config.contactEmail}` }, config.contactEmail);

export function initForm() {
  const form = document.getElementById('contact-form');
  const status = document.getElementById('form-status');
  const fields = { name: form.elements.namedItem('name'), email: form.elements.namedItem('email'), project: form.elements.namedItem('project') };

  const check = (key) => {
    const message = checks[key](fields[key].value.trim());
    document.getElementById(`err-${key}`).textContent = message;
    fields[key].setAttribute('aria-invalid', String(Boolean(message)));
    return message;
  };
  const show = (type, ...content) => {
    status.hidden = false;
    status.className = `form-status is-${type}`;
    status.replaceChildren(...content);
  };

  for (const [key, el] of Object.entries(fields)) {
    // Leaving an untouched field is not a mistake, so only check it once something was typed.
    el.addEventListener('blur', () => { if (el.value) check(key); });
    el.addEventListener('input', () => { if (el.getAttribute('aria-invalid') === 'true') check(key); });
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const wrong = Object.keys(fields).filter(check);
    if (wrong.length) {
      show('error', node('strong', {}, 'Almost there.'), ` Please fix the highlighted ${wrong.length > 1 ? 'fields' : 'field'} and try again.`);
      fields[wrong[0]].focus();
      return;
    }

    const value = (name) => form.elements.namedItem(name).value.trim();
    const subject = `MakeForYou project enquiry: ${value('project')}`;
    const body = `Hi MakeForYou,\n\nI'm ${value('name')} (${value('email')}).\nProject: ${value('project')}\n\nA little about the idea:\n${value('details') || 'I would love to discuss a project.'}\n\nSent from the MakeForYou website.`;

    const copy = node('button', { type: 'button', className: 'status-link' }, 'Copy the message');
    copy.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(`To: ${config.contactEmail}\nSubject: ${subject}\n\n${body}`);
        copy.textContent = 'Copied';
      } catch {
        show('error', "We couldn't copy automatically. Please email ", emailLink(), ' directly.');
      }
    });
    const base = `mailto:${config.contactEmail}?subject=${encodeURIComponent(subject)}`;
    const full = `${base}&body=${encodeURIComponent(body)}`;
    // Some mail apps cut off very long links; the copy button still has the whole message.
    const shortened = full.length > 1900;
    show('success', node('strong', {}, `Thank you, ${value('name')}!`),
      shortened
        ? ' Your message is long, so only the subject was added to the draft. Use "Copy the message" to send it all. Nothing happened? '
        : ' Your email app should open with your message ready to send. Nothing happened? ',
      copy, ' or write to ', emailLink(), '.');
    status.focus({ preventScroll: true });
    location.href = shortened ? base : full;
  });
}
