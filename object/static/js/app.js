const MYSORE_HUB = { lat: 12.3051, lon: 76.6551, label: "Mysore Center Hub" };
const STORAGE_DONORS_KEY = "bloodbridge_registered_donors_v1";
const STORAGE_SESSION_KEY = "bloodbridge_active_session_v1";

const DEFAULT_PATIENTS = [
    { name: "Ravi Kumar", email: "patient@mysore.org", password: "password123", role: "patient" }
];

const DEFAULT_DONORS = [
    {
        name: "Ananya Rao",
        email: "ananya.rao@example.com",
        phone: "+91 98860 11223",
        locality: "Gokulam",
        bloodGroup: "O+",
        lastDonated: "2025-07-15",
        password: "donor123",
        role: "donor"
    },
    {
        name: "Karthik Gowda",
        email: "karthik.gowda@example.com",
        phone: "+91 98451 44556",
        locality: "Kuvempunagar",
        bloodGroup: "A+",
        lastDonated: "2026-10-10",
        password: "donor123",
        role: "donor"
    }
];

const DEFAULT_HOSPITALS = [
    {
        id: "HOSP-01",
        name: "K.R. Hospital Blood Bank",
        locality: "Nazarbad",
        lat: 12.3052,
        lon: 76.6558,
        phone: "+91 821 242 2085",
        verified: true,
        stock: { "A+": 18, "A-": 5, "B+": 22, "B-": 4, "AB+": 9, "AB-": 2, "O+": 26, "O-": 6 }
    },
    {
        id: "HOSP-02",
        name: "JSS Hospital Blood Centre",
        locality: "Bannimantap",
        lat: 12.3264,
        lon: 76.6489,
        phone: "+91 821 233 5555",
        verified: true,
        stock: { "A+": 24, "A-": 6, "B+": 19, "B-": 5, "AB+": 11, "AB-": 3, "O+": 30, "O-": 7 }
    },
    {
        id: "HOSP-03",
        name: "Apollo BGS Hospitals Blood Bank",
        locality: "Kuvempunagar",
        lat: 12.2886,
        lon: 76.6317,
        phone: "+91 821 256 8888",
        verified: true,
        stock: { "A+": 15, "A-": 4, "B+": 17, "B-": 3, "AB+": 8, "AB-": 2, "O+": 21, "O-": 5 }
    },
    {
        id: "HOSP-04",
        name: "Manipal Hospital Mysore Blood Bank",
        locality: "Hebbal",
        lat: 12.3564,
        lon: 76.6132,
        phone: "+91 821 255 7777",
        verified: true,
        stock: { "A+": 14, "A-": 3, "B+": 16, "B-": 4, "AB+": 7, "AB-": 2, "O+": 19, "O-": 4 }
    },
    {
        id: "HOSP-05",
        name: "Cheluvamba Hospital Blood Unit",
        locality: "Jayalakshmipuram",
        lat: 12.3135,
        lon: 76.6352,
        phone: "+91 821 242 0354",
        verified: true,
        stock: { "A+": 12, "A-": 3, "B+": 14, "B-": 2, "AB+": 6, "AB-": 1, "O+": 18, "O-": 4 }
    },
    {
        id: "HOSP-06",
        name: "Saraswathipuram Care Blood Bank",
        locality: "Saraswathipuram",
        lat: 12.3071,
        lon: 76.6258,
        phone: "+91 821 254 1122",
        verified: true,
        stock: { "A+": 10, "A-": 2, "B+": 12, "B-": 2, "AB+": 5, "AB-": 1, "O+": 15, "O-": 3 }
    }
];

