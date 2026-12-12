/* =========================================================
   Feya Beauty Salon — site settings & interactions
   ========================================================= */

/* ---------- SETTINGS: edit these ---------- */
const SETTINGS = {
  // WhatsApp number in international format: digits only, no "+", no spaces.
  // Example: +971 50 342 9155 is written as "971503429155".
  // (Keep this on line 10, the README points here.)
  whatsappNumber: "971503429155",

  // Days the salon is closed (0 = Sunday, 1 = Monday ... 6 = Saturday). The booking form won't accept these.
  closedDays: [1],

  // Welcome offer popup
  offer: {
    enabled: true,          // set to false to switch the popup off
    percent: 20,            // discount shown, e.g. 10 or 20
    code: "FEYA20",         // code customers send you on WhatsApp
    delaySeconds: 10,       // wait this long before showing the popup
    hideForDays: 7,         // after closing, don't show again on that device for this many days
    // Number check with your Google Sheet (see google-sheet/SETUP.md). Paste the web app address
    // ending in /exec between the quotes. Empty = no check, the popup goes straight to WhatsApp.
    sheetUrl: "https://script.google.com/macros/s/AKfycbyCVRa8eG9cci4k0qHZsdcQQg8EOlFjn0-SPE589S5CjsRv7jdNvIysqYsIbDf92LZZiw/exec",
  },
};
/* ------------------------------------------ */

document.documentElement.classList.remove("no-js");

function whatsappLink(message) {
  return "https://wa.me/" + SETTINGS.whatsappNumber + "?text=" + encodeURIComponent(message);
}

// All WhatsApp buttons
document.querySelectorAll(".js-whatsapp").forEach((el) => {
  el.href = whatsappLink(el.dataset.message || "Hello Feya Beauty Salon!");
  el.target = "_blank";
  el.rel = "noopener";
});

// Header background on scroll
const header = document.querySelector(".site-header");
const onScroll = () => header.classList.toggle("is-scrolled", window.scrollY > 20);
onScroll();
window.addEventListener("scroll", onScroll, { passive: true });

// Mobile menu
const toggle = document.querySelector(".nav-toggle");
const nav = document.getElementById("main-nav");
function setMenu(open) {
  nav.classList.toggle("is-open", open);
  toggle.setAttribute("aria-expanded", String(open));
  toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  document.body.classList.toggle("menu-open", open);
}
toggle.addEventListener("click", () => setMenu(!nav.classList.contains("is-open")));
nav.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => setMenu(false)));
header.querySelector(".logo").addEventListener("click", () => setMenu(false)); // logo goes back to the top, also from the open menu
document.addEventListener("keydown", (e) => { if (e.key === "Escape") setMenu(false); });

// Scroll reveal animations
const revealEls = document.querySelectorAll(".reveal");
if ("IntersectionObserver" in window) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        io.unobserve(entry.target);
        // once it has appeared, drop the stagger delay so hover effects respond instantly
        entry.target.addEventListener("transitionend", () => { entry.target.style.transitionDelay = ""; }, { once: true });
      }
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
  revealEls.forEach((el, i) => {
    // small stagger for items that sit side by side
    el.style.transitionDelay = (i % 4) * 70 + "ms";
    io.observe(el);
  });
} else {
  revealEls.forEach((el) => el.classList.add("is-visible"));
}

// Service category tabs
const tabs = document.querySelectorAll(".tab");
function activateTab(tab) {
  tabs.forEach((t) => {
    const active = t === tab;
    t.classList.toggle("is-active", active);
    t.setAttribute("aria-selected", String(active));
    t.tabIndex = active ? 0 : -1;
    const panel = document.getElementById(t.getAttribute("aria-controls"));
    panel.hidden = !active;
    panel.classList.toggle("is-active", active);
  });
}
tabs.forEach((tab, i) => {
  tab.addEventListener("click", () => activateTab(tab));
  tab.addEventListener("keydown", (e) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    const next = tabs[(i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length];
    activateTab(next);
    next.focus();
  });
});

