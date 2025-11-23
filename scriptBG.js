document.addEventListener('DOMContentLoaded', () => {
  // =========================
  // البيانات والحالة العامة
  // =========================
  let games = [];
  let currentFilteredGames = [];
  let currentGame = null;

  const gamesDataURL = 'apiBG.json';

  // عناصر DOM
  const gameGrid = document.getElementById('game-library-grid');
  const searchBar = document.getElementById('search-bar');
  const tagFiltersContainer = document.getElementById('tag-filters');
  const modal = document.getElementById('game-modal');
  const closeModalButton = document.querySelector('.close-button');
  const modalShareButton = document.getElementById('modal-share-button');
  const randomGameBtn = document.getElementById('random-game-btn');
  const similarGamesBtn = document.getElementById('similar-games-btn');

  // الفلاتر
  const filterToggleBtn = document.getElementById('filter-toggle-btn');
  const filterSidebar = document.getElementById('filter-sidebar');
  const filterCloseBtn = document.getElementById('filter-close-btn');
  const filterOverlay = document.getElementById('filter-overlay');
  const playersSelect = document.getElementById('players-select');
  const ageSelect = document.getElementById('age-select');
  const durationSelect = document.getElementById('duration-select');
  const difficultySelect = document.getElementById('difficulty-select');
  const resetFiltersBtn = document.getElementById('reset-filters-btn');

  // الترقيم
  const paginationContainer = document.getElementById('pagination-container');
  let currentPage = 1;
  const gamesPerPage = 12;

  // أيقونة المشاركة
const shareIconSVG = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" width="24px" height="24px">
        <path d="M18 16.08c-.76 0-1.44.3-1.96.77L8.91 12.7c.05-.23.09-.46.09-.7s-.04-.47-.09-.7l7.05-4.11c.52.48 1.2.77 1.96.77 1.66 0 3-1.34 3-3s-1.34-3-3-3-3 1.34-3 3c0 .24.04.47.09.7L8.04 9.81c-.52-.48-1.2-.77-1.96-.77-1.66 0-3 1.34-3 3s1.34 3 3 3c.76 0 1.44-.3 1.96-.77l7.05 4.11c-.05.23-.09.46-.09.7 0 1.66 1.34 3 3 3s3-1.34 3-3-1.34-3-3-3z"/>
    </svg>
    `;

  // حالة الفلاتر
  let searchTerm = '';
  const activeTags = new Set();
  let activeFilters = {
    players: null,
    age: null,
    duration: '',
    difficulty: ''
  };

  // =========================
  // دوال مساعدة
  // =========================

  // إزالة تكرار الألعاب بنفس id
  function dedupeGamesById(data) {
    const seen = new Set();
    return data.filter(game => {
      if (!game || game.id == null) return false;
      if (seen.has(game.id)) return false;
      seen.add(game.id);
      return true;
    });
  }

  // تطبيق الفلاتر
  function filterGames() {
    currentFilteredGames = games.filter(game => {
      const moods = Array.isArray(game.moods) ? game.moods : [];

      const matchesSearch = game.name
        .toLowerCase()
        .includes(searchTerm.toLowerCase());

      const matchesTags = [...activeTags].every(tag => moods.includes(tag));

      const selectedPlayers = activeFilters.players;
      const matchesPlayers = !selectedPlayers ||
        (selectedPlayers >= game.minPlayers && selectedPlayers <= game.maxPlayers);

      const selectedAge = activeFilters.age;
      // +10 يعني ألعاب مناسبة لعمر 10 فما فوق -> age <= selectedAge
      const matchesAge = !selectedAge || game.age <= selectedAge;

      const selectedDuration = activeFilters.duration;
      const matchesDuration = !selectedDuration || game.duration === selectedDuration;

      const selectedDifficulty = activeFilters.difficulty;
      const matchesDifficulty = !selectedDifficulty || game.difficulty === selectedDifficulty;

      return matchesSearch && matchesTags && matchesPlayers && matchesAge && matchesDuration && matchesDifficulty;
    });
  }

  // عرض الصفحة الحالية
  function displayCurrentPage() {
    gameGrid.innerHTML = '';
    const startIndex = (currentPage - 1) * gamesPerPage;
    const endIndex = startIndex + gamesPerPage;
    const paginatedGames = currentFilteredGames.slice(startIndex, endIndex);

    if (currentFilteredGames.length === 0) {
      gameGrid.innerHTML = `<p class="no-results">لم يتم العثور على ألعاب تطابق بحثك أو فلاترك.</p>`;
      return;
    }

    paginatedGames.forEach(game => {
      const moods = Array.isArray(game.moods) ? game.moods : [];
      const gameCard = document.createElement('div');
      gameCard.className = 'game-card';
      gameCard.dataset.id = game.id;

      const tagsHTML = moods.map(tag =>
        `<span class="card-tag">${tag}</span>`
      ).join('');

      gameCard.innerHTML = `
        <div class="game-card-image-container">
          <img src="${game.image}" alt="غلاف لعبة ${game.name}">
          <button class="share-button" title="نسخ رابط اللعبة للمشاركة">
            ${shareIconSVG}
          </button>
        </div>
        <div class="game-card-title">${game.name}</div>
        <div class="game-card-tags">
          ${tagsHTML}
        </div>
      `;

      gameGrid.appendChild(gameCard);
    });
  }

  // إعداد الترقيم
  function setupPagination() {
    paginationContainer.innerHTML = '';
    const pageCount = Math.ceil(currentFilteredGames.length / gamesPerPage);
    if (pageCount <= 1) return;

    const prevButton = document.createElement('button');
    prevButton.className = 'pagination-btn';
    prevButton.textContent = 'السابق';
    prevButton.disabled = (currentPage === 1);
    prevButton.addEventListener('click', () => {
      if (currentPage > 1) {
        currentPage--;
        displayCurrentPage();
        setupPagination();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });
    paginationContainer.appendChild(prevButton);

    for (let i = 1; i <= pageCount; i++) {
      const pageButton = document.createElement('button');
      pageButton.className = 'pagination-btn';
      pageButton.textContent = i;
      if (i === currentPage) {
        pageButton.classList.add('active');
      }
      pageButton.addEventListener('click', () => {
        currentPage = i;
        displayCurrentPage();
        setupPagination();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
      paginationContainer.appendChild(pageButton);
    }

    const nextButton = document.createElement('button');
    nextButton.className = 'pagination-btn';
    nextButton.textContent = 'التالي';
    nextButton.disabled = (currentPage === pageCount);
    nextButton.addEventListener('click', () => {
      if (currentPage < pageCount) {
        currentPage++;
        displayCurrentPage();
        setupPagination();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });
    paginationContainer.appendChild(nextButton);
  }

  // تحديث القائمة بعد أي تغيير
  function refreshGameList() {
    filterGames();

    // إظهار / إخفاء زر اقتراح لعبة
    if (currentFilteredGames.length === 0) {
      if (randomGameBtn) randomGameBtn.style.display = 'none';
    } else {
      if (randomGameBtn) randomGameBtn.style.display = 'inline-block';
    }

    const totalPages = Math.ceil(currentFilteredGames.length / gamesPerPage);
    if (currentPage > totalPages) {
      currentPage = 1;
    }
    setupPagination();
    displayCurrentPage();
  }

  // تعبئة فلتر عدد اللاعبين
  function populatePlayerFilter() {
    if (games.length === 0) return;
    const maxPlayersInLibrary = Math.max(...games.map(g => g.maxPlayers || 0));
    playersSelect.innerHTML = '<option value="">الكل</option>';
    for (let i = 1; i <= maxPlayersInLibrary; i++) {
      const option = document.createElement('option');
      option.value = i;
      option.textContent = `${i} ${i === 1 ? 'لاعب' : (i === 2 ? 'لاعبان' : 'لاعبين')}`;
      playersSelect.appendChild(option);
    }
  }

  // تعبئة فلتر العمر
  function populateAgeFilter() {
    const allAges = new Set(games.map(g => g.age).filter(a => typeof a === 'number'));
    const sortedAges = Array.from(allAges).sort((a, b) => a - b);
    ageSelect.innerHTML = '<option value="">الكل</option>';
    sortedAges.forEach(age => {
      const option = document.createElement('option');
      option.value = age;
      option.textContent = `+${age}`;
      ageSelect.appendChild(option);
    });
  }

  // تصفير الفلاتر
  function resetFilters() {
    activeFilters = { players: null, age: null, duration: '', difficulty: '' };
    playersSelect.value = '';
    ageSelect.value = '';
    durationSelect.value = '';
    difficultySelect.value = '';
    searchBar.value = '';
    searchTerm = '';
    activeTags.clear();
    document.querySelectorAll('.tag-btn.active').forEach(btn => btn.classList.remove('active'));
    currentPage = 1;
    refreshGameList();
    closeFilterSidebar();
  }

  // الشريط الجانبي للفلاتر (موبايل)
  function toggleFilterSidebar() {
    filterSidebar.classList.toggle('open');
    filterOverlay.classList.toggle('hidden');
  }

  function closeFilterSidebar() {
    filterSidebar.classList.remove('open');
    filterOverlay.classList.add('hidden');
  }

  // إنشاء أزرار الوسوم
  function createTagFilters() {
    const allTags = new Set(
      games.flatMap(game => Array.isArray(game.moods) ? game.moods : [])
    );
    const sortedTags = Array.from(allTags).sort((a, b) => a.localeCompare(b, 'ar'));
    tagFiltersContainer.innerHTML = '';
    sortedTags.forEach(tag => {
      const tagButton = document.createElement('button');
      tagButton.className = 'tag-btn';
      tagButton.textContent = tag;
      tagButton.dataset.tag = tag;
      tagFiltersContainer.appendChild(tagButton);
    });
  }

  function handleTagClick(event) {
    const button = event.target.closest('.tag-btn');
    if (!button) return;
    const tag = button.dataset.tag;
    button.classList.toggle('active');
    if (activeTags.has(tag)) {
      activeTags.delete(tag);
    } else {
      activeTags.add(tag);
    }
    currentPage = 1;
    refreshGameList();
  }

  // ترجمات المدة و الصعوبة
  function translateDuration(duration) {
    switch (duration) {
      case 'short': return 'سريعة (أقل من 30 دقيقة)';
      case 'medium': return 'متوسطة (30-90 دقيقة)';
      case 'long': return 'طويلة (أكثر من 90 دقيقة)';
      default: return duration || 'غير محددة';
    }
  }

  function translateDifficulty(difficulty) {
    switch (difficulty) {
      case 'easy': return 'سهل';
      case 'medium': return 'متوسط';
      case 'hard': return 'صعب';
      default: return difficulty || 'غير محدد';
    }
  }

  // فتح المودال
  function openModal(game) {
    if (!game) return;

    currentGame = game;

    // تصفير قسم الألعاب المشابهة كل مرة
    const similarSection = document.getElementById('similar-games-section');
    const similarList = document.getElementById('similar-games-list');
    if (similarSection && similarList) {
      similarList.innerHTML = '';
      similarSection.style.display = 'none';
    }

    document.getElementById('modal-img').src = game.image;
    document.getElementById('modal-title').textContent = game.name;
    document.getElementById('modal-players').textContent =
      `👥 ${game.minPlayers}-${game.maxPlayers} لاعبين`;
    document.getElementById('modal-time').textContent =
      `⏳ ${translateDuration(game.duration)}`;
    document.getElementById('modal-age').textContent = `🎂 +${game.age}`;
    document.getElementById('modal-difficulty').textContent =
      `🧠 ${translateDifficulty(game.difficulty)}`;

    const tagsContainer = document.getElementById('modal-tags');
    tagsContainer.innerHTML = '';
    if (Array.isArray(game.moods) && game.moods.length > 0) {
      game.moods.forEach(tag => {
        const tagElement = document.createElement('span');
        tagElement.className = 'modal-tag';
        tagElement.textContent = tag;
        tagsContainer.appendChild(tagElement);
      });
    }

    document.getElementById('modal-description').textContent =
      game.description || 'لا توجد وصف متوفر لهذه اللعبة حالياً.';

    const rulesSection = document.getElementById('rules-section');
    const rulesParagraph = document.getElementById('modal-rules');
    if (game.rules) {
      rulesParagraph.textContent = game.rules;
      rulesSection.style.display = 'block';
    } else {
      rulesSection.style.display = 'none';
    }

    // أزرار الشرح
    const videoLinkEl = document.getElementById('modal-video-link');
    const guideLinkEl = document.getElementById('modal-guide-link');

    if (game.videoLink) {
      videoLinkEl.href = game.videoLink;
      videoLinkEl.style.display = 'inline-block';
    } else {
      videoLinkEl.style.display = 'none';
    }

    if (game.guideLink) {
      guideLinkEl.href = game.guideLink;
      guideLinkEl.style.display = 'inline-block';
    } else {
      guideLinkEl.style.display = 'none';
    }

    // زر "العب الآن"
    const playLink = document.getElementById('modal-play-link');
    if (game.playLink) {
      playLink.href = game.playLink;
      playLink.style.display = 'inline-block';
    } else {
      playLink.href = '#';
      playLink.style.display = 'none';
    }

    // زر المشاركة داخل المودال
    modalShareButton.dataset.gameId = game.id;
    modalShareButton.classList.remove('copied');
    modalShareButton.innerHTML = `${shareIconSVG} شارك اللعبة`;

    modal.classList.remove('hidden');
    history.pushState(null, '', '#game-' + game.id);
  }

  function closeModal() {
    modal.classList.add('hidden');
    history.pushState(null, '', window.location.pathname + window.location.search);
  }

  // فتح لعبة من الرابط #game-id
  function handleDeepLink() {
    const hash = window.location.hash;
    if (hash && hash.startsWith('#game-')) {
      const gameId = hash.substring('#game-'.length);
      const gameToOpen = games.find(g => String(g.id) === String(gameId));
      if (gameToOpen) {
        setTimeout(() => openModal(gameToOpen), 150);
      }
    }
  }

  // نسخ إلى الحافظة
  function copyToClipboard(text, onSuccess, onError) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(onSuccess).catch(onError);
    } else {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand('copy');
        onSuccess();
      } catch (e) {
        onError(e);
      } finally {
        document.body.removeChild(textarea);
      }
    }
  }

  // اقتراح لعبة عشوائية من النتائج الحالية
  function suggestRandomGame() {
    if (!currentFilteredGames || currentFilteredGames.length === 0) {
      alert('لا توجد ألعاب تطابق فلاترك الحالية!');
      return;
    }
    const randomIndex = Math.floor(Math.random() * currentFilteredGames.length);
    const randomGame = currentFilteredGames[randomIndex];
    openModal(randomGame);
  }

  // اقتراح 3 ألعاب مشابهة (نفس المدة ونفس الصعوبة)
  function suggestSimilarGames() {
    if (!currentGame) {
      alert('افتح لعبة أولاً لاقتراح ألعاب مشابهة.');
      return;
    }

    const section = document.getElementById('similar-games-section');
    const list = document.getElementById('similar-games-list');
    if (!section || !list) return;

    list.innerHTML = '';

    // نفس duration + نفس difficulty
    const candidates = games.filter(g =>
      String(g.id) !== String(currentGame.id) &&
      g.duration === currentGame.duration &&
      g.difficulty === currentGame.difficulty
    );

    if (!candidates.length) {
      section.style.display = 'none';
      alert('لا توجد ألعاب أخرى بنفس مدة اللعب ونفس مستوى الصعوبة لهذه اللعبة.');
      return;
    }

    // اختيار حتى 3 ألعاب عشوائية من المرشحين
    const shuffled = [...candidates].sort(() => Math.random() - 0.5);
    const top = shuffled.slice(0, 3);

    top.forEach(game => {
      const li = document.createElement('li');
      const btn = document.createElement('button');
      btn.className = 'similar-game-btn';

      const titleSpan = document.createElement('span');
      titleSpan.className = 'similar-game-title';
      titleSpan.textContent = game.name;

      const metaSpan = document.createElement('span');
      metaSpan.className = 'similar-game-meta';
      metaSpan.textContent =
        `👥 ${game.minPlayers}-${game.maxPlayers} · ⏳ ${translateDuration(game.duration)} · 🧠 ${translateDifficulty(game.difficulty)}`;

      btn.appendChild(titleSpan);
      btn.appendChild(metaSpan);

      btn.addEventListener('click', () => {
        openModal(game);
      });

      li.appendChild(btn);
      list.appendChild(li);
    });

    section.style.display = 'block';
  }

  // =========================
  // ربط الأحداث
  // =========================

  searchBar.addEventListener('input', (e) => {
    searchTerm = e.target.value;
    currentPage = 1;
    refreshGameList();
  });

  tagFiltersContainer.addEventListener('click', handleTagClick);

  playersSelect.addEventListener('change', (e) => {
    activeFilters.players = e.target.value ? parseInt(e.target.value, 10) : null;
    currentPage = 1;
    refreshGameList();
  });

  ageSelect.addEventListener('change', (e) => {
    activeFilters.age = e.target.value ? parseInt(e.target.value, 10) : null;
    currentPage = 1;
    refreshGameList();
  });

  durationSelect.addEventListener('change', (e) => {
    activeFilters.duration = e.target.value;
    currentPage = 1;
    refreshGameList();
  });

  difficultySelect.addEventListener('change', (e) => {
    activeFilters.difficulty = e.target.value;
    currentPage = 1;
    refreshGameList();
  });

  resetFiltersBtn.addEventListener('click', resetFilters);
  filterToggleBtn.addEventListener('click', toggleFilterSidebar);
  filterCloseBtn.addEventListener('click', closeFilterSidebar);
  filterOverlay.addEventListener('click', closeFilterSidebar);

  // كروت الألعاب: فتح أو مشاركة
  gameGrid.addEventListener('click', (event) => {
    const shareButton = event.target.closest('.share-button');
    if (shareButton) {
      event.stopPropagation();
      const card = shareButton.closest('.game-card');
      const gameId = card.dataset.id;
      const gameUrl = window.location.href.split('#')[0] + '#game-' + gameId;

      const originalContent = shareButton.innerHTML;
      copyToClipboard(
        gameUrl,
        () => {
          shareButton.innerHTML = `
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20"
                 fill="currentColor" viewBox="0 0 16 16">
              <path d="M12.736 3.97a.733.733 0 0 1 1.047 0c.286.289.29.756.01 1.05L7.88 12.01a.733.733 0 0 1-1.065.02L3.217 8.384a.757.757 0 0 1 0-1.06.733.733 0 0 1 1.047 0l3.052 3.093 5.4-6.425a.247.247 0 0 1 .02-.022z"/>
            </svg>
          `;
          setTimeout(() => {
            shareButton.innerHTML = originalContent;
          }, 2000);
        },
        () => {
          alert('لم يتمكن المتصفح من نسخ الرابط تلقائياً، يمكنك نسخه يدويًا.');
        }
      );
      return;
    }

    const card = event.target.closest('.game-card');
    if (card) {
      const selectedGame = games.find(g => String(g.id) === String(card.dataset.id));
      if (selectedGame) openModal(selectedGame);
    }
  });

  // مشاركة من داخل المودال
  modalShareButton.addEventListener('click', () => {
    const gameId = modalShareButton.dataset.gameId;
    if (gameId) {
      const gameUrl = window.location.href.split('#')[0] + '#game-' + gameId;
      copyToClipboard(
        gameUrl,
        () => {
          modalShareButton.classList.add('copied');
          modalShareButton.textContent = '✅ تم نسخ الرابط!';
        },
        () => alert('فشل نسخ الرابط، حاول مجددًا.')
      );
    }
  });

  closeModalButton.addEventListener('click', closeModal);

  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !modal.classList.contains('hidden')) {
      closeModal();
    }
  });

  if (randomGameBtn) {
    randomGameBtn.addEventListener('click', suggestRandomGame);
  }
  if (similarGamesBtn) {
    similarGamesBtn.addEventListener('click', suggestSimilarGames);
  }

  // =========================
  // تشغيل التطبيق
  // =========================

  async function initializeApp() {
    try {
      gameGrid.innerHTML = `<p class="no-results">جاري تحميل الألعاب...</p>`;

      const response = await fetch(gamesDataURL);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const rawData = await response.json();
      games = dedupeGamesById(Array.isArray(rawData) ? rawData : []);

      if (games.length === 0) {
        throw new Error('ملف الألعاب فارغ أو غير صالح.');
      }

      createTagFilters();
      populatePlayerFilter();
      populateAgeFilter();
      refreshGameList();
      handleDeepLink();
      closeFilterSidebar();
    } catch (error) {
      console.error('Failed to load game data:', error);
      gameGrid.innerHTML = `
        <p class="no-results">
          عذراً، حدث خطأ أثناء تحميل بيانات الألعاب.
          الرجاء التأكد من صحة رابط الملف: ${gamesDataURL}
        </p>`;
    }
  }

  initializeApp();
});
