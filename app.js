// =========================================================
// 1. HOME PAGE (index.html)
// =========================================================
const homeApiBadge = document.querySelector("#home-api-badge");
if (homeApiBadge) {
  async function loadHomeFx() {
    try {
      const res = await fetch("https://api.frankfurter.app/latest?from=USD&to=EUR");
      const data = await res.json();
      homeApiBadge.textContent = `FX: 1 USD = ${data.rates.EUR} EUR`;
    } catch (err) {
      homeApiBadge.textContent = "FX feed unavailable";
    }
  }
  loadHomeFx();
}

// =========================================================
// 2. CREATE EVENT PAGE (create-event.html)
// =========================================================
const createEventForm = document.querySelector("#create-event-form");
if (createEventForm) {
  const createApiBadge = document.querySelector("#create-api-badge");
  const coverInput = document.querySelector("#event-cover");
  const coverFilename = document.querySelector("#cover-filename");
  const eventNameInput = document.querySelector("#event-name");
  const eventCategorySelect = document.querySelector("#event-category");
  const eventDateInput = document.querySelector("#event-date");
  const eventTimeInput = document.querySelector("#event-time");
  const eventLocationInput = document.querySelector("#event-location");
  const eventDescInput = document.querySelector("#event-description");
  const createError = document.querySelector("#create-error");
  const createSuccess = document.querySelector("#create-success");

  async function loadCreateWeather() {
    try {
      const res = await fetch(
        "https://api.open-meteo.com/v1/forecast?latitude=30.0444&longitude=31.2357&current=temperature_2m"
      );
      const data = await res.json();
      createApiBadge.textContent = `Cairo: ${Math.round(data.current.temperature_2m)}°C`;
    } catch (err) {
      createApiBadge.textContent = "Weather unavailable";
    }
  }

  coverInput.addEventListener("change", () => {
    coverFilename.textContent = coverInput.files[0]
      ? coverInput.files[0].name
      : "No image selected";
  });

  createEventForm.addEventListener("submit", (e) => {
    e.preventDefault();
    createError.classList.add("hidden");
    createSuccess.classList.add("hidden");

    const title = eventNameInput.value.trim();
    const category = eventCategorySelect.value;
    const date = eventDateInput.value;
    const time = eventTimeInput.value;
    const location = eventLocationInput.value.trim();
    const description = eventDescInput.value.trim();

    if (!title || !category || !date || !time || !location || !description) {
      createError.textContent = "Please fill in all required (*) event fields.";
      createError.classList.remove("hidden");
      return;
    }

    const todayStr = new Date().toISOString().split("T")[0];
    if (date < todayStr) {
      createError.textContent = "Past dates are not allowed. Please choose today or a future date.";
      createError.classList.remove("hidden");
      return;
    }

    const savedEvents = JSON.parse(localStorage.getItem("eventease_events") || "[]");
    savedEvents.push({ title, category, date, time, location, description });
    localStorage.setItem("eventease_events", JSON.stringify(savedEvents));

    createSuccess.textContent = `Event "${title}" created! Redirecting to Event Details...`;
    createSuccess.classList.remove("hidden");

    setTimeout(() => {
      window.location.href = `event-details.html?event=${encodeURIComponent(title)}`;
    }, 900);
  });

  loadCreateWeather();
}