// Fill the booking "Service" dropdown from the services list and packages
const select = document.getElementById("b-service");
tabs.forEach((tab) => {
  const group = document.createElement("optgroup");
  group.label = tab.textContent;
  document.querySelectorAll("#" + tab.getAttribute("aria-controls") + " .service h3").forEach((h) => {
    group.appendChild(new Option(h.textContent, h.textContent));
  });
  select.appendChild(group);
});
const pkgGroup = document.createElement("optgroup");
pkgGroup.label = "Bridal & Party Packages";
document.querySelectorAll(".js-package").forEach((btn) => {
  pkgGroup.appendChild(new Option(btn.dataset.package, btn.dataset.package));
  // "Enquire" buttons pre-select their package in the form
  btn.addEventListener("click", () => { select.value = btn.dataset.package; });
});
select.appendChild(pkgGroup);
select.appendChild(new Option("Other / not sure", "Other / not sure"));

// Booking form: no past dates
const dateInput = document.getElementById("b-date");
const today = new Date();
today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
dateInput.min = today.toISOString().split("T")[0];
dateInput.addEventListener("change", () => {
  const closed = dateInput.value && SETTINGS.closedDays.includes(new Date(dateInput.value + "T00:00").getDay());
  dateInput.classList.toggle("is-invalid", !!closed);
  errorBox.textContent = "Sorry, we're closed on Mondays. Please choose another day (Tuesday – Sunday).";
  errorBox.hidden = !closed;
});

// Booking form: send to WhatsApp
const form = document.getElementById("booking-form");
const errorBox = document.getElementById("form-error");
form.addEventListener("submit", (e) => {
  e.preventDefault();
  const fields = ["b-name", "b-phone", "b-service", "b-date", "b-time"].map((id) => document.getElementById(id));
  let valid = true;
  fields.forEach((f) => {
    const ok = f.value.trim() !== "";
    f.classList.toggle("is-invalid", !ok);
    if (!ok) valid = false;
  });
  if (!valid) {
    errorBox.textContent = "Please fill in your name, phone, service, date and time.";
    errorBox.hidden = false;
    return;
  }

  const day = new Date(dateInput.value + "T00:00").getDay();
  if (SETTINGS.closedDays.includes(day)) {
    dateInput.classList.add("is-invalid");
    errorBox.textContent = "Sorry, we're closed on Mondays. Please choose another day (Tuesday – Sunday).";
    errorBox.hidden = false;
    return;
  }
  errorBox.hidden = true;

  const [name, phone, service, date, time] = fields.map((f) => f.value.trim());
  const niceDate = new Date(date + "T00:00").toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
  const notes = document.getElementById("b-notes").value.trim();

  const message =
    "Hello Feya Beauty Salon, I'd like to book an appointment.\n\n" +
    "Name: " + name + "\n" +
    "Phone: " + phone + "\n" +
    "Service: " + service + "\n" +
    "Date: " + niceDate + "\n" +
    "Time: " + time +
    (notes ? "\nNotes: " + notes : "");

  window.open(whatsappLink(message), "_blank", "noopener");
});

