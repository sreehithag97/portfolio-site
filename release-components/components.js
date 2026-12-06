import { isInRollout } from './rollout.js';

const escape = value => String(value).replace(/[&<>"']/g, character =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]
);

class ReleaseFlag extends HTMLElement {
  static observedAttributes = ['flag', 'label', 'enabled', 'percentage'];
  #account = '';

  connectedCallback() { this.#render(); }
  attributeChangedCallback() { if (this.isConnected && this.firstElementChild && !this.#editing) this.#render(); }

  get value() {
    const percentage = Number(this.getAttribute('percentage'));
    return {
      flag: this.getAttribute('flag') || 'feature',
      enabled: this.hasAttribute('enabled'),
      percentage: Number.isFinite(percentage) ? Math.round(Math.max(0, Math.min(100, percentage))) : 0
    };
  }

  #render() {
    const { flag, enabled, percentage } = this.value;
    this.innerHTML = `
      <section class="rw-card">
        <div class="rw-row">
          <div><h2>${escape(this.getAttribute('label') || flag)}</h2><code>${escape(flag)}</code></div>
          <label class="rw-switch"><input type="checkbox" ${enabled ? 'checked' : ''}>
            <span>Enabled</span></label>
        </div>
        <label class="rw-range">Rollout coverage <output>${percentage}%</output>
          <input type="range" min="0" max="100" value="${percentage}">
        </label>
        <div class="rw-preview">
          <label>Test an account <input type="text" placeholder="e.g. account-42"></label>
          <p role="status"></p>
        </div>
      </section>`;
    const toggle = this.querySelector('[type=checkbox]');
    const range = this.querySelector('[type=range]');
    const account = this.querySelector('[type=text]');
    account.value = this.#account;
    toggle.addEventListener('change', () => this.#change('enabled', toggle.checked));
    range.addEventListener('input', () => this.#change('percentage', range.value));
    account.addEventListener('input', () => {
      this.#account = account.value;
      this.#update();
    });
    this.#update();
  }

  #change(attribute, value) {
    // Keep the native control in place so keyboard focus survives changes.
    this.#editing = true;
    if (attribute === 'enabled') this.toggleAttribute(attribute, value);
    else this.setAttribute(attribute, value);
    this.#editing = false;
    this.#update();
    this.dispatchEvent(new CustomEvent('rollout-change', { detail: this.value, bubbles: true }));
  }

  #editing = false;

  #update() {
    const value = this.value;
    const account = this.#account.trim();
    this.querySelector('output').textContent = value.percentage + '%';
    this.querySelector('[role=status]').textContent = account
      ? (isInRollout({ ...value, account }) ? 'Feature visible' : 'Feature hidden')
      : 'Enter an account ID to preview eligibility.';
  }
}

class ReleaseStatus extends HTMLElement {
  static observedAttributes = ['state', 'label'];

  connectedCallback() { this.#render(); }
  attributeChangedCallback() { if (this.isConnected) this.#render(); }

  #render() {
    const requested = this.getAttribute('state');
    const states = { live: 'Live', paused: 'Paused', draft: 'Draft' };
    const state = Object.hasOwn(states, requested) ? requested : 'draft';
    this.innerHTML = `<span class="rw-status" data-state="${state}" role="status">
      ${escape(this.getAttribute('label') || states[state])}</span>`;
  }
}

if (!customElements.get('release-flag')) customElements.define('release-flag', ReleaseFlag);
if (!customElements.get('release-status')) customElements.define('release-status', ReleaseStatus);
