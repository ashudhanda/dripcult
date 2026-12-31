// ============================================
// DRIPCULT — main.js
// Theme toggle + Cart + Rendering + Animations
// ============================================

// ⚠️ APNA WHATSAPP NUMBER YAHA DAALO (country code ke saath, bina + ke)
const WHATSAPP_NUMBER = "919999999999";

// localStorage can throw (private mode, disabled cookies, full quota).
// A throw used to kill the theme toggle and cart saves outright, so all
// storage access goes through these guards and degrades to in-memory state.
function storageGet(key) {
  try { return localStorage.getItem(key); } catch (e) { return null; }
}
function storageSet(key, value) {
  try { localStorage.setItem(key, value); } catch (e) { /* storage unavailable — keep in-memory state */ }
}

// Whether the visitor asked for reduced motion — kept as the live
// MediaQueryList (the gallery zoom in setMain needs it long before the
// hero-animation block at the bottom runs). Reading .matches at each
// use means switching the OS setting mid-visit is honoured too, instead
// of whatever it was when the page loaded.
const reduceMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
const reduceMotion = () => reduceMotionQuery.matches;

// A missing or non-numeric price in products.js used to render "₹NaN"
// on the card, product page and cart total; fall back to ₹0 instead.
// A negative price (hand-edit typo) rendered "₹-500" and subtracted
// from the cart total, so clamp at 0 too.
// Prices are whole rupees: a decimal price (799.50) used to display as
// "₹799.5" and float addition leaked paise artifacts into cart totals
// and the WhatsApp order. Round once, in both display and arithmetic,
// so the card, the drawer and the order message always agree.
const fmt = (n) => "₹" + (Number.isFinite(Number(n)) ? Math.max(0, Math.round(Number(n))) : 0).toLocaleString("en-IN");
// Sanitised price/MRP for arithmetic: fmt() only fixes the display, so
// totals and discount math need the same treatment or a negative or
// non-numeric catalogue value still leaks into the sums.
const priceOf = (p) => {
  const n = Number(p && p.price);
  return Number.isFinite(n) && n > 0 ? Math.round(n) : 0;
};
const mrpOf = (p) => {
  const n = Number(p && p.mrp);
  return Number.isFinite(n) && n > 0 ? Math.round(n) : 0;
};
// Ids are hand-typed in products.js, so one can land as a string ("9").
// Every lookup compared with === against a number (the ?id= param, the
// stored cart), so that product's page said "not found" and Add to Cart
// silently did nothing. Compare ids numerically everywhere.
const idOf = (p) => Number(p && p.id);
const findProduct = (id) => PRODUCTS.find((x) => idOf(x) === Number(id));
// Product names/tags come from products.js, which the shop owner edits by
// hand — a stray <, & or " in a name used to break the markup (or an
// attribute) wherever it was interpolated into innerHTML. Escape for both
// text and attribute contexts before interpolating.
// A product added without a name/desc (half-finished catalogue entry)
// rendered a literal "undefined" on the card, product page, cart and
// WhatsApp order. Fall back to a plain placeholder instead.
// Return the trimmed name too: "  Tee  " (stray spaces from hand-editing)
// used to show padded on the card and in the WhatsApp order.
const nameOf = (p) => (p && typeof p.name === "string" && p.name.trim() ? p.name.trim() : "Unnamed product");
const esc = (v) =>
  String(v)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
// Image names are hand-edited in products.js; a name with a space, # or ?
// used to produce a broken URL (the # turned the rest into a fragment).
// Encode each path segment so such names still load.
const imgSrc = (name) =>
  "images/products/" + String(name).split("/").map(encodeURIComponent).join("/") + ".jpg";
// A blank or non-string entry in a product's images list (trailing comma
// habits, a stray null) used to render a broken ".jpg"/"null.jpg" image
// instead of the placeholder. Keep only real names, trimmed.
const cleanImages = (p) => [
  // Dedupe too: a repeated name (copy-paste while adding a product)
  // rendered the same thumbnail twice and made the hover cycler sit
  // on one image for two seconds.
  ...new Set(
    (Array.isArray(p && p.images) ? p.images : [])
      .filter((n) => typeof n === "string" && n.trim())
      .map((n) => n.trim())
  ),
];
// A missing or zero MRP used to produce NaN/Infinity in the "% off" badge,
// and a price above MRP produced a negative discount. Clamp to a sane 0-100.
// A non-numeric MRP ("abc") slipped past the old `p.mrp <= 0` check (NaN
// comparisons are false) and rendered "NaN% off"; a negative price pushed
// the badge past 100%. Both go through the sanitisers now.
const offPct = (p) => {
  const mrp = mrpOf(p);
  if (!mrp) return 0;
  return Math.min(100, Math.max(0, Math.round((1 - priceOf(p) / mrp) * 100)));
};

/* ==================== THEME TOGGLE ==================== */
const rootEl = document.documentElement;

function updateThemeIcons() {
  const dark = rootEl.getAttribute("data-theme") === "dark";
  document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
    const icon = btn.querySelector(".t-icon");
    if (icon) icon.textContent = dark ? "\u2600\ufe0f" : "\ud83c\udf19";
    // The label used to stay "Toggle light/dark theme" in both states, so
    // a screen reader never said which way the switch goes. Name the
    // action: in dark mode the button switches to light, and vice versa.
    btn.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
  });
  // The browser chrome colour stayed dark even in light mode; keep the
  // theme-color meta in sync so the address bar matches the theme.
  // (Pages without the meta tag simply skip this.)
  const themeMeta = document.querySelector("meta[name='theme-color']");
  if (themeMeta) themeMeta.setAttribute("content", dark ? "#0a0a0a" : "#f6f6f4");
}

