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
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

    setFieldError("name", !name);
    setFieldError("phone", !phone);
    setFieldError("email", !emailOk);
    setFieldError("need", !need);

    if (!name || !phone || !emailOk || !need) {
      formError.classList.add("show");
      formError.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    success.classList.add("show");
    form.reset();
    success.scrollIntoView({ behavior: "smooth", block: "center" });
  });
}
