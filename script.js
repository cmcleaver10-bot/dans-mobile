/**
 * Mobile Mechanic Dan — Quote Form & Page Interactions
 *
 * EMAIL DELIVERY SETUP (no backend required):
 * 1. Set `danEmail` below to Dan's real email address (for example: "dan@example.com").
 * 2. When deployed to any static host (Netlify, GitHub Pages, Cloudflare Pages, etc.),
 *    FormSubmit.co will email every quote request directly to `danEmail`.
 *    (FormSubmit sends a one-time activation email on the very first submission.)
 *
 * Alternative: If you prefer Formspree, set `formspreeEndpoint` to your Formspree URL.
 */
const QUOTE_EMAIL_CONFIG = {
  danEmail: '', // <-- Put Dan's email address here to receive form submissions
  formspreeEndpoint: '' // <-- Optional: e.g. 'https://formspree.io/f/xxxxxxxx'
};

document.addEventListener('DOMContentLoaded', () => {
  const quoteForm = document.getElementById('quote-form');
  const quoteSuccess = document.getElementById('quote-success');
  const servicesError = document.getElementById('services-error');
  const formErrorBanner = document.getElementById('form-error-banner');
  const submitBtn = document.getElementById('submit-quote-btn');
  const submitBtnLabel = submitBtn.querySelector('.btn-label');

  const successTitle = document.getElementById('success-title');
  const successMessage = document.getElementById('success-message');
  const quoteSummaryText = document.getElementById('quote-summary-text');
  const copySummaryBtn = document.getElementById('copy-summary-btn');
  const mailtoFallbackBtn = document.getElementById('mailto-fallback-btn');
  const newQuoteBtn = document.getElementById('new-quote-btn');

  // Pre-select a service from the Services section cards
  document.querySelectorAll('.service-select-link').forEach((button) => {
    button.addEventListener('click', () => {
      const targetService = button.dataset.service;
      if (quoteSuccess && !quoteSuccess.hidden) {
        resetToForm();
      }

      const checkbox = quoteForm.querySelector(
        `input[name="services"][value="${CSS.escape(targetService)}"]`
      );
      if (checkbox) {
        checkbox.checked = true;
        servicesError.textContent = '';
      }

      document.getElementById('quote-card').scrollIntoView({
        behavior: 'smooth',
        block: 'start'
      });

      setTimeout(() => {
        document.getElementById('customer-name').focus({ preventScroll: true });
      }, 350);
    });
  });

  // Clear service validation error on change
  quoteForm.querySelectorAll('input[name="services"]').forEach((checkbox) => {
    checkbox.addEventListener('change', () => {
      if (getSelectedServices().length > 0) {
        servicesError.textContent = '';
      }
    });
  });

  // Clear field invalid styling on input
  quoteForm.querySelectorAll('input, select').forEach((field) => {
    field.addEventListener('input', () => field.classList.remove('is-invalid'));
    field.addEventListener('change', () => field.classList.remove('is-invalid'));
  });

  quoteForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    formErrorBanner.hidden = true;
    formErrorBanner.textContent = '';

    const selectedServices = getSelectedServices();
    const requiredFields = [
      document.getElementById('customer-name'),
      document.getElementById('customer-phone'),
      document.getElementById('customer-email'),
      document.getElementById('service-county'),
      document.getElementById('vehicle-info')
    ];

    let hasError = false;

    if (selectedServices.length === 0) {
      servicesError.textContent = 'Please select at least one service needed.';
      hasError = true;
    } else {
      servicesError.textContent = '';
    }

    requiredFields.forEach((field) => {
      const value = field.value.trim();
      const isEmailInvalid =
        field.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

      if (!value || isEmailInvalid) {
        field.classList.add('is-invalid');
        hasError = true;
      } else {
        field.classList.remove('is-invalid');
      }
    });

    if (hasError) {
      formErrorBanner.textContent =
        'Please complete all required fields and select at least one service.';
      formErrorBanner.hidden = false;
      return;
    }

    const payload = buildPayload(selectedServices);
    const formattedSummary = formatSummaryText(payload);

    setSubmitting(true);

    try {
      const result = await sendQuoteEmail(payload, formattedSummary);
      showSuccessState(result.sentDirectly, payload, formattedSummary);
    } catch (error) {
      console.error('Quote submission failed:', error);
      showSuccessState(false, payload, formattedSummary);
    } finally {
      setSubmitting(false);
    }
  });

  copySummaryBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(quoteSummaryText.textContent);
      copySummaryBtn.textContent = 'Copied!';
      setTimeout(() => {
        copySummaryBtn.textContent = 'Copy Details';
      }, 2000);
    } catch {
      copySummaryBtn.textContent = 'Copy failed';
    }
  });

  newQuoteBtn.addEventListener('click', () => {
    quoteForm.reset();
    resetToForm();
  });

  function getSelectedServices() {
    return Array.from(
      quoteForm.querySelectorAll('input[name="services"]:checked')
    ).map((el) => el.value);
  }

  function buildPayload(selectedServices) {
    return {
      services: selectedServices.join(', '),
      name: document.getElementById('customer-name').value.trim(),
      phone: document.getElementById('customer-phone').value.trim(),
      email: document.getElementById('customer-email').value.trim(),
      county: document.getElementById('service-county').value.trim(),
      locationDetail: document.getElementById('town-address').value.trim(),
      vehicle: document.getElementById('vehicle-info').value.trim(),
      details: document.getElementById('issue-details').value.trim()
    };
  }

  function formatSummaryText(data) {
    const lines = [
      `Services Needed: ${data.services}`,
      `Vehicle: ${data.vehicle}`,
      `Name: ${data.name}`,
      `Phone: ${data.phone}`,
      `Email: ${data.email}`,
      `County: ${data.county}`
    ];

    if (data.locationDetail) {
      lines.push(`Town / Zip: ${data.locationDetail}`);
    }
    if (data.details) {
      lines.push(`Issue Details: ${data.details}`);
    }

    return lines.join('\n');
  }

  async function sendQuoteEmail(payload) {
    const danEmail = QUOTE_EMAIL_CONFIG.danEmail.trim();
    const formspreeEndpoint = QUOTE_EMAIL_CONFIG.formspreeEndpoint.trim();

    if (formspreeEndpoint) {
      const response = await fetch(formspreeEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json'
        },
        body: JSON.stringify({
          _subject: `Mobile Repair Quote Request - ${payload.vehicle}`,
          ...payload
        })
      });

      if (!response.ok) {
        throw new Error(`Formspree error: ${response.status}`);
      }
      return { sentDirectly: true };
    }

    if (danEmail) {
      const endpoint = `https://formsubmit.co/ajax/${encodeURIComponent(danEmail)}`;
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json'
        },
        body: JSON.stringify({
          _subject: `Mobile Repair Quote Request (${payload.county}) - ${payload.vehicle}`,
          _replyto: payload.email,
          _template: 'table',
          'Services Needed': payload.services,
          Vehicle: payload.vehicle,
          Name: payload.name,
          Phone: payload.phone,
          Email: payload.email,
          County: payload.county,
          'Town / Zip': payload.locationDetail || 'Not provided',
          'Issue Description': payload.details || 'Not provided'
        })
      });

      if (!response.ok) {
        throw new Error(`FormSubmit error: ${response.status}`);
      }
      return { sentDirectly: true };
    }

    return { sentDirectly: false };
  }

  function showSuccessState(sentDirectly, payload, summaryText) {
    quoteForm.hidden = true;
    quoteSuccess.hidden = false;
    quoteSummaryText.textContent = summaryText;

    const danEmail = QUOTE_EMAIL_CONFIG.danEmail.trim();
    const subject = encodeURIComponent(
      `Mobile Repair Quote Request - ${payload.vehicle} (${payload.county})`
    );
    const body = encodeURIComponent(summaryText);
    mailtoFallbackBtn.href = `mailto:${danEmail}?subject=${subject}&body=${body}`;

    if (sentDirectly) {
      successTitle.textContent = 'Quote Request Sent to Dan!';
      successMessage.textContent =
        'Thanks! Your service request has been emailed to Mobile Mechanic Dan. If it is urgent, call (484) 275-5449.';
      mailtoFallbackBtn.hidden = true;
    } else {
      successTitle.textContent = 'Quote Details Ready to Email';
      successMessage.textContent = danEmail
        ? 'Could not reach the automatic email relay from this browser session. Click below to send via your email app or call (484) 275-5449.'
        : 'Click below to send this formatted quote in your email app, or call Dan directly at (484) 275-5449.';
      mailtoFallbackBtn.hidden = false;
    }
  }

  function resetToForm() {
    quoteSuccess.hidden = true;
    quoteForm.hidden = false;
    formErrorBanner.hidden = true;
    servicesError.textContent = '';
  }

  function setSubmitting(isSubmitting) {
    submitBtn.disabled = isSubmitting;
    submitBtnLabel.textContent = isSubmitting
      ? 'Sending Quote Request...'
      : 'Send Quote Request to Dan';
  }
});