document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const next = rootEl.getAttribute("data-theme") === "dark" ? "light" : "dark";
    rootEl.setAttribute("data-theme", next);
    storageSet("theme", next);
    updateThemeIcons();
  });
});
updateThemeIcons();

/* ==================== MOBILE MENU ==================== */
const burger = document.getElementById("burger");
const mobileMenu = document.getElementById("mobileMenu");
// Single close path shared by the menu links and the Escape key, so the
// expanded state, label and body scroll lock can never drift apart.
function closeMobileMenu() {
  if (!burger || !mobileMenu) return;
  mobileMenu.classList.remove("open");
  burger.classList.remove("open");
  burger.setAttribute("aria-expanded", "false");
  burger.setAttribute("aria-label", "Open menu");
  syncBodyScroll();
}
if (burger && mobileMenu) {
  // The button had no expanded state, so assistive tech could not tell
  // whether the menu was open. Set it here (no HTML change needed) and
  // keep it in sync on every open/close path.
  burger.setAttribute("aria-controls", "mobileMenu");
  burger.setAttribute("aria-expanded", "false");
  burger.addEventListener("click", () => {
    const open = mobileMenu.classList.toggle("open");
    burger.classList.toggle("open", open);
    burger.setAttribute("aria-expanded", String(open));
    // The label used to stay "Open menu" while the menu was open.
    burger.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    syncBodyScroll();
  });
  mobileMenu.querySelectorAll("a").forEach((a) =>
    a.addEventListener("click", closeMobileMenu)
  );
}
// The menu hides itself via CSS past the mobile breakpoint, but the body
// scroll lock set on open stays until closeMobileMenu() runs — and on
// desktop the burger is gone, so the page would stay unscrollable.
// Close it properly when the viewport grows past the breakpoint.
const menuMedia = window.matchMedia("(min-width: 961px)");
const closeMenuOnDesktop = (e) => { if (e.matches) closeMobileMenu(); };
if (menuMedia.addEventListener) menuMedia.addEventListener("change", closeMenuOnDesktop);
else menuMedia.addListener(closeMenuOnDesktop);

/* ==================== CART DRAWER (injected) ==================== */
document.body.insertAdjacentHTML(
  "beforeend",
  `
  <div class="cart-overlay" id="cartOverlay"></div>
  <aside class="cart-drawer" id="cartDrawer" role="dialog" aria-modal="true" aria-label="Shopping cart">
    <div class="cart-head">
      <h3>Your Cart</h3>
      <button class="icon-btn" id="cartClose" aria-label="Close cart">✕</button>
    </div>
    <div class="cart-items" id="cartItems"></div>
    <div class="cart-foot">
      <div class="cart-total"><span>Total</span><span id="cartTotal">\u20b90</span></div>
      <button class="btn btn-wa" id="checkoutBtn">Checkout on WhatsApp</button>
    </div>
  </aside>
  <a class="wa-float" id="waFloat" href="#" target="_blank" rel="noopener" aria-label="Chat on WhatsApp">💬</a>
  `
);

document.getElementById("waFloat").href =
  `https://wa.me/${WHATSAPP_NUMBER}?text=` + encodeURIComponent("Hi DRIPCULT! I have a question 👋");

const cartDrawer = document.getElementById("cartDrawer");
const cartOverlay = document.getElementById("cartOverlay");
// Both the cart drawer and the mobile menu lock body scroll while open,
// and either one closing used to clear the lock for both — so closing the
// menu while the cart was open left the page scrollable behind the drawer
// (and vice versa). Derive the lock from the two open states instead, so
// one layer closing never unlocks the other.
function syncBodyScroll() {
  const locked =
    (cartDrawer && cartDrawer.classList.contains("open")) ||
    (mobileMenu && mobileMenu.classList.contains("open"));
  document.body.style.overflow = locked ? "hidden" : "";
}
// The drawer starts closed but off-screen, so keep it out of the tab order
// until it is opened — otherwise keyboard users tab through hidden controls.
cartDrawer.inert = true;

