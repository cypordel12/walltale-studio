import { PRODUCTS, CATEGORIES, PRODUCT_SIZE, PRODUCT_MATERIAL, PRODUCT_PRINT } from "./products.js";
import { initAuth } from "./auth.js";

const CART_KEY = "walltale_cart_v1";
const WISHLIST_KEY = "walltale_wishlist_v1";
const THEME_KEY = "walltale_theme_v1";
let rates = { EUR: null, USD: null, date: null };
const money = value => new Intl.NumberFormat("en-US", { style: "currency", currency: "TRY", maximumFractionDigits: 0 }).format(value);
const formatFx = value => new Intl.NumberFormat("en-US", { style: "currency", currency: "EUR", maximumFractionDigits: 2 }).format(value);
const getCart = () => { try { return JSON.parse(localStorage.getItem(CART_KEY) || "[]"); } catch { return []; } };
const saveCart = cart => { localStorage.setItem(CART_KEY, JSON.stringify(cart)); updateCartCount(); };
const getWishlist = () => { try { return JSON.parse(localStorage.getItem(WISHLIST_KEY) || "[]"); } catch { return []; } };
const productById = id => PRODUCTS.find(p => p.id === id);

function toast(message) {
  let el = document.querySelector(".toast");
  if (!el) { el = document.createElement("div"); el.className = "toast"; el.setAttribute("role", "status"); document.body.append(el); }
  el.textContent = message; el.classList.add("visible");
  clearTimeout(toast.timer); toast.timer = setTimeout(() => el.classList.remove("visible"), 2400);
}
function updateCartCount() {
  const count = getCart().reduce((sum, item) => sum + item.quantity, 0);
  document.querySelectorAll("[data-cart-count]").forEach(el => el.textContent = count);
}
function addToCart(id) {
  const product = productById(id); if (!product) return;
  const cart = getCart(); const existing = cart.find(item => item.id === id);
  if (existing) existing.quantity += 1; else cart.push({ id, quantity: 1 });
  saveCart(cart); toast(`${product.name} added to your bag.`);
}
function renderProductCard(product) {
  const inWishlist = getWishlist().includes(product.id);
  const converted = rates.EUR ? `<span class="converted-price">≈ ${formatFx(product.price * rates.EUR)} EUR</span>` : `<span class="converted-price" data-convert="${product.id}">EUR rate loading…</span>`;
  return `<article class="product-card">
    <div class="product-image-wrap">
      <a class="product-image-link" href="product-detail.html?id=${product.id}" aria-label="View ${product.name}">
        <img src="${product.image}" alt="${product.name} textile wall hanging" loading="lazy">
      </a>
      <span class="product-tag">${product.tag}</span>
      <button class="icon-button wishlist-button ${inWishlist ? "is-saved" : ""}" data-wishlist="${product.id}" aria-label="${inWishlist ? "Remove from" : "Add to"} wishlist">${inWishlist ? "♥" : "♡"}</button>
    </div>
    <div class="product-info">
      <div class="product-meta"><span>${product.category}</span><span>★ ${product.rating.toFixed(1)} <small>(${product.reviews})</small></span></div>
      <a href="product-detail.html?id=${product.id}" class="product-name">${product.name}</a>
      <div class="product-price-row"><strong>${money(product.price)}</strong>${converted}</div>
      <button class="button button-outline button-small add-button" data-add="${product.id}">Add to bag <span>+</span></button>
    </div>
  </article>`;
}
function renderProducts(target, list) {
  if (!target) return;
  target.innerHTML = list.length ? list.map(renderProductCard).join("") : `<div class="empty-state"><span class="eyebrow">No matches</span><h3>Try another filter.</h3><p>There are no pieces in this selection just yet.</p></div>`;
  if (rates.EUR) updateConvertedPrices();
}
function updateConvertedPrices() {
  document.querySelectorAll("[data-convert]").forEach(el => {
    const p = productById(el.dataset.convert);
    if (p && rates.EUR) el.textContent = `≈ ${formatFx(p.price * rates.EUR)} EUR`;
  });
}
async function loadRates() {
  const status = document.querySelector("[data-api-status]");
  try {
    const [eurResponse, usdResponse] = await Promise.all([
      fetch("https://api.frankfurter.dev/v2/rate/try/eur"),
      fetch("https://api.frankfurter.dev/v2/rate/try/usd")
    ]);
    if (!eurResponse.ok || !usdResponse.ok) throw new Error("Exchange-rate service is unavailable.");
    const [eur, usd] = await Promise.all([eurResponse.json(), usdResponse.json()]);
    rates = { EUR: Number(eur.rate), USD: Number(usd.rate), date: eur.date };
    document.querySelectorAll("[data-fx-eur]").forEach(el => el.textContent = `₺${(1 / rates.EUR).toFixed(2)}`);
    document.querySelectorAll("[data-fx-usd]").forEach(el => el.textContent = `₺${(1 / rates.USD).toFixed(2)}`);
    document.querySelectorAll("[data-api-date]").forEach(el => el.textContent = rates.date || "latest reference rate");
    if (status) status.textContent = "Live reference data connected";
    updateConvertedPrices();
  } catch (error) {
    console.warn("Frankfurter API unavailable:", error);
    if (status) status.textContent = "Reference rates are temporarily unavailable";
    document.querySelectorAll("[data-fx-eur], [data-fx-usd]").forEach(el => el.textContent = "—");
  }
}
function initShop() {
  const grid = document.querySelector("[data-shop-grid]"); if (!grid) return;
  const search = document.querySelector("[data-shop-search]");
  const category = document.querySelector("[data-shop-category]");
  const maxPrice = document.querySelector("[data-shop-max-price]");
  const sort = document.querySelector("[data-shop-sort]");
  const count = document.querySelector("[data-shop-count]");
  function filter() {
    const q = search.value.trim().toLowerCase();
    const cat = category.value;
    const max = Number(maxPrice.value || 999999);
    let list = PRODUCTS.filter(p => (cat === "All" || p.category === cat) && p.price <= max && `${p.name} ${p.category} ${p.description}`.toLowerCase().includes(q));
    if (sort.value === "price-low") list.sort((a,b) => a.price-b.price);
    if (sort.value === "price-high") list.sort((a,b) => b.price-a.price);
    if (sort.value === "rating") list.sort((a,b) => b.rating-a.rating);
    count.textContent = `${list.length} pieces`;
    renderProducts(grid, list);
  }
  [search, category, maxPrice, sort].forEach(el => { el.addEventListener("input", filter); el.addEventListener("change", filter); });
  document.querySelector("[data-clear-filters]")?.addEventListener("click", () => { search.value = ""; category.value = "All"; maxPrice.value = "2000"; sort.value = "featured"; filter(); });
  filter();
}
function renderDetail() {
  const root = document.querySelector("[data-product-detail]"); if (!root) return;
  const id = new URLSearchParams(location.search).get("id") || PRODUCTS[0].id;
  const p = productById(id) || PRODUCTS[0];
  root.innerHTML = `<div class="detail-image"><img src="${p.image}" alt="${p.name} wall tapestry"></div>
   <div class="detail-copy"><span class="eyebrow">${p.category} / WALL TEXTILE</span><h1>${p.name}</h1>
   <div class="detail-rating">★★★★★ <span>${p.rating.toFixed(1)} · ${p.reviews} studio reviews</span></div>
   <p class="detail-price">${money(p.price)}</p><p class="detail-description">${p.description}</p>
   <div class="spec-grid"><div><span>Size</span><strong>${PRODUCT_SIZE}</strong></div><div><span>Material</span><strong>${PRODUCT_MATERIAL}</strong></div><div><span>Print</span><strong>${PRODUCT_PRINT}</strong></div><div><span>Finish</span><strong>Soft textile edge</strong></div></div>
   <div class="detail-actions"><button class="button button-dark" data-add="${p.id}">Add to bag <span>→</span></button><button class="button button-light" data-wishlist="${p.id}">♡ Save</button></div>
   <p class="detail-note">Designed for expressive walls. Colours may vary slightly between screens and printed fabric.</p>
   </div>`;
  const related = PRODUCTS.filter(item => item.category === p.category && item.id !== p.id).slice(0, 3);
  renderProducts(document.querySelector("[data-related-grid]"), related.length ? related : PRODUCTS.filter(item => item.id !== p.id).slice(0,3));
}
function renderCart() {
  const root = document.querySelector("[data-cart-content]"); if (!root) return;
  const cart = getCart();
  if (!cart.length) {
    root.innerHTML = `<div class="cart-empty"><div class="empty-icon">✳</div><span class="eyebrow">A little space for something lovely</span><h1>Your bag is empty.</h1><p>Explore the collection and find a piece that feels like home.</p><a class="button button-dark" href="shop.html">Explore the collection <span>→</span></a></div>`;
    return;
  }
  let subtotal = 0;
  const rows = cart.map(item => {
    const p = productById(item.id); if (!p) return "";
    subtotal += p.price * item.quantity;
    return `<div class="cart-row"><a href="product-detail.html?id=${p.id}" class="cart-thumb"><img src="${p.image}" alt=""></a><div class="cart-product"><a href="product-detail.html?id=${p.id}">${p.name}</a><span>${p.category} · ${PRODUCT_SIZE}</span><button class="text-button" data-remove="${p.id}">Remove</button></div><div class="cart-quantity"><label for="qty-${p.id}">Qty</label><input id="qty-${p.id}" type="number" min="1" max="9" value="${item.quantity}" data-quantity="${p.id}"></div><strong class="cart-line-total">${money(p.price * item.quantity)}</strong></div>`;
  }).join("");
  const shipping = subtotal >= 2500 ? 0 : 120;
  root.innerHTML = `<div class="cart-layout"><div class="cart-items"><div class="cart-heading"><div><span class="eyebrow">YOUR SELECTION</span><h1>Shopping bag</h1></div><span>${cart.reduce((s,i)=>s+i.quantity,0)} items</span></div>${rows}</div>
  <aside class="order-summary"><span class="eyebrow">SUMMARY</span><h2>Order details</h2><div class="summary-line"><span>Subtotal</span><strong>${money(subtotal)}</strong></div><div class="summary-line"><span>Delivery</span><strong>${shipping ? money(shipping) : "Complimentary"}</strong></div><div class="summary-line summary-total"><span>Total</span><strong>${money(subtotal + shipping)}</strong></div><p class="summary-note">Complimentary delivery on demo orders over ₺2,500.</p><button class="button button-dark button-full" data-checkout>Continue to checkout <span>→</span></button><p class="demo-notice">Demo storefront · Checkout is not connected to a payment provider.</p></aside></div>`;
}
function initTheme() {
  const saved = localStorage.getItem(THEME_KEY);
  if (saved === "dark") document.documentElement.dataset.theme = "dark";
  document.querySelectorAll("[data-theme-toggle]").forEach(button => button.addEventListener("click", () => {
    const dark = document.documentElement.dataset.theme !== "dark";
    if (dark) document.documentElement.dataset.theme = "dark"; else delete document.documentElement.dataset.theme;
    localStorage.setItem(THEME_KEY, dark ? "dark" : "light");
  }));
}
function initGlobalInteractions() {
  document.querySelector("[data-menu-toggle]")?.addEventListener("click", () => document.querySelector("[data-nav]")?.classList.toggle("open"));
  document.addEventListener("click", event => {
    const add = event.target.closest("[data-add]");
    if (add) addToCart(add.dataset.add);
    const wish = event.target.closest("[data-wishlist]");
    if (wish) {
      const list = getWishlist(); const id = wish.dataset.wishlist;
      const next = list.includes(id) ? list.filter(x => x !== id) : [...list, id];
      localStorage.setItem(WISHLIST_KEY, JSON.stringify(next));
      wish.classList.toggle("is-saved", next.includes(id)); wish.textContent = next.includes(id) ? "♥" : "♡";
      wish.setAttribute("aria-label", `${next.includes(id) ? "Remove from" : "Add to"} wishlist`);
      toast(next.includes(id) ? "Saved to your wishlist." : "Removed from your wishlist.");
    }
    const remove = event.target.closest("[data-remove]");
    if (remove) { saveCart(getCart().filter(item => item.id !== remove.dataset.remove)); renderCart(); }
    if (event.target.closest("[data-checkout]")) toast("Checkout is a demo feature and no payment was taken.");
  });
  document.addEventListener("change", event => {
    const field = event.target.closest("[data-quantity]");
    if (!field) return;
    const cart = getCart(); const item = cart.find(x => x.id === field.dataset.quantity);
    if (item) { item.quantity = Math.min(9, Math.max(1, Number(field.value) || 1)); saveCart(cart); renderCart(); }
  });
  const contact = document.querySelector("[data-contact-form]");
  if (contact) contact.addEventListener("submit", event => {
    event.preventDefault();
    if (!contact.reportValidity()) return;
    const msg = document.querySelector("[data-contact-message]");
    if (msg) { msg.textContent = "Thank you — your message has been validated in this demo. No email was sent."; msg.hidden = false; }
    contact.reset();
  });
}

updateCartCount();
initTheme();
initGlobalInteractions();
initShop();
renderProducts(document.querySelector("[data-featured-grid]"), PRODUCTS.filter(p => ["solstice","terra","olive","meadow"].includes(p.id)));
renderDetail();
renderCart();
loadRates();
initAuth();