function haversineKm(lat1, lon1, lat2, lon2) {
    const R = 6371;
    const toRad = (deg) => (deg * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
}

class BloodBridgeApp {
    constructor() {
        this.userLocation = { ...MYSORE_HUB };
        this.hospitals = [...DEFAULT_HOSPITALS];
        this.donors = this.loadDonors();
        this.searchQuery = "";
        this.entityType = "all";
        this.bloodGroupFilter = "ALL";
        this.sortNearest = true;
        this.gravityActive = false;
        this.gravityAnimId = null;
        this.gravityNodes = [];
        this.pointer = { x: -9999, y: -9999 };
    }

    loadDonors() {
        try {
            const raw = localStorage.getItem(STORAGE_DONORS_KEY);
            if (!raw) {
                localStorage.setItem(STORAGE_DONORS_KEY, JSON.stringify(DEFAULT_DONORS));
                return [...DEFAULT_DONORS];
            }
            const parsed = JSON.parse(raw);
            return Array.isArray(parsed) && parsed.length > 0 ? parsed : [...DEFAULT_DONORS];
        } catch {
            return [...DEFAULT_DONORS];
        }
    }

    saveDonors(list) {
        this.donors = list;
        localStorage.setItem(STORAGE_DONORS_KEY, JSON.stringify(list));
    }

    async init() {
        this.bindEvents();
        await this.syncWithBackend();
        this.requestLiveGeolocation();
        this.restoreSessionOrLogin();
    }

    async syncWithBackend() {
        try {
            const res = await fetch("/api/bootstrap");
            if (!res.ok) return;
            const data = await res.json();
            if (Array.isArray(data.hospitals) && data.hospitals.length > 0) {
                this.hospitals = data.hospitals;
            }
            if (Array.isArray(data.donors) && data.donors.length > 0) {
                const map = new Map();
                for (const d of this.donors) {
                    map.set((d.name || "").trim().toLowerCase(), d);
                }
                for (const d of data.donors) {
                    const key = (d.name || "").trim().toLowerCase();
                    if (!map.has(key)) {
                        map.set(key, d);
                    } else {
                        map.set(key, { ...map.get(key), ...d });
                    }
                }
                this.saveDonors(Array.from(map.values()));
            }
        } catch {
            // Offline/static fallback keeps local data
        }
    }

    restoreSessionOrLogin() {
        try {
            const raw = sessionStorage.getItem(STORAGE_SESSION_KEY);
            if (!raw) {
                this.showEntryLogin();
                return;
            }
            const session = JSON.parse(raw);
            if (session && session.role === "patient") {
                this.showPatientDashboard(session.user);
            } else if (session && session.role === "donor" && session.donor) {
                this.showDonorDashboard(session.donor);
            } else {
                this.showEntryLogin();
            }
        } catch {
            this.showEntryLogin();
        }
    }

    showEntryLogin() {
        this.stopGravity();
        document.getElementById("entry-login-screen")?.classList.remove("hidden");
        document.getElementById("app-wrapper")?.classList.add("hidden");
        document.getElementById("donor-dashboard-screen")?.classList.add("hidden");
        document.getElementById("gravity-overlay")?.classList.add("hidden");
        this.selectEntryRole("patient");
    }

    selectEntryRole(role) {
        const patientTab = document.getElementById("role-tab-patient");
        const donorTab = document.getElementById("role-tab-donor");
        const patientPanel = document.getElementById("patient-auth-panel");
        const donorPanel = document.getElementById("donor-auth-panel");

        if (role === "donor") {
            donorTab?.classList.add("bg-crimson-600", "text-white");
            donorTab?.classList.remove("text-slate-400");
            patientTab?.classList.remove("bg-crimson-600", "text-white");
            patientTab?.classList.add("text-slate-400");
            patientPanel?.classList.add("hidden");
            donorPanel?.classList.remove("hidden");
            this.switchDonorSubtab("signin");
        } else {
            patientTab?.classList.add("bg-crimson-600", "text-white");
            patientTab?.classList.remove("text-slate-400");
            donorTab?.classList.remove("bg-crimson-600", "text-white");
            donorTab?.classList.add("text-slate-400");
            donorPanel?.classList.add("hidden");
            patientPanel?.classList.remove("hidden");
        }
    }

    switchDonorSubtab(mode) {
        const signinBtn = document.getElementById("donor-subtab-signin");
        const registerBtn = document.getElementById("donor-subtab-register");
        const signinForm = document.getElementById("donor-signin-form");
        const registerForm = document.getElementById("donor-register-form");

        if (mode === "register") {
            registerBtn?.classList.add("bg-crimson-600", "text-white");
            registerBtn?.classList.remove("text-slate-400");
            signinBtn?.classList.remove("bg-crimson-600", "text-white");
            signinBtn?.classList.add("text-slate-400");
            signinForm?.classList.add("hidden");
            registerForm?.classList.remove("hidden");
        } else {
            signinBtn?.classList.add("bg-crimson-600", "text-white");
            signinBtn?.classList.remove("text-slate-400");
            registerBtn?.classList.remove("bg-crimson-600", "text-white");
            registerBtn?.classList.add("text-slate-400");
            registerForm?.classList.add("hidden");
            signinForm?.classList.remove("hidden");
        }
    }

    handlePatientLogin(event) {
        event.preventDefault();
        const identifier = (document.getElementById("patient-login-identifier")?.value || "").trim().toLowerCase();
        const password = document.getElementById("patient-login-password")?.value || "";
        const errEl = document.getElementById("patient-auth-error");

        if (!identifier || !password) return;

        const matched = DEFAULT_PATIENTS.find(
            (p) => (p.email.toLowerCase() === identifier || p.name.toLowerCase() === identifier) && p.password === password
        );

        if (!matched && !(identifier.includes("@") && password.length >= 4)) {
            if (errEl) {
                errEl.textContent = "Invalid patient credentials. Use patient@mysore.org / password123 or any valid patient email.";
                errEl.classList.remove("hidden");
            }
            return;
        }

        errEl?.classList.add("hidden");
        const user = matched || { name: identifier.split("@")[0], email: identifier, role: "patient" };
        sessionStorage.setItem(STORAGE_SESSION_KEY, JSON.stringify({ role: "patient", user }));
        this.showPatientDashboard(user);
    }

    async handleDonorRegister(event) {
        event.preventDefault();
        const name = (document.getElementById("donor-reg-name")?.value || "").trim();
        const email = (document.getElementById("donor-reg-email")?.value || "").trim();
        const phone = (document.getElementById("donor-reg-phone")?.value || "").trim();
        const locality = document.getElementById("donor-reg-locality")?.value || "Gokulam";
        const bloodGroup = document.getElementById("donor-reg-bloodgroup")?.value || "O+";
        const lastDonated = document.getElementById("donor-reg-lastdonated")?.value || "";
        const password = document.getElementById("donor-reg-password")?.value || "";
        const feedbackEl = document.getElementById("donor-reg-feedback");

        if (!name || !password) return;

        const record = { name, email, phone, locality, bloodGroup, lastDonated, password, role: "donor" };

        const updated = [...this.donors];
        const existingIdx = updated.findIndex((d) => (d.name || "").trim().toLowerCase() === name.toLowerCase());
        if (existingIdx >= 0) {
            updated[existingIdx] = record;
        } else {
            updated.push(record);
        }
        this.saveDonors(updated);

        try {
            await fetch("/api/donor/register", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(record)
            });
        } catch {
            // Local storage already saved
        }

        if (feedbackEl) {
            feedbackEl.className = "text-xs rounded-xl px-3 py-2 bg-emerald-500/10 border border-emerald-500/30 text-emerald-300";
            feedbackEl.textContent = "Registration complete! Sign in using your registered Name and Password to open your Donor Dashboard.";
            feedbackEl.classList.remove("hidden");
        }

        document.getElementById("donor-register-form")?.reset();
        const signinNameInput = document.getElementById("donor-signin-name");
        if (signinNameInput) signinNameInput.value = name;
        this.switchDonorSubtab("signin");
    }

    async handleDonorSignIn(event) {
        event.preventDefault();
        const name = (document.getElementById("donor-signin-name")?.value || "").trim();
        const password = document.getElementById("donor-signin-password")?.value || "";
        const feedbackEl = document.getElementById("donor-signin-feedback");

        let matched = this.donors.find(
            (d) => (d.name || "").trim().toLowerCase() === name.toLowerCase() && d.password === password
        );

        if (!matched) {
            try {
                const res = await fetch("/api/donor/login", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ name, password })
                });
                if (res.ok) {
                    const data = await res.json();
                    if (data.ok && data.donor) {
                        matched = { ...data.donor, password };
                    }
                }
            } catch {
                // Ignore network failure
            }
        }

        if (!matched) {
            if (feedbackEl) {
                feedbackEl.className = "text-xs rounded-xl px-3 py-2 bg-rose-500/10 border border-rose-500/30 text-rose-400";
                feedbackEl.textContent = "No donor found with that exact registered Name and Password.";
                feedbackEl.classList.remove("hidden");
            }
            return;
        }

        feedbackEl?.classList.add("hidden");
        sessionStorage.setItem(STORAGE_SESSION_KEY, JSON.stringify({ role: "donor", donor: matched }));
        this.showDonorDashboard(matched);
    }

    showPatientDashboard(user) {
        this.stopGravity();
        document.getElementById("entry-login-screen")?.classList.add("hidden");
        document.getElementById("donor-dashboard-screen")?.classList.add("hidden");
        document.getElementById("app-wrapper")?.classList.remove("hidden");

        const badge = document.getElementById("patient-session-badge");
        if (badge && user) {
            badge.textContent = `Patient: ${user.name || user.email}`;
        }

        this.renderDashboard();
    }

    computeEligibility(lastDonatedStr) {
        if (!lastDonatedStr) {
            return { text: "Eligible to Donate (No recent donation recorded)", eligible: true };
        }
        const lastDate = new Date(lastDonatedStr + "T00:00:00");
        if (Number.isNaN(lastDate.getTime())) {
            return { text: "Eligible to Donate", eligible: true };
        }
        const daysSince = Math.floor((Date.now() - lastDate.getTime()) / (1000 * 60 * 60 * 24));
        if (daysSince >= 90) {
            return { text: `Eligible to Donate (${daysSince} days since last donation)`, eligible: true };
        }
        const remaining = 90 - daysSince;
        return { text: `Cooling Period (${remaining} days remaining out of 90-day interval)`, eligible: false };
    }

    showDonorDashboard(donor) {
        this.stopGravity();
        document.getElementById("entry-login-screen")?.classList.add("hidden");
        document.getElementById("app-wrapper")?.classList.add("hidden");
        document.getElementById("gravity-overlay")?.classList.add("hidden");
        document.getElementById("donor-dashboard-screen")?.classList.remove("hidden");

        document.getElementById("donor-dash-name").textContent = donor.name || "—";
        document.getElementById("donor-dash-bloodgroup").textContent = donor.bloodGroup || "—";
        document.getElementById("donor-dash-locality").textContent = donor.locality || "—";
        document.getElementById("donor-dash-phone").textContent = donor.phone || "—";
        document.getElementById("donor-dash-email").textContent = donor.email || "—";
        document.getElementById("donor-dash-lastdonated").textContent = donor.lastDonated || "Not specified";

        const elig = this.computeEligibility(donor.lastDonated);
        const eligEl = document.getElementById("donor-dash-eligibility");
        if (eligEl) {
            eligEl.textContent = elig.text;
            eligEl.className = elig.eligible ? "font-semibold mt-1 text-emerald-400" : "font-semibold mt-1 text-amber-300";
        }
    }

    logout() {
        sessionStorage.removeItem(STORAGE_SESSION_KEY);
        this.showEntryLogin();
    }

    bindEvents() {
        const searchInput = document.getElementById("instant-search-input");
        const clearBtn = document.getElementById("clear-search-btn");
        searchInput?.addEventListener("input", (e) => {
            this.searchQuery = e.target.value.trim().toLowerCase();
            clearBtn?.classList.toggle("hidden", this.searchQuery.length === 0);
            this.renderDashboard();
        });

        clearBtn?.addEventListener("click", () => {
            if (searchInput) searchInput.value = "";
            this.searchQuery = "";
            clearBtn.classList.add("hidden");
            this.renderDashboard();
        });

        document.querySelectorAll(".filter-tab-type").forEach((btn) => {
            btn.addEventListener("click", () => {
                this.entityType = btn.dataset.type || "all";
                document.querySelectorAll(".filter-tab-type").forEach((b) => {
                    b.className = "filter-tab-type px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-400 hover:text-white transition";
                });
                btn.className = "filter-tab-type px-3 py-1.5 rounded-lg text-xs font-semibold transition bg-crimson-600 text-white shadow";
                this.renderDashboard();
            });
        });

        document.querySelectorAll(".bg-filter-pill").forEach((pill) => {
            pill.addEventListener("click", () => {
                this.bloodGroupFilter = pill.dataset.group || "ALL";
                document.querySelectorAll(".bg-filter-pill").forEach((p) => {
                    p.className = "bg-filter-pill px-3 py-1 rounded-lg text-xs font-mono font-bold bg-slate-800/80 text-slate-400 hover:text-white hover:bg-slate-700 border border-slate-700";
                });
                pill.className = "bg-filter-pill px-3 py-1 rounded-lg text-xs font-mono font-bold bg-crimson-600/30 text-crimson-300 border border-crimson-500/50";
                this.renderDashboard();
            });
        });

        document.getElementById("sort-distance-btn")?.addEventListener("click", () => {
            this.sortNearest = !this.sortNearest;
            const label = document.getElementById("sort-distance-label");
            if (label) label.textContent = this.sortNearest ? "Nearest First" : "Default Order";
            this.renderDashboard();
        });

        document.getElementById("toggle-gravity-btn")?.addEventListener("click", () => this.startGravity());
        document.getElementById("exit-gravity-btn")?.addEventListener("click", () => this.stopGravity());

        const canvas = document.getElementById("gravity-canvas");
        canvas?.addEventListener("mousemove", (e) => {
            this.pointer.x = e.clientX;
            this.pointer.y = e.clientY;
        });
        canvas?.addEventListener("mouseleave", () => {
            this.pointer.x = -9999;
            this.pointer.y = -9999;
        });
        canvas?.addEventListener("click", (e) => {
            const rect = canvas.getBoundingClientRect();
            const clickX = e.clientX - rect.left;
            const clickY = e.clientY - rect.top;
            for (const node of this.gravityNodes) {
                const dist = Math.hypot(clickX - node.x, clickY - node.y);
                if (dist <= node.radius + 8) {
                    this.stopGravity();
                    this.openHospitalDetail(node.hospital.id);
                    break;
                }
            }
        });
    }

    resetFilters() {
        this.searchQuery = "";
        this.entityType = "all";
        this.bloodGroupFilter = "ALL";
        this.sortNearest = true;
        const input = document.getElementById("instant-search-input");
        if (input) input.value = "";
        document.getElementById("clear-search-btn")?.classList.add("hidden");
        document.querySelectorAll(".filter-tab-type").forEach((b, idx) => {
            b.className =
                idx === 0
                    ? "filter-tab-type px-3 py-1.5 rounded-lg text-xs font-semibold transition bg-crimson-600 text-white shadow"
                    : "filter-tab-type px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-400 hover:text-white transition";
        });
        document.querySelectorAll(".bg-filter-pill").forEach((p, idx) => {
            p.className =
                idx === 0
                    ? "bg-filter-pill px-3 py-1 rounded-lg text-xs font-mono font-bold bg-crimson-600/30 text-crimson-300 border border-crimson-500/50"
                    : "bg-filter-pill px-3 py-1 rounded-lg text-xs font-mono font-bold bg-slate-800/80 text-slate-400 hover:text-white hover:bg-slate-700 border border-slate-700";
        });
        this.renderDashboard();
    }

    requestLiveGeolocation() {
        const badge = document.getElementById("user-location-badge");
        if (!navigator.geolocation) {
            this.userLocation = { ...MYSORE_HUB };
            if (badge) badge.innerHTML = `<i class="fa-solid fa-location-dot text-crimson-500"></i> ${MYSORE_HUB.label}`;
            this.renderDashboard();
            return;
        }
        if (badge) badge.innerHTML = `<i class="fa-solid fa-location-dot text-crimson-500"></i> Detecting position...`;
        navigator.geolocation.getCurrentPosition(
            (pos) => {
                this.userLocation = {
                    lat: pos.coords.latitude,
                    lon: pos.coords.longitude,
                    label: `GPS (${pos.coords.latitude.toFixed(3)}, ${pos.coords.longitude.toFixed(3)})`
                };
                if (badge) badge.innerHTML = `<i class="fa-solid fa-location-dot text-emerald-400"></i> ${this.userLocation.label}`;
                this.renderDashboard();
            },
            () => {
                this.userLocation = { ...MYSORE_HUB };
                if (badge) badge.innerHTML = `<i class="fa-solid fa-location-dot text-crimson-500"></i> ${MYSORE_HUB.label}`;
                this.renderDashboard();
            },
            { timeout: 5000 }
        );
    }

    getEnrichedHospitals() {
        return this.hospitals
            .map((h) => {
                const distKm = haversineKm(this.userLocation.lat, this.userLocation.lon, h.lat, h.lon);
                const totalUnits = Object.values(h.stock || {}).reduce((acc, n) => acc + Number(n || 0), 0);
                return { ...h, distKm, totalUnits };
            })
            .filter((h) => {
                if (this.bloodGroupFilter !== "ALL") {
                    const units = Number((h.stock && h.stock[this.bloodGroupFilter]) || 0);
                    if (units <= 0) return false;
                }
                if (this.searchQuery) {
                    const hay = `${h.name} ${h.locality} ${Object.keys(h.stock || {}).join(" ")}`.toLowerCase();
                    if (!hay.includes(this.searchQuery)) return false;
                }
                return true;
            })
            .sort((a, b) => (this.sortNearest ? a.distKm - b.distKm : 0));
    }

    getFilteredDonors() {
        return this.donors.filter((d) => {
            if (this.bloodGroupFilter !== "ALL" && d.bloodGroup !== this.bloodGroupFilter) {
                return false;
            }
            if (this.searchQuery) {
                const hay = `${d.name || ""} ${d.locality || ""} ${d.bloodGroup || ""}`.toLowerCase();
                if (!hay.includes(this.searchQuery)) return false;
            }
            return true;
        });
    }

    renderDashboard() {
        const allUnits = this.hospitals.reduce(
            (sum, h) => sum + Object.values(h.stock || {}).reduce((s, v) => s + Number(v || 0), 0),
            0
        );
        document.getElementById("stat-hospitals").textContent = String(this.hospitals.length);
        document.getElementById("stat-donors").textContent = String(this.donors.length);
        document.getElementById("stat-units").textContent = allUnits.toLocaleString();

        const hospitals = this.entityType === "donors" ? [] : this.getEnrichedHospitals();
        const donors = this.entityType === "hospitals" ? [] : this.getFilteredDonors();

        const hospSection = document.getElementById("hospitals-section");
        const donorSection = document.getElementById("donors-section");
        const hospGrid = document.getElementById("hospitals-grid");
        const donorGrid = document.getElementById("donors-grid");
        const emptyState = document.getElementById("empty-state");

        document.getElementById("hospital-count-badge").textContent = String(hospitals.length);
        document.getElementById("donor-count-badge").textContent = String(donors.length);

        hospSection?.classList.toggle("hidden", this.entityType === "donors" || hospitals.length === 0);
        donorSection?.classList.toggle("hidden", this.entityType === "hospitals" || donors.length === 0);

        if (hospGrid) {
            hospGrid.innerHTML = hospitals
                .map((h) => {
                    const stockBadges = Object.entries(h.stock || {})
                        .map(([grp, cnt]) => {
                            const active = this.bloodGroupFilter === grp;
                            return `<span class="px-2 py-0.5 rounded text-[11px] font-mono ${
                                active
                                    ? "bg-crimson-600 text-white font-bold"
                                    : "bg-slate-900/90 text-slate-300 border border-slate-800"
                            }">${grp}: <b>${cnt}</b></span>`;
                        })
                        .join("");

                    return `
                        <div class="glass-card glass-card-hover rounded-2xl p-5 flex flex-col justify-between gap-4">
                            <div>
                                <div class="flex items-start justify-between gap-2">
                                    <div>
                                        <h3 class="text-base font-bold text-white">${h.name}</h3>
                                        <p class="text-xs text-slate-400 mt-0.5"><i class="fa-solid fa-location-dot text-crimson-500 mr-1"></i>${h.locality}, Mysore</p>
                                    </div>
                                    <span class="px-2.5 py-1 rounded-lg text-xs font-mono font-bold bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">${h.distKm.toFixed(1)} km</span>
                                </div>
                                <div class="flex flex-wrap gap-1.5 mt-4">${stockBadges}</div>
                            </div>
                            <div class="flex items-center justify-between gap-2 pt-3 border-t border-slate-800/80">
                                <span class="text-xs text-emerald-400 font-mono">${h.totalUnits} total units</span>
                                <div class="flex items-center gap-2">
                                    <button onclick="app.openHospitalDetail('${h.id}')" class="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 transition">Details</button>
                                    <a href="tel:${h.phone.replace(/\s+/g, "")}" class="px-3 py-1.5 rounded-lg text-xs font-bold bg-crimson-600 hover:bg-crimson-700 text-white transition"><i class="fa-solid fa-phone mr-1"></i>Call</a>
                                </div>
                            </div>
                        </div>
                    `;
                })
                .join("");
        }

        if (donorGrid) {
            donorGrid.innerHTML = donors
                .map((d) => {
                    const elig = this.computeEligibility(d.lastDonated);
                    return `
                        <div class="glass-card glass-card-hover rounded-2xl p-5 flex flex-col justify-between gap-3">
                            <div class="flex items-start justify-between gap-2">
                                <div>
                                    <h3 class="text-base font-bold text-white">${d.name}</h3>
                                    <p class="text-xs text-slate-400 mt-0.5"><i class="fa-solid fa-map-pin text-rose-500 mr-1"></i>${d.locality || "Mysore"}</p>
                                </div>
                                <span class="px-3 py-1 rounded-xl font-mono text-sm font-extrabold bg-crimson-600/20 text-crimson-300 border border-crimson-500/40">${d.bloodGroup}</span>
                            </div>
                            <div class="text-xs ${elig.eligible ? "text-emerald-400" : "text-amber-300"}">${elig.text}</div>
                            <div class="pt-2 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
                                <span>Last Donated: <b class="text-slate-200 font-mono">${d.lastDonated || "N/A"}</b></span>
                                ${
                                    d.phone
                                        ? `<a href="tel:${d.phone.replace(/\s+/g, "")}" class="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-semibold transition">Contact</a>`
                                        : ""
                                }
                            </div>
                        </div>
                    `;
                })
                .join("");
        }

        const totalShown = hospitals.length + donors.length;
        emptyState?.classList.toggle("hidden", totalShown > 0);
    }

    openHospitalDetail(id) {
        const h = this.hospitals.find((item) => item.id === id);
        if (!h) return;
        const distKm = haversineKm(this.userLocation.lat, this.userLocation.lon, h.lat, h.lon);
        const rows = Object.entries(h.stock || {})
            .map(
                ([grp, cnt]) =>
                    `<div class="flex items-center justify-between px-3 py-2 rounded-lg bg-slate-900/80 border border-slate-800 text-xs font-mono"><span>${grp}</span><span class="text-emerald-400 font-bold">${cnt} units</span></div>`
            )
            .join("");

        const body = document.getElementById("detail-modal-body");
        if (body) {
            body.innerHTML = `
                <h3 class="text-lg font-bold text-white">${h.name}</h3>
                <p class="text-xs text-slate-400 mt-1">${h.locality}, Mysore • ${distKm.toFixed(1)} km from current location</p>
                <p class="text-xs text-slate-300 mt-2"><i class="fa-solid fa-phone text-crimson-500 mr-1.5"></i>${h.phone}</p>
                <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-4">${rows}</div>
                <div class="mt-5 flex justify-end gap-2">
                    <button onclick="app.closeDetailModal()" class="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-800 text-slate-300">Close</button>
                    <a href="tel:${h.phone.replace(/\s+/g, "")}" class="px-4 py-2 rounded-xl text-xs font-bold bg-crimson-600 hover:bg-crimson-700 text-white">Emergency Dial</a>
                </div>
            `;
        }
        document.getElementById("detail-modal")?.classList.remove("hidden");
    }

    closeDetailModal() {
        document.getElementById("detail-modal")?.classList.add("hidden");
    }

    startGravity() {
        const overlay = document.getElementById("gravity-overlay");
        const canvas = document.getElementById("gravity-canvas");
        if (!overlay || !canvas) return;
        overlay.classList.remove("hidden");
        this.gravityActive = true;

        const resize = () => {
            canvas.width = window.innerWidth;
            canvas.height = window.innerHeight;
        };
        resize();
        window.addEventListener("resize", resize);

        const list = this.getEnrichedHospitals();
        this.gravityNodes = list.map((h, i) => ({
            hospital: h,
            x: ((i + 1) / (list.length + 1)) * canvas.width,
            y: canvas.height / 2 + Math.sin(i * 1.4) * 90,
            vx: (Math.random() - 0.5) * 1.4,
            vy: (Math.random() - 0.5) * 1.4,
            radius: 42
        }));

        const ctx = canvas.getContext("2d");
        const step = () => {
            if (!this.gravityActive || !ctx) return;
            ctx.clearRect(0, 0, canvas.width, canvas.height);

            for (const n of this.gravityNodes) {
                const dx = n.x - this.pointer.x;
                const dy = n.y - this.pointer.y;
                const d = Math.hypot(dx, dy);
                if (d > 0 && d < 150) {
                    const force = (150 - d) / 150;
                    n.vx += (dx / d) * force * 0.9;
                    n.vy += (dy / d) * force * 0.9;
                }

                n.x += n.vx;
                n.y += n.vy;
                n.vx *= 0.985;
                n.vy *= 0.985;

                if (n.x < n.radius + 10) {
                    n.x = n.radius + 10;
                    n.vx = Math.abs(n.vx);
                }
                if (n.x > canvas.width - n.radius - 10) {
                    n.x = canvas.width - n.radius - 10;
                    n.vx = -Math.abs(n.vx);
                }
                if (n.y < n.radius + 10) {
                    n.y = n.radius + 10;
                    n.vy = Math.abs(n.vy);
                }
                if (n.y > canvas.height - n.radius - 10) {
                    n.y = canvas.height - n.radius - 10;
                    n.vy = -Math.abs(n.vy);
                }

                ctx.beginPath();
                ctx.arc(n.x, n.y, n.radius, 0, Math.PI * 2);
                ctx.fillStyle = "rgba(15, 23, 42, 0.88)";
                ctx.fill();
                ctx.lineWidth = 2;
                ctx.strokeStyle = "rgba(239, 68, 68, 0.7)";
                ctx.stroke();

                ctx.fillStyle = "#f8fafc";
                ctx.font = "bold 11px Outfit, sans-serif";
                ctx.textAlign = "center";
                ctx.fillText(n.hospital.locality, n.x, n.y - 4);
                ctx.fillStyle = "#34d399";
                ctx.font = "10px monospace";
                ctx.fillText(`${n.hospital.totalUnits} u`, n.x, n.y + 12);
            }

            this.gravityAnimId = requestAnimationFrame(step);
        };
        step();
    }

    stopGravity() {
        this.gravityActive = false;
        if (this.gravityAnimId) {
            cancelAnimationFrame(this.gravityAnimId);
            this.gravityAnimId = null;
        }
        document.getElementById("gravity-overlay")?.classList.add("hidden");
    }
}

const app = new BloodBridgeApp();
window.addEventListener("DOMContentLoaded", () => app.init());