// Welcome offer popup
(function () {
  const o = SETTINGS.offer;
  const popup = document.getElementById("offer");
  if (!o || !o.enabled || !popup) return;

  const KEY = "feyaOfferClosedAt";
  const read = () => { try { return Number(localStorage.getItem(KEY)) || 0; } catch (e) { return 0; } };
  const save = () => { try { localStorage.setItem(KEY, String(Date.now())); } catch (e) {} };

  popup.querySelectorAll(".js-offer-percent").forEach((el) => (el.textContent = o.percent));
  popup.querySelectorAll(".js-offer-code").forEach((el) => (el.textContent = o.code));

  const cta = document.getElementById("offer-cta");
  cta.href = whatsappLink(
    "Hi Feya Beauty Salon! I'd like to claim my " + o.percent + "% welcome offer (code " + o.code + "). " +
    "I'm happy to receive offers from you on WhatsApp."
  );
  cta.target = "_blank";
  cta.rel = "noopener";

  // Someone who has claimed on this device doesn't see the popup again
  const CLAIMED_KEY = "feyaOfferClaimed";
  const hasClaimed = () => { try { return localStorage.getItem(CLAIMED_KEY) === "1"; } catch (e) { return false; } };
  const setClaimed = () => { try { localStorage.setItem(CLAIMED_KEY, "1"); } catch (e) {} };
  if (o.sheetUrl) setUpNumberCheck();

  // Asks for the visitor's number and checks it in the Google Sheet before giving a code
  function setUpNumberCheck() {
    const form = document.getElementById("offer-form");
    const phone = document.getElementById("offer-phone");
    const consent = document.getElementById("offer-consent");
    const submit = document.getElementById("offer-submit");
    const error = document.getElementById("offer-error");
    const text = document.getElementById("offer-text");

    cta.hidden = true;
    form.hidden = false;
    document.getElementById("offer-fixed-code").hidden = true;
    text.textContent = "Enter your WhatsApp number to get your personal discount code.";

    function showError(message, withLink) {
      error.textContent = message;
      if (withLink) {
        const link = document.createElement("a");
        link.href = whatsappLink("Hello Feya Beauty Salon, I have a question about the welcome offer.");
        link.target = "_blank";
        link.rel = "noopener";
        link.textContent = "Message us on WhatsApp";
        error.append(" ", link);
      }
      error.hidden = false;
      phone.classList.toggle("is-invalid", !withLink);
    }

    // Lets visitors type a foreign number without the +: 44 7700 900123 becomes +447700900123.
    // Also drops the extra 0 some people add after the country code, as in +44 (0)7700 900123,
    // so both ways of writing it count as the same number. UAE numbers are sent as typed.
    function withCountryCode(typed) {
      const all = typed.replace(/\D/g, "");
      const digits = all.replace(/^00/, "");
      const marked = typed.trim().charAt(0) === "+" || digits !== all;
      if (digits.startsWith("971")) return typed;
      if (!marked && (digits.startsWith("0") || digits.length < 11)) return typed;
      return "+" + digits.replace(/^(20|33|44|49|880|91|92|94|962|966)0/, "$1");
    }

    phone.addEventListener("input", () => { error.hidden = true; phone.classList.remove("is-invalid"); });

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (submit.disabled) return;
      error.hidden = true;
      if (phone.value.replace(/\D/g, "").length < 8) {
        showError("Please enter your full WhatsApp number, for example 050 123 4567.");
        return;
      }

      submit.disabled = true;
      submit.textContent = "Checking…";
      let answer = { status: "error" };
      const timer = new AbortController();
      const timeout = setTimeout(() => timer.abort(), 20000);
      try {
        // Sent as plain text on purpose: Google's script addresses don't accept a JSON header
        const response = await fetch(o.sheetUrl, {
          method: "POST",
          body: JSON.stringify({ phone: withCountryCode(phone.value), offers: consent.checked }),
          signal: timer.signal,
        });
        answer = await response.json();
      } catch (err) { /* stays "error" */ }
      clearTimeout(timeout);
      submit.disabled = false;
      submit.textContent = "Get my code";

      if (answer.status === "new") {
        setClaimed();
        form.hidden = true;
        const code = document.createElement("strong");
        code.className = "offer-code-big";
        code.textContent = answer.code;
        text.replaceChildren("Your personal code is", code, "Send it to us on WhatsApp from the same number to book your visit.");
        cta.href = whatsappLink(
          "Hi Feya Beauty Salon! I'd like to claim my " + o.percent + "% welcome offer.\n" +
          "My code: " + answer.code +
          (consent.checked ? "\nI'm happy to receive offers from you on WhatsApp." : "")
        );
        cta.hidden = false;
        cta.focus({ preventScroll: true });
      } else if (answer.status === "used") {
        showError("This number has already claimed the welcome offer. Lost your code?", true);
      } else if (answer.status === "invalid") {
        showError("That number doesn't look right. If it's from outside the UAE, start with the country code, for example +44 7700 900123.");
      } else {
        showError("Sorry, we couldn't check your number just now.", true);
      }
    });
  }

  let lastFocus = null;
  function open() {
    if (nav.classList.contains("is-open")) return; // don't interrupt the mobile menu
    lastFocus = document.activeElement;
    popup.hidden = false;
    document.body.classList.add("offer-open");
    requestAnimationFrame(() => requestAnimationFrame(() => popup.classList.add("is-open")));
    popup.querySelector(".offer-close").focus({ preventScroll: true });
  }
  function close() {
    save();
    popup.classList.remove("is-open");
    document.body.classList.remove("offer-open");
    setTimeout(() => { popup.hidden = true; }, 450);
    if (lastFocus) lastFocus.focus({ preventScroll: true });
  }

  popup.querySelectorAll("[data-close]").forEach((el) => el.addEventListener("click", close));
  cta.addEventListener("click", () => { setClaimed(); close(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !popup.hidden) close(); });

  const recentlyClosed = Date.now() - read() < o.hideForDays * 24 * 60 * 60 * 1000;
  if (!recentlyClosed && !hasClaimed()) setTimeout(open, o.delaySeconds * 1000);

  window.feyaShowOffer = open; // for testing: run feyaShowOffer() in the browser console
})();