function openCart(open) {
  cartDrawer.classList.toggle("open", open);
  cartOverlay.classList.toggle("open", open);
  cartDrawer.inert = !open;
  syncBodyScroll();
  // Move focus into the drawer when it opens and back to the cart button
  // when it closes, so keyboard users are never stranded behind it.
  // (inert is cleared first, otherwise the focus call is a no-op.)
  if (open) document.getElementById("cartClose").focus();
  else document.getElementById("cartBtn")?.focus();
}
document.getElementById("cartBtn")?.addEventListener("click", () => openCart(true));
document.getElementById("cartClose").addEventListener("click", () => openCart(false));
cartOverlay.addEventListener("click", () => openCart(false));
// Keyboard users had no way to dismiss the drawer except the close button.
document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  // The cart sits above the menu, so one Escape used to dismiss both
  // layers at once. Close only the topmost open layer per press.
  if (cartDrawer.classList.contains("open")) { openCart(false); return; }
  // Keyboard users previously had no way to dismiss the mobile menu.
  if (mobileMenu && mobileMenu.classList.contains("open")) closeMobileMenu();
});
// The drawer is a modal (aria-modal="true") but Tab could still leave it
// and wander the page behind it — focus moved in on open, but nothing kept
// it there. Trap Tab inside the drawer while it is open. The listener
// lives on the document, not the drawer: clicking a non-focusable part of
// the drawer drops focus to <body>, and a drawer-level listener never
// sees that Tab — the next press walked the page behind the modal. When
// focus is outside the drawer, pull it back to the first (or, with
// Shift, the last) control instead of letting it escape.
document.addEventListener("keydown", (e) => {
  if (e.key !== "Tab" || !cartDrawer.classList.contains("open")) return;
  const focusables = [...cartDrawer.querySelectorAll(
    "button, a[href], input, [tabindex]:not([tabindex='-1'])"
  )].filter((el) => !el.disabled);
  if (!focusables.length) return;
  const first = focusables[0];
  const last = focusables[focusables.length - 1];
  if (!focusables.includes(document.activeElement)) {
    e.preventDefault();
    (e.shiftKey ? last : first).focus();
  } else if (e.shiftKey && document.activeElement === first) {
    e.preventDefault();
    last.focus();
  } else if (!e.shiftKey && document.activeElement === last) {
    e.preventDefault();
    first.focus();
  }
});

/* ==================== CART LOGIC ==================== */
// Nothing capped quantity: a hand-edited stored qty (or a stuck +
// button) could push a row to thousands, and the drawer total and
// WhatsApp order happily quoted it. 99 of one size is plenty.
const MAX_QTY = 99;
let cart = [];
// Wrapped in a function so the cross-tab/bfcache sync below can re-read
// storage through exactly the same normalisation as the first load.
function loadCart() {
try {
  const stored = JSON.parse(storageGet("dripcult_cart") || "[]");
  // Valid JSON is not necessarily a cart: a hand-edited or foreign value
  // (object, string, number) would crash renderCart's reduce/find, so
  // only accept an array and fall back to an empty cart otherwise.
  // Also normalise quantities: a hand-edited value (0, negative, fraction,
  // non-number) would otherwise show a wrong count or a negative total.
  cart = Array.isArray(stored)
    ? stored
        // Hand-edited rows can carry the id/qty as strings ("1", "2"):
        // the string id never matched a catalogue id and the string qty
        // got the whole row dropped, so coerce both. Rows with no real
        // id or a missing/blank size are junk — String(undefined) used
        // to turn a missing size into a literal "undefined" size that
        // then sat in storage forever as a stale entry.
        .filter((c) => c && typeof c === "object" &&
          (typeof c.id === "number" || typeof c.id === "string") &&
          String(c.id).trim() !== "" && Number.isFinite(Number(c.id)) &&
          (typeof c.qty === "number" || typeof c.qty === "string") &&
          Number.isFinite(Number(c.qty)) &&
          c.size != null && String(c.size).trim() !== "")
        // Trim the stored size too: the product page trims catalogue
        // sizes before reporting the pick, so a stored " M " never
        // matched the "M" addToCart looks up and duplicated the row.
        .map((c) => ({ id: Number(c.id), size: String(c.size).trim(), qty: Math.min(MAX_QTY, Math.max(1, Math.floor(Number(c.qty)))) }))
        // Merge duplicate rows for the same product+size: addToCart never
        // creates them, but a hand-edited cart can hold two rows for one
        // item, which rendered as two drawer lines and two order lines.
        .reduce((acc, c) => {
          const found = acc.find((x) => x.id === c.id && x.size === c.size);
          if (found) found.qty = Math.min(MAX_QTY, found.qty + c.qty);
          else acc.push(c);
          return acc;
        }, [])
    : [];
} catch (e) { cart = []; }
}
loadCart();

// Two open tabs each held their own cart copy: adding in one tab left
// the other stale, and its next add overwrote the first tab's items.
// Same for the theme, and for a page restored from the back/forward
// cache after the cart changed elsewhere. Re-read storage on both
// signals; renderCart/updateThemeIcons make the change visible.
window.addEventListener("storage", (e) => {
  // localStorage.clear() in another tab reports key === null, and
  // removing the theme key reports newValue === null — both used to be
  // ignored, leaving this tab on a theme/cart that no longer exists in
  // storage (and its next add resurrected the cleared cart).
  if (e.key === null || e.key === "dripcult_cart") { loadCart(); renderCart(); }
  if (e.key === null || e.key === "theme") {
    const t = e.key === "theme" ? e.newValue : storageGet("theme");
    rootEl.setAttribute("data-theme", t === "light" ? "light" : "dark");
    updateThemeIcons();
  }
});
window.addEventListener("pageshow", (e) => {
  if (!e.persisted) return;
  loadCart();
  renderCart();
  const t = storageGet("theme");
  if (t === "dark" || t === "light") {
    rootEl.setAttribute("data-theme", t);
    updateThemeIcons();
  }
});

// A cart entry is only orderable while its product AND size are still in
// the catalogue: a size removed from products.js used to stay in the
// drawer, the badge count and the WhatsApp order at full price. Sizes are
// compared as strings: the size buttons report dataset.size (always a
// string), so a catalogue written with numeric sizes (28 instead of "28")
// made every size unorderable after the first button click.
function sizeInCatalogue(p, size) {
  // Trim both sides: the product page trims catalogue sizes before
  // building its buttons, so a hand-edited " M " in products.js reported
  // back as "M" and this check rejected it — Add to Cart silently did
  // nothing for that product.
  return Array.isArray(p.sizes) && p.sizes.some((s) => String(s).trim() === String(size).trim());
}
function cartEntryProduct(c) {
  const p = findProduct(c.id);
  return p && sizeInCatalogue(p, c.size) ? p : null;
}

