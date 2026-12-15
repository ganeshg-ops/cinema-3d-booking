/**
 * CineVerse 3D - Shared Cinema Store & Aggregator API Sync Simulator
 * Manages Movies, Showtimes, 3-Tier Price Cards, Live Seat Occupancy, Bookings, and Revenue.
 * Syncs across tabs via localStorage + BroadcastChannel.
 */
(function (global) {
  // =========================================================================
  // GLOBAL CROSS-DEVICE CLOUD SYNC (Firebase Realtime Database REST URL)
  // Paste your Firebase RTDB URL below so ALL phones & laptops sync live!
  // Example: 'https://cineverse-3d-default-rtdb.firebaseio.com'
  // =========================================================================
  const DEFAULT_CLOUD_DB_URL = 'https://cineverse-3d-168f6-default-rtdb.firebaseio.com';
  const CLOUD_URL_STORAGE_KEY = 'cineverse_cloud_db_url';

  const STORAGE_KEY = 'cineverse_3d_pos_db_v1';
  const ALT_STORAGE_KEY = 'cineverse_3d_pos_db_v2';
  const CHANNEL_NAME = 'cineverse_3d_sync_channel';

  const ROW_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T'];
  const SEATS_PER_ROW = 30;

  function dateOffsetISO(daysOffset) {
    const d = new Date();
    d.setDate(d.getDate() + daysOffset);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }

  // Deterministic seeded pseudo-random helper for realistic pre-booked clusters
  function generateInitialBookedSeats(seedStr, targetRatio) {
    let seed = 0;
    for (let i = 0; i < seedStr.length; i++) {
      seed = (seed * 31 + seedStr.charCodeAt(i)) >>> 0;
    }
    function nextRand() {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    const booked = new Set();
    for (let r = 0; r < ROW_LETTERS.length; r++) {
      for (let s = 1; s <= SEATS_PER_ROW; s++) {
        if (nextRand() < targetRatio) {
          booked.add(`${ROW_LETTERS[r]}_${s}`);
          if (s < SEATS_PER_ROW && nextRand() < 0.65) {
            booked.add(`${ROW_LETTERS[r]}_${s + 1}`);
          }
        }
      }
    }
    return Array.from(booked);
  }

  function createDefaultState() {
    const day0 = dateOffsetISO(0);
    const day1 = dateOffsetISO(1);
    const day2 = dateOffsetISO(2);
    const day3 = dateOffsetISO(3);
    const day4 = dateOffsetISO(4);

    const movies = [
      {
        id: 'mov_dune2',
        title: 'DUNE: PART TWO',
        language: 'English',
        certificate: 'U/A',
        duration: '2h 46m',
        genre: 'IMAX 3D',
        trailerTheme: 'dune',
        posterUrl: '',
        accentHex: '#ff8822'
      },
      {
        id: 'mov_interstellar',
        title: 'INTERSTELLAR',
        language: 'English',
        certificate: 'U/A',
        duration: '2h 49m',
        genre: '4K LASER • 70MM',
        trailerTheme: 'interstellar',
        posterUrl: '',
        accentHex: '#38bdf8'
      },
      {
        id: 'mov_neotokyo',
        title: 'NEO TOKYO 2099',
        language: 'Tamil',
        certificate: 'UA16+',
        duration: '2h 24m',
        genre: '2D • DOLBY ATMOS',
        trailerTheme: 'cyberpunk',
        posterUrl: '',
        accentHex: '#ec4899'
      }
    ];

    const showSpecs = [
      // Day 0 (Today)
      { id: 'show_d0_1', movieId: 'mov_dune2', date: day0, time: '10:30 AM', screen: 'Screen 1 • PLUSH DOLBY 7.1', prices: { front: 60, regular: 150, vip: 250 }, ratio: 0.14 },
      { id: 'show_d0_2', movieId: 'mov_dune2', date: day0, time: '06:30 PM', screen: 'Screen 1 • 4K LASER ATMOS', prices: { front: 60, regular: 150, vip: 250 }, ratio: 0.22 },
      { id: 'show_d0_3', movieId: 'mov_interstellar', date: day0, time: '11:00 AM', screen: 'Screen 1 • R[XL] ATMOS', prices: { front: 80, regular: 180, vip: 280 }, ratio: 0.16 },
      { id: 'show_d0_4', movieId: 'mov_interstellar', date: day0, time: '02:30 PM', screen: 'Screen 2 • PLUSH DOLBY 7.1', prices: { front: 60, regular: 150, vip: 250 }, ratio: 0.18 },
      { id: 'show_d0_5', movieId: 'mov_interstellar', date: day0, time: '06:45 PM', screen: 'Screen 1 • R[XL] ATMOS', prices: { front: 80, regular: 180, vip: 280 }, ratio: 0.26 },
      { id: 'show_d0_6', movieId: 'mov_neotokyo', date: day0, time: '02:45 PM', screen: 'Screen 1 • R[XL] ATMOS', prices: { front: 60, regular: 150, vip: 250 }, ratio: 0.48 },
      { id: 'show_d0_7', movieId: 'mov_neotokyo', date: day0, time: '10:45 PM', screen: 'Screen 2 • R[XL] ATMOS', prices: { front: 60, regular: 150, vip: 250 }, ratio: 0.12 },

      // Day 1 (Tomorrow)
      { id: 'show_d1_1', movieId: 'mov_dune2', date: day1, time: '10:30 AM', screen: 'Screen 1 • PLUSH DOLBY 7.1', prices: { front: 60, regular: 150, vip: 250 }, ratio: 0.12 },
      { id: 'show_d1_2', movieId: 'mov_dune2', date: day1, time: '06:30 PM', screen: 'Screen 1 • 4K LASER ATMOS', prices: { front: 60, regular: 150, vip: 250 }, ratio: 0.34 },
      { id: 'show_d1_3', movieId: 'mov_interstellar', date: day1, time: '11:00 AM', screen: 'Screen 1 • R[XL] ATMOS', prices: { front: 80, regular: 180, vip: 280 }, ratio: 0.15 },
      { id: 'show_d1_4', movieId: 'mov_interstellar', date: day1, time: '02:30 PM', screen: 'Screen 2 • PLUSH DOLBY 7.1', prices: { front: 60, regular: 150, vip: 250 }, ratio: 0.11 },
      { id: 'show_d1_5', movieId: 'mov_interstellar', date: day1, time: '06:45 PM', screen: 'Screen 1 • R[XL] ATMOS', prices: { front: 80, regular: 180, vip: 280 }, ratio: 0.19 },
      { id: 'show_d1_6', movieId: 'mov_neotokyo', date: day1, time: '02:45 PM', screen: 'Screen 1 • R[XL] ATMOS', prices: { front: 60, regular: 150, vip: 250 }, ratio: 0.45 },
      { id: 'show_d1_7', movieId: 'mov_neotokyo', date: day1, time: '10:45 PM', screen: 'Screen 2 • R[XL] ATMOS', prices: { front: 60, regular: 150, vip: 250 }, ratio: 0.10 },

      // Days +2 to +4
      { id: 'show_d2_1', movieId: 'mov_dune2', date: day2, time: '10:30 AM', screen: 'Screen 1 • PLUSH DOLBY 7.1', prices: { front: 60, regular: 150, vip: 250 }, ratio: 0.08 },
      { id: 'show_d2_2', movieId: 'mov_dune2', date: day2, time: '06:30 PM', screen: 'Screen 1 • 4K LASER ATMOS', prices: { front: 60, regular: 150, vip: 250 }, ratio: 0.16 },
      { id: 'show_d2_3', movieId: 'mov_interstellar', date: day2, time: '02:30 PM', screen: 'Screen 2 • PLUSH DOLBY 7.1', prices: { front: 60, regular: 150, vip: 250 }, ratio: 0.10 },
      { id: 'show_d2_4', movieId: 'mov_neotokyo', date: day2, time: '06:45 PM', screen: 'Screen 1 • R[XL] ATMOS', prices: { front: 60, regular: 150, vip: 250 }, ratio: 0.14 },

      { id: 'show_d3_1', movieId: 'mov_dune2', date: day3, time: '06:30 PM', screen: 'Screen 1 • 4K LASER ATMOS', prices: { front: 60, regular: 150, vip: 250 }, ratio: 0.06 },
      { id: 'show_d3_2', movieId: 'mov_interstellar', date: day3, time: '10:15 PM', screen: 'Screen 1 • R[XL] ATMOS', prices: { front: 80, regular: 180, vip: 280 }, ratio: 0.08 },

      { id: 'show_d4_1', movieId: 'mov_dune2', date: day4, time: '10:30 AM', screen: 'Screen 1 • PLUSH DOLBY 7.1', prices: { front: 60, regular: 150, vip: 250 }, ratio: 0.05 },
      { id: 'show_d4_2', movieId: 'mov_neotokyo', date: day4, time: '06:30 PM', screen: 'Screen 2 • R[XL] ATMOS', prices: { front: 60, regular: 150, vip: 250 }, ratio: 0.07 }
    ];

    const shows = showSpecs.map((sp, idx) => ({
      id: sp.id,
      movieId: sp.movieId,
      screen: sp.screen,
      date: sp.date,
      time: sp.time,
      prices: sp.prices,
      status: 'OPEN',
      bookedSeats: generateInitialBookedSeats(sp.id, sp.ratio),
      publishedAt: new Date(Date.now() - 3600 * 1000 * Math.max(1, 10 - idx)).toISOString()
    }));

    // Seed initial realistic bookings matching existing occupied seats
    function calcSeatPrice(seatId, prices) {
      const row = seatId.split('_')[0];
      if (row === 'A') return prices.front;
      if (['B', 'C', 'D', 'E'].includes(row)) return prices.regular;
      return prices.vip;
    }

    const bookings = [];
    shows.slice(0, 4).forEach((sh, idx) => {
      const mov = movies.find(m => m.id === sh.movieId);
      const sampleSeats = sh.bookedSeats.slice(0, 4);
      const base = sampleSeats.reduce((acc, sid) => acc + calcSeatPrice(sid, sh.prices), 0);
      const conv = sampleSeats.length * 25;
      const gst = Math.round((base + conv) * 0.18);
      bookings.push({
        ref: `CV3D-${4100 + idx * 123}-${8810 + idx * 47}`,
        showId: sh.id,
        movieTitle: mov ? mov.title : 'Cinema Show',
        screen: sh.screen,
        showTime: sh.time,
        seats: sampleSeats,
        subtotal: base,
        convenienceFee: conv,
        gst,
        totalAmount: base + conv + gst,
        channel: idx % 2 === 0 ? 'CineVerse Web' : 'BookMyShow API',
        createdAt: new Date(Date.now() - (idx + 1) * 1800 * 1000).toISOString()
      });
    });

    const apiSyncLogs = [
      {
        id: 'sync_init_1',
        timestamp: new Date(Date.now() - 3600 * 1000 * 2).toISOString(),
        showId: 'show_d0_2',
        movieTitle: 'DUNE: PART TWO',
        showTime: '06:30 PM',
        targets: ['CineVerse Web', 'BookMyShow API', 'District API'],
        status: '200 OK',
        payloadSummary: 'Front ₹60 | Reg ₹150 | VIP ₹250 • 160 Seats'
      }
    ];

    return {
      version: 2,
      capacity: 600,
      activeShowId: 'show_d0_2',
      theatre: {
        name: 'CINEVERSE 3D • 4K RGB LASER ATMOS',
        address: 'Anna Salai, Gandhi Nagar, Shenoy Nagar, Madurai, Tamil Nadu 625020, India'
      },
      movies,
      shows,
      bookings,
      apiSyncLogs
    };
  }

  let channel = null;
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      channel = new BroadcastChannel(CHANNEL_NAME);
    }
  } catch (e) {}

  const listeners = new Set();

  // --- Cloud Sync Helpers (Firebase Realtime Database REST + Live SSE) ---
  let cloudStatusState = 'local'; // 'local' | 'connecting' | 'connected' | 'error'
  let cloudLastSyncAt = null;
  let cloudLastError = '';
  let cloudEventSource = null;
  let cloudPollTimer = null;
  let cloudPushInFlight = false;

  function normalizeCloudUrl(raw) {
    if (!raw) return '';
    let s = String(raw).trim();
    if (!s) return '';
    if (!/^https?:\/\//i.test(s)) s = 'https://' + s;
    s = s.replace(/\/cineverse_db\.json.*$/i, '').replace(/\/+$/, '');
    return s;
  }

  // Allow instant phone sync via ?cloud=https://... URL param
  try {
    if (global.location && global.location.search) {
      const params = new URLSearchParams(global.location.search);
      const cloudParam = params.get('cloud');
      if (cloudParam) {
        const norm = normalizeCloudUrl(cloudParam);
        if (norm) localStorage.setItem(CLOUD_URL_STORAGE_KEY, norm);
      }
    }
  } catch (e) {}

  function getCloudBaseUrl() {
    let custom = '';
    try {
      custom = localStorage.getItem(CLOUD_URL_STORAGE_KEY) || '';
    } catch (e) {}
    return normalizeCloudUrl(custom || DEFAULT_CLOUD_DB_URL);
  }

  function getCloudEndpoint() {
    const base = getCloudBaseUrl();
    return base ? `${base}/cineverse_db.json` : '';
  }

  function notifyListeners(eventType, db) {
    const payload = { type: eventType, timestamp: Date.now() };
    listeners.forEach(cb => {
      try { cb(payload, db); } catch (e) {}
    });
  }

  function loadDB() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.movies) && Array.isArray(parsed.shows)) {
          if (parsed.capacity !== 600) {
            parsed.capacity = 600;
            saveDB(parsed, 'upgrade_600', false, true);
          }
          return parsed;
        }
      }
      // Fallback check if data was written to v2 key earlier
      const altRaw = localStorage.getItem(ALT_STORAGE_KEY);
      if (altRaw) {
        const altParsed = JSON.parse(altRaw);
        if (altParsed && Array.isArray(altParsed.movies) && Array.isArray(altParsed.shows)) {
          altParsed.capacity = 600;
          saveDB(altParsed, 'init', false, true);
          return altParsed;
        }
      }
    } catch (e) {}
    const fresh = createDefaultState();
    fresh.isSeed = true;
    fresh.updatedAt = 1;
    saveDB(fresh, 'init', false, true);
    return fresh;
  }

  function saveDB(db, eventType = 'update', broadcast = true, skipCloudPush = false) {
    if (!skipCloudPush) {
      delete db.isSeed;
      db.updatedAt = Date.now();
    }
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch (e) {}
    if (broadcast) {
      const payload = { type: eventType, timestamp: Date.now() };
      if (channel) {
        try {
          channel.postMessage(payload);
        } catch (e) {}
      }
      listeners.forEach(cb => {
        try { cb(payload, db); } catch (e) {}
      });
    }
    if (!skipCloudPush && getCloudEndpoint()) {
      pushCloudDB(db);
    }
  }

  async function pushCloudDB(db) {
    const endpoint = getCloudEndpoint();
    if (!endpoint || typeof fetch !== 'function') return false;
    cloudPushInFlight = true;
    try {
      const res = await fetch(endpoint, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(db)
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      cloudStatusState = 'connected';
      cloudLastSyncAt = Date.now();
      cloudLastError = '';
      cloudPushInFlight = false;
      return true;
    } catch (err) {
      cloudStatusState = 'error';
      cloudLastError = err && err.message ? err.message : 'Cloud write failed';
      cloudPushInFlight = false;
      notifyListeners('cloud_status_changed', loadDB());
      return false;
    }
  }

  async function pullCloudDB(silent = true) {
    const endpoint = getCloudEndpoint();
    if (!endpoint || typeof fetch !== 'function' || cloudPushInFlight) return null;
    try {
      const res = await fetch(`${endpoint}?t=${Date.now()}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const cloudData = await res.json();
      cloudStatusState = 'connected';
      cloudLastSyncAt = Date.now();
      cloudLastError = '';

      if (cloudData === null) {
        // Brand-new empty cloud DB: upload local seed/shows once
        const localDb = loadDB();
        await pushCloudDB(localDb);
        if (!silent) notifyListeners('cloud_sync', localDb);
        return localDb;
      }

      if (cloudData && Array.isArray(cloudData.movies) && Array.isArray(cloudData.shows)) {
        cloudData.capacity = 600;
        const localDb = loadDB();
        // Never overwrite real Admin shows on this device with another visitor's fresh default seed
        if (cloudData.isSeed && !localDb.isSeed) {
          await pushCloudDB(localDb);
          if (!silent) notifyListeners('cloud_status_changed', localDb);
          return localDb;
        }
        const cloudTs = Number(cloudData.updatedAt) || 0;
        const localTs = Number(localDb.updatedAt) || 0;
        if (cloudTs !== localTs || JSON.stringify(cloudData.shows) !== JSON.stringify(localDb.shows) || JSON.stringify(cloudData.movies) !== JSON.stringify(localDb.movies)) {
          saveDB(cloudData, 'cloud_sync', true, true);
        } else if (!silent) {
          notifyListeners('cloud_status_changed', localDb);
        }
        return cloudData;
      }
      return null;
    } catch (err) {
      cloudStatusState = 'error';
      cloudLastError = err && err.message ? err.message : 'Cloud fetch failed';
      if (!silent) notifyListeners('cloud_status_changed', loadDB());
      return null;
    }
  }

  function startCloudRealtime() {
    if (cloudEventSource) {
      try { cloudEventSource.close(); } catch (e) {}
      cloudEventSource = null;
    }
    if (cloudPollTimer) {
      clearInterval(cloudPollTimer);
      cloudPollTimer = null;
    }
    const endpoint = getCloudEndpoint();
    if (!endpoint || typeof fetch !== 'function') {
      cloudStatusState = 'local';
      return;
    }

    cloudStatusState = 'connecting';
    pullCloudDB(false);

    if (typeof EventSource !== 'undefined') {
      try {
        cloudEventSource = new EventSource(endpoint);
        const onCloudStreamMsg = (ev) => {
          if (cloudPushInFlight) return;
          try {
            const parsed = JSON.parse(ev.data);
            if (parsed && parsed.path === '/' && parsed.data && Array.isArray(parsed.data.shows)) {
              parsed.data.capacity = 600;
              cloudStatusState = 'connected';
              cloudLastSyncAt = Date.now();
              cloudLastError = '';
              saveDB(parsed.data, 'cloud_sync', true, true);
            } else if (parsed && parsed.path) {
              pullCloudDB(true);
            }
          } catch (e) {}
        };
        cloudEventSource.addEventListener('put', onCloudStreamMsg);
        cloudEventSource.addEventListener('patch', onCloudStreamMsg);
        cloudEventSource.onerror = () => {
          // Keep polling fallback active seamlessly
        };
      } catch (e) {}
    }

    cloudPollTimer = setInterval(() => {
      if (typeof document === 'undefined' || document.visibilityState === 'visible') {
        pullCloudDB(true);
      }
    }, 6000);
  }

  if (channel) {
    channel.onmessage = (ev) => {
      const db = loadDB();
      listeners.forEach(cb => {
        try { cb(ev.data, db); } catch (e) {}
      });
    };
  }

  global.addEventListener('storage', (ev) => {
    if (ev.key === STORAGE_KEY) {
      const db = loadDB();
      listeners.forEach(cb => {
        try { cb({ type: 'storage_sync', timestamp: Date.now() }, db); } catch (e) {}
      });
    }
  });

  function getSeatTierAndPrice(rowLetter, prices) {
    if (rowLetter === 'A' || rowLetter === 'B') {
      return { tier: 'Front Row', price: Number(prices.front) || 60 };
    }
    if (['C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L'].includes(rowLetter)) {
      return { tier: 'Regular', price: Number(prices.regular) || 150 };
    }
    return { tier: 'VIP', price: Number(prices.vip) || 250 };
  }

  function extractYouTubeId(url) {
    if (!url) return null;
    const str = String(url).trim();
    const m = str.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
    return m ? m[1] : null;
  }

  // Shared IndexedDB media storage for local uploaded MP4/WebM trailers across admin.html & index.html
  const MEDIA_DB_NAME = 'cineverse_media_db';
  const MEDIA_STORE_NAME = 'trailers';

  function openMediaDB() {
    return new Promise((resolve, reject) => {
      if (typeof indexedDB === 'undefined') {
        reject(new Error('IndexedDB unavailable'));
        return;
      }
      const req = indexedDB.open(MEDIA_DB_NAME, 1);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains(MEDIA_STORE_NAME)) {
          db.createObjectStore(MEDIA_STORE_NAME, { keyPath: 'movieId' });
        }
      };
      req.onsuccess = (e) => resolve(e.target.result);
      req.onerror = (e) => reject(e.target.error || new Error('IndexedDB error'));
    });
  }

  function putTrailerBlob(movieId, file) {
    return openMediaDB().then(idb => new Promise((resolve, reject) => {
      const tx = idb.transaction(MEDIA_STORE_NAME, 'readwrite');
      const store = tx.objectStore(MEDIA_STORE_NAME);
      const req = store.put({
        movieId,
        blob: file,
        name: file.name || 'trailer.mp4',
        type: file.type || 'video/mp4',
        size: file.size || 0,
        updatedAt: Date.now()
      });
      req.onsuccess = () => resolve(true);
      req.onerror = (e) => reject(e.target.error);
    }));
  }

  function getTrailerBlob(movieId) {
    return openMediaDB().then(idb => new Promise((resolve) => {
      const tx = idb.transaction(MEDIA_STORE_NAME, 'readonly');
      const store = tx.objectStore(MEDIA_STORE_NAME);
      const req = store.get(movieId);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    })).catch(() => null);
  }

  function removeTrailerBlob(movieId) {
    return openMediaDB().then(idb => new Promise((resolve) => {
      const tx = idb.transaction(MEDIA_STORE_NAME, 'readwrite');
      const req = tx.objectStore(MEDIA_STORE_NAME).delete(movieId);
      req.onsuccess = () => resolve(true);
      req.onerror = () => resolve(false);
    })).catch(() => false);
  }

  const CineVerseStore = {
    ROW_LETTERS,
    SEATS_PER_ROW,
    TOTAL_SEATS_PER_SHOW: ROW_LETTERS.length * SEATS_PER_ROW,
    dateOffsetISO,
    extractYouTubeId,

    getTheatreInfo() {
      const db = loadDB();
      return db.theatre || {
        name: 'CINEVERSE 3D • 4K RGB LASER ATMOS',
        address: 'Anna Salai, Gandhi Nagar, Shenoy Nagar, Madurai, Tamil Nadu 625020, India'
      };
    },

    getDB() {
      return loadDB();
    },

    subscribe(callback) {
      listeners.add(callback);
      return () => listeners.delete(callback);
    },

    getSeatTierAndPrice,

    getOpenShows() {
      const db = loadDB();
      return db.shows
        .filter(s => s.status === 'OPEN')
        .map(s => ({
          ...s,
          movie: db.movies.find(m => m.id === s.movieId) || db.movies[0]
        }));
    },

    getAllShowsWithMovies() {
      const db = loadDB();
      return db.shows.map(s => ({
        ...s,
        movie: db.movies.find(m => m.id === s.movieId) || db.movies[0]
      }));
    },

    getActiveShow() {
      const db = loadDB();
      const openShows = db.shows.filter(s => s.status === 'OPEN');
      let show = openShows.find(s => s.id === db.activeShowId) || openShows[0] || db.shows[0];
      const movie = db.movies.find(m => m.id === show.movieId) || db.movies[0];
      return { ...show, movie };
    },

    setActiveShow(showId) {
      const db = loadDB();
      if (db.shows.some(s => s.id === showId)) {
        db.activeShowId = showId;
        saveDB(db, 'active_show_changed');
      }
    },

    addMovie(movieInput) {
      const db = loadDB();
      const rawUrl = String(movieInput.trailerUrl || '').trim();
      const ytId = extractYouTubeId(rawUrl);
      const newMovie = {
        id: 'mov_' + Date.now(),
        title: String(movieInput.title || 'UNTITLED MOVIE').trim().toUpperCase(),
        language: movieInput.language || 'English',
        certificate: movieInput.certificate || 'U/A',
        duration: movieInput.duration || '2h 30m',
        genre: movieInput.genre || 'Action / Drama',
        trailerTheme: movieInput.trailerTheme || 'dune',
        posterUrl: movieInput.posterUrl || '',
        accentHex: movieInput.accentHex || '#ff8822',
        trailerVideoType: ytId ? 'youtube' : (rawUrl ? 'url' : 'canvas'),
        trailerUrl: rawUrl,
        youtubeId: ytId || '',
        trailerVideoName: ytId ? `YouTube (${ytId})` : (rawUrl ? rawUrl.split('/').pop() : ''),
        trailerUpdatedAt: Date.now()
      };
      db.movies.unshift(newMovie);
      saveDB(db, 'movie_added');
      return newMovie;
    },

    async saveTrailerFile(movieId, file) {
      if (!movieId || !file) return null;
      await putTrailerBlob(movieId, file);
      const db = loadDB();
      const movie = db.movies.find(m => m.id === movieId);
      if (!movie) return null;
      movie.trailerVideoType = 'idb';
      movie.trailerUrl = '';
      movie.youtubeId = '';
      movie.trailerVideoName = file.name || 'uploaded_trailer.mp4';
      movie.trailerUpdatedAt = Date.now();
      saveDB(db, 'movie_trailer_updated');
      return movie;
    },

    getTrailerFile(movieId) {
      return getTrailerBlob(movieId);
    },

    setMovieTrailerUrl(movieId, url) {
      const db = loadDB();
      const movie = db.movies.find(m => m.id === movieId);
      if (!movie) return null;
      const trimmed = String(url || '').trim();
      if (!trimmed) {
        return this.clearMovieTrailer(movieId);
      }
      const ytId = extractYouTubeId(trimmed);
      movie.trailerVideoType = ytId ? 'youtube' : 'url';
      movie.trailerUrl = trimmed;
      movie.youtubeId = ytId || '';
      movie.trailerVideoName = ytId ? `YouTube (${ytId})` : trimmed.split('/').pop().slice(0, 32);
      movie.trailerUpdatedAt = Date.now();
      saveDB(db, 'movie_trailer_updated');
      return movie;
    },

    clearMovieTrailer(movieId) {
      removeTrailerBlob(movieId);
      const db = loadDB();
      const movie = db.movies.find(m => m.id === movieId);
      if (!movie) return null;
      movie.trailerVideoType = 'canvas';
      movie.trailerUrl = '';
      movie.youtubeId = '';
      movie.trailerVideoName = '';
      movie.trailerUpdatedAt = Date.now();
      saveDB(db, 'movie_trailer_updated');
      return movie;
    },

    publishShow(showInput) {
      const db = loadDB();
      const movie = db.movies.find(m => m.id === showInput.movieId);
      if (!movie) return null;

      const newShow = {
        id: 'show_' + Date.now(),
        movieId: movie.id,
        screen: showInput.screen || 'Screen 1 • IMAX Laser',
        date: showInput.date || new Date().toISOString().slice(0, 10),
        time: showInput.time || '06:30 PM',
        prices: {
          front: Math.max(20, Number(showInput.frontPrice) || 60),
          regular: Math.max(50, Number(showInput.regularPrice) || 150),
          vip: Math.max(80, Number(showInput.vipPrice) || 250)
        },
        status: 'OPEN',
        bookedSeats: [],
        publishedAt: new Date().toISOString()
      };

      db.shows.unshift(newShow);
      db.activeShowId = newShow.id;

      // Record Partner Aggregator API Sync Log
      db.apiSyncLogs.unshift({
        id: 'sync_' + Date.now(),
        timestamp: new Date().toISOString(),
        showId: newShow.id,
        movieTitle: movie.title,
        showTime: `${newShow.date} • ${newShow.time}`,
        targets: ['CineVerse Web', 'BookMyShow API', 'District API'],
        status: '200 OK',
        payloadSummary: `Front ₹${newShow.prices.front} | Reg ₹${newShow.prices.regular} | VIP ₹${newShow.prices.vip} • 160 Seats`
      });
      if (db.apiSyncLogs.length > 20) db.apiSyncLogs.length = 20;

      saveDB(db, 'show_published');
      return { ...newShow, movie };
    },

    toggleShowStatus(showId) {
      const db = loadDB();
      const show = db.shows.find(s => s.id === showId);
      if (!show) return null;
      show.status = show.status === 'OPEN' ? 'PAUSED' : 'OPEN';
      saveDB(db, 'show_status_toggled');
      return show;
    },

    updateShowPrices(showId, prices) {
      const db = loadDB();
      const show = db.shows.find(s => s.id === showId);
      if (!show) return null;
      show.prices = {
        front: Number(prices.front) || show.prices.front,
        regular: Number(prices.regular) || show.prices.regular,
        vip: Number(prices.vip) || show.prices.vip
      };
      saveDB(db, 'prices_updated');
      return show;
    },

    updateShow(showId, updates) {
      const db = loadDB();
      const show = db.shows.find(s => s.id === showId);
      if (!show) return null;
      if (updates.movieId && db.movies.some(m => m.id === updates.movieId)) {
        show.movieId = updates.movieId;
      }
      if (updates.screen) show.screen = String(updates.screen).trim();
      if (updates.date) show.date = String(updates.date).trim();
      if (updates.time) show.time = String(updates.time).trim();
      show.prices = {
        front: Math.max(20, Number(updates.frontPrice) || show.prices.front),
        regular: Math.max(50, Number(updates.regularPrice) || show.prices.regular),
        vip: Math.max(80, Number(updates.vipPrice) || show.prices.vip)
      };

      const movie = db.movies.find(m => m.id === show.movieId);
      db.apiSyncLogs.unshift({
        id: 'sync_' + Date.now(),
        timestamp: new Date().toISOString(),
        showId: show.id,
        movieTitle: movie ? movie.title : 'Show Updated',
        showTime: `${show.date} • ${show.time}`,
        targets: ['CineVerse Web', 'BookMyShow API', 'District API'],
        status: '200 UPDATED',
        payloadSummary: `Front ₹${show.prices.front} | Reg ₹${show.prices.regular} | VIP ₹${show.prices.vip}`
      });
      if (db.apiSyncLogs.length > 20) db.apiSyncLogs.length = 20;

      saveDB(db, 'show_updated');
      return { ...show, movie };
    },

    deleteShow(showId) {
      const db = loadDB();
      const idx = db.shows.findIndex(s => s.id === showId);
      if (idx === -1) return false;
      const [removed] = db.shows.splice(idx, 1);
      if (db.activeShowId === showId) {
        const nextOpen = db.shows.find(s => s.status === 'OPEN') || db.shows[0];
        db.activeShowId = nextOpen ? nextOpen.id : null;
      }
      const movie = db.movies.find(m => m.id === removed.movieId);
      db.apiSyncLogs.unshift({
        id: 'sync_' + Date.now(),
        timestamp: new Date().toISOString(),
        showId: removed.id,
        movieTitle: movie ? movie.title : 'Removed Show',
        showTime: `${removed.date} • ${removed.time}`,
        targets: ['CineVerse Web', 'BookMyShow API', 'District API'],
        status: 'REMOVED',
        payloadSummary: `Show removed from schedule`
      });
      if (db.apiSyncLogs.length > 20) db.apiSyncLogs.length = 20;
      saveDB(db, 'show_deleted');
      return true;
    },

    getBookings() {
      const db = loadDB();
      return Array.isArray(db.bookings) ? db.bookings : [];
    },

    recordBooking({ showId, seatIds, subtotal, convenienceFee, gst, discountAmount = 0, promoCode = '', totalAmount, ref, channel = 'CineVerse Web' }) {
      const db = loadDB();
      const show = db.shows.find(s => s.id === showId);
      if (!show) return null;
      const movie = db.movies.find(m => m.id === show.movieId);

      const seatSet = new Set(show.bookedSeats);
      seatIds.forEach(id => seatSet.add(id));
      show.bookedSeats = Array.from(seatSet);

      const bookingRecord = {
        ref: ref || `CV3D-${Math.floor(1000 + Math.random() * 9000)}-${Math.floor(1000 + Math.random() * 9000)}`,
        showId: show.id,
        movieTitle: movie ? movie.title : 'Movie Show',
        screen: show.screen,
        showDate: show.date,
        showTime: show.time,
        seats: [...seatIds],
        subtotal,
        convenienceFee,
        gst,
        discountAmount: Number(discountAmount) || 0,
        promoCode: promoCode || '',
        totalAmount,
        channel,
        createdAt: new Date().toISOString()
      };

      db.bookings.unshift(bookingRecord);
      if (db.bookings.length > 50) db.bookings.length = 50;

      const endpoint = getCloudEndpoint();
      if (endpoint && typeof fetch === 'function') {
        // Save locally immediately without blind overwrite, then atomic merge onto cloud DB
        saveDB(db, 'booking_confirmed', true, true);
        (async () => {
          try {
            cloudPushInFlight = true;
            const res = await fetch(`${endpoint}?t=${Date.now()}`);
            const cloudDb = res.ok ? await res.json() : null;
            const targetDb = (cloudDb && Array.isArray(cloudDb.shows)) ? cloudDb : db;
            targetDb.capacity = 600;
            const targetShow = targetDb.shows.find(s => s.id === showId);
            if (targetShow) {
              const merged = new Set(targetShow.bookedSeats || []);
              seatIds.forEach(id => merged.add(id));
              targetShow.bookedSeats = Array.from(merged);
            }
            if (!Array.isArray(targetDb.bookings)) targetDb.bookings = [];
            if (!targetDb.bookings.some(b => b.ref === bookingRecord.ref)) {
              targetDb.bookings.unshift(bookingRecord);
              if (targetDb.bookings.length > 50) targetDb.bookings.length = 50;
            }
            targetDb.updatedAt = Date.now();
            await pushCloudDB(targetDb);
            saveDB(targetDb, 'cloud_sync', true, true);
          } catch (e) {
            cloudPushInFlight = false;
            pushCloudDB(db);
          }
        })();
      } else {
        saveDB(db, 'booking_confirmed');
      }
      return bookingRecord;
    },

    getCloudStatus() {
      return {
        enabled: !!getCloudEndpoint(),
        baseUrl: getCloudBaseUrl(),
        defaultUrl: DEFAULT_CLOUD_DB_URL,
        status: getCloudEndpoint() ? cloudStatusState : 'local',
        lastSyncAt: cloudLastSyncAt,
        lastError: cloudLastError
      };
    },

    async configureCloudUrl(rawUrl) {
      const norm = normalizeCloudUrl(rawUrl);
      try {
        if (norm) localStorage.setItem(CLOUD_URL_STORAGE_KEY, norm);
        else localStorage.removeItem(CLOUD_URL_STORAGE_KEY);
      } catch (e) {}

      if (!norm) {
        startCloudRealtime();
        notifyListeners('cloud_status_changed', loadDB());
        return { ok: true, message: 'Disconnected from Cloud DB (Local Mode).' };
      }

      const testEndpoint = `${norm}/cineverse_db.json`;
      try {
        const res = await fetch(`${testEndpoint}?t=${Date.now()}`);
        if (!res.ok) {
          throw new Error(`Firebase returned HTTP ${res.status}. Make sure Realtime Database is in Test Mode or rules allow read/write.`);
        }
        const existing = await res.json();
        if (existing === null) {
          await pushCloudDB(loadDB());
        } else if (existing && Array.isArray(existing.shows)) {
          existing.capacity = 600;
          saveDB(existing, 'cloud_sync', true, true);
        }
        startCloudRealtime();
        return { ok: true, baseUrl: norm, message: 'Connected & Synced! All devices with this Cloud DB now share live shows.' };
      } catch (err) {
        cloudStatusState = 'error';
        cloudLastError = err && err.message ? err.message : 'Connection failed';
        notifyListeners('cloud_status_changed', loadDB());
        return { ok: false, message: cloudLastError };
      }
    },

    syncNow() {
      return pullCloudDB(false);
    },

    getAnalytics() {
      const db = loadDB();
      let totalBookedSeats = 0;
      let totalCapacity = 0;
      let estimatedBoxOfficeRevenue = 0;

      db.shows.forEach(sh => {
        totalCapacity += this.TOTAL_SEATS_PER_SHOW;
        totalBookedSeats += sh.bookedSeats.length;
        // Include seed seats + booked seats revenue calculation
        sh.bookedSeats.forEach(sid => {
          const row = sid.split('_')[0];
          estimatedBoxOfficeRevenue += getSeatTierAndPrice(row, sh.prices).price;
        });
      });

      const loggedBookingRevenue = db.bookings.reduce((sum, b) => sum + (Number(b.totalAmount) || 0), 0);
      const totalTicketsFromLedger = db.bookings.reduce((sum, b) => sum + (b.seats ? b.seats.length : 0), 0);

      return {
        totalMovies: db.movies.length,
        openShowsCount: db.shows.filter(s => s.status === 'OPEN').length,
        totalShowsCount: db.shows.length,
        totalBookedSeats,
        totalCapacity,
        occupancyPct: totalCapacity > 0 ? Math.round((totalBookedSeats / totalCapacity) * 100) : 0,
        boxOfficeRevenue: estimatedBoxOfficeRevenue,
        loggedBookingRevenue,
        totalTicketsFromLedger
      };
    },

    resetDemoData() {
      const fresh = createDefaultState();
      saveDB(fresh, 'demo_reset');
      return fresh;
    }
  };

  global.CineVerseStore = CineVerseStore;
  startCloudRealtime();
})(window);
