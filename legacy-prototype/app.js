(() => {
  'use strict';
  const STORAGE_KEYS = { buyers: 'astra-demo-buyer-enquiries', sellers: 'astra-demo-seller-enquiries' };
  const menuButton = document.querySelector('.menu-toggle');
  const nav = document.querySelector('#primary-nav');
  if (menuButton && nav) {
    menuButton.addEventListener('click', () => {
      const open = nav.classList.toggle('is-open');
      menuButton.setAttribute('aria-expanded', String(open));
      menuButton.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
    });
    nav.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
      nav.classList.remove('is-open');
      menuButton.setAttribute('aria-expanded', 'false');
      menuButton.setAttribute('aria-label', 'Open navigation');
    }));
  }

  const currentYear = document.querySelector('#current-year');
  if (currentYear) currentYear.textContent = String(new Date().getFullYear());

  function saveDemoRecord(key, record) {
    try {
      const records = JSON.parse(localStorage.getItem(key) || '[]');
      records.unshift({ ...record, createdAt: new Date().toISOString(), status: 'New' });
      localStorage.setItem(key, JSON.stringify(records));
      return true;
    } catch (error) {
      console.error('Unable to save demo enquiry:', error);
      return false;
    }
  }

  function connectForm(formId, storageKey, feedbackId, successMessage) {
    const form = document.getElementById(formId);
    const feedback = document.getElementById(feedbackId);
    if (!form || !feedback) return;
    form.addEventListener('submit', event => {
      event.preventDefault();
      if (!form.reportValidity()) return;
      const record = Object.fromEntries(new FormData(form).entries());
      const saved = saveDemoRecord(storageKey, record);
      feedback.textContent = saved
        ? successMessage + ' This prototype has stored the submission only in this browser. Connect a production backend before launch.'
        : 'We could not save this submission in the demo browser. Please try again.';
      feedback.classList.toggle('is-error', !saved);
      if (saved) form.reset();
    });
  }

  connectForm(
    'buyer-enquiry-form',
    STORAGE_KEYS.buyers,
    'buyer-form-feedback',
    'Thank you. Your private property brief has been recorded in the prototype.'
  );
  connectForm(
    'seller-enquiry-form',
    STORAGE_KEYS.sellers,
    'seller-form-feedback',
    'Thank you. Your property details have been recorded in the prototype.'
  );

  const propertySearchForm = document.getElementById('property-search-form');
  const buyerForm = document.getElementById('buyer-enquiry-form');
  if (propertySearchForm && buyerForm) {
    propertySearchForm.addEventListener('submit', event => {
      event.preventDefault();
      const selected = new FormData(propertySearchForm);
      ['location', 'propertyType', 'budget'].forEach(key => {
        const value = selected.get(key);
        if (value && buyerForm.elements[key]) buyerForm.elements[key].value = value;
      });
      document.getElementById('private-enquiry')?.scrollIntoView({ behavior: 'smooth' });
      const nameField = buyerForm.elements.name;
      if (nameField) nameField.focus({ preventScroll: true });
    });
  }
})();
