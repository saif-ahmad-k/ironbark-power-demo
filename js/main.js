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
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    success.classList.remove("show");
    formError.classList.remove("show");

    const name = form.elements.name.value.trim();
    const phone = form.elements.phone.value.trim();
    const email = form.elements.email.value.trim();
    const need = form.elements.need.value;
    const privacy = form.elements.privacy && form.elements.privacy.checked;
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    const mailbox = (form.dataset.mailbox || "").trim();

    setFieldError("name", !name);
    setFieldError("phone", !phone);
    setFieldError("email", !emailOk);
    setFieldError("need", !need);
    setFieldError("privacy", !privacy);

    if (!name || !phone || !emailOk || !need || !privacy) {
      formError.classList.add("show");
      formError.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    if (mailbox) {
      const subject = encodeURIComponent("Quote request: " + need);
      const body = encodeURIComponent(
        [
          "Name: " + name,
          "Business: " + form.elements.business.value.trim(),
          "Phone: " + phone,
          "Email: " + email,
          "Service: " + need,
          "Location: " + form.elements.location.value.trim(),
          "Timing: " + form.elements.timing.value,
          "Details: " + form.elements.details.value.trim(),
        ].join("\n")
      );
      window.location.href = "mailto:" + mailbox + "?subject=" + subject + "&body=" + body;
    }

    success.classList.add("show");
    form.reset();
    success.scrollIntoView({ behavior: "smooth", block: "center" });
  });
}