// =========================================================
// 3. EVENT DISCOVERY PAGE (discover.html)
// =========================================================
const eventsGrid = document.querySelector("#events-grid");
if (eventsGrid) {
  const weatherBadge = document.querySelector("#weather-badge");
  const searchInput = document.querySelector("#search-input");
  const searchBtn = document.querySelector("#search-btn");
  const categorySelect = document.querySelector("#category-select");
  const emptyState = document.querySelector("#empty-state");

  // Also append any events newly created on create-event.html
  const storedEvents = JSON.parse(localStorage.getItem("eventease_events") || "[]");
  storedEvents.forEach((ev) => {
    const article = document.createElement("article");
    article.className = "event-card";
    article.dataset.category = ev.category;
    article.dataset.title = ev.title;
    article.innerHTML = `
      <div class="event-thumb"></div>
      <div class="event-info">
        <h2>${ev.title}</h2>
        <p class="event-meta">${ev.date} | ${ev.location} | ${ev.category}</p>
        <a href="event-details.html?event=${encodeURIComponent(ev.title)}" class="btn btn-secondary">View Details</a>
      </div>
    `;
    eventsGrid.appendChild(article);
  });

  async function loadDiscoverWeather() {
    try {
      const res = await fetch(
        "https://api.open-meteo.com/v1/forecast?latitude=30.0444&longitude=31.2357&current=temperature_2m,wind_speed_10m"
      );
      const data = await res.json();
      const temp = Math.round(data.current.temperature_2m);
      const wind = Math.round(data.current.wind_speed_10m);
      weatherBadge.textContent = `Cairo: ${temp}°C · Wind ${wind} km/h`;
    } catch (err) {
      weatherBadge.textContent = "Weather unavailable";
    }
  }

  function filterEvents() {
    const query = searchInput.value.trim().toLowerCase();
    const selectedCategory = categorySelect.value;
    const allCards = document.querySelectorAll(".event-card");
    let visibleCount = 0;

    allCards.forEach((card) => {
      const title = card.dataset.title.toLowerCase();
      const category = card.dataset.category;
      const matchesSearch = title.includes(query);
      const matchesCategory = selectedCategory === "all" || category === selectedCategory;

      if (matchesSearch && matchesCategory) {
        card.classList.remove("hidden");
        visibleCount += 1;
      } else {
        card.classList.add("hidden");
      }
    });

    if (visibleCount === 0) {
      emptyState.classList.remove("hidden");
    } else {
      emptyState.classList.add("hidden");
    }
  }

  searchInput.addEventListener("input", filterEvents);
  searchBtn.addEventListener("click", filterEvents);
  categorySelect.addEventListener("change", filterEvents);
  loadDiscoverWeather();
}