function saveCart() {
  storageSet("dripcult_cart", JSON.stringify(cart));
  renderCart();
}

function addToCart(id, size) {
  // Ignore unknown products/sizes instead of creating a dead cart entry
  // that renderCart and checkout would silently skip.
  const product = findProduct(id);
  if (!product || !sizeInCatalogue(product, size)) return;
  id = idOf(product);
  size = String(size).trim();
  const found = cart.find((c) => c.id === id && c.size === size);
  if (found) found.qty = Math.min(MAX_QTY, found.qty + 1);
  else cart.push({ id, size, qty: 1 });
  saveCart();
  openCart(true);
}

// renderCart rebuilds the whole item list, so the button just clicked is
// detached and focus falls back to <body> — a keyboard user pressing +/−
// or Remove is dropped out of the drawer after every press. Put focus back
// on the equivalent control: the same qty button (after a removal the item
// now at that index owns it, so focus stays in the same position), else
// the nearest surviving Remove button, else the drawer close button.
function refocusCart(kind, i, delta) {
  const wrap = document.getElementById("cartItems");
  if (!wrap) return;
  let target = null;
  if (kind === "qty") {
    target = [...wrap.querySelectorAll("[data-qty]")].find(
      (b) => b.dataset.i === String(i) && b.dataset.qty === String(delta)
    );
  }
  if (!target) {
    // No qty button at that position (qty hit 0 on the last item, or
    // Remove was pressed): focus the Remove button of the item now at
    // that index, else the last remaining item's, else the close button.
    const removes = [...wrap.querySelectorAll("[data-remove]")];
    target =
      removes.find((b) => +b.dataset.remove === i) ||
      removes[removes.length - 1] ||
      document.getElementById("cartClose");
  }
  if (target) target.focus();
}

function renderCart() {
  const wrap = document.getElementById("cartItems");
  const countEl = document.getElementById("cartCount");
  const totalEl = document.getElementById("cartTotal");
  // Stale entries (product left the catalogue) are skipped from the item
  // list below, but the count, checkout state and empty message used to
  // count them — so a cart of only stale entries showed a badge count with
  // an "empty" drawer and a live Checkout button. Derive all three from
  // the entries that still resolve to a product. (The stale rows stay in
  // storage until checkout purges them.)
  const valid = cart.filter((c) => cartEntryProduct(c));
  const count = valid.reduce((s, c) => s + c.qty, 0);
  if (countEl) countEl.textContent = count;
  // The count badge sits inside a button whose aria-label ("Open cart")
  // overrides its contents, so screen readers never heard the count —
  // and an aria-live region inside a labelled button is not announced
  // either. Put the count in the label itself.
  const cartBtn = document.getElementById("cartBtn");
  if (cartBtn) {
    cartBtn.setAttribute(
      "aria-label",
      count ? `Open cart, ${count} item${count === 1 ? "" : "s"}` : "Open cart"
    );
  }
  // An empty cart used to leave a live Checkout button that did nothing on
  // click. Disable it (CSS already dims :disabled buttons) and re-enable
  // it as soon as something is added.
  const checkoutBtn = document.getElementById("checkoutBtn");
  if (checkoutBtn) checkoutBtn.disabled = !valid.length;

  if (!valid.length) {
    wrap.innerHTML = `<p class="cart-empty">Cart khali hai 👀<br>Kuch heat add karo!</p>`;
    totalEl.textContent = fmt(0);
    return;
  }

  let total = 0;
  wrap.innerHTML = cart
    .map((c, i) => {
      const p = cartEntryProduct(c);
      if (!p) return "";
      total += priceOf(p) * c.qty;
      // A product with no images used to render "undefined.jpg" (broken img
      // plus an empty placeholder label). Render the placeholder shell only,
      // named after the product so the missing image is still identifiable.
      const images = cleanImages(p);
      const imgHtml = images[0]
        ? `<img src="${esc(imgSrc(images[0]))}" alt="${esc(nameOf(p))}" onerror="imgFail(this)">`
        : "";
      // c.size comes from localStorage, not products.js — a hand-edited
      // value with < or " used to inject markup into the drawer.
      return `
      <div class="cart-item">
        <div class="ci-img ph-wrap" data-label="${esc(nameOf(p))}">
          ${imgHtml}
        </div>
        <div>
          <h4>${esc(nameOf(p))}</h4>
          <p class="ci-meta">Size: ${esc(c.size)} · ${fmt(p.price)}</p>
          <div class="qty-row">
            <button class="qty-btn" data-qty="-1" data-i="${i}" aria-label="Decrease quantity of ${esc(nameOf(p))}">−</button>
            <span>${c.qty}</span>
            <button class="qty-btn" data-qty="1" data-i="${i}" aria-label="Increase quantity of ${esc(nameOf(p))}">+</button>
          </div>
        </div>
        <button class="ci-remove" data-remove="${i}" aria-label="Remove ${esc(nameOf(p))} from cart">Remove</button>
      </div>`;
    })
    .join("");
  totalEl.textContent = fmt(total);

  wrap.querySelectorAll("[data-qty]").forEach((b) =>
    b.addEventListener("click", () => {
      const i = +b.dataset.i;
      const delta = +b.dataset.qty;
      cart[i].qty = Math.min(MAX_QTY, cart[i].qty + delta);
      if (cart[i].qty <= 0) cart.splice(i, 1);
      saveCart();
      refocusCart("qty", i, delta);
    })
  );
  wrap.querySelectorAll("[data-remove]").forEach((b) =>
    b.addEventListener("click", () => {
      const i = +b.dataset.remove;
      cart.splice(i, 1);
      saveCart();
      refocusCart("remove", i, 0);
    })
  );
}

