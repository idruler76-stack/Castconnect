// ==========================================
// CastConnect - Cloud Database API Controller
// ==========================================

const API_URL = "/api";

// --- CLOUD DATABASE INTERFACE ---
class CloudNoSQLDatabase {
  async loginUser(email, password) {
    const res = await fetch(`${API_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Failed to login");
    return data;
  }

  async registerUser(userObj) {
    const res = await fetch(`${API_URL}/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(userObj)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Failed to register");
    return data;
  }

  async getAuditions() {
    const res = await fetch(`${API_URL}/auditions`);
    if (!res.ok) throw new Error("Failed to fetch auditions");
    return await res.json();
  }

  async insertAudition(audObj) {
    const res = await fetch(`${API_URL}/auditions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(audObj)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Failed to post audition");
    return data;
  }

  async getApplicationsByActor(actorId) {
    const res = await fetch(`${API_URL}/applications/actor/${actorId}`);
    if (!res.ok) throw new Error("Failed to fetch actor applications");
    return await res.json();
  }

  async insertApplication(auditionId, actorId) {
    const res = await fetch(`${API_URL}/applications`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ auditionId, actorId })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Failed to apply");
    return data;
  }

  async getApplicationsForAudition(auditionId) {
    const res = await fetch(`${API_URL}/applications/audition/${auditionId}`);
    if (!res.ok) throw new Error("Failed to fetch applicants");
    return await res.json();
  }
}

const db = new CloudNoSQLDatabase();

// --- MATCHING ENGINE ALGORITHM ---
function calculateMatchPercentage(actor, audition) {
  if (!actor || !audition) return 0;
  
  let score = 0;
  
  // 1. Age Range Match (20%)
  const actorAge = Number(actor.age) || 0;
  const minAge = Number(audition.ageMin) || 0;
  const maxAge = Number(audition.ageMax) || 0;
  
  if (actorAge > 0 && minAge > 0 && maxAge > 0) {
    if (actorAge >= minAge && actorAge <= maxAge) {
      score += 20;
    } else {
      // Partial points: scale down based on distance (max diff of 10 years)
      const diff = actorAge < minAge ? minAge - actorAge : actorAge - maxAge;
      const points = Math.max(0, 20 - (diff / 10) * 20);
      score += isNaN(points) ? 0 : points;
    }
  } else {
    score += 20; // Default full points if requirements are not set
  }

  // 2. Height Range Match (20%)
  const actorHt = Number(actor.height) || 0;
  const minHt = Number(audition.heightMin) || 0;
  const maxHt = Number(audition.heightMax) || 0;
  
  if (actorHt > 0 && minHt > 0 && maxHt > 0) {
    if (actorHt >= minHt && actorHt <= maxHt) {
      score += 20;
    } else {
      // Partial points: scale down based on distance (max diff of 20cm)
      const diff = actorHt < minHt ? minHt - actorHt : actorHt - maxHt;
      const points = Math.max(0, 20 - (diff / 20) * 20);
      score += isNaN(points) ? 0 : points;
    }
  } else {
    score += 20; // Default full points if requirements are not set
  }

  // 3. Skin Tone Match (20%)
  const auditionSkin = String(audition.skinTone || "Any").toLowerCase();
  const actorSkin = String(actor.skinTone || "").toLowerCase();
  if (auditionSkin === "any" || auditionSkin === actorSkin || actorSkin === "") {
    score += 20;
  }

  // 4. Languages Fluency Match (20%)
  const rawAudLangs = audition.languages || [];
  const requiredLangs = Array.isArray(rawAudLangs) 
    ? rawAudLangs.map(l => String(l || "").trim().toLowerCase()).filter(Boolean) 
    : [];
    
  const rawActLangs = actor.languages || [];
  const actorLangs = Array.isArray(rawActLangs) 
    ? rawActLangs.map(l => String(l || "").trim().toLowerCase()).filter(Boolean) 
    : [];

  if (requiredLangs.length > 0) {
    if (actorLangs.length > 0) {
      let matchedLangs = 0;
      requiredLangs.forEach(lang => {
        if (actorLangs.includes(lang)) matchedLangs++;
      });
      score += (matchedLangs / requiredLangs.length) * 20;
    }
  } else {
    score += 20; // No specific language required
  }

  // 5. Experience Match (20%)
  const actorExp = Number(actor.experience) || 0;
  const minExp = Number(audition.experience) || 0;
  if (actorExp >= minExp) {
    score += 20;
  } else {
    // Partial points based on ratio
    if (minExp > 0) {
      const points = (actorExp / minExp) * 20;
      score += isNaN(points) ? 0 : points;
    } else {
      score += 20;
    }
  }

  return isNaN(score) ? 0 : Math.round(score);
}

// --- STATE MANAGER ---
let sessionUser = null;

// --- ROUTER VIEW TOGGLER ---
function showView(viewId) {
  document.querySelectorAll(".view-section").forEach(sec => {
    sec.classList.remove("active");
  });
  const targetView = document.getElementById(viewId);
  if (targetView) targetView.classList.add("active");
  
  // Smooth scroll to top on section transitions
  window.scrollTo({ top: 0, behavior: "smooth" });
}

// --- TOAST SYSTEM ---
function showToast(message, type = "info") {
  const toast = document.getElementById("toast-banner");
  const toastText = document.getElementById("toast-text");
  const toastIcon = document.getElementById("toast-icon");
  
  toastText.innerText = message;
  toast.className = `toast show toast-${type}`;
  
  if (type === "success") {
    toastIcon.innerText = "✓";
  } else if (type === "error") {
    toastIcon.innerText = "✗";
  } else {
    toastIcon.innerText = "ℹ";
  }

  setTimeout(() => {
    toast.classList.remove("show");
  }, 4000);
}

// --- APP INITIALIZER ---
document.addEventListener("DOMContentLoaded", () => {
  setupNavigation();
  setupAuthForms();
  setupDashboardForms();
  checkSessionState();
  
  // Sticky header class adder
  window.addEventListener("scroll", () => {
    const header = document.querySelector("header");
    if (window.scrollY > 50) {
      header.classList.add("scrolled");
    } else {
      header.classList.remove("scrolled");
    }
  });
});

// --- NAVIGATION ROUTING ---
function setupNavigation() {
  const logo = document.getElementById("nav-logo-link");
  const linkHome = document.getElementById("nav-home");
  const linkExplore = document.getElementById("nav-explore");
  const linkFounder = document.getElementById("nav-founder");
  const linkLoginBtn = document.getElementById("nav-login-btn");
  
  logo.addEventListener("click", () => showView("view-landing"));
  linkHome.addEventListener("click", () => showView("view-landing"));
  
  linkExplore.addEventListener("click", async () => {
    if (sessionUser) {
      if (sessionUser.role === "actor") {
        showView("view-actor-dashboard");
        await renderActorAuditions();
      } else {
        showView("view-team-dashboard");
        await renderTeamAuditions();
      }
    } else {
      showToast("Please login or register to explore casting requirements.", "info");
      showView("view-auth");
    }
  });

  linkFounder.addEventListener("click", () => {
    showView("view-landing");
    setTimeout(() => {
      document.getElementById("section-founder").scrollIntoView({ behavior: "smooth" });
    }, 200);
  });

  linkLoginBtn.addEventListener("click", async () => {
    if (sessionUser) {
      if (sessionUser.role === "actor") {
        showView("view-actor-dashboard");
        await renderActorAuditions();
      } else {
        showView("view-team-dashboard");
        await renderTeamAuditions();
      }
    } else {
      showView("view-auth");
    }
  });

  // Hero CTAs
  document.getElementById("cta-get-started").addEventListener("click", () => {
    if (sessionUser) {
      triggerDashboardRedirect();
    } else {
      showView("view-auth");
    }
  });
  
  document.getElementById("cta-learn-more").addEventListener("click", () => {
    if (sessionUser) {
      triggerDashboardRedirect();
    } else {
      showToast("Register to explore matching criteria for open roles.", "info");
      showView("view-auth");
    }
  });
  
  document.getElementById("btn-founder-contact").addEventListener("click", () => {
    showToast("Connecting to Founder REVANTH's vision portal...", "success");
  });
}

// --- SESSION MANAGER ---
function checkSessionState() {
  const cachedSession = localStorage.getItem("cc_session");
  if (cachedSession) {
    sessionUser = JSON.parse(cachedSession);
    updateNavForSession();
  }
}

function updateNavForSession() {
  const linkLoginBtn = document.getElementById("nav-login-btn");
  if (sessionUser) {
    const navUl = document.getElementById("nav-links");
    linkLoginBtn.parentElement.style.display = "none";
    
    let profileBlock = document.getElementById("nav-profile-block");
    if (!profileBlock) {
      profileBlock = document.createElement("li");
      profileBlock.id = "nav-profile-block";
      profileBlock.innerHTML = `
        <div class="user-profile-nav">
          <span class="user-role-badge badge-${sessionUser.role === 'actor' ? 'actor' : 'team'}">${sessionUser.role === 'actor' ? 'Actor' : 'Director'}</span>
          <span id="nav-username">${(sessionUser.fullName || "").split(' ')[0]}</span>
          <button class="logout-icon-btn" id="btn-logout" title="Log Out">⎋</button>
        </div>
      `;
      navUl.appendChild(profileBlock);
      document.getElementById("btn-logout").addEventListener("click", handleLogout);
    } else {
      document.getElementById("nav-username").innerText = (sessionUser.fullName || "").split(' ')[0];
      const badge = profileBlock.querySelector(".user-role-badge");
      badge.className = `user-role-badge badge-${sessionUser.role === 'actor' ? 'actor' : 'team'}`;
      badge.innerText = sessionUser.role === 'actor' ? 'Actor' : 'Director';
    }
  } else {
    const profileBlock = document.getElementById("nav-profile-block");
    if (profileBlock) profileBlock.remove();
    linkLoginBtn.parentElement.style.display = "block";
  }
}

function handleLogout() {
  sessionUser = null;
  localStorage.removeItem("cc_session");
  updateNavForSession();
  showToast("Logged out successfully.", "success");
  showView("view-landing");
}

async function triggerDashboardRedirect() {
  if (sessionUser.role === "actor") {
    showView("view-actor-dashboard");
    await renderActorAuditions();
  } else {
    showView("view-team-dashboard");
    await renderTeamAuditions();
  }
}

// --- AUTH REGISTRATION & LOGIN FORMS ---
function setupAuthForms() {
  const tabLogin = document.getElementById("tab-login-trigger");
  const tabRegister = document.getElementById("tab-register-trigger");
  const formLogin = document.getElementById("form-login");
  const formRegister = document.getElementById("form-register");
  
  const roleOptActor = document.getElementById("role-opt-actor");
  const roleOptTeam = document.getElementById("role-opt-team");
  const actorFieldsGroup = document.getElementById("actor-fields-group");
  let selectedRole = "actor";

  tabLogin.addEventListener("click", () => {
    tabLogin.classList.add("active");
    tabRegister.classList.remove("active");
    formLogin.style.display = "block";
    formRegister.style.display = "none";
  });

  tabRegister.addEventListener("click", () => {
    tabRegister.classList.add("active");
    tabLogin.classList.remove("active");
    formLogin.style.display = "none";
    formRegister.style.display = "block";
  });

  roleOptActor.addEventListener("click", () => {
    roleOptActor.classList.add("selected");
    roleOptTeam.classList.remove("selected");
    actorFieldsGroup.style.display = "block";
    selectedRole = "actor";
  });

  roleOptTeam.addEventListener("click", () => {
    roleOptTeam.classList.add("selected");
    roleOptActor.classList.remove("selected");
    actorFieldsGroup.style.display = "none";
    selectedRole = "movieTeam";
  });

  // Handle Login
  formLogin.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = document.getElementById("login-email").value.trim();
    const password = document.getElementById("login-password").value;

    try {
      const user = await db.loginUser(email, password);
      sessionUser = user;
      localStorage.setItem("cc_session", JSON.stringify(user));
      updateNavForSession();
      showToast(`Welcome back, ${user.fullName}!`, "success");
      await triggerDashboardRedirect();
      formLogin.reset();
    } catch (err) {
      showToast(err.message, "error");
    }
  });

  // Handle Register
  formRegister.addEventListener("submit", async (e) => {
    e.preventDefault();
    const name = document.getElementById("reg-name").value.trim();
    const email = document.getElementById("reg-email").value.trim();
    const password = document.getElementById("reg-password").value;

    const newUser = {
      role: selectedRole,
      fullName: name,
      email: email,
      password: password
    };

    if (selectedRole === "actor") {
      const age = parseInt(document.getElementById("actor-age").value);
      const height = parseInt(document.getElementById("actor-height").value);
      const skinTone = document.getElementById("actor-skin-tone").value;
      const languagesRaw = document.getElementById("actor-languages").value;
      const experience = parseInt(document.getElementById("actor-experience").value) || 0;

      if (!age || !height || !languagesRaw) {
        showToast("Please fill in all physical profile attributes.", "error");
        return;
      }

      newUser.age = age;
      newUser.height = height;
      newUser.skinTone = skinTone;
      newUser.languages = languagesRaw.split(",").map(l => l.trim()).filter(Boolean);
      newUser.experience = experience;
    }

    try {
      const user = await db.registerUser(newUser);
      sessionUser = user;
      localStorage.setItem("cc_session", JSON.stringify(user));
      updateNavForSession();
      showToast(`Account created successfully. Welcome, ${name}!`, "success");
      await triggerDashboardRedirect();
      formRegister.reset();
    } catch (err) {
      showToast(err.message, "error");
    }
  });
}

// --- DASHBOARD FORMS & ACTIONS ---
function setupDashboardForms() {
  const modalPost = document.getElementById("modal-post-audition");
  const modalApplicants = document.getElementById("modal-view-applicants");
  
  document.getElementById("btn-close-post-modal").addEventListener("click", () => {
    modalPost.classList.remove("open");
  });
  
  document.getElementById("btn-close-applicants-modal").addEventListener("click", () => {
    modalApplicants.classList.remove("open");
  });

  document.getElementById("btn-open-post-modal").addEventListener("click", () => {
    modalPost.classList.add("open");
  });

  // Handle post audition submit
  document.getElementById("form-post-audition").addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!sessionUser || sessionUser.role !== "movieTeam") return;

    const ageMin = parseInt(document.getElementById("post-age-min").value) || 0;
    const ageMax = parseInt(document.getElementById("post-age-max").value) || 0;
    const heightMin = parseInt(document.getElementById("post-height-min").value) || 0;
    const heightMax = parseInt(document.getElementById("post-height-max").value) || 0;

    if (ageMin > ageMax) {
      showToast("Minimum age cannot be greater than maximum age.", "error");
      return;
    }
    if (heightMin > heightMax) {
      showToast("Minimum height cannot be greater than maximum height.", "error");
      return;
    }

    const languagesRaw = document.getElementById("post-languages").value;

    const newAudition = {
      createdBy: sessionUser._id, // MongoDB Document ObjectId
      productionName: sessionUser.fullName || "Casting Director",
      title: document.getElementById("post-title").value.trim(),
      description: document.getElementById("post-desc").value.trim(),
      ageMin: ageMin,
      ageMax: ageMax,
      heightMin: heightMin,
      heightMax: heightMax,
      skinTone: document.getElementById("post-skintone").value,
      languages: languagesRaw.split(",").map(l => l.trim()).filter(Boolean),
      experience: parseInt(document.getElementById("post-experience").value) || 0
    };

    try {
      await db.insertAudition(newAudition);
      showToast("Audition posted successfully!", "success");
      modalPost.classList.remove("open");
      document.getElementById("form-post-audition").reset();
      await renderTeamAuditions();
    } catch (err) {
      showToast(err.message, "error");
    }
  });

  const searchInput = document.getElementById("audition-search");
  const matchFilter = document.getElementById("match-filter");

  searchInput.addEventListener("input", renderActorAuditions);
  matchFilter.addEventListener("change", renderActorAuditions);
}

// --- RENDER ACTOR DASHBOARD ---
async function renderActorAuditions() {
  if (!sessionUser || sessionUser.role !== "actor") return;

  const fullName = sessionUser.fullName || "Actor Profile";
  const avatarChar = fullName.charAt(0).toUpperCase();

  const avatarEl = document.getElementById("actor-avatar");
  if (avatarEl) avatarEl.innerText = avatarChar;

  const nameEl = document.getElementById("actor-name-display");
  if (nameEl) nameEl.innerText = fullName;

  const ageEl = document.getElementById("profile-age");
  if (ageEl) ageEl.innerText = `${sessionUser.age || 0} Years`;

  const htEl = document.getElementById("profile-height");
  if (htEl) htEl.innerText = `${sessionUser.height || 0} cm`;

  const skinEl = document.getElementById("profile-skintone");
  if (skinEl) skinEl.innerText = sessionUser.skinTone || "N/A";

  const langsEl = document.getElementById("profile-languages");
  if (langsEl) {
    const langs = Array.isArray(sessionUser.languages) ? sessionUser.languages : [];
    langsEl.innerText = langs.join(", ") || "None";
  }

  const expEl = document.getElementById("profile-experience");
  if (expEl) expEl.innerText = `${sessionUser.experience || 0} Years`;

  const container = document.getElementById("actor-auditions-list");
  container.innerHTML = "<div style='grid-column: 1/-1; text-align: center; color: var(--text-muted); padding: 2rem;'>Loading auditions from server...</div>";

  try {
    const auditions = await db.getAuditions();
    const applications = await db.getApplicationsByActor(sessionUser._id);
    const searchVal = document.getElementById("audition-search").value.toLowerCase();
    const filterVal = document.getElementById("match-filter").value;

    container.innerHTML = "";
    let count = 0;

    auditions.forEach(aud => {
      const title = String(aud.title || "").toLowerCase();
      const prodName = String(aud.productionName || "").toLowerCase();
      const desc = String(aud.description || "").toLowerCase();

      const matchesSearch = title.includes(searchVal) || 
                            prodName.includes(searchVal) ||
                            desc.includes(searchVal);
      if (!matchesSearch) return;

      const matchPercent = calculateMatchPercentage(sessionUser, aud);

      if (filterVal === "high" && matchPercent < 80) return;
      if (filterVal === "medium" && (matchPercent < 50 || matchPercent >= 80)) return;

      count++;

      const hasApplied = applications.some(app => app.auditionId === aud._id);

      let matchClass = "match-low";
      if (matchPercent >= 80) matchClass = "match-high";
      else if (matchPercent >= 50) matchClass = "match-medium";

      const card = document.createElement("div");
      card.className = "audition-card glass";
      card.innerHTML = `
        <div class="audition-header">
          <div class="audition-title-block">
            <h3>${aud.title || 'Untitled Audition'}</h3>
            <div class="audition-company">${aud.productionName || 'Unknown Production'}</div>
          </div>
          <div class="match-badge ${matchClass}" title="Dynamic Match Score">${matchPercent}%</div>
        </div>
        <div class="audition-body">${aud.description || 'No description available.'}</div>
        
        <div class="req-pills">
          <span class="pill pill-req">Age: ${aud.ageMin}-${aud.ageMax} yrs</span>
          <span class="pill pill-req">Height: ${aud.heightMin}-${aud.heightMax}cm</span>
          <span class="pill pill-req">Skin Tone: ${aud.skinTone}</span>
          <span class="pill pill-req">Exp: ${aud.experience}+ yrs</span>
        </div>

        <div class="audition-footer">
          <div class="audition-date">Posted ${new Date(aud.createdAt).toLocaleDateString()}</div>
          <button class="btn btn-primary btn-sm btn-apply" data-id="${aud._id}" ${hasApplied ? "disabled" : ""}>
            ${hasApplied ? "✓ Applied" : "Apply Now"}
          </button>
        </div>
      `;

      card.querySelector(".btn-apply").addEventListener("click", async (e) => {
        const btn = e.target;
        const audId = btn.getAttribute("data-id");
        
        try {
          await db.insertApplication(audId, sessionUser._id);
          showToast("Application submitted successfully!", "success");
          btn.innerText = "✓ Applied";
          btn.disabled = true;
        } catch (err) {
          showToast(err.message, "error");
        }
      });

      container.appendChild(card);
    });

    if (count === 0) {
      container.innerHTML = `
        <div class="empty-state" style="grid-column: 1 / -1;">
          <div class="empty-state-icon">🎬</div>
          <p>No matching auditions found.</p>
        </div>
      `;
    }
  } catch (err) {
    container.innerHTML = `<div class="empty-state" style="grid-column: 1 / -1; color: var(--danger);"><p>Error connecting to cloud database: ${err.message}</p></div>`;
  }
}

// --- RENDER MOVIE TEAM DASHBOARD ---
async function renderTeamAuditions() {
  if (!sessionUser || sessionUser.role !== "movieTeam") return;

  const fullName = sessionUser.fullName || "Production Studio";
  const avatarChar = fullName.charAt(0).toUpperCase();

  const avatarEl = document.getElementById("team-avatar");
  if (avatarEl) avatarEl.innerText = avatarChar;

  const nameEl = document.getElementById("team-name-display");
  if (nameEl) nameEl.innerText = fullName;

  const container = document.getElementById("team-auditions-list");
  container.innerHTML = "<div style='grid-column: 1/-1; text-align: center; color: var(--text-muted); padding: 2rem;'>Loading auditions from server...</div>";

  try {
    const allAuditions = await db.getAuditions();
    const auditions = allAuditions.filter(a => a.createdBy === sessionUser._id);
    
    container.innerHTML = "";
    let totalApplicants = 0;

    for (const aud of auditions) {
      const apps = await db.getApplicationsForAudition(aud._id);
      const appsCount = apps.length;
      totalApplicants += appsCount;

      const card = document.createElement("div");
      card.className = "audition-card glass glow-cyan";
      card.innerHTML = `
        <div class="audition-header">
          <div class="audition-title-block">
            <h3>${aud.title || 'Untitled Audition'}</h3>
            <div class="audition-company">${fullName}</div>
          </div>
        </div>
        <div class="audition-body">${aud.description || 'No description available.'}</div>
        
        <div class="req-pills">
          <span class="pill pill-req">Age: ${aud.ageMin}-${aud.ageMax} yrs</span>
          <span class="pill pill-req">Height: ${aud.heightMin}-${aud.heightMax}cm</span>
          <span class="pill pill-req">Skin Tone: ${aud.skinTone}</span>
          <span class="pill pill-req">Exp: ${aud.experience}+ yrs</span>
        </div>

        <div class="audition-footer">
          <div class="audition-date">Posted ${new Date(aud.createdAt).toLocaleDateString()}</div>
          <button class="btn btn-secondary btn-sm btn-view-applicants" data-id="${aud._id}" data-title="${aud.title}">
            View Applicants (${appsCount})
          </button>
        </div>
      `;

      card.querySelector(".btn-view-applicants").addEventListener("click", (e) => {
        const btn = e.target;
        const audId = btn.getAttribute("data-id");
        const title = btn.getAttribute("data-title");
        openApplicantsModal(audId, title);
      });

      container.appendChild(card);
    }

    document.getElementById("stats-auditions-count").innerText = auditions.length;
    document.getElementById("stats-applicants-count").innerText = totalApplicants;

    if (auditions.length === 0) {
      container.innerHTML = `
        <div class="empty-state" style="grid-column: 1 / -1;">
          <div class="empty-state-icon">➕</div>
          <p>You haven't posted any auditions yet. Click "+ Post New Audition" to begin.</p>
        </div>
      `;
    }
  } catch (err) {
    container.innerHTML = `<div class="empty-state" style="grid-column: 1 / -1; color: var(--danger);"><p>Error connecting to cloud database: ${err.message}</p></div>`;
  }
}

// --- OPEN APPLICANTS MODAL FOR DIRECTORS ---
async function openApplicantsModal(auditionId, auditionTitle) {
  const modal = document.getElementById("modal-view-applicants");
  document.getElementById("applicants-modal-title").innerText = `Applicants for "${auditionTitle}"`;
  
  const container = document.getElementById("applicants-rows-container");
  container.innerHTML = "<div style='text-align: center; padding: 2rem; color: var(--text-muted);'>Loading applicants...</div>";
  modal.classList.add("open");

  try {
    const auditions = await db.getAuditions();
    const audition = auditions.find(a => a._id === auditionId);
    const applications = await db.getApplicationsForAudition(auditionId);

    const mappedApplicants = [];

    applications.forEach(app => {
      const actor = app.actorId; // Populated doc from mongoose
      if (actor) {
        const matchScore = calculateMatchPercentage(actor, audition);
        mappedApplicants.push({
          actor,
          matchScore
        });
      }
    });

    mappedApplicants.sort((a, b) => b.matchScore - a.matchScore);

    container.innerHTML = "";

    mappedApplicants.forEach(item => {
      const actor = item.actor;
      const score = item.matchScore;

      let colorClass = "text-danger";
      if (score >= 80) colorClass = "text-success";
      else if (score >= 50) colorClass = "text-warning";

      const langs = Array.isArray(actor.languages) ? actor.languages : [];
      const langsText = langs.join(', ') || 'None';

      const row = document.createElement("div");
      row.className = "applicant-row";
      row.innerHTML = `
        <div class="applicant-name-block">
          <span class="applicant-name">${actor.fullName || 'Anonymous'}</span>
          <span class="applicant-meta">${actor.email || 'No email'} • ${(actor.experience || 0)} yrs exp</span>
        </div>
        <div>${actor.age || 0}y / ${actor.height || 0}cm</div>
        <div style="font-size: 0.8rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;" title="${langsText}">
          ${langsText}
        </div>
        <div class="applicant-match-val ${colorClass}">${score}%</div>
      `;

      container.appendChild(row);
    });

    if (mappedApplicants.length === 0) {
      container.innerHTML = `
        <div style="text-align: center; padding: 2rem; color: var(--text-muted);">
          No actors have applied to this casting call yet.
        </div>
      `;
    }
  } catch (err) {
    container.innerHTML = `<div style="text-align: center; padding: 2rem; color: var(--danger);">${err.message}</div>`;
  }
}
