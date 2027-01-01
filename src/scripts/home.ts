const menu = document.querySelector<HTMLButtonElement>("#menu")!;
const nav = document.querySelector("nav")!;
const anchors = Array.from(nav.querySelectorAll("a"));
const mobile = matchMedia("(max-width: 930px)");
function toggle(open: boolean) {
  nav.classList.toggle("open", open);
  menu.setAttribute("aria-expanded", String(open));
  if (open) anchors[0].focus({ preventScroll: true });
}
menu.onclick = () => toggle(!nav.classList.contains("open"));
mobile.addEventListener("change", () => toggle(false));
document.addEventListener("click", (e) => {
  if (!menu.contains(e.target as Node)) toggle(false);
});
document.addEventListener("focusin", (e) => {
  if (!nav.contains(e.target as Node) && !menu.contains(e.target as Node))
    toggle(false);
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && nav.classList.contains("open")) {
    toggle(false);
    menu.focus();
  }
});
const targets = anchors.map((link) => document.querySelector(link.hash)!);
function highlight() {
  const bottom =
    innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
  const atEnd =
    location.hash === "#blog" &&
    document.querySelector("#blog")!.getBoundingClientRect().top >= 0;
  const index = bottom
    ? anchors.length - (atEnd ? 2 : 1)
    : targets.filter((section) => section.getBoundingClientRect().top <= 104)
        .length - 1;
  anchors.forEach((a, i) =>
    i === index
      ? a.setAttribute("aria-current", "location")
      : a.removeAttribute("aria-current"),
  );
}
window.addEventListener("scroll", highlight, { passive: true });
window.addEventListener("resize", highlight);
window.addEventListener("pageshow", highlight);
window.addEventListener("hashchange", highlight);
highlight();

const filters = document.querySelector<HTMLElement>(".filters")!;
const grid = document.querySelector<HTMLElement>(".project-grid")!;
const selectedCount = Number(grid.dataset.featured);
const buttons = filters.querySelectorAll<HTMLButtonElement>("button");
function select(all: boolean, announce = false) {
  grid.classList.toggle("expanded", all);
  [...grid.children].forEach((card, i) =>
    card.toggleAttribute("hidden", !all && i >= selectedCount),
  );
  buttons.forEach((b) =>
    b.setAttribute("aria-pressed", String(all === (b.dataset.view === "all"))),
  );
  if (announce)
    document.querySelector("#project-count")!.textContent = all
      ? `Showing all ${grid.childElementCount} projects`
      : `Showing ${selectedCount} featured projects`;
  highlight();
}
buttons.forEach(
  (button) =>
    (button.onclick = () => {
      const all = button.dataset.view === "all";
      select(all, true);
      const url = new URL(location.href);
      if (all) url.searchParams.set("view", "all");
      else url.searchParams.delete("view");
      history.replaceState(history.state, "", url);
    }),
);
filters.hidden = false;
select(new URL(location.href).searchParams.get("view") === "all");
const copy = document.querySelector<HTMLButtonElement>("#copy")!;
const feedback = document.querySelector("#copy-status")!;
let timer: number;
if (navigator.clipboard?.writeText) {
  copy.hidden = false;
  copy.onclick = async () => {
    clearTimeout(timer);
    const email = document.querySelector<HTMLAnchorElement>(".email a")!;
    try {
      await navigator.clipboard.writeText(email.href.slice("mailto:".length));
      feedback.textContent = "Email address copied.";
    } catch {
      const range = document.createRange();
      range.selectNodeContents(email);
      const selection = getSelection();
      selection?.removeAllRanges();
      selection?.addRange(range);
      feedback.textContent = "Copy the selected email address manually.";
    }
    timer = window.setTimeout(() => (feedback.textContent = ""), 4000);
  };
}
