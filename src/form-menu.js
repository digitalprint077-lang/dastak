const CHEVRON = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>`;

let openMenu = null;
let documentBound = false;

function bindDocumentOnce() {
  if (documentBound) return;
  documentBound = true;
  document.addEventListener("mousedown", (event) => {
    if (!openMenu) return;
    const target = event.target;
    if (openMenu.trigger.contains(target) || openMenu.panel.contains(target)) return;
    closeMenu(openMenu);
  });
  document.addEventListener("keydown", (event) => {
    if (!openMenu || event.key !== "Escape") return;
    event.preventDefault();
    const menu = openMenu;
    closeMenu(menu);
    menu.trigger.focus();
  });
  window.addEventListener("resize", () => {
    if (openMenu) placeMenu(openMenu);
  });
  document.addEventListener(
    "scroll",
    () => {
      if (openMenu) placeMenu(openMenu);
    },
    true
  );
}

function selectedOption(select) {
  return select.selectedOptions?.[0] || select.options[select.selectedIndex] || null;
}

function placeMenu(menu) {
  const rect = menu.trigger.getBoundingClientRect();
  const width = Math.max(rect.width, 180);
  const left = Math.min(Math.max(8, rect.left), window.innerWidth - width - 8);
  menu.panel.style.left = `${left}px`;
  menu.panel.style.width = `${width}px`;
  const spaceBelow = window.innerHeight - rect.bottom;
  const spaceAbove = rect.top;
  const openUp = spaceBelow < 260 && spaceAbove > spaceBelow;
  if (openUp) {
    menu.panel.style.top = "auto";
    menu.panel.style.bottom = `${window.innerHeight - rect.top + 6}px`;
  } else {
    menu.panel.style.bottom = "auto";
    menu.panel.style.top = `${rect.bottom + 6}px`;
  }
}

function closeMenu(menu) {
  menu.panel.hidden = true;
  menu.trigger.setAttribute("aria-expanded", "false");
  menu.trigger.classList.remove("is-open");
  if (openMenu === menu) openMenu = null;
}

function openMenuPanel(menu) {
  if (menu.select.disabled) return;
  if (openMenu && openMenu !== menu) closeMenu(openMenu);
  openMenu = menu;
  menu.search.value = "";
  menu.renderList("");
  menu.panel.hidden = false;
  document.body.appendChild(menu.panel);
  menu.trigger.setAttribute("aria-expanded", "true");
  menu.trigger.classList.add("is-open");
  placeMenu(menu);
  const selected = menu.list.querySelector(".is-selected");
  if (menu.searchable) menu.search.focus();
  else (selected || menu.list.querySelector(".form-menu-option:not(:disabled)"))?.focus();
  selected?.scrollIntoView({ block: "nearest" });
}

function moveOption(menu, direction) {
  const options = [...menu.list.querySelectorAll(".form-menu-option:not(:disabled)")];
  if (!options.length) return;
  const index = options.indexOf(document.activeElement);
  const next = options[index + direction] || (direction > 0 ? options[0] : options[options.length - 1]);
  next.focus();
}

function enhanceSelect(select) {
  if (select.dataset.formMenu === "1") return;
  select.dataset.formMenu = "1";
  select.classList.add("form-menu-native");
  select.tabIndex = -1;

  const menuEl = document.createElement("div");
  menuEl.className = "form-menu";

  const trigger = document.createElement("button");
  trigger.type = "button";
  trigger.className = "form-menu-trigger";
  trigger.setAttribute("aria-haspopup", "listbox");
  trigger.setAttribute("aria-expanded", "false");
  const label = select.id ? document.querySelector(`label[for="${CSS.escape(select.id)}"]`) : select.closest("label");
  const labelText = label?.querySelector(".form-label")?.textContent?.trim() || select.getAttribute("aria-label") || "Options";
  trigger.setAttribute("aria-label", labelText);

  const valueEl = document.createElement("span");
  valueEl.className = "form-menu-value";
  const chevron = document.createElement("span");
  chevron.className = "form-menu-chevron";
  chevron.innerHTML = CHEVRON;
  trigger.append(valueEl, chevron);

  const panel = document.createElement("div");
  panel.className = "form-menu-panel";
  panel.hidden = true;
  panel.setAttribute("role", "listbox");
  panel.setAttribute("aria-label", labelText);

  const search = document.createElement("input");
  search.type = "search";
  search.className = "form-menu-search";
  search.placeholder = "Search";
  search.setAttribute("aria-label", `Search ${labelText}`);
  search.autocomplete = "off";

  const list = document.createElement("div");
  list.className = "form-menu-list";

  const choices = [...select.options].filter((opt) => !opt.hidden);
  const searchable = choices.length > 8;
  if (searchable) panel.append(search);
  panel.append(list);

  const menu = { select, trigger, panel, list, search, searchable, valueEl, renderList: () => {} };

  function paintTrigger() {
    const opt = selectedOption(select);
    const empty = !opt || !select.value || opt.disabled;
    valueEl.textContent = opt?.textContent?.trim() || "Select";
    trigger.classList.toggle("is-placeholder", empty);
    trigger.disabled = select.disabled;
  }

  function renderList(query = "") {
    const needle = query.trim().toLowerCase();
    list.replaceChildren();
    let shown = 0;
    [...select.options].forEach((opt) => {
      if (opt.hidden) return;
      const text = opt.textContent?.trim() || opt.value || "—";
      if (needle && !text.toLowerCase().includes(needle)) return;
      shown += 1;
      const option = document.createElement("button");
      option.type = "button";
      option.className = "form-menu-option";
      option.setAttribute("role", "option");
      option.textContent = text;
      if (opt.disabled) option.disabled = true;
      const current = selectedOption(select);
      if (current === opt) {
        option.classList.add("is-selected");
        option.setAttribute("aria-selected", "true");
      }
      option.addEventListener("click", () => {
        if (opt.disabled) return;
        select.value = opt.value;
        select.dispatchEvent(new Event("input", { bubbles: true }));
        select.dispatchEvent(new Event("change", { bubbles: true }));
        paintTrigger();
        closeMenu(menu);
        trigger.focus();
      });
      list.append(option);
    });
    if (!shown) {
      const empty = document.createElement("p");
      empty.className = "form-menu-empty";
      empty.textContent = "No matches";
      list.append(empty);
    }
  }

  menu.renderList = renderList;

  const valueDesc = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value");
  if (valueDesc?.get && valueDesc?.set) {
    Object.defineProperty(select, "value", {
      configurable: true,
      get() {
        return valueDesc.get.call(this);
      },
      set(next) {
        valueDesc.set.call(this, next);
        paintTrigger();
      },
    });
  }

  select.addEventListener("change", paintTrigger);
  select.addEventListener("mousedown", (event) => event.preventDefault());
  select.addEventListener("focus", () => {
    if (!select.disabled) trigger.focus();
  });

  trigger.addEventListener("mousedown", (event) => event.preventDefault());
  trigger.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (select.disabled) return;
    if (openMenu === menu) closeMenu(menu);
    else openMenuPanel(menu);
  });
  trigger.addEventListener("keydown", (event) => {
    if (event.key === "ArrowDown" || event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      openMenuPanel(menu);
    }
  });

  search.addEventListener("input", () => renderList(search.value));
  search.addEventListener("keydown", (event) => {
    if (event.key === "Enter") event.preventDefault();
    if (event.key === "ArrowDown") {
      event.preventDefault();
      moveOption(menu, 1);
    }
  });
  panel.addEventListener("keydown", (event) => {
    if (event.target === search && event.key !== "ArrowUp") return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      moveOption(menu, 1);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      const options = [...list.querySelectorAll(".form-menu-option:not(:disabled)")];
      if (document.activeElement === options[0] && searchable) search.focus();
      else moveOption(menu, -1);
    }
  });

  menuEl.append(trigger);
  select.insertAdjacentElement("afterend", menuEl);
  paintTrigger();
}

/** Turn native selects in an admin editor into the custom menu. Preview pages are not included. */
export function bindFormMenus(root) {
  if (!root) return;
  if (openMenu) closeMenu(openMenu);
  document.querySelectorAll("body > .form-menu-panel").forEach((node) => node.remove());
  bindDocumentOnce();
  root.querySelectorAll("select.form-control").forEach(enhanceSelect);
}
