/* =========================================================
   Infinityinnotech — Front-end interactivity
   No backend required: cart/quote state lives in memory for
   this session. Wire the marked TODOs to a real API later.
   ========================================================= */

document.addEventListener("DOMContentLoaded", () => {

  /* ---------- STATE ---------- */
  let quoteItems = [];   // { name: string }
  let cartCount = 0;

  const els = {
    quoteCount: document.getElementById("quoteCount"),
    cartCount: document.getElementById("cartCount"),
    quoteDrawer: document.getElementById("quoteDrawer"),
    drawerOverlay: document.getElementById("drawerOverlay"),
    quoteList: document.getElementById("quoteList"),
    toast: document.getElementById("toast"),
  };

  /* ---------- TOAST ---------- */
  function showToast(message) {
    els.toast.innerHTML = `<i class="fa-solid fa-circle-check"></i> ${message}`;
    els.toast.classList.add("show");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => els.toast.classList.remove("show"), 2200);
  }

  /* ---------- SMOOTH SCROLL FOR NAV LINKS ---------- */
  document.querySelectorAll(".nav-link").forEach(link => {
    link.addEventListener("click", (e) => {
      const targetId = link.dataset.target;
      const target = document.getElementById(targetId);
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: "smooth", block: "start" });
        // close mobile nav after navigating
        document.getElementById("navLinks").classList.remove("open");
      }
    });
  });

  /* ---------- MOBILE NAV TOGGLE ---------- */
  const mobileToggle = document.getElementById("mobileNavToggle");
  const navLinks = document.getElementById("navLinks");
  mobileToggle.addEventListener("click", () => navLinks.classList.toggle("open"));

  // On mobile, tapping a dropdown parent opens its submenu instead of navigating away
  document.querySelectorAll(".has-dropdown > .nav-link").forEach(a => {
    a.addEventListener("click", (e) => {
      if (window.innerWidth <= 980) {
        const parent = a.parentElement;
        const alreadyOpen = parent.classList.contains("open");
        // allow the normal scroll-to-section behavior too; just also toggle
        if (!alreadyOpen) {
          e.preventDefault();
          document.querySelectorAll(".has-dropdown").forEach(li => li.classList.remove("open"));
          parent.classList.add("open");
        }
      }
    });
  });

  /* ---------- ALL CATEGORIES FLYOUT PANEL ---------- */
  const allCatBtn = document.getElementById("allCatBtn");
  const allCatPanel = document.getElementById("allCatPanel");
  const allCatList = document.getElementById("allCatList");

  // Build the flyout list from the same category cards already on the page
  document.querySelectorAll("#catGrid .cat-card").forEach(card => {
    const name = card.dataset.name;
    if (!name) return;
    const a = document.createElement("a");
    a.href = "#categories";
    a.textContent = name;
    a.addEventListener("click", (e) => {
      e.preventDefault();
      allCatPanel.classList.remove("open");
      document.getElementById("categories").scrollIntoView({ behavior: "smooth" });
      flashCard(card);
    });
    allCatList.appendChild(a);
  });

  allCatBtn.addEventListener("click", () => allCatPanel.classList.toggle("open"));

  function flashCard(card) {
    card.style.transition = "box-shadow .3s";
    card.style.boxShadow = "0 0 0 3px var(--accent)";
    setTimeout(() => (card.style.boxShadow = ""), 900);
  }

  /* ---------- LIVE SEARCH (filters category cards) ---------- */
  const searchInput = document.getElementById("searchInput");
  const searchBtn = document.getElementById("searchBtn");
  const catGrid = document.getElementById("catGrid");
  const noResults = document.getElementById("noResults");
  const searchNotice = document.getElementById("searchNotice");

  function runSearch() {
    const term = searchInput.value.trim().toLowerCase();
    const cards = catGrid.querySelectorAll(".cat-card");
    let visibleCount = 0;

    cards.forEach(card => {
      const name = (card.dataset.name || "").toLowerCase();
      const match = term === "" || name.includes(term);
      card.style.display = match ? "" : "none";
      if (match) visibleCount++;
    });

    // "And Many More" card always shows only when not actively searching
    const moreCard = catGrid.querySelector(".more-card");
    if (moreCard) moreCard.style.display = term === "" ? "" : "none";

    noResults.style.display = term !== "" && visibleCount === 0 ? "block" : "none";

    if (term !== "") {
      searchNotice.style.display = "block";
      searchNotice.textContent = visibleCount > 0
        ? `Showing ${visibleCount} categor${visibleCount === 1 ? "y" : "ies"} matching "${term}"`
        : `No categories match "${term}"`;
      document.getElementById("categories").scrollIntoView({ behavior: "smooth" });
    } else {
      searchNotice.style.display = "none";
    }
  }

  searchBtn.addEventListener("click", runSearch);
  searchInput.addEventListener("keyup", (e) => {
    if (e.key === "Enter") runSearch();
    else runSearch(); // live filter as you type
  });

  /* ---------- ADD TO QUOTE (category cards) ---------- */
  document.querySelectorAll("#catGrid .cat-card").forEach(card => {
    card.addEventListener("click", () => {
      const name = card.dataset.name;
      if (!name) return;

      const exists = quoteItems.some(i => i.name === name);
      if (exists) {
        showToast(`${name} is already in your quote list`);
        return;
      }
      quoteItems.push({ name });
      card.classList.add("added");
      updateQuoteUI();
      showToast(`${name} added to quote list`);
    });
  });

  function updateQuoteUI() {
    els.quoteCount.textContent = `Quote (${quoteItems.length})`;

    if (quoteItems.length === 0) {
      els.quoteList.innerHTML = `<li class="drawer-empty">Your quote list is empty.<br>Click any category to add it.</li>`;
      return;
    }

    els.quoteList.innerHTML = quoteItems.map((item, idx) => `
      <li>
        <span>${item.name}</span>
        <button data-idx="${idx}" class="remove-quote-item"><i class="fa-solid fa-trash"></i></button>
      </li>
    `).join("");

    els.quoteList.querySelectorAll(".remove-quote-item").forEach(btn => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.idx);
        const removed = quoteItems[idx];
        quoteItems.splice(idx, 1);
        // un-highlight the corresponding category card if present
        document.querySelectorAll("#catGrid .cat-card").forEach(c => {
          if (c.dataset.name === removed.name) c.classList.remove("added");
        });
        updateQuoteUI();
      });
    });
  }
  updateQuoteUI();

  /* ---------- QUOTE DRAWER OPEN/CLOSE ---------- */
  const quoteBtn = document.getElementById("quoteBtn");
  const closeQuote = document.getElementById("closeQuote");
  const clearQuote = document.getElementById("clearQuote");
  const submitQuote = document.getElementById("submitQuote");

  function openDrawer() {
    els.quoteDrawer.classList.add("open");
    els.drawerOverlay.classList.add("open");
  }
  function closeDrawer() {
    els.quoteDrawer.classList.remove("open");
    els.drawerOverlay.classList.remove("open");
  }

  quoteBtn.addEventListener("click", openDrawer);
  closeQuote.addEventListener("click", closeDrawer);
  els.drawerOverlay.addEventListener("click", closeDrawer);

  clearQuote.addEventListener("click", () => {
    quoteItems = [];
    document.querySelectorAll("#catGrid .cat-card.added").forEach(c => c.classList.remove("added"));
    updateQuoteUI();
    showToast("Quote list cleared");
  });

  submitQuote.addEventListener("click", () => {
    if (quoteItems.length === 0) {
      showToast("Add at least one item before requesting a quote");
      return;
    }
    // TODO: replace with a real POST to your backend /api/quotes endpoint
    showToast(`Quote request sent for ${quoteItems.length} item(s)! We'll contact you shortly.`);
    quoteItems = [];
    document.querySelectorAll("#catGrid .cat-card.added").forEach(c => c.classList.remove("added"));
    updateQuoteUI();
    closeDrawer();
  });

  /* ---------- CART (demo counter on the cart icon) ---------- */
  const cartBtn = document.getElementById("cartBtn");
  cartBtn.addEventListener("click", () => {
    showToast("Your cart is empty. Browse categories and use 'My Quote' to request pricing.");
  });

  /* ---------- LOGIN / REGISTER MODAL ---------- */
  const loginBtn = document.getElementById("loginBtn");
  const loginModal = document.getElementById("loginModal");
  const closeModal = document.getElementById("closeModal");
  const tabBtns = document.querySelectorAll(".tab-btn");
  const loginForm = document.getElementById("loginForm");
  const registerForm = document.getElementById("registerForm");

  loginBtn.addEventListener("click", () => loginModal.classList.add("open"));
  closeModal.addEventListener("click", () => loginModal.classList.remove("open"));
  loginModal.addEventListener("click", (e) => {
    if (e.target === loginModal) loginModal.classList.remove("open");
  });

  tabBtns.forEach(btn => {
    btn.addEventListener("click", () => {
      tabBtns.forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      const tab = btn.dataset.tab;
      loginForm.style.display = tab === "login" ? "block" : "none";
      registerForm.style.display = tab === "register" ? "block" : "none";
    });
  });

  loginForm.addEventListener("submit", (e) => {
    e.preventDefault();
    // TODO: replace with a real POST to /api/auth/login
    showToast("Login submitted (demo only — connect to your backend)");
    loginModal.classList.remove("open");
  });

  registerForm.addEventListener("submit", (e) => {
    e.preventDefault();
    // TODO: replace with a real POST to /api/auth/register
    showToast("Registration submitted (demo only — connect to your backend)");
    loginModal.classList.remove("open");
  });

  /* ---------- NEWSLETTER SUBSCRIBE ---------- */
  const subscribeForm = document.getElementById("subscribeForm");
  const subscribeEmail = document.getElementById("subscribeEmail");
  const subscribeMsg = document.getElementById("subscribeMsg");

  subscribeForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const email = subscribeEmail.value.trim();
    const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

    subscribeMsg.style.display = "block";
    if (!validEmail) {
      subscribeMsg.style.color = "#c0392b";
      subscribeMsg.textContent = "Please enter a valid email address.";
      return;
    }
    // TODO: replace with a real POST to /api/newsletter/subscribe
    subscribeMsg.style.color = "#2fae5c";
    subscribeMsg.textContent = `Thanks! ${email} has been subscribed.`;
    subscribeForm.reset();
  });

  /* ---------- CLOSE ALL-CATEGORIES PANEL WHEN CLICKING OUTSIDE ---------- */
  document.addEventListener("click", (e) => {
    if (
      allCatPanel.classList.contains("open") &&
      !allCatPanel.contains(e.target) &&
      !allCatBtn.contains(e.target)
    ) {
      allCatPanel.classList.remove("open");
    }
  });

});