document.getElementById("checkoutBtn").addEventListener("click", () => {
  if (!cart.length) return;
  let total = 0;
  // Skip items whose product left the catalogue since they were added —
  // without this guard a stale cart entry crashed checkout on p.price.
  const lines = cart
    .map((c) => {
      const p = cartEntryProduct(c);
      if (!p) return null;
      total += priceOf(p) * c.qty;
      return `• ${nameOf(p)} (${c.size}) x${c.qty} — ${fmt(priceOf(p) * c.qty)}`;
    })
    .filter(Boolean);
  if (!lines.length) {
    // Every entry is stale (its product left the catalogue): drop them
    // so the next click is not another dead one, and re-render to show
    // the empty cart instead of leaving the dead entries in place.
    cart = cart.filter((c) => cartEntryProduct(c));
    saveCart();
    return;
  }
  const msg = `Hi DRIPCULT! Mera order:\n\n${lines.join("\n")}\n\nTotal: ${fmt(total)}`;
  const waUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`;
  // window.open returns null when the popup is blocked — without a
  // fallback the click silently does nothing, so navigate in the same tab.
  // Sever opener on the popup so the opened page cannot script this tab
  // (passing "noopener" instead would make window.open return null even
  // on success and break the blocked-popup detection above).
  const win = window.open(waUrl, "_blank");
  if (win) win.opener = null;
  else window.location.href = waUrl;
});

renderCart();

/* ==================== PRODUCT CARD ==================== */
function productCard(p) {
  // Only show the struck-through MRP and "% off" when there is a real
  // discount — a missing MRP used to render as "₹NaN" with "0% off".
  const hasDiscount = mrpOf(p) > priceOf(p);
  const discountHtml = hasDiscount
    ? `<s class="mrp">${fmt(p.mrp)}</s><span class="off">${offPct(p)}% off</span>`
    : "";
  // A product with no images used to render "undefined.jpg" (broken img
  // plus a wrong placeholder label). Render the placeholder shell only.
  const images = cleanImages(p);
  // The cart drawer escapes its image src; the card did not, so an image
  // name containing a quote broke out of the src attribute here.
  const imgHtml = images[0]
    ? `<img src="${esc(imgSrc(images[0]))}" alt="${esc(nameOf(p))}" loading="lazy" onerror="imgFail(this)">`
    : "";
  // A missing tag rendered as a literal "undefined" pill; image names land
  // in data-* attributes, so escape them like every other interpolation.
  // With no images at all the placeholder shell is named after the product
  // instead of showing an empty label.
  // A blank/whitespace tag is truthy, so it rendered an empty pill on
  // the card; a non-string tag printed "[object Object]". Only real
  // text gets a pill, trimmed.
  const tagText = typeof p.tag === "string" ? p.tag.trim() : "";
  const tagHtml = tagText ? `<span class="tag">${esc(tagText)}</span>` : "";
  // The image list rides in data-images for the hover cycler. It used to
  // be comma-joined, so an image name containing a comma split into two
  // bogus names and the cycler swapped to broken images. JSON survives
  // any filename; esc() makes it attribute-safe.
  return `
  <a class="card" href="product.html?id=${encodeURIComponent(p.id)}" data-images="${esc(JSON.stringify(images))}">
    <div class="card-img ph-wrap" data-label="${esc(images[0] ? images[0] + ".jpg" : nameOf(p))}">
      ${imgHtml}
      ${tagHtml}
    </div>
    <div class="card-info">
      <h4>${esc(nameOf(p))}</h4>
      <div class="price-row">
        <span class="price">${fmt(p.price)}</span>
        ${discountHtml}
      </div>
    </div>
  </a>`;
}

/* Hover par product ki 4 images auto-cycle hoti hai (1 image / second) */
function attachCardCycler(scope) {
  // Auto-cycling card images are motion too — visitors who asked for
  // reduced motion (hero/gallery already honour it) get a static card.
  if (reduceMotion()) return;
  scope.querySelectorAll(".card[data-images]").forEach((card) => {
    const img = card.querySelector(".card-img img");
    const wrap = card.querySelector(".card-img");
    if (!img || !wrap) return;
    // productCard stores the list as JSON (comma-joining broke on image
    // names containing a comma); fall back to the old split if a card
    // ever carries the legacy format.
    let names;
    try { names = JSON.parse(card.dataset.images); } catch (e) { names = card.dataset.images.split(","); }
    if (!Array.isArray(names)) names = [];
    if (names.length < 2) return;
    let i = 0;
    let timer = null;
    // Hover and keyboard focus both drive the cycler, but each used to
    // stop it outright: mouseleave reset the card even while it still
    // held keyboard focus (and focusout did the same mid-hover). Track
    // the two independently and stop only when neither is active.
    let hovered = false;
    let focused = false;
    const show = (n) => {
      i = n;
      wrap.classList.remove("ph");
      wrap.dataset.label = names[i] + ".jpg";
      img.src = imgSrc(names[i]);
      // imgFail hides a broken image on error; restoring display here
      // would resurrect it on mouseleave (show(0)), so only unhide an
      // image that actually loaded. A fresh src is still loading
      // (complete === false), so it is unhidden optimistically and
      // imgFail re-hides it if the load errors.
      if (!img.complete || img.naturalWidth > 0) img.style.display = "";
    };
    const startCycler = () => {
      if (timer) return;
      // Baaki images preload, taki swap smooth ho — once per card, not
      // on every mouseenter (repeat hovers re-fetched the same images).
      if (!card._preloaded) {
        card._preloaded = true;
        names.forEach((nm) => { const pre = new Image(); pre.src = imgSrc(nm); });
      }
      timer = setInterval(() => show((i + 1) % names.length), 1000);
      // Keep the id on the card so a grid re-render can stop it (see
      // clearCardCyclers): without this the interval keeps firing on a
      // detached card after a filter swap.
      card._cyclerTimer = timer;
    };
    const stopCycler = () => {
      clearInterval(timer);
      timer = null;
      card._cyclerTimer = null;
      show(0);
    };
    const syncCycler = () => {
      if (hovered || focused) startCycler();
      else if (timer) stopCycler();
    };
    card.addEventListener("mouseenter", () => { hovered = true; syncCycler(); });
    card.addEventListener("mouseleave", () => { hovered = false; syncCycler(); });
    // Keyboard parity: tabbing onto a card cycles its images just like
    // hovering does, and tabbing away resets to the front image.
    card.addEventListener("focusin", () => { focused = true; syncCycler(); });
    card.addEventListener("focusout", () => { focused = false; syncCycler(); });
  });
}

/* A filter re-render replaces the grid's cards while a hovered card's
   cycler interval keeps firing on the detached node — invisible, but the
   interval runs forever. Clear every live cycler before swapping the grid. */
function clearCardCyclers(scope) {
  scope.querySelectorAll(".card").forEach((card) => {
    if (card._cyclerTimer) clearInterval(card._cyclerTimer);
    card._cyclerTimer = null;
  });
}

/* ==================== HOME: FEATURED ROW ==================== */
const featuredRow = document.getElementById("featuredRow");
if (featuredRow) {
  featuredRow.innerHTML = PRODUCTS.map(productCard).join("");
  attachCardCycler(featuredRow);
}

/* ==================== SHOP PAGE ==================== */
const shopGrid = document.getElementById("shopGrid");
if (shopGrid) {
  const renderGrid = (filter) => {
    // Category/tag are hand-typed in products.js: compare trimmed and
    // case-insensitively so "Tshirts" or " tshirts " still lands in its
    // filter instead of only ever showing under All.
    const norm = (v) => String(v == null ? "" : v).trim().toLowerCase();
    // "new" is a tag filter, not a category: show products tagged New Drop.
    const list =
      filter === "all" ? PRODUCTS
      : filter === "new" ? PRODUCTS.filter((p) => norm(p.tag) === "new drop")
      : PRODUCTS.filter((p) => norm(p.category) === filter);
    clearCardCyclers(shopGrid);
    // An empty filtered list used to claim "No products yet." — wrong when
    // the catalogue has products and only this filter matches none.
    shopGrid.innerHTML = list.map(productCard).join("") ||
      `<p class="cart-empty">${filter === "all" ? "No products yet." : "No products in this category yet."}</p>`;
    attachCardCycler(shopGrid);
  };

  const params = new URLSearchParams(location.search);
  // A shared link typed as ?cat=TShirts (or with stray spaces) fell
  // back to All even though the category exists — the catalogue side
  // is already compared trimmed/lowercase, so do the same here.
  let active = (params.get("cat") || "all").trim().toLowerCase();
  const btns = document.querySelectorAll(".filter-btn");
  const validCats = [...btns].map((b) => b.dataset.filter);
  if (!validCats.includes(active)) active = "all";

  // Keep aria-pressed in sync with the visual .active state so the
  // selected filter is announced, not just shown.
  const syncFilterPressed = () =>
    btns.forEach((x) => x.setAttribute("aria-pressed", String(x.classList.contains("active"))));
  btns.forEach((b) => {
    b.classList.toggle("active", b.dataset.filter === active);
    b.addEventListener("click", () => {
      btns.forEach((x) => x.classList.remove("active"));
      b.classList.add("active");
      syncFilterPressed();
      renderGrid(b.dataset.filter);
      // Keep the URL in sync so a refresh or a shared link re-opens the
      // same filter instead of silently falling back to "All". Only the
      // cat param changes — rebuilding the URL from scratch dropped any
      // other params (utm tags on a shared link) and the hash.
      const urlParams = new URLSearchParams(location.search);
      urlParams.set("cat", b.dataset.filter);
      // replaceState throws on file:// pages (README tells people to
      // double-click index.html) — the filter itself already applied,
      // so a failed URL sync should not surface as a console error.
      try { history.replaceState(null, "", `?${urlParams}${location.hash}`); } catch (e) { /* opened from disk */ }
    });
  });
  syncFilterPressed();
  renderGrid(active);
  // shop.html hard-codes "8 pieces" — it goes stale the moment a product
  // is added or removed, so derive the count from the catalogue instead.
  const pageSub = document.querySelector(".page-sub");
  if (pageSub) {
    pageSub.textContent = `${PRODUCTS.length} ${PRODUCTS.length === 1 ? "piece" : "pieces"}. Zero fillers. All heat.`;
  }
}

/* ==================== PRODUCT PAGE ==================== */
const productPage = document.getElementById("productPage");
// An explicit ?id= that matches nothing (stale/shared link, removed
// product) used to silently render the first product — the visitor
// could order the wrong item without ever seeing an error. Only a
// missing id defaults to the first product; an unknown one gets a
// not-found state with the buy actions disabled.
const requestedId = productPage ? new URLSearchParams(location.search).get("id") : null;
const product = productPage
  ? findProduct(requestedId) || (requestedId === null ? PRODUCTS[0] : undefined)
  : undefined;
if (productPage && !product) {
  document.title = "Product not found — DRIPCULT";
  document.getElementById("crumbName").textContent = "Not found";
  document.getElementById("pName").textContent = "Product not found";
  document.getElementById("pDesc").textContent =
    "This product is no longer available. Browse the collection below.";
  const mainWrap = document.getElementById("galleryMain");
  mainWrap.classList.add("ph");
  mainWrap.dataset.label = "Product not found";
  document.getElementById("mainImg").style.display = "none";
  document.getElementById("sizes").innerHTML = "<p>Sizes not available for this product yet.</p>";
  for (const btnId of ["addBtn", "stickyAdd"]) {
    const btn = document.getElementById(btnId);
    if (btn) { btn.disabled = true; btn.title = "Product not found"; }
  }
  const waBtn = document.getElementById("waBtn");
  waBtn.href = "shop.html";
  waBtn.removeAttribute("target");
  waBtn.textContent = "Back to Shop";
  const relatedRow = document.getElementById("relatedRow");
  relatedRow.innerHTML = PRODUCTS.slice(0, 6).map(productCard).join("");
  attachCardCycler(relatedRow);
} else if (productPage) {
  const p = product;
  // A product with no sizes array used to throw on p.sizes[1] and kill the
  // whole product page (gallery, related products included). Treat a
  // missing/empty sizes list as "no size to pick" — addToCart already
  // rejects a null size, and the WhatsApp link falls back to a generic order.
  // Normalise to trimmed unique strings: a duplicated size rendered two
  // buttons both marked selected, a blank one rendered an empty button,
  // and numeric sizes (28) never matched the string dataset.size reports
  // back on click.
  const sizes = [...new Set(
    (Array.isArray(p.sizes) ? p.sizes : []).map((s) => String(s).trim()).filter(Boolean)
  )];
  let selectedSize = sizes[1] || sizes[0] || null;

  document.title = `${nameOf(p)} — DRIPCULT`;
  document.getElementById("crumbName").textContent = nameOf(p);
  document.getElementById("pName").textContent = nameOf(p);
  // The gallery image had a generic "Product image" alt in HTML; give
  // screen readers the actual product name instead.
  document.getElementById("mainImg").alt = nameOf(p);
  document.getElementById("pPrice").textContent = fmt(p.price);
  const hasDiscount = mrpOf(p) > priceOf(p);
  document.getElementById("pMrp").textContent = hasDiscount ? fmt(p.mrp) : "";
  document.getElementById("pOff").textContent = hasDiscount ? offPct(p) + "% off" : "";
  document.getElementById("pDesc").textContent = typeof p.desc === "string" ? p.desc : "";
  // The "Fabric & Fit" line was hard-coded in HTML, so every product —
  // cargos, sneakers included — claimed "Model is wearing size M".
  // Use the product's own fit note, falling back to the old line.
  document.getElementById("pFit").textContent =
    typeof p.fit === "string" && p.fit.trim()
      ? p.fit.trim()
      : "Oversized fit. Model is wearing size M.";
  document.getElementById("sPrice").textContent = fmt(p.price);
  document.getElementById("sMrp").textContent = hasDiscount ? fmt(p.mrp) : "";

  // Gallery
  const mainImg = document.getElementById("mainImg");
  const mainWrap = document.getElementById("galleryMain");
  const thumbs = document.getElementById("thumbs");
  const galleryImages = cleanImages(p);

  function setMain(name) {
    mainWrap.classList.remove("ph");
    mainWrap.dataset.label = name + ".jpg";
    mainImg.style.display = "";
    mainImg.src = imgSrc(name);
    mainImg.onerror = () => imgFail(mainImg);
    // The zoom runs even for visitors who asked for reduced motion — the
    // hero entrance above honours the preference but this one did not.
    if (window.gsap && !reduceMotion()) gsap.fromTo(mainImg, { opacity: 0.4, scale: 1.03 }, { opacity: 1, scale: 1, duration: 0.4 });
  }

  // Image names and size labels are hand-edited in products.js, so
  // escape them like product names before interpolating into markup.
  thumbs.innerHTML = galleryImages
    .map(
      (name, i) => `
    <button class="thumb ph-wrap${i === 0 ? " active" : ""}" data-name="${esc(name)}" data-label="${esc(name)}" aria-label="View image ${i + 1}" aria-current="${i === 0}">
      <img src="${esc(imgSrc(name))}" alt="" loading="lazy" onerror="imgFail(this)">
    </button>`
    )
    .join("");

  thumbs.querySelectorAll(".thumb").forEach((t) =>
    t.addEventListener("click", () => {
      thumbs.querySelectorAll(".thumb").forEach((x) => {
        x.classList.remove("active");
        // The active thumb was only visual; keep aria-current in sync so
        // screen readers announce which image is currently shown.
        x.setAttribute("aria-current", String(x === t));
      });
      t.classList.add("active");
      setMain(t.dataset.name);
    })
  );
  // A product with no images used to leave the gallery <img> on its empty
  // src, showing a broken-image icon. Hide it and show the placeholder
  // shell with the product name instead.
  if (galleryImages.length) setMain(galleryImages[0]);
  else {
    mainWrap.classList.add("ph");
    mainWrap.dataset.label = nameOf(p);
    mainImg.style.display = "none";
  }

  // Sizes
  const sizesEl = document.getElementById("sizes");
  sizesEl.innerHTML = sizes
    .map((s) => `<button class="size-btn${s === selectedSize ? " active" : ""}" data-size="${esc(s)}" aria-pressed="${s === selectedSize}">${esc(s)}</button>`)
    .join("");
  // A product with no sizes used to leave two live "Add to Cart" buttons
  // that silently did nothing (addToCart rejects a null size). Disable
  // both and say why, instead of a dead click.
  if (!sizes.length) {
    sizesEl.innerHTML = `<p>Sizes not available for this product yet.</p>`;
    for (const id of ["addBtn", "stickyAdd"]) {
      const btn = document.getElementById(id);
      if (btn) {
        btn.disabled = true;
        btn.title = "No sizes available for this product";
      }
    }
  }
  sizesEl.querySelectorAll(".size-btn").forEach((b) =>
    b.addEventListener("click", () => {
      sizesEl.querySelectorAll(".size-btn").forEach((x) => {
        x.classList.remove("active");
        // The selected size was only visual; keep aria-pressed in sync so
        // screen readers announce which size is currently picked.
        x.setAttribute("aria-pressed", String(x === b));
      });
      b.classList.add("active");
      selectedSize = b.dataset.size;
      document.getElementById("waBtn").href = waOrderUrl(selectedSize);
    })
  );

  // Actions
  document.getElementById("addBtn").addEventListener("click", () => addToCart(p.id, selectedSize));
  document.getElementById("stickyAdd").addEventListener("click", () => addToCart(p.id, selectedSize));
  // The WhatsApp link embeds the size, so it must be rebuilt on every size
  // change — building it once here left it stuck on the default size.
  const waOrderUrl = (size) =>
    `https://wa.me/${WHATSAPP_NUMBER}?text=` +
    encodeURIComponent(
      size
        ? `Hi DRIPCULT! I want to order: ${nameOf(p)} (Size ${size}) — ${fmt(p.price)}`
        : `Hi DRIPCULT! I want to order: ${nameOf(p)} — ${fmt(p.price)}`
    );
  document.getElementById("waBtn").href = waOrderUrl(selectedSize);

  // Related products: same category first, then the rest of the
  // catalogue — plain catalogue order showed tees under cargos.
  const sameCat = (x) =>
    String(x.category == null ? "" : x.category).trim().toLowerCase() ===
    String(p.category == null ? "" : p.category).trim().toLowerCase();
  const related = [
    ...PRODUCTS.filter((x) => idOf(x) !== idOf(p) && sameCat(x)),
    ...PRODUCTS.filter((x) => idOf(x) !== idOf(p) && !sameCat(x)),
  ].slice(0, 6);
  const relatedRow = document.getElementById("relatedRow");
  relatedRow.innerHTML = related.map(productCard).join("");
  attachCardCycler(relatedRow);
}

/* ==================== NEWSLETTER ==================== */
// The footer form used to carry its submit logic inline in index.html
// (onsubmit="..."). Keeping it here means the behaviour lives with the
// rest of the site JS and the markup stays declarative. There is no
// backend yet, so confirm locally and never reload the page — a plain
// submit would wipe the cart drawer's state and scroll position.
document.querySelectorAll(".news-form").forEach((form) => {
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    // The button disables itself, but Enter in the email field still
    // re-submits the form — each press appended another confirmation
    // note. Guard on the form and disable the input too.
    if (form.dataset.done) return;
    form.dataset.done = "1";
    const btn = form.querySelector("button");
    const input = form.querySelector("input");
    btn.textContent = "Subscribed ✓";
    btn.disabled = true;
    input.disabled = true;
    // The button text change is not announced to screen readers; add a
    // live-region confirmation so the success is spoken, not just seen.
    const note = document.createElement("p");
    note.setAttribute("role", "status");
    note.textContent = "Thanks — you're on the list.";
    form.appendChild(note);
    input.value = "";
  });
});

/* ==================== ANIMATIONS (sirf hero entrance — scroll simple/native hai) ==================== */
if (!reduceMotion() && window.gsap && document.querySelector(".hero-title")) {
  gsap.from(".hero-title span", { yPercent: 110, opacity: 0, duration: 1, stagger: 0.12, ease: "power4.out" });
  gsap.from(".hero-sub, .hero-cta", { y: 28, opacity: 0, duration: 0.8, delay: 0.45, stagger: 0.14, ease: "power3.out" });
  gsap.from(".hero-img", { x: 60, opacity: 0, duration: 1.1, delay: 0.3, ease: "power3.out" });
}