// =========================================================
// 4. GUEST MANAGEMENT PAGE (guests.html)
// =========================================================
const guestForm = document.querySelector("#guest-form");
if (guestForm) {
  const guestApiBadge = document.querySelector("#guest-api-badge");
  const nameInput = document.querySelector("#guest-name");
  const emailInput = document.querySelector("#guest-email");
  const sampleBtn = document.querySelector("#sample-guest-btn");
  const guestError = document.querySelector("#guest-error");
  const guestListEl = document.querySelector("#guest-list");
  const attendingCountEl = document.querySelector("#attending-count");

  let guests = [
    { name: "Guest A", email: "guest.a@example.com", status: "Attending" },
    { name: "Guest B", email: "guest.b@example.com", status: "Pending" },
    { name: "Guest C", email: "guest.c@example.com", status: "Declined" }
  ];
  let fetchedSample = null;

  async function loadSampleGuest() {
    try {
      const res = await fetch("https://randomuser.me/api/");
      const data = await res.json();
      const person = data.results[0];
      fetchedSample = {
        name: `${person.name.first} ${person.name.last}`,
        email: person.email
      };
      guestApiBadge.textContent = `Live Sample: ${fetchedSample.name}`;
    } catch (err) {
      guestApiBadge.textContent = "Sample API unavailable";
    }
  }

  function renderGuests() {
    guestListEl.innerHTML = "";
    let attending = 0;

    guests.forEach((guest, index) => {
      if (guest.status === "Attending") attending += 1;

      const item = document.createElement("div");
      item.className = "list-item";
      item.innerHTML = `
        <div>
          <strong>${guest.name}</strong>
          <span class="muted">(${guest.email})</span>
        </div>
        <div style="display:flex; gap:10px; align-items:center;">
          <span class="status-pill">${guest.status}</span>
          <select data-index="${index}" class="rsvp-select" aria-label="Change RSVP">
            <option value="Attending" ${guest.status === "Attending" ? "selected" : ""}>Attending</option>
            <option value="Pending" ${guest.status === "Pending" ? "selected" : ""}>Pending</option>
            <option value="Declined" ${guest.status === "Declined" ? "selected" : ""}>Declined</option>
          </select>
        </div>
      `;
      guestListEl.appendChild(item);
    });

    attendingCountEl.textContent = attending;
  }

  sampleBtn.addEventListener("click", () => {
    if (fetchedSample) {
      nameInput.value = fetchedSample.name;
      emailInput.value = fetchedSample.email;
      loadSampleGuest();
    }
  });

  guestForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = nameInput.value.trim();
    const email = emailInput.value.trim().toLowerCase();
    guestError.classList.add("hidden");

    if (!name || !email || !email.includes("@")) {
      guestError.textContent = "Please enter a valid guest name and email address.";
      guestError.classList.remove("hidden");
      return;
    }

    if (guests.some((g) => g.email.toLowerCase() === email)) {
      guestError.textContent = "Duplicate warning: this email is already on the guest list.";
      guestError.classList.remove("hidden");
      return;
    }

    guests.push({ name, email, status: "Pending" });
    nameInput.value = "";
    emailInput.value = "";
    renderGuests();
  });

  guestListEl.addEventListener("change", (e) => {
    if (e.target.classList.contains("rsvp-select")) {
      const idx = Number(e.target.dataset.index);
      if (!guests[idx]) {
        guestError.textContent = "Error: guest no longer exists on the list.";
        guestError.classList.remove("hidden");
        return;
      }
      guests[idx].status = e.target.value;
      renderGuests();
    }
  });

  loadSampleGuest();
  renderGuests();
}

// =========================================================
// 5. BUDGET PLANNER PAGE (budget.html)
// =========================================================
const expenseForm = document.querySelector("#expense-form");
if (expenseForm) {
  const budgetApiBadge = document.querySelector("#budget-api-badge");
  const budgetInput = document.querySelector("#budget-input");
  const saveBudgetBtn = document.querySelector("#save-budget-btn");
  const expenseDesc = document.querySelector("#expense-desc");
  const expenseAmount = document.querySelector("#expense-amount");
  const totalBudgetEl = document.querySelector("#total-budget-display");
  const spentEl = document.querySelector("#spent-display");
  const remainingEl = document.querySelector("#remaining-display");
  const budgetError = document.querySelector("#budget-error");
  const overBudgetWarning = document.querySelector("#over-budget-warning");
  const expensesListEl = document.querySelector("#expenses-list");

  let totalBudget = 0;
  let expenses = [];

  async function loadBudgetFx() {
    try {
      const res = await fetch("https://api.frankfurter.app/latest?from=USD&to=EUR");
      const data = await res.json();
      budgetApiBadge.textContent = `1 USD = ${data.rates.EUR} EUR`;
    } catch (err) {
      budgetApiBadge.textContent = "FX rate unavailable";
    }
  }

  function renderBudget() {
    const spent = expenses.reduce((sum, item) => sum + item.amount, 0);
    const remaining = totalBudget - spent;

    totalBudgetEl.textContent = `$ ${totalBudget.toFixed(2)}`;
    spentEl.textContent = `$ ${spent.toFixed(2)}`;
    remainingEl.textContent = `$ ${remaining.toFixed(2)}`;

    if (remaining < 0) {
      overBudgetWarning.classList.remove("hidden");
      remainingEl.style.color = "#b91c1c";
    } else {
      overBudgetWarning.classList.add("hidden");
      remainingEl.style.color = "#0f172a";
    }

    expensesListEl.innerHTML = "";
    expenses.forEach((exp) => {
      const row = document.createElement("div");
      row.className = "list-item";
      row.innerHTML = `<strong>${exp.desc}</strong><span>$ ${exp.amount.toFixed(2)}</span>`;
      expensesListEl.appendChild(row);
    });
  }

  saveBudgetBtn.addEventListener("click", () => {
    const val = Number(budgetInput.value);
    budgetError.classList.add("hidden");

    if (budgetInput.value.trim() === "" || Number.isNaN(val) || val <= 0) {
      budgetError.textContent = "Please enter a positive budget amount.";
      budgetError.classList.remove("hidden");
      return;
    }

    totalBudget = val;
    renderBudget();
  });

  expenseForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const desc = expenseDesc.value.trim();
    const amt = Number(expenseAmount.value);
    budgetError.classList.add("hidden");

    if (!desc || Number.isNaN(amt) || amt <= 0) {
      budgetError.textContent = "Enter a description and a positive expense amount.";
      budgetError.classList.remove("hidden");
      return;
    }

    expenses.push({ desc, amount: amt });
    expenseDesc.value = "";
    expenseAmount.value = "";
    renderBudget();
  });

  loadBudgetFx();
  renderBudget();
}