// Bridal section: the photo, heading and dark card change together.
// Computers: pointing at (or tabbing to) a card; leaving the cards brings back the bridal look.
// Phones and tablets: tapping a card, or the Party / Bridal / Henna buttons above the photo.
(function () {
  const packages = document.querySelector(".packages");
  const items = document.querySelectorAll(".bridal-image img[data-photo], .bridal-copy [data-photo]");
  if (!packages || !items.length) return;

  const cards = packages.querySelectorAll(".package[data-photo]");
  const lookTabs = document.querySelectorAll(".look-tab");

  function showPhoto(name) {
    items.forEach((el) => {
      el.classList.toggle("is-shown", el.dataset.photo === name);
    });
    // the dark highlight moves to the matching card
    cards.forEach((card) => {
      card.classList.toggle("is-active", card.dataset.photo === name);
    });
    lookTabs.forEach((tab) => {
      tab.classList.toggle("is-active", tab.dataset.look === name);
      tab.setAttribute("aria-pressed", String(tab.dataset.look === name));
    });
  }

  // Same condition as the .look-tabs rule in style.css
  const tapLayout = window.matchMedia("(hover: none), (max-width: 899px)");
  let resting = "bridal"; // the look shown when no card is being pointed at
  function choose(name) {
    resting = name;
    showPhoto(name);
  }

  lookTabs.forEach((tab) => tab.addEventListener("click", () => choose(tab.dataset.look)));

  cards.forEach((card) => {
    const name = card.dataset.photo;
    // Mouse only. Reacting to a finger here makes iPhones ignore the first tap on "Enquire".
    card.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") showPhoto(name); });
    card.addEventListener("focusin", (e) => { if (e.target.matches(":focus-visible")) showPhoto(name); });
    card.addEventListener("click", (e) => {
      if (!tapLayout.matches) return;
      choose(name);
      if (e.target.closest("a")) return; // "Enquire" goes to the booking form
      // the photo is above the cards, so glide up to it if it's out of view
      const photo = document.querySelector(".bridal-image").getBoundingClientRect();
      if (photo.top + photo.height / 2 < header.offsetHeight) {
        document.querySelector(".look-tabs").scrollIntoView({ block: "start" });
      }
    });
  });
  packages.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") showPhoto(resting); });
  packages.addEventListener("focusout", (e) => {
    if (!packages.contains(e.relatedTarget)) showPhoto(resting);
  });
})();

// Footer year
document.getElementById("year").textContent = new Date().getFullYear();
