const toggle = document.querySelector(".nav-toggle");
const links = document.querySelector(".nav-links");

if (toggle && links) {
  toggle.addEventListener("click", () => {
    const open = links.classList.toggle("open");
    toggle.setAttribute("aria-expanded", String(open));
  });
}

const tabs = document.querySelectorAll("[data-service]");
const panels = document.querySelectorAll("[data-panel]");

function showService(id) {
  tabs.forEach((tab) => tab.classList.toggle("active", tab.dataset.service === id));
  panels.forEach((panel) => panel.classList.toggle("active", panel.dataset.panel === id));
}

if (tabs.length && panels.length) {
  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      showService(tab.dataset.service);
      history.replaceState(null, "", "#" + tab.dataset.service);
    });
  });
  const hash = location.hash.replace("#", "");
  const start = [...tabs].some((tab) => tab.dataset.service === hash) ? hash : tabs[0].dataset.service;
  showService(start);
}

const form = document.querySelector("#quote-form");
const success = document.querySelector("#form-success");

if (form && success) {
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    success.classList.add("show");
    form.reset();
    success.scrollIntoView({ behavior: "smooth", block: "center" });
  });
}