// =========================================================
// 6. EVENT SCHEDULE PAGE (schedule.html)
// =========================================================
const agendaForm = document.querySelector("#agenda-form");
if (agendaForm) {
  const scheduleApiBadge = document.querySelector("#schedule-api-badge");
  const activityNameInput = document.querySelector("#activity-name");
  const startTimeInput = document.querySelector("#start-time");
  const endTimeInput = document.querySelector("#end-time");
  const activityDescInput = document.querySelector("#activity-desc");
  const scheduleError = document.querySelector("#schedule-error");
  const agendaListEl = document.querySelector("#agenda-list");
  const detailBox = document.querySelector("#selected-activity-detail");

  let activities = [
    { title: "Welcome & check-in", start: "09:00", end: "10:00", desc: "Badge pickup and coffee." },
    { title: "Opening session", start: "10:00", end: "11:30", desc: "Keynote introduction." },
    { title: "Breakout activity", start: "11:30", end: "13:00", desc: "Group track sessions." }
  ];

  async function loadLiveClock() {
    try {
      const res = await fetch("https://worldtimeapi.org/api/timezone/Africa/Cairo");
      const data = await res.json();
      scheduleApiBadge.textContent = `Cairo Time: ${data.datetime.slice(11, 16)}`;
    } catch (err) {
      scheduleApiBadge.textContent = "Live clock unavailable";
    }
  }

  function renderAgenda() {
    activities.sort((a, b) => a.start.localeCompare(b.start));
    agendaListEl.innerHTML = "";

    if (activities.length === 0) {
      agendaListEl.innerHTML = `<p class="muted">No activities scheduled</p>`;
      return;
    }

    activities.forEach((act) => {
      const row = document.createElement("div");
      row.className = "list-item";
      row.style.cursor = "pointer";
      row.innerHTML = `
        <div><strong>${act.start}</strong> — ${act.title}</div>
        <span class="muted">${act.start} to ${act.end}</span>
      `;
      row.addEventListener("click", () => {
        detailBox.textContent = `${act.title} (${act.start} – ${act.end}): ${act.desc || "No description provided."}`;
      });
      agendaListEl.appendChild(row);
    });
  }

  agendaForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const title = activityNameInput.value.trim();
    const start = startTimeInput.value;
    const end = endTimeInput.value;
    const desc = activityDescInput.value.trim();
    scheduleError.classList.add("hidden");

    if (!title) {
      scheduleError.textContent = "Activity title cannot be empty.";
      scheduleError.classList.remove("hidden");
      return;
    }

    if (!start || !end || end <= start) {
      scheduleError.textContent = "End time must be later than start time.";
      scheduleError.classList.remove("hidden");
      return;
    }

    activities.push({ title, start, end, desc });
    activityNameInput.value = "";
    startTimeInput.value = "";
    endTimeInput.value = "";
    activityDescInput.value = "";
    renderAgenda();
  });

  loadLiveClock();
  renderAgenda();
}

