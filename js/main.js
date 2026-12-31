const slides = [...document.querySelectorAll(".hero-slide")];
const dots = [...document.querySelectorAll(".hero-dots button")];
let slideIndex = 0;
let slideTimer;

function showSlide(next) {
  if (!slides.length) return;
  slideIndex = (next + slides.length) % slides.length;
  slides.forEach((slide, i) => slide.classList.toggle("is-active", i === slideIndex));
  dots.forEach((dot, i) => dot.classList.toggle("is-active", i === slideIndex));
}

function startSlider() {
  if (slides.length < 2) return;
  clearInterval(slideTimer);
  slideTimer = setInterval(() => showSlide(slideIndex + 1), 5000);
}

dots.forEach((dot, i) => {
  dot.addEventListener("click", () => {
    showSlide(i);
    startSlider();
  });
});
startSlider();

const toggle = document.querySelector(".nav-toggle");
const links = document.querySelector(".nav-links");

if (toggle && links) {
  toggle.addEventListener("click", () => {
    const open = links.classList.toggle("open");
    toggle.setAttribute("aria-expanded", String(open));
  });
}

const form = document.querySelector("#quote-form");
const success = document.querySelector("#form-success");
const formError = document.querySelector("#form-error");
const serviceSelect = document.querySelector("#service-needed");
const submitBtn = form && form.querySelector('button[type="submit"]');
const submitLabel = submitBtn ? submitBtn.textContent : "Send request";
let sending = false;

function phoneOk(phone) {
  const digits = phone.replace(/\D/g, "");
  return digits.length >= 8 && digits.length <= 15;
}

if (serviceSelect) {
  const requested = new URLSearchParams(location.search).get("service");
  if (requested) {
    const match = [...serviceSelect.options].find((option) => option.value === requested || option.text === requested);
    if (match) serviceSelect.value = match.value || match.text;
  }
}

function setFieldError(name, show) {
  const error = document.querySelector(`[data-error-for="${name}"]`);
  if (error) error.classList.toggle("show", show);
}

if (form && success && formError) {
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (sending) return;
    success.classList.remove("show");
    formError.classList.remove("show");

    const name = form.elements.name.value.trim();
    const phone = form.elements.phone.value.trim();
    const email = form.elements.email.value.trim();
    const need = form.elements.need.value;
    const privacy = form.elements.privacy && form.elements.privacy.checked;
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    const validPhone = phoneOk(phone);
    const turnstile = form.querySelector('[name="cf-turnstile-response"]');
    const turnstileToken = turnstile && turnstile.value;

    setFieldError("name", !name);
    setFieldError("phone", !validPhone);
    setFieldError("email", !emailOk);
    setFieldError("need", !need);
    setFieldError("privacy", !privacy);

    if (!name || !validPhone || !emailOk || !need || !privacy) {
      formError.textContent = "Please complete the required fields before sending.";
      formError.classList.add("show");
      formError.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    if (!turnstileToken && !(form.elements.company_website && form.elements.company_website.value.trim())) {
      formError.textContent = "Please complete the spam check before sending.";
      formError.classList.add("show");
      formError.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    const payload = new FormData(form);

    sending = true;
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = "Sending...";
    }

    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 25000);
      const response = await fetch("/api/enquiry", {
        method: "POST",
        headers: { Accept: "application/json" },
        body: payload,
        signal: controller.signal,
      });
      clearTimeout(timer);
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.success) {
        throw new Error(result.message || "The enquiry could not be sent.");
      }
      success.textContent = result.confirmation
        ? "Thanks. Your quote request has been sent to Genrex, and a confirmation has been sent to your email."
        : "Thanks. Your quote request has been sent to Genrex. We will reply using the details you provided.";
      success.classList.add("show");
      form.reset();
      if (window.turnstile) window.turnstile.reset();
      success.scrollIntoView({ behavior: "smooth", block: "center" });
    } catch (error) {
      formError.textContent = "The form could not send just now. Please call 0413 147 647, WhatsApp the same number, or email inquiry@genrexglobal.com.";
      formError.classList.add("show");
      formError.scrollIntoView({ behavior: "smooth", block: "center" });
    } finally {
      sending = false;
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = submitLabel;
      }
    }
  });
}
