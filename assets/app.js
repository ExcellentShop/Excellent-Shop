(() => {
  const cfg = window.NEXUS_CONFIG || {
    gamesJsonPath: 'assets/games.json',
    coversDir: 'assets/covers',
    fallbackCover: 'assets/covers/220.jpg'
  };

  const fallbackGames = [
    { id: '1174180', title: 'Red Dead Redemption 2', genre: 'Action-Adventure', dev: 'Rockstar Games', year: 2018 },
    { id: '1091500', title: 'Cyberpunk 2077', genre: 'RPG', dev: 'CD Projekt Red', year: 2020 },
    { id: '1245620', title: 'Elden Ring', genre: 'Action RPG', dev: 'FromSoftware', year: 2022 },
    { id: '1086940', title: "Baldur's Gate 3", genre: 'CRPG', dev: 'Larian Studios', year: 2023 },
    { id: '367520', title: 'Hollow Knight', genre: 'Metroidvania', dev: 'Team Cherry', year: 2017 },
    { id: '220', title: 'Half-Life 2', genre: 'FPS', dev: 'Valve', year: 2004 }
  ];

  function normalizeGame(raw) {
    const id = String(raw.id ?? raw.appid ?? raw.slug ?? '');
    return {
      id,
      title: raw.title || raw.name || `Game ${id}`,
      genre: raw.genre || 'Каталог',
      dev: raw.dev || raw.developer || '—',
      year: raw.year || '—',
      desc: raw.desc || raw.description || 'Описание отсутствует.',
      requirements: raw.requirements || 'Системные требования не указаны.',
      cover: raw.cover || (id ? `${cfg.coversDir}/${id}.jpg` : cfg.fallbackCover)
    };
  }

  async function loadGames() {
    try {
      const res = await fetch(cfg.gamesJsonPath, { cache: 'no-store' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      const list = Array.isArray(data) ? data : (data.games || []);
      return list.length ? list.map(normalizeGame) : fallbackGames.map(normalizeGame);
    } catch {
      return fallbackGames.map(normalizeGame);
    }
  }

  function renderCatalog(games) {
    const grid = document.getElementById('gamesGrid');
    const searchInput = document.getElementById('searchInput');
    const genreFilter = document.getElementById('genreFilter');
    if (!grid) return;

    const genres = [...new Set(games.map(g => g.genre).filter(Boolean))];
    if (genreFilter) {
      genres.forEach(genre => {
        const opt = document.createElement('option');
        opt.value = genre;
        opt.textContent = genre;
        genreFilter.appendChild(opt);
      });
    }

    const draw = () => {
      const q = (searchInput?.value || '').trim().toLowerCase();
      const selectedGenre = genreFilter?.value || 'all';

      const filtered = games.filter(g => {
        const matchText = !q || g.title.toLowerCase().includes(q) || g.dev.toLowerCase().includes(q);
        const matchGenre = selectedGenre === 'all' || g.genre === selectedGenre;
        return matchText && matchGenre;
      });

      grid.innerHTML = filtered.map(g => `
        <article class="card">
          <img src="${g.cover}" alt="${g.title}" loading="lazy" onerror="this.src='${cfg.fallbackCover}'">
          <div class="card-body">
            <h3>${g.title}</h3>
            <div class="meta">${g.genre} · ${g.year}</div>
            <div class="meta">${g.dev}</div>
            <a class="btn" href="game.html?id=${encodeURIComponent(g.id)}">Подробнее</a>
          </div>
        </article>
      `).join('') || '<p>Ничего не найдено.</p>';
    };

    searchInput?.addEventListener('input', draw);
    genreFilter?.addEventListener('change', draw);
    draw();
  }

  function renderGameDetails(games) {
    const box = document.getElementById('gameDetails');
    if (!box) return;

    const params = new URLSearchParams(location.search);
    const id = params.get('id');
    const game = games.find(g => g.id === id) || games[0];
    if (!game) {
      box.textContent = 'Игра не найдена.';
      return;
    }

    document.title = `${game.title} — ${cfg.storeName}`;
    box.innerHTML = `
      <img src="${game.cover}" alt="${game.title}" onerror="this.src='${cfg.fallbackCover}'">
      <div>
        <h1>${game.title}</h1>
        <p class="meta" style="margin:8px 0 16px;">${game.genre} · ${game.dev} · ${game.year}</p>
        <p style="line-height:1.6;margin-bottom:16px;">${game.desc}</p>
        <h3>Системные требования</h3>
        <p class="meta" style="margin-top:6px;line-height:1.5;">${game.requirements}</p>
      </div>
    `;
  }

  function bindAuthForms() {
    const loginForm = document.getElementById('loginForm');
    const registerForm = document.getElementById('registerForm');
    const status = document.getElementById('authStatus');

    loginForm?.addEventListener('submit', e => {
      e.preventDefault();
      const user = document.getElementById('loginUser')?.value.trim() || 'user';
      localStorage.setItem('nexus_session_user', user);
      if (status) status.textContent = `Локальный вход выполнен: ${user}`;
    });

    registerForm?.addEventListener('submit', e => {
      e.preventDefault();
      const user = document.getElementById('regUser')?.value.trim() || 'user';
      localStorage.setItem('nexus_session_user', user);
      if (status) status.textContent = `Локальный профиль сохранён: ${user}`;
    });
  }

  document.addEventListener('DOMContentLoaded', async () => {
    bindAuthForms();
    if (document.getElementById('gamesGrid') || document.getElementById('gameDetails')) {
      const games = await loadGames();
      renderCatalog(games);
      renderGameDetails(games);
    }
  });
})();