// =========================================================
// 7. EVENT DASHBOARD PAGE (dashboard.html)
// =========================================================
const dashboardEventsEl = document.querySelector("#dashboard-events");
if (dashboardEventsEl) {
  const dashboardApiBadge = document.querySelector("#dashboard-api-badge");
  const upcomingCountEl = document.querySelector("#dash-upcoming-count");
  const totalGuestsEl = document.querySelector("#dash-total-guests");
  const attendingGuestsEl = document.querySelector("#dash-attending-guests");

  const baseEvents = [
    { title: "Music Festival", date: "2026-12-20", guests: 50, attending: 38 },
    { title: "Tech Workshop", date: "2026-12-28", guests: 40, attending: 30 },
    { title: "Sports Day", date: "2027-01-10", guests: 30, attending: 18 }
  ];

  const createdEvents = JSON.parse(localStorage.getItem("eventease_events") || "[]").map((e) => ({
    title: e.title,
    date: e.date,
    guests: 0,
    attending: 0
  }));

  const upcomingEvents = [...baseEvents, ...createdEvents].sort((a, b) =>
    a.date.localeCompare(b.date)
  );

  async function loadDashboardWeather() {
    try {
      const res = await fetch(
        "https://api.open-meteo.com/v1/forecast?latitude=30.0444&longitude=31.2357&current=temperature_2m"
      );
      const data = await res.json();
      dashboardApiBadge.textContent = `Venue Weather: ${Math.round(data.current.temperature_2m)}°C`;
    } catch (err) {
      dashboardApiBadge.textContent = "Weather unavailable";
    }
  }

  function renderDashboard() {
    if (upcomingEvents.length === 0) {
      upcomingCountEl.textContent = "00";
      totalGuestsEl.textContent = "0";
      attendingGuestsEl.textContent = "0";
      dashboardEventsEl.innerHTML = `<p class="muted">No upcoming events</p>`;
      return;
    }

    upcomingCountEl.textContent = String(upcomingEvents.length).padStart(2, "0");
    totalGuestsEl.textContent = upcomingEvents.reduce((s, e) => s + (e.guests || 0), 0);
    attendingGuestsEl.textContent = upcomingEvents.reduce((s, e) => s + (e.attending || 0), 0);

    dashboardEventsEl.innerHTML = "";
    upcomingEvents.forEach((ev) => {
      const row = document.createElement("div");
      row.className = "list-item";
      row.innerHTML = `
        <div>
          <strong>${ev.title}</strong>
          <span class="muted">(${ev.date})</span>
        </div>
        <a href="event-details.html?event=${encodeURIComponent(ev.title)}" class="btn btn-secondary">View Details</a>
      `;
      dashboardEventsEl.appendChild(row);
    });
  }

  loadDashboardWeather();
  renderDashboard();
}

