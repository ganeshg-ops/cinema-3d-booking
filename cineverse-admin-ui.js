/**
 * CineVerse 3D - Theatre Admin / Manager POS Dashboard UI
 * Reusable module mounted by admin.html (standalone) or index.html (embedded fallback on file://)
 */
(function (global) {
  const ADMIN_AUTH_KEY = 'cineverse_admin_logged_in';

  function formatINR(num) {
    return '₹' + Number(num || 0).toLocaleString('en-IN');
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatTimeAgo(isoStr) {
    try {
      const diffSec = Math.max(0, Math.floor((Date.now() - new Date(isoStr).getTime()) / 1000));
      if (diffSec < 60) return `${diffSec}s ago`;
      if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
      return `${Math.floor(diffSec / 3600)}h ago`;
    } catch (e) {
      return 'just now';
    }
  }

  const CineVerseAdminUI = {
    mount(targetSelector, options = {}) {
      const root = typeof targetSelector === 'string'
        ? document.querySelector(targetSelector)
        : targetSelector;
      if (!root) return;

      const store = global.CineVerseStore;
      if (!store) {
        root.innerHTML = '<div class="p-8 text-center text-rose-400">Error: CineVerseStore not loaded.</div>';
        return;
      }

      const standalone = options.standalone !== false;
      const onClose = options.onClose || (() => { window.location.href = 'index.html'; });
      const onPreviewShow = options.onPreviewShow || ((showId) => {
        store.setActiveShow(showId);
        if (standalone) {
          window.location.href = `index.html?view=3d&show=${encodeURIComponent(showId)}`;
        } else {
          onClose();
        }
      });

      let memoryLoggedIn = false;

      function isLoggedIn() {
        if (memoryLoggedIn) return true;
        try {
          return sessionStorage.getItem(ADMIN_AUTH_KEY) === 'true';
        } catch (e) {
          return memoryLoggedIn;
        }
      }

      function setLoggedIn(val) {
        memoryLoggedIn = Boolean(val);
        try {
          if (val) sessionStorage.setItem(ADMIN_AUTH_KEY, 'true');
          else sessionStorage.removeItem(ADMIN_AUTH_KEY);
        } catch (e) {}
      }

      function render() {
        if (!isLoggedIn()) {
          renderLoginView();
        } else {
          renderDashboardView();
        }
      }

      function renderLoginView() {
        root.innerHTML = `
          <div class="min-h-screen w-full flex items-center justify-center p-4 bg-[#07080d] text-slate-100 relative overflow-y-auto">
            <div class="w-full max-w-md glass-panel rounded-3xl p-7 border border-slate-700/80 shadow-2xl bg-slate-900/95">
              <div class="flex items-center justify-between mb-6">
                <div class="flex items-center gap-3">
                  <div class="w-11 h-11 rounded-2xl bg-gradient-to-tr from-rose-600 via-fuchsia-600 to-indigo-600 flex items-center justify-center shadow-lg shadow-rose-500/25">
                    <i class="fa-solid fa-shield-halved text-white text-lg"></i>
                  </div>
                  <div>
                    <h1 class="font-display font-black text-lg text-white tracking-wide">CINEVERSE <span class="text-rose-500">POS</span></h1>
                    <p class="text-[11px] text-slate-400">Theatre Manager & Showtime Console</p>
                  </div>
                </div>
                <button id="adminLoginBackBtn" class="px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition-colors">
                  ← Customer View
                </button>
              </div>

              <div class="p-3 rounded-2xl bg-indigo-500/10 border border-indigo-500/30 mb-5 text-xs text-indigo-200 flex items-start gap-2.5">
                <i class="fa-solid fa-circle-info text-indigo-400 mt-0.5"></i>
                <div>
                  <span class="font-bold text-white block">Demo Theatre Manager Login</span>
                  <span class="text-[11px] text-indigo-300/90">Credentials pre-filled below (Vista/Qube POS style).</span>
                </div>
              </div>

              <form id="adminLoginForm" class="space-y-4">
                <div>
                  <label class="block text-xs font-semibold text-slate-300 mb-1.5">Manager ID / Email</label>
                  <input id="adminEmailInput" type="email" value="manager@cineverse.in" required class="w-full px-3.5 py-2.5 rounded-xl bg-slate-950/70 border border-slate-700 text-sm text-white focus:outline-none focus:border-rose-500" />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-300 mb-1.5">Access PIN / Password</label>
                  <input id="adminPassInput" type="password" value="admin123" required class="w-full px-3.5 py-2.5 rounded-xl bg-slate-950/70 border border-slate-700 text-sm text-white focus:outline-none focus:border-rose-500" />
                </div>
                <div id="adminLoginError" class="text-xs text-rose-400 hidden">Invalid credentials. Use manager@cineverse.in / admin123</div>
                <button type="submit" class="w-full py-3 rounded-xl font-display font-bold text-sm bg-gradient-to-r from-rose-600 via-fuchsia-600 to-indigo-600 hover:from-rose-500 hover:to-indigo-500 text-white shadow-xl shadow-rose-600/25 transition-all flex items-center justify-center gap-2">
                  <i class="fa-solid fa-right-to-bracket"></i>
                  <span>Sign In to Admin Dashboard</span>
                </button>
              </form>
            </div>
          </div>
        `;

        root.querySelector('#adminLoginBackBtn').addEventListener('click', onClose);
        root.querySelector('#adminLoginForm').addEventListener('submit', (e) => {
          e.preventDefault();
          const email = root.querySelector('#adminEmailInput').value.trim();
          const pass = root.querySelector('#adminPassInput').value.trim();
          if (email === 'manager@cineverse.in' && pass === 'admin123') {
            setLoggedIn(true);
            render();
          } else {
            root.querySelector('#adminLoginError').classList.remove('hidden');
          }
        });
      }

      function renderDashboardView() {
        const db = store.getDB();
        const stats = store.getAnalytics();
        const allShows = store.getAllShowsWithMovies();
        const today = new Date().toISOString().slice(0, 10);
        const cloudInfo = typeof store.getCloudStatus === 'function'
          ? store.getCloudStatus()
          : { enabled: false, baseUrl: '', status: 'local', lastError: '' };
        const cloudBtnStyle = cloudInfo.enabled
          ? (cloudInfo.status === 'error'
              ? 'bg-red-500/15 hover:bg-red-500/25 text-red-300 border-red-500/40'
              : 'bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border-emerald-500/40')
          : 'bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border-amber-500/40 animate-pulse';
        const cloudBtnLabel = cloudInfo.enabled
          ? (cloudInfo.status === 'error' ? 'Cloud Sync Error' : 'Cloud Sync: LIVE')
          : 'Enable Phone Sync';

        root.innerHTML = `
          <div class="min-h-screen w-full bg-[#07080d] text-slate-100 pb-12">
            <!-- Top Admin Header -->
            <header class="sticky top-0 z-30 glass-panel border-b border-slate-800 px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
              <div class="flex items-center gap-3">
                <div class="w-10 h-10 rounded-xl bg-gradient-to-tr from-rose-600 via-fuchsia-600 to-indigo-600 flex items-center justify-center shadow-lg">
                  <i class="fa-solid fa-sliders text-white"></i>
                </div>
                <div>
                  <div class="flex items-center gap-2">
                    <h1 class="font-display font-black text-base sm:text-lg text-white">CINEVERSE <span class="text-rose-500">POS ADMIN</span></h1>
                    <span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
                      <span class="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>API SYNC LIVE
                    </span>
                  </div>
                  <p class="text-[11px] text-slate-400">Showtime Manager • Vista/Qube Style Control • Auto-Syncs to Customer 3D & BookMyShow</p>
                </div>
              </div>

              <div class="flex items-center gap-2 flex-wrap">
                <button id="btnCloudSyncSetup" class="px-3 py-2 rounded-xl text-xs font-bold border transition-colors flex items-center gap-1.5 ${cloudBtnStyle}">
                  <i class="fa-solid fa-cloud"></i>
                  <span>${cloudBtnLabel}</span>
                </button>
                <button id="btnAdminSimBooking" class="px-3 py-2 rounded-xl text-xs font-semibold bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 transition-colors flex items-center gap-1.5">
                  <i class="fa-solid fa-bolt"></i>
                  <span>Simulate BMS Booking</span>
                </button>
                <button id="btnAdminResetDemo" class="px-3 py-2 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition-colors">
                  Reset Demo
                </button>
                <button id="btnAdminToCustomer" class="px-3.5 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-600/25 transition-all flex items-center gap-1.5">
                  <i class="fa-solid fa-vr-cardboard"></i>
                  <span>Customer 3D View</span>
                </button>
                <button id="btnAdminLogout" title="Logout" class="w-9 h-9 rounded-xl bg-slate-800 hover:bg-rose-600/30 text-slate-300 hover:text-rose-300 border border-slate-700 flex items-center justify-center transition-colors">
                  <i class="fa-solid fa-power-off text-xs"></i>
                </button>
              </div>
            </header>

            <main class="max-w-7xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
              <!-- Live KPI Revenue & Occupancy Cards -->
              <section class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div class="glass-panel p-4 rounded-2xl border border-emerald-500/25 bg-gradient-to-br from-emerald-950/30 to-slate-900/80">
                  <div class="flex items-center justify-between text-xs text-slate-400 mb-1">
                    <span>Total Box Office Revenue</span>
                    <i class="fa-solid fa-indian-rupee-sign text-emerald-400"></i>
                  </div>
                  <div class="font-display font-black text-2xl sm:text-3xl text-emerald-400 font-mono">${formatINR(stats.boxOfficeRevenue)}</div>
                  <div class="text-[11px] text-slate-400 mt-1">Web & Partner API Gross: <span class="text-slate-200 font-semibold">${formatINR(stats.loggedBookingRevenue)}</span></div>
                </div>

                <div class="glass-panel p-4 rounded-2xl border border-blue-500/25 bg-gradient-to-br from-blue-950/30 to-slate-900/80">
                  <div class="flex items-center justify-between text-xs text-slate-400 mb-1">
                    <span>Tickets Sold / Occupied</span>
                    <i class="fa-solid fa-ticket text-blue-400"></i>
                  </div>
                  <div class="font-display font-black text-2xl sm:text-3xl text-white font-mono">${stats.totalBookedSeats} <span class="text-sm font-normal text-slate-400">/ ${stats.totalCapacity}</span></div>
                  <div class="w-full h-1.5 bg-slate-800 rounded-full mt-2 overflow-hidden">
                    <div class="h-full bg-blue-500 rounded-full" style="width: ${stats.occupancyPct}%"></div>
                  </div>
                </div>

                <div class="glass-panel p-4 rounded-2xl border border-fuchsia-500/25 bg-gradient-to-br from-fuchsia-950/30 to-slate-900/80">
                  <div class="flex items-center justify-between text-xs text-slate-400 mb-1">
                    <span>Active Published Shows</span>
                    <i class="fa-solid fa-film text-fuchsia-400"></i>
                  </div>
                  <div class="font-display font-black text-2xl sm:text-3xl text-white font-mono">${stats.openShowsCount} <span class="text-sm font-normal text-slate-400">OPEN</span></div>
                  <div class="text-[11px] text-slate-400 mt-1">Across <span class="text-fuchsia-300 font-semibold">${stats.totalMovies}</span> catalog movies</div>
                </div>

                <div class="glass-panel p-4 rounded-2xl border border-amber-500/25 bg-gradient-to-br from-amber-950/30 to-slate-900/80">
                  <div class="flex items-center justify-between text-xs text-slate-400 mb-1">
                    <span>Aggregator API Sync</span>
                    <i class="fa-solid fa-tower-broadcast text-amber-400"></i>
                  </div>
                  <div class="font-display font-black text-xl text-amber-300">200 OK • LIVE</div>
                  <div class="text-[11px] text-slate-400 mt-1">CineVerse Web • BookMyShow • District</div>
                </div>
              </section>

              <!-- 4-Step Showtime Publisher Grid -->
              <section class="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <!-- Left Column: Step 1 (Movie Catalog) -->
                <div class="lg:col-span-5 glass-panel p-5 rounded-3xl border border-slate-700/70">
                  <div class="flex items-center justify-between mb-4">
                    <div>
                      <span class="text-[10px] font-bold uppercase tracking-widest text-rose-400">Step 1 • Movie Catalog</span>
                      <h2 class="font-display font-bold text-lg text-white">Add New Release</h2>
                    </div>
                    <span class="px-2 py-0.5 rounded bg-slate-800 text-[10px] font-mono text-slate-300">${db.movies.length} Movies</span>
                  </div>

                  <form id="formAddMovie" class="space-y-3">
                    <div>
                      <label class="block text-[11px] font-semibold text-slate-300 mb-1">Movie Title *</label>
                      <input id="inpMovieTitle" type="text" placeholder="e.g. LEO 2 / PUSHPA 2 / AVATAR 3" required class="w-full px-3 py-2 rounded-xl bg-slate-950/80 border border-slate-700 text-xs text-white focus:outline-none focus:border-rose-500" />
                    </div>
                    <div class="grid grid-cols-3 gap-2">
                      <div>
                        <label class="block text-[11px] font-semibold text-slate-300 mb-1">Language</label>
                        <select id="inpMovieLang" class="w-full px-2.5 py-2 rounded-xl bg-slate-950/80 border border-slate-700 text-xs text-white focus:outline-none focus:border-rose-500">
                          <option value="Tamil">Tamil</option>
                          <option value="English">English</option>
                          <option value="Hindi">Hindi</option>
                          <option value="Telugu">Telugu</option>
                          <option value="Malayalam">Malayalam</option>
                        </select>
                      </div>
                      <div>
                        <label class="block text-[11px] font-semibold text-slate-300 mb-1">Certificate</label>
                        <select id="inpMovieCert" class="w-full px-2.5 py-2 rounded-xl bg-slate-950/80 border border-slate-700 text-xs text-white focus:outline-none focus:border-rose-500">
                          <option value="U/A">U/A</option>
                          <option value="UA16+">UA16+</option>
                          <option value="U">U</option>
                          <option value="A">A</option>
                        </select>
                      </div>
                      <div>
                        <label class="block text-[11px] font-semibold text-slate-300 mb-1">Duration</label>
                        <input id="inpMovieDur" type="text" value="2h 35m" class="w-full px-2.5 py-2 rounded-xl bg-slate-950/80 border border-slate-700 text-xs text-white focus:outline-none focus:border-rose-500" />
                      </div>
                    </div>

                    <div class="grid grid-cols-2 gap-2">
                      <div>
                        <label class="block text-[11px] font-semibold text-slate-300 mb-1">Genre</label>
                        <input id="inpMovieGenre" type="text" value="Action / Thriller" class="w-full px-3 py-2 rounded-xl bg-slate-950/80 border border-slate-700 text-xs text-white focus:outline-none focus:border-rose-500" />
                      </div>
                      <div>
                        <label class="block text-[11px] font-semibold text-slate-300 mb-1">3D Screen Visual Theme</label>
                        <select id="inpMovieTheme" class="w-full px-2.5 py-2 rounded-xl bg-slate-950/80 border border-slate-700 text-xs text-white focus:outline-none focus:border-rose-500">
                          <option value="dune">Fire & Embers (Amber)</option>
                          <option value="interstellar">Cosmic Space (Blue)</option>
                          <option value="cyberpunk">Neon Cyberpunk (Pink)</option>
                          <option value="classic">Silver Screen</option>
                        </select>
                      </div>
                    </div>

                    <div class="p-3 rounded-2xl bg-slate-950/60 border border-slate-800 space-y-2">
                      <label class="block text-[11px] font-semibold text-rose-300 flex items-center justify-between">
                        <span><i class="fa-solid fa-film mr-1"></i>3D Screen Trailer Video (Optional)</span>
                        <span class="text-[9px] text-slate-400 font-normal">MP4/WebM or YouTube</span>
                      </label>
                      <input id="inpMovieTrailerUrl" type="url" placeholder="Paste .mp4 / .webm URL or YouTube link" class="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-rose-500" />
                      <div class="flex items-center gap-2">
                        <label class="flex-1 cursor-pointer px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-dashed border-slate-600 hover:border-rose-400 text-[11px] text-slate-300 flex items-center justify-center gap-1.5 transition">
                          <i class="fa-solid fa-upload text-rose-400"></i>
                          <span id="inpMovieTrailerFileLabel" class="truncate">Or Upload Local .MP4 / .WebM File</span>
                          <input id="inpMovieTrailerFile" type="file" accept="video/mp4,video/webm,video/ogg,video/*" class="hidden" />
                        </label>
                      </div>
                    </div>

                    <button type="submit" class="w-full py-2.5 rounded-xl font-bold text-xs bg-slate-800 hover:bg-rose-600 text-white border border-slate-600 hover:border-rose-500 transition-all flex items-center justify-center gap-2">
                      <i class="fa-solid fa-plus"></i>
                      <span>Add Movie to Catalog</span>
                    </button>
                  </form>

                  <!-- Catalog Preview Pills -->
                  <div class="mt-4 pt-3 border-t border-slate-800">
                    <div class="text-[10px] uppercase tracking-wider text-slate-400 mb-2 font-bold">Catalog Movies (Click to Set Trailer Video)</div>
                    <div class="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                      ${db.movies.map(m => {
                        const hasTrailer = m.trailerVideoType && m.trailerVideoType !== 'canvas';
                        return `
                        <button type="button" data-set-trailer="${m.id}" title="Click to assign or change 3D Screen Trailer Video for ${m.title}" class="px-2.5 py-1 rounded-lg bg-slate-800/80 hover:bg-slate-700 border ${hasTrailer ? 'border-rose-500/50 text-white' : 'border-slate-700 text-slate-200'} text-[11px] font-semibold flex items-center gap-1.5 transition">
                          <span class="w-2 h-2 rounded-full" style="background:${m.accentHex || '#ff8822'}"></span>
                          <span>${m.title}</span>
                          ${hasTrailer ? '<i class="fa-solid fa-video text-rose-400 text-[10px]"></i>' : ''}
                          <span class="text-[9px] text-slate-400">(${m.language})</span>
                        </button>
                      `;
                      }).join('')}
                    </div>
                  </div>
                </div>

                <!-- Right Column: Steps 2, 3 & 4 (Show Scheduler + Price Card + Publish Open for Sale) -->
                <div class="lg:col-span-7 glass-panel p-5 rounded-3xl border border-slate-700/70 flex flex-col justify-between">
                  <div>
                    <div class="flex items-center justify-between mb-4">
                      <div>
                        <span class="text-[10px] font-bold uppercase tracking-widest text-indigo-400">Steps 2, 3 & 4 • Schedule, Rate Card & Publish</span>
                        <h2 class="font-display font-bold text-lg text-white">Open New Show for Sale</h2>
                      </div>
                      <span class="px-2.5 py-1 rounded-full text-[10px] font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">Auto-Sync API</span>
                    </div>

                    <form id="formPublishShow" class="space-y-4">
                      <!-- Step 2: Screen & Timing -->
                      <div class="p-3.5 rounded-2xl bg-slate-950/50 border border-slate-800 space-y-3">
                        <div class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Step 2 — Screen & Show Scheduling</div>
                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label class="block text-[11px] font-semibold text-slate-300 mb-1">Select Movie</label>
                            <select id="pubMovieId" class="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-indigo-500">
                              ${db.movies.map(m => `<option value="${m.id}">${m.title} (${m.language} • ${m.certificate})</option>`).join('')}
                            </select>
                          </div>
                          <div>
                            <label class="block text-[11px] font-semibold text-slate-300 mb-1">Screen / Audi</label>
                            <select id="pubScreen" class="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-indigo-500">
                              <option value="Screen 1 • 4K LASER ATMOS">Screen 1 • 4K LASER ATMOS</option>
                              <option value="Screen 1 • PLUSH DOLBY 7.1">Screen 1 • PLUSH DOLBY 7.1</option>
                              <option value="Screen 1 • R[XL] ATMOS">Screen 1 • R[XL] ATMOS</option>
                              <option value="Screen 2 • Dolby Atmos">Screen 2 • Dolby Atmos</option>
                              <option value="Screen 3 • 4K Gold">Screen 3 • 4K Gold</option>
                            </select>
                          </div>
                        </div>

                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label class="block text-[11px] font-semibold text-slate-300 mb-1">Show Date</label>
                            <input id="pubDate" type="date" value="${today}" required class="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-indigo-500" />
                          </div>
                          <div>
                            <label class="block text-[11px] font-semibold text-slate-300 mb-1">Show Timing</label>
                            <input id="pubTime" type="text" value="06:30 PM" required class="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white font-mono focus:outline-none focus:border-indigo-500" />
                          </div>
                        </div>

                        <div class="flex flex-wrap gap-1.5">
                          ${['10:30 AM', '02:15 PM', '06:30 PM', '08:30 PM', '10:15 PM'].map(t => `
                            <button type="button" data-time="${t}" class="quick-time-btn px-2.5 py-1 rounded-lg text-[11px] font-mono font-semibold bg-slate-800 hover:bg-indigo-600 text-slate-300 hover:text-white border border-slate-700 transition-colors">${t}</button>
                          `).join('')}
                        </div>
                      </div>

                      <!-- Step 3: Price Card Setup -->
                      <div class="p-3.5 rounded-2xl bg-slate-950/50 border border-slate-800">
                        <div class="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2.5">Step 3 — Ticket Price Card Setup (INR ₹)</div>
                        <div class="grid grid-cols-3 gap-3">
                          <div class="p-2.5 rounded-xl bg-slate-900 border border-sky-500/30">
                            <label class="block text-[10px] font-bold text-sky-300 mb-1">Front Row (Rows A–B)</label>
                            <div class="flex items-center gap-1">
                              <span class="text-slate-400 text-xs font-mono">₹</span>
                              <input id="pubFrontPrice" type="number" min="20" value="60" required class="w-full bg-transparent text-sm font-black font-mono text-white focus:outline-none" />
                            </div>
                          </div>
                          <div class="p-2.5 rounded-xl bg-slate-900 border border-emerald-500/30">
                            <label class="block text-[10px] font-bold text-emerald-300 mb-1">Regular (Rows C–L)</label>
                            <div class="flex items-center gap-1">
                              <span class="text-slate-400 text-xs font-mono">₹</span>
                              <input id="pubRegularPrice" type="number" min="50" value="150" required class="w-full bg-transparent text-sm font-black font-mono text-white focus:outline-none" />
                            </div>
                          </div>
                          <div class="p-2.5 rounded-xl bg-slate-900 border border-amber-500/30">
                            <label class="block text-[10px] font-bold text-amber-300 mb-1">VIP (Rows M–T)</label>
                            <div class="flex items-center gap-1">
                              <span class="text-slate-400 text-xs font-mono">₹</span>
                              <input id="pubVipPrice" type="number" min="80" value="250" required class="w-full bg-transparent text-sm font-black font-mono text-white focus:outline-none" />
                            </div>
                          </div>
                        </div>
                      </div>

                      <!-- Step 4: Publish Open for Sale -->
                      <button type="submit" class="w-full py-3.5 rounded-2xl font-display font-extrabold text-sm bg-gradient-to-r from-emerald-600 via-teal-600 to-blue-600 hover:from-emerald-500 hover:via-teal-500 hover:to-blue-500 text-white shadow-xl shadow-emerald-600/25 transition-all flex items-center justify-center gap-2.5">
                        <i class="fa-solid fa-rocket"></i>
                        <span>Step 4: Publish Show & Open for Sale (Live Sync)</span>
                      </button>
                    </form>
                  </div>
                </div>
              </section>

              <!-- Scheduled Shows Table + Partner API Feed & Bookings Ledger -->
              <section class="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <!-- Shows Management Table -->
                <div class="lg:col-span-7 glass-panel p-5 rounded-3xl border border-slate-700/70">
                  <div class="flex items-center justify-between mb-4">
                    <h3 class="font-display font-bold text-base text-white flex items-center gap-2">
                      <i class="fa-solid fa-calendar-days text-rose-400"></i>
                      <span>Scheduled Shows & Occupancy</span>
                    </h3>
                    <span class="text-[11px] text-slate-400">${store.TOTAL_SEATS_PER_SHOW} Seats / Show</span>
                  </div>

                  <div class="overflow-x-auto">
                    <table class="w-full text-left text-xs">
                      <thead class="text-[10px] uppercase text-slate-400 border-b border-slate-800">
                        <tr>
                          <th class="pb-2.5">Movie & Screen</th>
                          <th class="pb-2.5">Showtime</th>
                          <th class="pb-2.5">Rates (F/R/V)</th>
                          <th class="pb-2.5">Booked</th>
                          <th class="pb-2.5">Revenue</th>
                          <th class="pb-2.5 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody class="divide-y divide-slate-800/70">
                        ${allShows.map(sh => {
                          let rev = 0;
                          sh.bookedSeats.forEach(sid => {
                            rev += store.getSeatTierAndPrice(sid.split('_')[0], sh.prices).price;
                          });
                          const pct = Math.round((sh.bookedSeats.length / store.TOTAL_SEATS_PER_SHOW) * 100);
                          const isOpen = sh.status === 'OPEN';
                          return `
                            <tr class="hover:bg-slate-800/30">
                              <td class="py-3 pr-2">
                                <div class="font-bold text-white flex items-center gap-1.5">
                                  <span>${sh.movie.title}</span>
                                  ${sh.movie.trailerVideoType && sh.movie.trailerVideoType !== 'canvas'
                                    ? `<span class="px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/30 text-[9px] font-semibold"><i class="fa-solid fa-play mr-0.5"></i>${sh.movie.trailerVideoType === 'youtube' ? 'YouTube' : 'Video'}</span>`
                                    : ''}
                                </div>
                                <div class="text-[10px] text-slate-400">${sh.screen}</div>
                              </td>
                              <td class="py-3 pr-2 font-mono">
                                <div class="text-slate-200">${sh.time}</div>
                                <div class="text-[10px] text-slate-500">${sh.date}</div>
                              </td>
                              <td class="py-3 pr-2 font-mono text-[11px] text-slate-300">
                                ₹${sh.prices.front} / ₹${sh.prices.regular} / ₹${sh.prices.vip}
                              </td>
                              <td class="py-3 pr-2">
                                <div class="font-mono font-bold text-white">${sh.bookedSeats.length}/${store.TOTAL_SEATS_PER_SHOW} <span class="text-[10px] text-slate-400">(${pct}%)</span></div>
                                <div class="w-16 h-1 bg-slate-800 rounded-full mt-1"><div class="h-full bg-amber-400 rounded-full" style="width:${pct}%"></div></div>
                              </td>
                              <td class="py-3 pr-2 font-mono font-bold text-emerald-400">${formatINR(rev)}</td>
                              <td class="py-3 text-right space-x-1 whitespace-nowrap">
                                <button data-set-trailer="${sh.movie.id}" title="Upload/Set Trailer Video to play on the 3D Screen for this movie" class="px-2 py-1 rounded-lg text-[10px] font-bold bg-rose-600/25 hover:bg-rose-600 text-rose-300 hover:text-white border border-rose-500/40 transition"><i class="fa-solid fa-clapperboard mr-1"></i>Trailer</button>
                                <button data-edit-show="${sh.id}" title="Edit Movie, Screen, Time or Ticket Prices" class="px-2 py-1 rounded-lg text-[10px] font-bold bg-sky-600/25 hover:bg-sky-600 text-sky-300 hover:text-white border border-sky-500/40 transition"><i class="fa-solid fa-pen"></i></button>
                                <button data-toggle-show="${sh.id}" title="${isOpen ? 'Show is LIVE for booking. Click to pause.' : 'Show is PAUSED (hidden from customer). Click to make LIVE!'}" class="px-2.5 py-1 rounded-lg text-[10px] font-bold ${isOpen ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'}">${isOpen ? '● LIVE' : 'PAUSED'}</button>
                                <button data-preview-show="${sh.id}" title="Open this show in Customer 3D View" class="px-2 py-1 rounded-lg text-[10px] font-bold bg-indigo-600/80 hover:bg-indigo-500 text-white">3D</button>
                                <button data-delete-show="${sh.id}" title="Remove this show" class="px-2 py-1 rounded-lg text-[10px] font-bold bg-red-600/20 hover:bg-red-600 text-red-300 hover:text-white border border-red-500/35 transition"><i class="fa-solid fa-trash"></i></button>
                              </td>
                            </tr>
                          `;
                        }).join('')}
                      </tbody>
                    </table>
                  </div>
                </div>

                <!-- Right: Partner Aggregator API Sync Feed + Recent Bookings -->
                <div class="lg:col-span-5 space-y-6">
                  <!-- API Feed -->
                  <div class="glass-panel p-5 rounded-3xl border border-slate-700/70">
                    <h3 class="font-display font-bold text-base text-white flex items-center gap-2 mb-3">
                      <i class="fa-solid fa-plug-circle-check text-emerald-400"></i>
                      <span>Partner API Sync Feed</span>
                    </h3>
                    <div class="space-y-2 max-h-48 overflow-y-auto pr-1">
                      ${db.apiSyncLogs.map(log => `
                        <div class="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800 text-[11px]">
                          <div class="flex items-center justify-between mb-1">
                            <span class="font-bold text-white">${log.movieTitle} • ${log.showTime}</span>
                            <span class="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 font-mono text-[9px] font-bold">${log.status}</span>
                          </div>
                          <div class="text-slate-400 font-mono text-[10px]">${log.payloadSummary}</div>
                          <div class="flex items-center justify-between mt-1.5 text-[9px] text-slate-500">
                            <span>Synced: ${log.targets.join(' • ')}</span>
                            <span>${formatTimeAgo(log.timestamp)}</span>
                          </div>
                        </div>
                      `).join('')}
                    </div>
                  </div>

                  <!-- Recent Ticket Bookings Ledger -->
                  <div class="glass-panel p-5 rounded-3xl border border-slate-700/70">
                    <h3 class="font-display font-bold text-base text-white flex items-center gap-2 mb-3">
                      <i class="fa-solid fa-receipt text-amber-400"></i>
                      <span>Live Booking Ledger</span>
                    </h3>
                    <div class="space-y-2 max-h-52 overflow-y-auto pr-1">
                      ${db.bookings.slice(0, 12).map(b => `
                        <div class="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800 flex items-center justify-between gap-2 text-xs">
                          <div class="min-w-0">
                            <div class="font-bold text-white truncate">${b.movieTitle} <span class="text-[10px] font-mono text-indigo-400">${b.ref}</span></div>
                            <div class="text-[10px] text-slate-400">${b.showTime} • Seats: <span class="text-slate-200 font-mono">${b.seats.map(s => s.replace('_', '')).join(', ')}</span></div>
                            <div class="text-[9px] text-slate-500">${b.channel}${b.promoCode ? ` • <span class="text-emerald-400">${b.promoCode} (-₹${b.discountAmount})</span>` : ''} • ${formatTimeAgo(b.createdAt)}</div>
                          </div>
                          <div class="text-right shrink-0">
                            <div class="font-mono font-black text-emerald-400">${formatINR(b.totalAmount)}</div>
                          </div>
                        </div>
                      `).join('')}
                    </div>
                  </div>
                </div>
              </section>
            </main>

            <!-- Trailer Video Assignment Modal -->
            <div id="adminTrailerModal" class="fixed inset-0 z-50 hidden items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
              <div class="w-full max-w-md glass-panel rounded-3xl p-6 border border-slate-700 bg-slate-900/95 space-y-4 shadow-2xl">
                <div class="flex items-center justify-between">
                  <div>
                    <span class="text-[10px] font-bold uppercase tracking-widest text-rose-400">3D Cinema Screen Playback</span>
                    <h3 id="trailerModalMovieTitle" class="font-display font-bold text-lg text-white">Assign Trailer Video</h3>
                  </div>
                  <button id="btnCloseTrailerModal" class="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center">
                    <i class="fa-solid fa-xmark text-xs"></i>
                  </button>
                </div>

                <div class="p-3 rounded-2xl bg-indigo-500/10 border border-indigo-500/30 text-[11px] text-indigo-200 leading-relaxed">
                  <strong>How it plays on the 3D Screen:</strong><br/>
                  • <strong>Local .MP4 / .WebM upload</strong> (stored via IndexedDB) or direct <strong>.MP4 URL</strong> plays directly on the 3D cinema screen with reactive room lighting!<br/>
                  • <strong>YouTube link</strong> embeds into the Theater Trailer Player on the customer screen.
                </div>

                <div class="space-y-3">
                  <div>
                    <label class="block text-[11px] font-semibold text-slate-300 mb-1">Upload Video File (.MP4 / .WebM from PC)</label>
                    <label class="w-full cursor-pointer px-3.5 py-3 rounded-xl bg-slate-950 hover:bg-slate-800 border border-dashed border-rose-500/50 text-xs text-slate-200 flex items-center justify-center gap-2 transition">
                      <i class="fa-solid fa-cloud-arrow-up text-rose-400"></i>
                      <span id="modalTrailerFileName">Choose .mp4 / .webm video file...</span>
                      <input id="modalTrailerFileInput" type="file" accept="video/mp4,video/webm,video/ogg,video/*" class="hidden" />
                    </label>
                  </div>

                  <div class="text-center text-[10px] uppercase tracking-widest text-slate-500">— OR —</div>

                  <div>
                    <label class="block text-[11px] font-semibold text-slate-300 mb-1">Trailer Video URL (.MP4 / .WebM or YouTube URL)</label>
                    <input id="modalTrailerUrlInput" type="url" placeholder="https://youtube.com/watch?v=... or https://.../trailer.mp4" class="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-rose-500" />
                  </div>
                </div>

                <div class="flex items-center justify-between gap-2 pt-2">
                  <button id="btnResetTrailerCanvas" type="button" class="px-3 py-2 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700">
                    Use 3D Animation
                  </button>
                  <button id="btnSaveTrailerConfig" type="button" class="px-4 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-rose-600 to-indigo-600 hover:from-rose-500 hover:to-indigo-500 text-white shadow-lg">
                    Save & Play on Screen
                  </button>
                </div>
              </div>
            </div>

            <!-- Edit Show Modal -->
            <div id="adminEditShowModal" class="fixed inset-0 z-50 hidden items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
              <div class="w-full max-w-md glass-panel rounded-3xl p-6 border border-slate-700 bg-slate-900/95 space-y-4 shadow-2xl">
                <div class="flex items-center justify-between">
                  <div>
                    <span class="text-[10px] font-bold uppercase tracking-widest text-sky-400">Modify Schedule & Rates</span>
                    <h3 class="font-display font-bold text-lg text-white">Edit Show Details</h3>
                  </div>
                  <button id="btnCloseEditShowModal" class="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center">
                    <i class="fa-solid fa-xmark text-xs"></i>
                  </button>
                </div>

                <form id="formEditShow" class="space-y-3">
                  <div>
                    <label class="block text-[11px] font-semibold text-slate-300 mb-1">Movie</label>
                    <select id="editShowMovieId" class="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-sky-500">
                      ${db.movies.map(m => `<option value="${m.id}">${m.title} (${m.language})</option>`).join('')}
                    </select>
                  </div>
                  <div>
                    <label class="block text-[11px] font-semibold text-slate-300 mb-1">Screen / Audi</label>
                    <select id="editShowScreen" class="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-sky-500">
                      <option value="Screen 1 • 4K LASER ATMOS">Screen 1 • 4K LASER ATMOS</option>
                      <option value="Screen 1 • PLUSH DOLBY 7.1">Screen 1 • PLUSH DOLBY 7.1</option>
                      <option value="Screen 1 • R[XL] ATMOS">Screen 1 • R[XL] ATMOS</option>
                      <option value="Screen 2 • Dolby Atmos">Screen 2 • Dolby Atmos</option>
                      <option value="Screen 3 • 4K Gold">Screen 3 • 4K Gold</option>
                    </select>
                  </div>
                  <div class="grid grid-cols-2 gap-3">
                    <div>
                      <label class="block text-[11px] font-semibold text-slate-300 mb-1">Show Date</label>
                      <input id="editShowDate" type="date" required class="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-sky-500" />
                    </div>
                    <div>
                      <label class="block text-[11px] font-semibold text-slate-300 mb-1">Show Timing</label>
                      <input id="editShowTime" type="text" required class="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white font-mono focus:outline-none focus:border-sky-500" />
                    </div>
                  </div>
                  <div class="grid grid-cols-3 gap-2">
                    <div>
                      <label class="block text-[10px] font-bold text-sky-300 mb-1">Front ₹</label>
                      <input id="editShowFront" type="number" min="20" required class="w-full px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-mono text-white" />
                    </div>
                    <div>
                      <label class="block text-[10px] font-bold text-emerald-300 mb-1">Regular ₹</label>
                      <input id="editShowRegular" type="number" min="50" required class="w-full px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-mono text-white" />
                    </div>
                    <div>
                      <label class="block text-[10px] font-bold text-amber-300 mb-1">VIP ₹</label>
                      <input id="editShowVip" type="number" min="80" required class="w-full px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-mono text-white" />
                    </div>
                  </div>
                  <div class="flex justify-end gap-2 pt-2">
                    <button type="button" id="btnCancelEditShow" class="px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700">Cancel</button>
                    <button type="submit" class="px-4 py-2 rounded-xl text-xs font-bold bg-sky-600 hover:bg-sky-500 text-white shadow-lg">Save Changes</button>
                  </div>
                </form>
              </div>
            </div>

            <!-- Delete Show Confirmation Modal -->
            <div id="adminDeleteShowModal" class="fixed inset-0 z-50 hidden items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
              <div class="w-full max-w-sm glass-panel rounded-3xl p-6 border border-rose-500/40 bg-slate-900/95 space-y-4 shadow-2xl text-center">
                <div class="w-11 h-11 mx-auto rounded-full bg-red-500/20 border border-red-500/40 flex items-center justify-center text-red-400">
                  <i class="fa-solid fa-trash"></i>
                </div>
                <div>
                  <h3 class="font-display font-bold text-base text-white">Remove This Show?</h3>
                  <p id="deleteShowSummary" class="text-xs text-slate-400 mt-1">This show will be removed immediately from Customer Showtimes.</p>
                </div>
                <div class="flex items-center justify-center gap-2">
                  <button id="btnCancelDeleteShow" type="button" class="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700">Cancel</button>
                  <button id="btnConfirmDeleteShow" type="button" class="px-4 py-2 rounded-xl text-xs font-bold bg-red-600 hover:bg-red-500 text-white shadow-lg">Yes, Remove Show</button>
                </div>
              </div>
            </div>

            <!-- Cross-Device Cloud Sync Setup Modal -->
            <div id="adminCloudSyncModal" class="fixed inset-0 z-50 hidden items-center justify-center p-4 bg-black/85 backdrop-blur-sm overflow-y-auto">
              <div class="w-full max-w-xl glass-panel rounded-3xl p-6 border border-cyan-500/40 bg-slate-900/95 space-y-4 shadow-2xl my-auto">
                <div class="flex items-start justify-between gap-3">
                  <div>
                    <div class="text-[11px] font-bold uppercase tracking-wider text-cyan-400">Cross-Device Real-Time Sync</div>
                    <h3 class="font-display font-bold text-lg text-white">Connect Cloud Database (Laptop &harr; Phone)</h3>
                  </div>
                  <button id="btnCloseCloudModal" type="button" class="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center">
                    <i class="fa-solid fa-xmark"></i>
                  </button>
                </div>

                <div class="p-3.5 rounded-2xl bg-slate-800/70 border border-slate-700 text-xs text-slate-300 space-y-1.5">
                  <div class="font-bold text-white flex items-center gap-1.5">
                    <i class="fa-solid fa-bolt text-amber-400"></i> 60-Second Free Setup (Firebase Realtime Database):
                  </div>
                  <ol class="list-decimal list-inside space-y-1 text-slate-300">
                    <li>Open <a href="https://console.firebase.google.com/" target="_blank" rel="noopener" class="text-cyan-400 underline">console.firebase.google.com</a> &rarr; Create / open a project.</li>
                    <li>Left menu &rarr; <b>Build &rarr; Realtime Database</b> &rarr; Click <b>Create Database</b>.</li>
                    <li>Choose <b>Start in Test Mode</b> &rarr; Enable.</li>
                    <li>Copy the Database URL (looks like <code class="text-emerald-300">https://your-app-default-rtdb.firebaseio.com</code>) &amp; paste below.</li>
                  </ol>
                </div>

                <div class="space-y-2">
                  <label class="text-xs font-semibold text-slate-300 block">Firebase Realtime Database URL</label>
                  <input id="inpCloudDbUrl" type="url" value="${escapeHtml(cloudInfo.baseUrl || '')}" placeholder="https://your-project-default-rtdb.firebaseio.com" class="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:border-cyan-500 outline-none" />
                </div>

                <div id="cloudSyncFeedback" class="hidden text-xs px-3 py-2 rounded-xl border"></div>

                <div class="flex flex-wrap items-center gap-2">
                  <button id="btnSaveCloudUrl" type="button" class="px-4 py-2.5 rounded-xl text-xs font-bold bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white shadow-lg flex items-center gap-1.5">
                    <i class="fa-solid fa-cloud-arrow-up"></i> Save &amp; Push Shows to Cloud
                  </button>
                  <button id="btnTestPullCloud" type="button" class="px-3.5 py-2.5 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700">
                    Pull Latest
                  </button>
                  <button id="btnDisconnectCloud" type="button" class="px-3 py-2.5 rounded-xl text-xs font-semibold bg-red-500/15 hover:bg-red-500/25 text-red-300 border border-red-500/30">
                    Disconnect
                  </button>
                </div>

                <div class="pt-3 border-t border-slate-800 space-y-2">
                  <div class="flex items-center justify-between gap-2">
                    <span class="text-xs font-bold text-white">📱 Test Immediately on Phone:</span>
                    <button id="btnCopyPhoneCloudLink" type="button" class="px-3 py-1.5 rounded-lg text-[11px] font-bold bg-emerald-600 hover:bg-emerald-500 text-white">
                      Copy Phone Link
                    </button>
                  </div>
                  <p class="text-[11px] text-slate-400">
                    To make the main Vercel link (<code class="text-slate-300">cinema-3d-booking-zeta.vercel.app</code>) sync automatically for <b>every visitor</b> without needing a special link, paste your URL into <code class="text-amber-300">cineverse-store.js</code> line 12 and push to GitHub:
                  </p>
                  <pre id="cloudSnippetCode" class="p-2.5 rounded-xl bg-black/60 border border-slate-800 text-[11px] text-emerald-300 overflow-x-auto select-all">const DEFAULT_CLOUD_DB_URL = '${escapeHtml(cloudInfo.baseUrl || 'https://YOUR-PROJECT-default-rtdb.firebaseio.com')}';</pre>
                </div>
              </div>
            </div>
          </div>
        `;

        // Wire Event Handlers
        root.querySelector('#btnAdminLogout').addEventListener('click', () => {
          setLoggedIn(false);
          render();
        });

        root.querySelector('#btnAdminToCustomer').addEventListener('click', onClose);

        root.querySelector('#btnAdminResetDemo').addEventListener('click', () => {
          store.resetDemoData();
          render();
        });

        root.querySelector('#btnAdminSimBooking').addEventListener('click', () => {
          const openShows = store.getOpenShows();
          if (!openShows.length) return;
          const targetShow = openShows[0];
          const bookedSet = new Set(targetShow.bookedSeats);
          const freeIds = [];
          store.ROW_LETTERS.forEach(rl => {
            for (let s = 1; s <= store.SEATS_PER_ROW; s++) {
              const sid = `${rl}_${s}`;
              if (!bookedSet.has(sid)) freeIds.push(sid);
            }
          });
          if (freeIds.length < 2) return;
          const pick = freeIds.slice(0, 2);
          const sub = pick.reduce((sum, sid) => sum + store.getSeatTierAndPrice(sid.split('_')[0], targetShow.prices).price, 0);
          const conv = pick.length * 25;
          const gst = Math.round((sub + conv) * 0.18);
          store.recordBooking({
            showId: targetShow.id,
            seatIds: pick,
            subtotal: sub,
            convenienceFee: conv,
            gst,
            totalAmount: sub + conv + gst,
            channel: 'BookMyShow API'
          });
          render();
        });

        root.querySelectorAll('.quick-time-btn').forEach(btn => {
          btn.addEventListener('click', () => {
            root.querySelector('#pubTime').value = btn.dataset.time;
          });
        });

        const addTrailerFileInp = root.querySelector('#inpMovieTrailerFile');
        const addTrailerFileLabel = root.querySelector('#inpMovieTrailerFileLabel');
        if (addTrailerFileInp) {
          addTrailerFileInp.addEventListener('change', () => {
            const f = addTrailerFileInp.files && addTrailerFileInp.files[0];
            addTrailerFileLabel.textContent = f ? `${f.name} (${(f.size / (1024 * 1024)).toFixed(1)} MB)` : 'Or Upload Local .MP4 / .WebM File';
          });
        }

        root.querySelector('#formAddMovie').addEventListener('submit', async (e) => {
          e.preventDefault();
          const themeColors = {
            dune: '#ff8822',
            interstellar: '#38bdf8',
            cyberpunk: '#ec4899',
            classic: '#cbd5e1'
          };
          const theme = root.querySelector('#inpMovieTheme').value;
          const trailerUrlVal = root.querySelector('#inpMovieTrailerUrl') ? root.querySelector('#inpMovieTrailerUrl').value : '';
          const trailerFile = addTrailerFileInp && addTrailerFileInp.files && addTrailerFileInp.files[0];
          const added = store.addMovie({
            title: root.querySelector('#inpMovieTitle').value,
            language: root.querySelector('#inpMovieLang').value,
            certificate: root.querySelector('#inpMovieCert').value,
            duration: root.querySelector('#inpMovieDur').value,
            genre: root.querySelector('#inpMovieGenre').value,
            trailerTheme: theme,
            trailerUrl: trailerFile ? '' : trailerUrlVal,
            accentHex: themeColors[theme] || '#ff8822'
          });
          if (added && trailerFile && typeof store.saveTrailerFile === 'function') {
            await store.saveTrailerFile(added.id, trailerFile);
          }
          render();
          const sel = root.querySelector('#pubMovieId');
          if (sel && added) sel.value = added.id;
        });

        // Trailer Modal Wiring
        const trailerModal = root.querySelector('#adminTrailerModal');
        const trailerModalTitle = root.querySelector('#trailerModalMovieTitle');
        const modalFileInp = root.querySelector('#modalTrailerFileInput');
        const modalFileLabel = root.querySelector('#modalTrailerFileName');
        const modalUrlInp = root.querySelector('#modalTrailerUrlInput');
        let editingTrailerMovieId = null;

        function openTrailerModal(movieId) {
          const movie = store.getDB().movies.find(m => m.id === movieId);
          if (!movie || !trailerModal) return;
          editingTrailerMovieId = movieId;
          trailerModalTitle.textContent = `${movie.title} • Screen Trailer`;
          modalUrlInp.value = movie.trailerUrl || '';
          modalFileInp.value = '';
          modalFileLabel.textContent = movie.trailerVideoType === 'idb' && movie.trailerVideoName
            ? `Current: ${movie.trailerVideoName} (Click to replace)`
            : 'Choose .mp4 / .webm video file...';
          trailerModal.classList.remove('hidden');
          trailerModal.classList.add('flex');
        }

        function closeTrailerModal() {
          if (!trailerModal) return;
          trailerModal.classList.add('hidden');
          trailerModal.classList.remove('flex');
          editingTrailerMovieId = null;
        }

        if (modalFileInp) {
          modalFileInp.addEventListener('change', () => {
            const f = modalFileInp.files && modalFileInp.files[0];
            modalFileLabel.textContent = f ? `${f.name} (${(f.size / (1024 * 1024)).toFixed(1)} MB)` : 'Choose .mp4 / .webm video file...';
          });
        }
        if (root.querySelector('#btnCloseTrailerModal')) {
          root.querySelector('#btnCloseTrailerModal').addEventListener('click', closeTrailerModal);
        }
        if (root.querySelector('#btnResetTrailerCanvas')) {
          root.querySelector('#btnResetTrailerCanvas').addEventListener('click', () => {
            if (!editingTrailerMovieId) return;
            store.clearMovieTrailer(editingTrailerMovieId);
            closeTrailerModal();
            render();
          });
        }
        if (root.querySelector('#btnSaveTrailerConfig')) {
          root.querySelector('#btnSaveTrailerConfig').addEventListener('click', async () => {
            if (!editingTrailerMovieId) return;
            const file = modalFileInp && modalFileInp.files && modalFileInp.files[0];
            const urlVal = modalUrlInp.value.trim();
            if (file && typeof store.saveTrailerFile === 'function') {
              await store.saveTrailerFile(editingTrailerMovieId, file);
            } else {
              store.setMovieTrailerUrl(editingTrailerMovieId, urlVal);
            }
            closeTrailerModal();
            render();
          });
        }

        root.querySelectorAll('[data-set-trailer]').forEach(btn => {
          btn.addEventListener('click', () => {
            openTrailerModal(btn.dataset.setTrailer);
          });
        });

        // Edit Show Modal Wiring
        const editShowModal = root.querySelector('#adminEditShowModal');
        const formEditShow = root.querySelector('#formEditShow');
        let editingShowId = null;

        function openEditShowModal(showId) {
          const sh = store.getAllShowsWithMovies().find(s => s.id === showId);
          if (!sh || !editShowModal) return;
          editingShowId = showId;
          root.querySelector('#editShowMovieId').value = sh.movieId;
          const screenSel = root.querySelector('#editShowScreen');
          if (!Array.from(screenSel.options).some(o => o.value === sh.screen)) {
            const opt = document.createElement('option');
            opt.value = sh.screen;
            opt.textContent = sh.screen;
            screenSel.appendChild(opt);
          }
          screenSel.value = sh.screen;
          root.querySelector('#editShowDate').value = sh.date;
          root.querySelector('#editShowTime').value = sh.time;
          root.querySelector('#editShowFront').value = sh.prices.front;
          root.querySelector('#editShowRegular').value = sh.prices.regular;
          root.querySelector('#editShowVip').value = sh.prices.vip;
          editShowModal.classList.remove('hidden');
          editShowModal.classList.add('flex');
        }

        function closeEditShowModal() {
          if (!editShowModal) return;
          editShowModal.classList.add('hidden');
          editShowModal.classList.remove('flex');
          editingShowId = null;
        }

        if (root.querySelector('#btnCloseEditShowModal')) root.querySelector('#btnCloseEditShowModal').addEventListener('click', closeEditShowModal);
        if (root.querySelector('#btnCancelEditShow')) root.querySelector('#btnCancelEditShow').addEventListener('click', closeEditShowModal);
        if (formEditShow) {
          formEditShow.addEventListener('submit', (e) => {
            e.preventDefault();
            if (!editingShowId) return;
            store.updateShow(editingShowId, {
              movieId: root.querySelector('#editShowMovieId').value,
              screen: root.querySelector('#editShowScreen').value,
              date: root.querySelector('#editShowDate').value,
              time: root.querySelector('#editShowTime').value,
              frontPrice: root.querySelector('#editShowFront').value,
              regularPrice: root.querySelector('#editShowRegular').value,
              vipPrice: root.querySelector('#editShowVip').value
            });
            closeEditShowModal();
            render();
          });
        }

        root.querySelectorAll('[data-edit-show]').forEach(btn => {
          btn.addEventListener('click', () => openEditShowModal(btn.dataset.editShow));
        });

        // Delete Show Confirmation Wiring
        const deleteShowModal = root.querySelector('#adminDeleteShowModal');
        const deleteShowSummary = root.querySelector('#deleteShowSummary');
        let deletingShowId = null;

        function openDeleteShowModal(showId) {
          const sh = store.getAllShowsWithMovies().find(s => s.id === showId);
          if (!sh || !deleteShowModal) return;
          deletingShowId = showId;
          deleteShowSummary.textContent = `${sh.movie.title} • ${sh.date} • ${sh.time} (${sh.screen})`;
          deleteShowModal.classList.remove('hidden');
          deleteShowModal.classList.add('flex');
        }

        function closeDeleteShowModal() {
          if (!deleteShowModal) return;
          deleteShowModal.classList.add('hidden');
          deleteShowModal.classList.remove('flex');
          deletingShowId = null;
        }

        if (root.querySelector('#btnCancelDeleteShow')) root.querySelector('#btnCancelDeleteShow').addEventListener('click', closeDeleteShowModal);
        if (root.querySelector('#btnConfirmDeleteShow')) {
          root.querySelector('#btnConfirmDeleteShow').addEventListener('click', () => {
            if (deletingShowId) store.deleteShow(deletingShowId);
            closeDeleteShowModal();
            render();
          });
        }

        root.querySelectorAll('[data-delete-show]').forEach(btn => {
          btn.addEventListener('click', () => openDeleteShowModal(btn.dataset.deleteShow));
        });

        root.querySelector('#formPublishShow').addEventListener('submit', (e) => {
          e.preventDefault();
          store.publishShow({
            movieId: root.querySelector('#pubMovieId').value,
            screen: root.querySelector('#pubScreen').value,
            date: root.querySelector('#pubDate').value,
            time: root.querySelector('#pubTime').value,
            frontPrice: root.querySelector('#pubFrontPrice').value,
            regularPrice: root.querySelector('#pubRegularPrice').value,
            vipPrice: root.querySelector('#pubVipPrice').value
          });
          render();
        });

        root.querySelectorAll('[data-toggle-show]').forEach(btn => {
          btn.addEventListener('click', () => {
            store.toggleShowStatus(btn.dataset.toggleShow);
            render();
          });
        });

        root.querySelectorAll('[data-preview-show]').forEach(btn => {
          btn.addEventListener('click', () => {
            onPreviewShow(btn.dataset.previewShow);
          });
        });

        // Cloud Sync Modal Wiring
        const cloudModal = root.querySelector('#adminCloudSyncModal');
        const cloudUrlInput = root.querySelector('#inpCloudDbUrl');
        const cloudFeedback = root.querySelector('#cloudSyncFeedback');
        const cloudSnippetCode = root.querySelector('#cloudSnippetCode');

        function setCloudFeedback(msg, ok) {
          if (!cloudFeedback) return;
          cloudFeedback.textContent = msg;
          cloudFeedback.className = 'text-xs px-3 py-2 rounded-xl border ' + (ok
            ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
            : 'bg-red-500/15 border-red-500/40 text-red-300');
        }

        function updateCloudSnippet(urlVal) {
          if (!cloudSnippetCode) return;
          const clean = (urlVal || '').trim() || 'https://YOUR-PROJECT-default-rtdb.firebaseio.com';
          cloudSnippetCode.textContent = `const DEFAULT_CLOUD_DB_URL = '${clean}';`;
        }

        const btnCloudSyncSetup = root.querySelector('#btnCloudSyncSetup');
        if (btnCloudSyncSetup && cloudModal) {
          btnCloudSyncSetup.addEventListener('click', () => {
            const st = typeof store.getCloudStatus === 'function' ? store.getCloudStatus() : { baseUrl: '' };
            if (cloudUrlInput) {
              cloudUrlInput.value = st.baseUrl || '';
              updateCloudSnippet(cloudUrlInput.value);
            }
            if (cloudFeedback) cloudFeedback.classList.add('hidden');
            cloudModal.classList.remove('hidden');
            cloudModal.classList.add('flex');
          });
        }

        if (cloudUrlInput) {
          cloudUrlInput.addEventListener('input', () => updateCloudSnippet(cloudUrlInput.value));
        }

        const btnCloseCloudModal = root.querySelector('#btnCloseCloudModal');
        if (btnCloseCloudModal && cloudModal) {
          btnCloseCloudModal.addEventListener('click', () => {
            cloudModal.classList.add('hidden');
            cloudModal.classList.remove('flex');
          });
        }

        const btnSaveCloudUrl = root.querySelector('#btnSaveCloudUrl');
        if (btnSaveCloudUrl) {
          btnSaveCloudUrl.addEventListener('click', async () => {
            if (typeof store.configureCloudUrl !== 'function') return;
            const raw = cloudUrlInput ? cloudUrlInput.value.trim() : '';
            if (!raw) {
              setCloudFeedback('Please paste your Firebase Realtime Database URL first.', false);
              return;
            }
            btnSaveCloudUrl.disabled = true;
            btnSaveCloudUrl.textContent = 'Connecting...';
            const res = await store.configureCloudUrl(raw);
            btnSaveCloudUrl.disabled = false;
            btnSaveCloudUrl.innerHTML = '<i class="fa-solid fa-cloud-arrow-up"></i> Save &amp; Push Shows to Cloud';
            setCloudFeedback(res.message, res.ok);
            if (res.ok && res.baseUrl) {
              updateCloudSnippet(res.baseUrl);
              setTimeout(() => {
                renderDashboardView();
              }, 900);
            }
          });
        }

        const btnTestPullCloud = root.querySelector('#btnTestPullCloud');
        if (btnTestPullCloud) {
          btnTestPullCloud.addEventListener('click', async () => {
            if (typeof store.syncNow !== 'function') return;
            await store.syncNow();
            const st = store.getCloudStatus();
            if (st.status === 'connected') {
              setCloudFeedback('Pulled latest shows & bookings from cloud!', true);
            } else {
              setCloudFeedback(st.lastError || 'Connect a Cloud URL first.', false);
            }
          });
        }

        const btnDisconnectCloud = root.querySelector('#btnDisconnectCloud');
        if (btnDisconnectCloud) {
          btnDisconnectCloud.addEventListener('click', async () => {
            if (typeof store.configureCloudUrl !== 'function') return;
            await store.configureCloudUrl('');
            if (cloudUrlInput) cloudUrlInput.value = '';
            updateCloudSnippet('');
            setCloudFeedback('Disconnected local override. Using browser storage only.', true);
          });
        }

        const btnCopyPhoneCloudLink = root.querySelector('#btnCopyPhoneCloudLink');
        if (btnCopyPhoneCloudLink) {
          btnCopyPhoneCloudLink.addEventListener('click', async () => {
            const raw = (cloudUrlInput ? cloudUrlInput.value.trim() : '') || (cloudInfo.baseUrl || '');
            if (!raw) {
              setCloudFeedback('Paste your Firebase URL above before copying the Phone link.', false);
              return;
            }
            const clean = raw.replace(/\/+$/, '');
            const phoneUrl = `https://cinema-3d-booking-zeta.vercel.app/?cloud=${encodeURIComponent(clean)}`;
            try {
              await navigator.clipboard.writeText(phoneUrl);
              setCloudFeedback('Copied Phone link! Send to your phone: ' + phoneUrl, true);
            } catch (_) {
              setCloudFeedback('Open on Phone: ' + phoneUrl, true);
            }
          });
        }
      }

      // Live re-render when Customer books tickets in another tab or cloud updates
      const unsubscribe = store.subscribe(() => {
        if (!isLoggedIn()) return;
        const cloudModal = root.querySelector('#adminCloudSyncModal');
        if (cloudModal && !cloudModal.classList.contains('hidden')) return;
        renderDashboardView();
      });

      render();
      return unsubscribe;
    }
  };

  global.CineVerseAdminUI = CineVerseAdminUI;
})(window);