// =========================================================
// 8. WEATHER & VENUE INFORMATION PAGE (weather.html)
// =========================================================
const checkWeatherBtn = document.querySelector("#check-weather-btn");
if (checkWeatherBtn) {
  const weatherTitleBadge = document.querySelector("#weather-title-badge");
  const venueSelect = document.querySelector("#venue-select");
  const eventDateInput = document.querySelector("#event-date-input");
  const statusMsg = document.querySelector("#weather-status-msg");
  const venueTemp = document.querySelector("#venue-temp");
  const venueConditions = document.querySelector("#venue-conditions");

  const coords = {
    cairo: { name: "Cairo", lat: 30.0444, lon: 31.2357 },
    alexandria: { name: "Alexandria", lat: 31.2001, lon: 29.9187 },
    giza: { name: "Giza", lat: 30.0131, lon: 31.2089 }
  };

  async function fetchVenueWeather(locKey) {
    const loc = coords[locKey];
    if (!loc) return;

    statusMsg.textContent = "Loading weather data...";
    statusMsg.className = "muted";

    try {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${loc.lat}&longitude=${loc.lon}&current=temperature_2m,wind_speed_10m`;
      const res = await fetch(url);
      const data = await res.json();
      const temp = `${Math.round(data.current.temperature_2m)}°C`;
      const cond = `Wind ${Math.round(data.current.wind_speed_10m)} km/h`;

      venueTemp.textContent = temp;
      venueConditions.textContent = cond;
      weatherTitleBadge.textContent = `${loc.name}: ${temp}`;
      statusMsg.textContent = `Showing live data for ${loc.name}.`;
    } catch (err) {
      statusMsg.textContent = "Unable to load weather right now. Please try again.";
      statusMsg.className = "error-text";
      weatherTitleBadge.textContent = "Weather error";
    }
  }

  checkWeatherBtn.addEventListener("click", () => {
    const locKey = venueSelect.value;
    if (!locKey) {
      statusMsg.textContent = "Please choose an event location first.";
      statusMsg.className = "warning-text";
      return;
    }

    if (eventDateInput.value) {
      const chosenDate = new Date(eventDateInput.value);
      const today = new Date();
      const diffDays = (chosenDate - today) / (1000 * 60 * 60 * 24);
      if (diffDays > 14) {
        statusMsg.textContent = "Forecast not available yet for dates beyond 14 days.";
        statusMsg.className = "warning-text";
      }
    }

    fetchVenueWeather(locKey);
  });

  fetchVenueWeather("cairo");
}

// =========================================================
// 9. EVENT DETAILS PAGE (event-details.html)
// =========================================================
const detailTitle = document.querySelector("#detail-title");
if (detailTitle) {
  const detailsApiBadge = document.querySelector("#details-api-badge");
  const detailCategory = document.querySelector("#detail-category");
  const detailDatetime = document.querySelector("#detail-datetime");
  const detailLocation = document.querySelector("#detail-location");
  const detailDescription = document.querySelector("#detail-description");

  const params = new URLSearchParams(window.location.search);
  const eventName = params.get("event");

  if (eventName) {
    detailTitle.textContent = eventName;
    const savedEvents = JSON.parse(localStorage.getItem("eventease_events") || "[]");
    const match = savedEvents.find((e) => e.title === eventName);
    if (match) {
      detailCategory.textContent = match.category;
      detailDatetime.textContent = `${match.date} at ${match.time}`;
      detailLocation.textContent = match.location;
      detailDescription.textContent = match.description;
    }
  }

  const detailImg = document.querySelector("#detail-image");
  if (detailImg && eventName) {
    const images = {
      "Music Festival": "https://images.unsplash.com/photo-1506157786151-b8491531f063?auto=format&fit=crop&w=800&q=80",
      "Tech Workshop": "https://images.unsplash.com/photo-1531482615713-2afd69097998?auto=format&fit=crop&w=800&q=80",
      "Sports Day": "https://images.unsplash.com/photo-1517649763962-0c623066013b?auto=format&fit=crop&w=800&q=80",
      "Art Exhibition": "https://images.unsplash.com/photo-1531058020387-3be344559be6?auto=format&fit=crop&w=800&q=80"
    };
    if (images[eventName]) {
      detailImg.src = images[eventName];
    }
  }

  async function loadDetailsWeather() {
    try {
      const res = await fetch(
        "https://api.open-meteo.com/v1/forecast?latitude=30.0444&longitude=31.2357&current=temperature_2m"
      );
      const data = await res.json();
      detailsApiBadge.textContent = `Venue: ${Math.round(data.current.temperature_2m)}°C`;
    } catch (err) {
      detailsApiBadge.textContent = "Weather unavailable";
    }
  }

  loadDetailsWeather();
}