(() => {
  'use strict';

  // =========================================================================
  // 1. CONSTANTS & STORAGE KEYS
  // =========================================================================
  const ORT_CDN_BASE = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.20.1/dist/';
  const ONNX_MODEL_URL = 'https://huggingface.co/Sutadasuto/pokedex_project/resolve/main/pokemon_classifier_1025.onnx';
  const ONNX_CACHE_KEY = 'sutadasuto_densenet121_1025_v1';
  const STORAGE_GEMINI = 'pokedex_pwa_gemini_key_v1';
  const STORAGE_CAUGHT = 'pokedex_pwa_caught_v1';
  const STORAGE_FAV = 'pokedex_pwa_fav_v1';
  const STORAGE_THEME = 'pokedex_pwa_theme_v1';
  const STORAGE_BANNER_DISMISSED = 'pokedex_pwa_ios_banner_v1';
  const STORAGE_COLS = 'pokedex_pwa_cols_v1';

  const TYPES = {
    normal:   { ko: '노말',   bg: '#9CA3AF', fg: '#111827' },
    fire:     { ko: '불꽃',   bg: '#EA580C', fg: '#FFFFFF' },
    water:    { ko: '물',     bg: '#2563EB', fg: '#FFFFFF' },
    grass:    { ko: '풀',     bg: '#16A34A', fg: '#FFFFFF' },
    electric: { ko: '전기',   bg: '#EAB308', fg: '#111827' },
    ice:      { ko: '얼음',   bg: '#0891B2', fg: '#FFFFFF' },
    fighting: { ko: '격투',   bg: '#B91C1C', fg: '#FFFFFF' },
    poison:   { ko: '독',     bg: '#7E22CE', fg: '#FFFFFF' },
    ground:   { ko: '땅',     bg: '#B45309', fg: '#FFFFFF' },
    flying:   { ko: '비행',   bg: '#4F46E5', fg: '#FFFFFF' },
    psychic:  { ko: '에스퍼', bg: '#DB2777', fg: '#FFFFFF' },
    bug:      { ko: '벌레',   bg: '#65A30D', fg: '#FFFFFF' },
    rock:     { ko: '바위',   bg: '#78716C', fg: '#FFFFFF' },
    ghost:    { ko: '고스트', bg: '#4338CA', fg: '#FFFFFF' },
    dragon:   { ko: '드래곤', bg: '#4338CA', fg: '#FFFFFF' },
    dark:     { ko: '악',     bg: '#334155', fg: '#FFFFFF' },
    steel:    { ko: '강철',   bg: '#64748B', fg: '#FFFFFF' },
    fairy:    { ko: '페어리', bg: '#EC4899', fg: '#FFFFFF' },
  };
  const TYPE_KEYS = Object.keys(TYPES);

  const GENERATIONS = [
    { id: 0, label: '전체' },
    { id: 1, label: '1세대 관동' },
    { id: 2, label: '2세대 성도' },
    { id: 3, label: '3세대 호연' },
    { id: 4, label: '4세대 신오' },
    { id: 5, label: '5세대 하나' },
    { id: 6, label: '6세대 칼로스' },
    { id: 7, label: '7세대 알로라' },
    { id: 8, label: '8세대 가라르' },
    { id: 9, label: '9세대 팔데아' },
  ];

  const TYPE_CHART = {
    normal:   { rock: 0.5, ghost: 0, steel: 0.5 },
    fire:     { fire: 0.5, water: 0.5, grass: 2, ice: 2, bug: 2, rock: 0.5, dragon: 0.5, steel: 2 },
    water:    { fire: 2, water: 0.5, grass: 0.5, ground: 2, rock: 2, dragon: 0.5 },
    grass:    { fire: 0.5, water: 2, grass: 0.5, poison: 0.5, ground: 2, flying: 0.5, bug: 0.5, rock: 2, dragon: 0.5, steel: 0.5 },
    electric: { water: 2, grass: 0.5, electric: 0.5, ground: 0, flying: 2, dragon: 0.5 },
    ice:      { fire: 0.5, water: 0.5, grass: 2, ice: 0.5, ground: 2, flying: 2, dragon: 2, steel: 0.5 },
    fighting: { normal: 2, ice: 2, poison: 0.5, flying: 0.5, psychic: 0.5, bug: 0.5, rock: 2, ghost: 0, dark: 2, steel: 2, fairy: 0.5 },
    poison:   { grass: 2, poison: 0.5, ground: 0.5, rock: 0.5, ghost: 0.5, steel: 0, fairy: 2 },
    ground:   { fire: 2, grass: 0.5, electric: 2, poison: 2, flying: 0, bug: 0.5, rock: 2, steel: 2 },
    flying:   { grass: 2, electric: 0.5, fighting: 2, bug: 2, rock: 0.5, steel: 0.5 },
    psychic:  { fighting: 2, poison: 2, psychic: 0.5, dark: 0, steel: 0.5 },
    bug:      { fire: 0.5, grass: 2, fighting: 0.5, poison: 0.5, flying: 0.5, psychic: 2, ghost: 0.5, dark: 2, steel: 0.5, fairy: 0.5 },
    rock:     { fire: 2, ice: 2, fighting: 0.5, ground: 0.5, flying: 2, bug: 2, steel: 0.5 },
    ghost:    { normal: 0, psychic: 2, ghost: 2, dark: 0.5 },
    dragon:   { dragon: 2, steel: 0.5, fairy: 0 },
    dark:     { fighting: 0.5, psychic: 2, ghost: 2, dark: 0.5, fairy: 0.5 },
    steel:    { fire: 0.5, water: 0.5, electric: 0.5, ice: 2, rock: 2, steel: 0.5, fairy: 2 },
    fairy:    { fire: 0.5, fighting: 2, poison: 0.5, dragon: 2, dark: 2, steel: 0.5 },
  };

  function getDefenseMatchups(defTypes) {
    const weak = [], resist = [], immune = [];
    for (const atk of TYPE_KEYS) {
      let mult = 1;
      for (const def of defTypes) {
        const m = TYPE_CHART[atk][def];
        if (m !== undefined) mult *= m;
      }
      if (mult === 0) immune.push({ type: atk, mult });
      else if (mult > 1) weak.push({ type: atk, mult });
      else if (mult < 1) resist.push({ type: atk, mult });
    }
    weak.sort((a, b) => b.mult - a.mult);
    resist.sort((a, b) => a.mult - b.mult);
    return { weak, resist, immune };
  }

  const CHOSUNG = ['ㄱ','ㄲ','ㄴ','ㄷ','ㄸ','ㄹ','ㅁ','ㅂ','ㅃ','ㅅ','ㅆ','ㅇ','ㅈ','ㅉ','ㅊ','ㅋ','ㅌ','ㅍ','ㅎ'];
  function toChosung(str) {
    let out = '';
    for (const ch of str) {
      const code = ch.charCodeAt(0);
      out += (code >= 0xAC00 && code <= 0xD7A3) ? CHOSUNG[Math.floor((code - 0xAC00) / 588)] : ch;
    }
    return out;
  }

  const formatNo = (id) => 'No. ' + String(id).padStart(4, '0');
  const spriteUrl = (id) => `./images/${id}.webp`;
  const typePillHTML = (k, lg = false, suffix = '') => {
    const t = TYPES[k];
    return t ? `<span class="type-pill ${lg ? 'lg' : ''}" style="background:${t.bg};color:${t.fg}">${t.ko}${suffix ? `<span>${suffix}</span>` : ''}</span>` : '';
  };

  function readStorage(k, fallback = '') {
    try { return localStorage.getItem(k) ?? fallback; } catch (_) { return fallback; }
  }
  function writeStorage(k, v) {
    try { if (v === '' || v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (_) {}
  }
  function loadIdSet(k) {
    try { return new Set(JSON.parse(readStorage(k, '[]'))); } catch (_) { return new Set(); }
  }
  function saveIdSet(k, set) {
    writeStorage(k, JSON.stringify(Array.from(set)));
  }

  // =========================================================================
  // 2. APP STATE
  // =========================================================================
  const MIN_GRID_COLS = 2;
  const MAX_GRID_COLS = 5;
  const state = {
    catalog: [],
    catalogMap: new Map(),
    evolutions: {},
    movesDict: {},
    movesByPoke: {},
    searchMeta: {},
    matchMeta: new Map(),
    aiSearchResults: null,
    isSentenceMode: false,
    userPinnedSort: false,
    filtered: [],
    renderedCount: 0,
    gridCols: Math.min(MAX_GRID_COLS, Math.max(MIN_GRID_COLS, Number(readStorage(STORAGE_COLS, '3')) || 3)),
    justPinched: false,
    query: '',
    genFilter: 0,
    typeFilter: 'all',
    sortBy: 'id-asc',
    activeTab: 'dex',
    collectionMode: 'caught',
    caughtIds: loadIdSet(STORAGE_CAUGHT),
    favIds: loadIdSet(STORAGE_FAV),
    detailId: null,
    moveCatFilter: '전체',
    themePref: readStorage(STORAGE_THEME, 'auto'),
    deferredInstallPrompt: null,
    // Camera & AI Scanner
    cameraStream: null,
    facingMode: 'environment',
    scanEngine: 'onnx',
    geminiApiKey: readStorage(STORAGE_GEMINI, ''),
    onnxSession: null,
    onnxLoading: false,
    cropImg: null,
    cropFilenameHint: '',
    cropZoom: 1.0,
    cropPanX: 0,
    cropPanY: 0,
    cropDragging: false,
    cropDragStartX: 0,
    cropDragStartY: 0,
    cropOriginPanX: 0,
    cropOriginPanY: 0,
  };

  // DOM refs
  const searchInput = document.getElementById('searchInput');
  const clearSearchBtn = document.getElementById('clearSearchBtn');
  const sentenceBar = document.getElementById('sentenceBar');
  const sentenceModeBadge = document.getElementById('sentenceModeBadge');
  const sentenceTagsText = document.getElementById('sentenceTagsText');
  const aiSentenceBtn = document.getElementById('aiSentenceBtn');
  const aiSentenceResult = document.getElementById('aiSentenceResult');
  const toggleFiltersBtn = document.getElementById('toggleFiltersBtn');
  const activeFilterDot = document.getElementById('activeFilterDot');
  const filterDrawer = document.getElementById('filterDrawer');
  const genFilterList = document.getElementById('genFilterList');
  const typeFilterList = document.getElementById('typeFilterList');
  const resultCount = document.getElementById('resultCount');
  const resetFilterBtn = document.getElementById('resetFilterBtn');
  const zoomToast = document.getElementById('zoomToast');
  const sortSelect = document.getElementById('sortSelect');
  const catalogLoader = document.getElementById('catalogLoader');
  const pokedexGrid = document.getElementById('pokedexGrid');
  const emptyState = document.getElementById('emptyState');
  const loadMoreWrap = document.getElementById('loadMoreWrap');
  const loadMoreBtn = document.getElementById('loadMoreBtn');

  const detailModal = document.getElementById('detailModal');
  const detailHeaderNo = document.getElementById('detailHeaderNo');
  const detailHeaderName = document.getElementById('detailHeaderName');
  const detailBody = document.getElementById('detailBody');
  const prevPokemonBtn = document.getElementById('prevPokemonBtn');
  const nextPokemonBtn = document.getElementById('nextPokemonBtn');
  const toggleCaughtBtn = document.getElementById('toggleCaughtBtn');
  const toggleFavBtn = document.getElementById('toggleFavBtn');
  const closeDetailBtn = document.getElementById('closeDetailBtn');

  // Camera view refs
  const engineOnnxBtn = document.getElementById('engineOnnxBtn');
  const engineGeminiBtn = document.getElementById('engineGeminiBtn');
  const onnxStatusBox = document.getElementById('onnxStatusBox');
  const onnxStatusText = document.getElementById('onnxStatusText');
  const onnxProgressTrack = document.getElementById('onnxProgressTrack');
  const onnxProgressFill = document.getElementById('onnxProgressFill');
  const preloadOnnxBtn = document.getElementById('preloadOnnxBtn');
  const geminiQuickBox = document.getElementById('geminiQuickBox');
  const geminiKeyInputCam = document.getElementById('geminiKeyInputCam');
  const geminiKeyStatusCam = document.getElementById('geminiKeyStatusCam');
  const tabUploadBtn = document.getElementById('tabUploadBtn');
  const tabCameraBtn = document.getElementById('tabCameraBtn');
  const uploadPane = document.getElementById('uploadPane');
  const cameraPane = document.getElementById('cameraPane');
  const cameraVideo = document.getElementById('cameraVideo');
  const cameraStatus = document.getElementById('cameraStatus');
  const viewfinderGuides = document.getElementById('viewfinderGuides');
  const captureBtn = document.getElementById('captureBtn');
  const switchCameraBtn = document.getElementById('switchCameraBtn');
  const stopCameraBtn = document.getElementById('stopCameraBtn');
  const photoFileInput = document.getElementById('photoFileInput');
  const albumOnlyInput = document.getElementById('albumOnlyInput');
  const dropZone = document.getElementById('dropZone');
  const scanGenSelect = document.getElementById('scanGenSelect');
  const scanResultSection = document.getElementById('scanResultSection');
  const cropStage = document.getElementById('cropStage');
  const cropCanvas = document.getElementById('cropCanvas');
  const cropZoomSlider = document.getElementById('cropZoomSlider');
  const cropZoomVal = document.getElementById('cropZoomVal');
  const cropResetBtn = document.getElementById('cropResetBtn');
  const rescanCropBtn = document.getElementById('rescanCropBtn');
  const scanLaser = document.getElementById('scanLaser');
  const laserText = document.getElementById('laserText');
  const scanMethodBadge = document.getElementById('scanMethodBadge');
  const scanMatchList = document.getElementById('scanMatchList');

  // Collection & Settings refs
  const caughtCountNum = document.getElementById('caughtCountNum');
  const caughtPctNum = document.getElementById('caughtPctNum');
  const caughtProgressFill = document.getElementById('caughtProgressFill');
  const favCountNum = document.getElementById('favCountNum');
  const colCaughtTab = document.getElementById('colCaughtTab');
  const colFavTab = document.getElementById('colFavTab');
  const collectionGrid = document.getElementById('collectionGrid');
  const collectionEmpty = document.getElementById('collectionEmpty');
  const collectionEmptyTitle = document.getElementById('collectionEmptyTitle');

  const iosInstallBanner = document.getElementById('iosInstallBanner');
  const installStatusBadge = document.getElementById('installStatusBadge');
  const pwaNativeInstallBtn = document.getElementById('pwaNativeInstallBtn');
  const cacheAllSpritesBtn = document.getElementById('cacheAllSpritesBtn');
  const spriteCacheStatus = document.getElementById('spriteCacheStatus');
  const spriteCacheTrack = document.getElementById('spriteCacheTrack');
  const spriteCacheFill = document.getElementById('spriteCacheFill');
  const aiCacheInfo = document.getElementById('aiCacheInfo');
  const geminiKeyInputSet = document.getElementById('geminiKeyInputSet');
  const geminiKeyStatusSet = document.getElementById('geminiKeyStatusSet');

  // =========================================================================
  // 3. THEME & NAVIGATION
  // =========================================================================
  function applyTheme(pref) {
    state.themePref = pref;
    writeStorage(STORAGE_THEME, pref);
    const dark = pref === 'dark' || (pref === 'auto' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
    document.getElementById('themeAutoBtn').classList.toggle('active', pref === 'auto');
    document.getElementById('themeLightBtn').classList.toggle('active', pref === 'light');
    document.getElementById('themeDarkBtn').classList.toggle('active', pref === 'dark');
  }

  function switchTab(tab) {
    if (state.activeTab === 'camera' && tab !== 'camera') {
      stopCamera();
    }
    state.activeTab = tab;
    document.querySelectorAll('.app-view').forEach(v => v.classList.toggle('active', v.id === `view-${tab}`));
    document.querySelectorAll('.ios-tabbar .tab-item').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
    window.scrollTo({ top: 0, behavior: 'instant' });
    if (tab === 'collection') renderCollection();
    if (tab === 'settings') refreshSettingsStatus();
  }

  // =========================================================================
  // 4. POKÉDEX FILTERS & GRID
  // =========================================================================
  function renderFilters() {
    genFilterList.innerHTML = GENERATIONS.map(g =>
      `<button type="button" data-gen="${g.id}" class="chip ${state.genFilter === g.id ? 'active' : ''}">${g.label}</button>`
    ).join('');
    genFilterList.querySelectorAll('button').forEach(btn => {
      btn.addEventListener('click', () => {
        state.genFilter = Number(btn.dataset.gen);
        renderFilters(); applyFilters();
      });
    });

    const typeItems = [{ key: 'all', label: '전체' }, ...TYPE_KEYS.map(k => ({ key: k, label: TYPES[k].ko }))];
    typeFilterList.innerHTML = typeItems.map(item => {
      const active = state.typeFilter === item.key;
      const style = active && item.key !== 'all'
        ? `background:${TYPES[item.key].bg};color:${TYPES[item.key].fg};border-color:transparent;` : '';
      return `<button type="button" data-type="${item.key}" style="${style}" class="chip ${active ? 'active' : ''}">${item.label}</button>`;
    }).join('');
    typeFilterList.querySelectorAll('button').forEach(btn => {
      btn.addEventListener('click', () => {
        state.typeFilter = btn.dataset.type;
        renderFilters(); applyFilters();
      });
    });
  }

  // =========================================================================
  // 4B. KOREAN DESCRIPTIVE SENTENCE SEARCH ENGINE (1,025종 · 5,136개 공식 도감 설명)
  // =========================================================================
  const COLOR_KO_LABELS = {
    yellow: '노랑', red: '빨강/주황', blue: '파랑', green: '초록', pink: '분홍',
    purple: '보라', black: '검정', white: '하양', brown: '갈색', gray: '회색',
  };

  const COLOR_RULES = [
    { key: 'yellow', re: /노란|노랑|노랗|(?:^|[^주])황색|금색|레몬색/ },
    { key: 'red', re: /빨간|빨강|붉은|적색|새빨간|다홍|주황|오렌지/ },
    { key: 'blue', re: /파란|파랑|푸른|청색|남색|하늘색/ },
    { key: 'green', re: /초록|녹색|연두|풀색/ },
    { key: 'pink', re: /분홍|핑크|연분홍/ },
    { key: 'purple', re: /보라|보랏|자주|퍼플/ },
    { key: 'black', re: /검은|검정|까만|까맣|흑색|새까만/ },
    { key: 'white', re: /하얀|하양|흰색|흰|하얗|백색/ },
    { key: 'brown', re: /갈색|밤색|황토|브라운|주황|오렌지/ },
    { key: 'gray', re: /회색|은색|잿빛|실버|그레이/ },
  ];

  const TYPE_RULES = [
    { key: 'fire', re: /불꽃|화염|불이|불을|불타|용암|마그마|화상|뜨거운/ },
    { key: 'water', re: /물타입|물속|수중|파도|바다|물대포|거품|헤엄|물을|물고기|수리검/ },
    { key: 'electric', re: /전기|번개|벼락|방전|전격|볼트|찌릿|전류/ },
    { key: 'grass', re: /풀타입|풀\s|식물|씨앗|꽃봉오리|잎사귀|덩굴|나뭇잎|광합성|꽃이/ },
    { key: 'ice', re: /얼음|빙하|냉기|눈보라|얼리|서리|눈사람|차가운/ },
    { key: 'fighting', re: /격투|무술|권투|펀치|파동|근육|격투가/ },
    { key: 'poison', re: /독가스|독타입|맹독|독침|오물|독액|독소/ },
    { key: 'ground', re: /땅타입|지진|모래|진흙|땅속|두더지|사막/ },
    { key: 'flying', re: /비행|하늘을|날개|날아|독수리|부엉이|까마귀/ },
    { key: 'psychic', re: /에스퍼|염력|초능력|최면|사이코|텔레파시|유전자/ },
    { key: 'bug', re: /벌레|곤충|나비|나방|애벌레|번데기|거미|딱정벌레|사마귀|꿀벌/ },
    { key: 'rock', re: /바위|암석|돌덩이|화석|광석|수정/ },
    { key: 'ghost', re: /고스트|유령|귀신|영혼|저주|그림자|원한|탈을/ },
    { key: 'dragon', re: /드래곤|용포켓몬|용의|비룡|(?:^|\s)용(?:\s|$)/ },
    { key: 'dark', re: /악타입|어둠|사악|도둑|악당|달빛|야행성/ },
    { key: 'steel', re: /강철|금속|철판|갑옷|로봇|기계|톱니|자석|철갑/ },
    { key: 'fairy', re: /페어리|요정|천사|리본|달콤|크림|케이크/ },
    { key: 'normal', re: /노말/ },
  ];

  const SHAPE_RULES = [
    { keys: ['ball', 'heads'], re: /둥근|동그란|풍선|공모양|구슬/ },
    { keys: ['squiggle'], re: /뱀|구렁이|지렁이|길쭉/ },
    { keys: ['fish'], re: /물고기|지느러미|고래|상어|잉어/ },
    { keys: ['quadruped'], re: /네발|사족|강아지|고양이|여우|사슴|사자|호랑이|거북/ },
    { keys: ['wings', 'bug-wings'], re: /날개|나비|나방|잠자리|박쥐/ },
    { keys: ['humanoid', 'upright'], re: /두발|인간형|닌자|기사|마법사|전사/ },
    { keys: ['tentacles', 'armor'], re: /촉수|문어|오징어|해파리/ },
  ];

  const GEN_NAME_RULES = [
    { gen: 1, re: /1\s*세대|관동/ }, { gen: 2, re: /2\s*세대|성도/ }, { gen: 3, re: /3\s*세대|호연/ },
    { gen: 4, re: /4\s*세대|신오/ }, { gen: 5, re: /5\s*세대|하나/ }, { gen: 6, re: /6\s*세대|칼로스/ },
    { gen: 7, re: /7\s*세대|알로라/ }, { gen: 8, re: /8\s*세대|가라르/ }, { gen: 9, re: /9\s*세대|팔데아/ },
  ];

  const SYNONYMS = [
    { re: /뚱뚱|살찐|거구/, add: ['잠', '먹', '배', '체중'] },
    { re: /자는|졸음|수면|잠들|자장가|잠재우/, add: ['잠', '수면', '졸음', '잠들', '노래'] },
    { re: /흉내|위장|변장|뒤집어쓰/, add: ['흉내', '천', '탈', '변신'] },
    { re: /두통|머리아/, add: ['두통', '염동력', '머리'] },
    { re: /대포|로켓포/, add: ['로켓포', '대포', '물줄기', '등껍질'] },
    { re: /수리검|닌자|시노비/, add: ['수리검', '시노비', '닌자', '압축'] },
    { re: /거북이|거북/, add: ['거북', '등껍질', '껍질'] },
    { re: /도롱뇽|도마뱀/, add: ['도롱뇽', '도마뱀', '꼬리'] },
    { re: /개구리|두꺼비/, add: ['개구리', '두꺼비', '올챙이'] },
    { re: /유령|귀신/, add: ['가스', '그림자', '영혼', '고스트', '저주'] },
    { re: /진화.*여러|여러.*진화|다양.*진화|갈라지/, add: ['진화', '유전자', '불규칙'] },
    { re: /유전자|조작|복제|실험/, add: ['유전자', '재조합', '만들', '사이코'] },
    { re: /노래|자장가/, add: ['노래', '자장가', '잠', '목소리'] },
    { re: /불이|불을|불뿜|불타/, add: ['불꽃', '화염', '타오르'] },
    { re: /독가스/, add: ['가스', '독가스', '독'] },
    { re: /천을|천으로/, add: ['천', '탈', '뒤집어쓰'] },
    { re: /강아지|개|여우/, add: ['여우', '강아지', '개', '꼬리'] },
    { re: /고양이|냥이|야옹/, add: ['고양이', '야옹', '발톱'] },
  ];

  const STOPWORDS = new Set([
    '포켓몬', '포켓몬스터', '캐릭터', '몬스터', '종류', '이름', '생긴', '있는', '없는',
    '하는', '되는', '같은', '처럼', '매우', '아주', '엄청', '계속', '항상', '자주', '주로',
    '찾아줘', '알려줘', '뭐야', '누구야', '가진', '달린', '붙은', '쓰는', '내고', '내서',
    '하고', '해서', '하여', '만들어진', '이루어진', '시달리는', '뒤집어쓰고', '붙어있는',
    '심어져', '불러서', '던지는', '먹고', '날아다니는', '헤엄치는', '느끼는', '갈라지는',
    '여러', '가지', '가지로', '타입', '속성', '색깔', '모양', '느낌',
  ]);

  const SUFFIX_RE = /(에서부터|으로부터|어있는|아있는|고있는|하고있는|에서는|에서도|에게서|이라면|이라서|이라도|처럼|같이|부터|까지|에서|에게|한테|으로|로는|로서|보다|마다|밖에|이나|이랑|하고|이며|이고|인데|라서|여서|에는|에도|에만|하는|되는|있는|없는|해서|하여|하며|하면|하게|하기|적인|은|는|이|가|을|를|에|의|와|과|도|만|로|한|된|인|적|게|고|서|며|면)$/;
  const PURE_COLOR_RE = /^(노란|노랑|노랗|빨간|빨강|붉은|주황|오렌지|파란|파랑|푸른|하늘색|초록|녹색|연두|분홍|핑크|보라|자주|검은|검정|까만|하얀|하양|흰색|갈색|밤색|회색|은색|주황색|노란색|빨간색|파란색|초록색|분홍색|보라색|검은색|하얀색)$/;
  const SINGLE_CHAR_NOUNS = new Set(['쥐', '불', '물', '용', '뱀', '새', '곰', '개', '독', '탈', '볼', '꽃', '알', '눈', '별', '달', '칼', '검']);

  function stripKoWord(word) {
    let w = word.replace(/[^가-힣a-z0-9]/gi, '').toLowerCase();
    if (w.length <= 1) return '';
    let prev = '';
    for (let iter = 0; iter < 2 && w !== prev && w.length > 2; iter++) {
      prev = w;
      const stripped = w.replace(SUFFIX_RE, '');
      if (stripped.length >= 2) w = stripped;
    }
    return w;
  }

  function escapeHtml(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  const dfCache = new Map();
  function getDocFreq(term) {
    if (dfCache.has(term)) return dfCache.get(term);
    let c = 0;
    for (const p of state.catalog) if (p._fullText && p._fullText.includes(term)) c++;
    dfCache.set(term, c);
    return c;
  }

  function extractSnippet(descs, highlightTerms) {
    if (!descs || !descs.length || !highlightTerms.length) return '';
    let bestDesc = '';
    let bestHits = 0;
    for (const tx of descs) {
      const low = tx.toLowerCase();
      let h = 0;
      for (const term of highlightTerms) if (term.length >= 2 && low.includes(term)) h++;
      if (h > bestHits) { bestHits = h; bestDesc = tx; }
    }
    if (!bestDesc) return '';
    let html = escapeHtml(bestDesc);
    const sortedTerms = Array.from(new Set(highlightTerms.filter(t => t.length >= 2))).sort((a, b) => b.length - a.length).slice(0, 5);
    for (const t of sortedTerms) {
      const safeRe = new RegExp(t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
      html = html.replace(safeRe, m => `<mark>${m}</mark>`);
    }
    return html;
  }

  function matchesDirectQuery(p, q) {
    const idStr = String(p.id);
    if (idStr === q || idStr.padStart(4, '0').includes(q)) return true;
    if (p.nameKo.toLowerCase().includes(q)) return true;
    if (p._chosung.includes(q)) return true;
    if (p.nameEn.toLowerCase().includes(q)) return true;
    if (p.nameJa.includes(q)) return true;
    if (p.genus.toLowerCase().includes(q)) return true;
    if (p.types.some(t => TYPES[t].ko.includes(q) || t.includes(q))) return true;
    return false;
  }

  function evaluateSearchQuery(rawQuery) {
    const trimmed = rawQuery.trim();
    const q = trimmed.toLowerCase().replace(/^#|no\.\s*/i, '');
    state.matchMeta.clear();

    if (!q) {
      state.isSentenceMode = false;
      return { list: state.catalog.slice(), isSentence: false, detectedTags: [] };
    }

    // 1. Check if this is a simple single-term name/number/chosung/type lookup
    const hasSpace = /\s/.test(q);
    if (!hasSpace) {
      const directMatches = state.catalog.filter(p => matchesDirectQuery(p, q));
      if (directMatches.length > 0 && q.length <= 8) {
        state.isSentenceMode = false;
        return { list: directMatches, isSentence: false, detectedTags: [] };
      }
    }

    // 2. Full Korean Descriptive Sentence Search Mode
    state.isSentenceMode = true;
    const colors = COLOR_RULES.filter(r => r.re.test(q)).map(r => r.key);
    const types = TYPE_RULES.filter(r => r.re.test(q)).map(r => r.key);
    const shapes = [];
    for (const r of SHAPE_RULES) if (r.re.test(q)) shapes.push(...r.keys);

    const rawWords = q.split(/[\s,./?!~·"'()\[\]]+/).filter(Boolean);
    const tokenSet = new Set();
    for (const rw of rawWords) {
      if (STOPWORDS.has(rw)) continue;
      const k1 = rw.replace(/(은|는|이|가|을|를|에|의|와|과|도|만|로)$/, '');
      if (k1.length === 1 && SINGLE_CHAR_NOUNS.has(k1)) {
        tokenSet.add(k1);
        continue;
      }
      const st = stripKoWord(rw);
      if (st && st.length >= 2 && !STOPWORDS.has(st) && !PURE_COLOR_RE.test(rw) && !PURE_COLOR_RE.test(st)) {
        tokenSet.add(st);
      }
    }

    const synSet = new Set();
    for (const s of SYNONYMS) {
      if (s.re.test(q)) for (const a of s.add) if (!tokenSet.has(a)) synSet.add(a);
    }

    const wantHeavy = /무거운|뚱뚱|거구|묵직/.test(q);
    const wantLight = /가벼운/.test(q);
    const wantSmall = /작은|꼬마|아기|조그만|미니/.test(q);
    const wantBig = /거대한|거대|초대형|엄청\s*큰/.test(q);
    const wantFast = /빠른|재빠른|고속|스피드/.test(q);
    const wantLegend = /전설/.test(q);
    const wantMyth = /환상/.test(q);
    const genHit = GEN_NAME_RULES.find(g => g.re.test(q));
    const wantGen = genHit ? genHit.gen : 0;

    const tokens = Array.from(tokenSet).map(t => ({ t, idf: Math.log((state.catalog.length + 1) / (getDocFreq(t) + 1)) + 0.5 }));
    const syns = Array.from(synSet).map(t => ({ t, idf: Math.log((state.catalog.length + 1) / (getDocFreq(t) + 1)) + 0.4 }));
    const isMultiWord = tokens.length >= 2 || hasSpace;

    const detectedTags = [
      ...colors.map(c => COLOR_KO_LABELS[c] || c),
      ...types.map(t => `${TYPES[t].ko}타입`),
      ...(wantLegend ? ['전설'] : []),
      ...(wantMyth ? ['환상'] : []),
      ...(wantGen ? [`${wantGen}세대`] : []),
      ...tokens.slice(0, 6).map(x => x.t),
    ];

    const matched = [];
    for (const p of state.catalog) {
      let score = 0;
      let hits = 0;
      const tags = [];
      const hlTerms = [];

      // Direct full-phrase bonus if user literally typed a Pokémon name with spaces
      if (!isMultiWord && matchesDirectQuery(p, q)) {
        score += 25; hits += 2; tags.push(p.nameKo);
      }

      for (const { t, idf } of tokens) {
        const inName = p.nameKo.toLowerCase().includes(t) || p.nameEn.toLowerCase().includes(t);
        const inGenus = p._genusLower.includes(t);
        const inDesc = p._descs.some(tx => tx.toLowerCase().includes(t));
        const inAbMove = p._abMoveText.includes(t);
        if (inName || inGenus || inDesc || inAbMove) {
          hits++;
          tags.push(t);
          hlTerms.push(t);
          // Avoid letting another Pokémon's name mentioned inside a sentence ("피카츄를 흉내내는...") beat the actual subject
          if (inName) score += idf * (isMultiWord ? 1.8 : 3.2);
          if (inGenus) score += idf * 2.6;
          if (inDesc) score += idf * 2.1;
          if (inAbMove) score += idf * 1.1;
        }
      }

      for (const { t, idf } of syns) {
        const inGenus = p._genusLower.includes(t);
        const inDesc = p._descs.some(tx => tx.toLowerCase().includes(t));
        const inAbMove = p._abMoveText.includes(t);
        if (inGenus || inDesc || inAbMove) {
          hits += 0.6;
          hlTerms.push(t);
          if (inGenus) score += idf * 1.4;
          if (inDesc) score += idf * 1.15;
          if (inAbMove) score += idf * 0.6;
        }
      }

      if (colors.length && colors.includes(p._color)) {
        score += 9.0; hits += 1.0;
        tags.push(COLOR_KO_LABELS[p._color] || p._color);
      }

      if (types.length) {
        let matchedTypeCount = 0;
        for (const tk of types) {
          if (p.types.includes(tk)) {
            score += 9.5; hits += 1.0; matchedTypeCount++;
            tags.push(TYPES[tk].ko);
          }
        }
        if (types.length >= 2 && matchedTypeCount === types.length) score += 6.0;
      }

      if (shapes.length && shapes.includes(p._shape)) { score += 2.5; hits += 0.3; }
      if (wantHeavy && p.weight >= 100) { score += 5.0; hits += 0.5; tags.push('무거움'); }
      if (wantLight && p.weight <= 5) { score += 4.5; hits += 0.5; tags.push('가벼움'); }
      if (wantSmall && p.height <= 0.6) { score += 4.5; hits += 0.5; tags.push('작음'); }
      if (wantBig && p.height >= 1.8) { score += 4.5; hits += 0.5; tags.push('거대'); }
      if (wantFast && p.stats.spe >= 100) { score += 4.5; hits += 0.5; tags.push('고속'); }
      if (wantLegend && p.isLegendary) { score += 9.0; hits += 1.0; tags.push('전설'); }
      if (wantMyth && p.isMythical) { score += 9.0; hits += 1.0; tags.push('환상'); }
      if (wantGen && p.gen === wantGen) { score += 7.5; hits += 0.8; tags.push(`${wantGen}세대`); }

      if (hits >= 2) score *= (1 + Math.min(0.9, (hits - 1) * 0.20));

      // Require minimum meaningful relevance so weak single-trait noise doesn't flood long sentences
      const minScore = (tokens.length + colors.length + types.length) >= 3 ? 6.5 : 1.0;
      if (score >= minScore) {
        state.matchMeta.set(p.id, {
          score,
          tags: Array.from(new Set(tags)).slice(0, 4),
          snippet: extractSnippet(p._descs, hlTerms),
          aiReason: '',
        });
        matched.push(p);
      }
    }

    // Merge optional Gemini AI sentence results on top if present for this exact query
    if (state.aiSearchResults && state.aiSearchResults.query === trimmed) {
      const existingIds = new Set(matched.map(p => p.id));
      state.aiSearchResults.items.forEach((item, idx) => {
        const p = state.catalogMap.get(item.id);
        if (!p) return;
        const prev = state.matchMeta.get(p.id) || { score: 0, tags: [], snippet: '' };
        state.matchMeta.set(p.id, {
          ...prev,
          score: 500 - idx * 35 + prev.score,
          aiReason: item.reason || 'AI 추천 일치',
          tags: ['✨ AI 추천', ...prev.tags].slice(0, 4),
        });
        if (!existingIds.has(p.id)) {
          matched.push(p);
          existingIds.add(p.id);
        }
      });
    }

    return { list: matched, isSentence: true, detectedTags: Array.from(new Set(detectedTags)).slice(0, 8) };
  }

  async function runGeminiSentenceSearch() {
    const q = state.query.trim();
    if (!q) return;
    if (!state.geminiApiKey.trim()) {
      aiSentenceResult.classList.remove('hidden');
      aiSentenceResult.innerHTML = `기본 문장 검색은 API 키 없이 오프라인으로 작동합니다. 복잡한 추리·애니메이션 설명까지 AI로 해석하려면 <b>설치·설정</b> 탭에서 무료 Google AI Studio 키를 등록해 주세요. <button type="button" id="jumpToGeminiSettingBtn" class="text-link">설정으로 이동 →</button>`;
      const jBtn = document.getElementById('jumpToGeminiSettingBtn');
      if (jBtn) jBtn.addEventListener('click', () => switchTab('settings'));
      return;
    }

    aiSentenceBtn.disabled = true;
    aiSentenceBtn.textContent = '✨ AI 분석 중...';
    aiSentenceResult.classList.remove('hidden');
    aiSentenceResult.textContent = 'Gemini AI가 문장 의미를 해석하여 1,025종 포켓몬 중 가장 잘 맞는 후보를 찾고 있습니다...';

    const prompt = `A Korean user described a Pokémon with this sentence: "${q}".
Identify the top 6 most likely official Pokémon species (National Pokédex ID 1 to 1025) that match this description.
Return ONLY valid JSON with no markdown fences:
{"matches":[{"id":25,"reason":"볼에 전기 주머니가 있는 노란 쥐 포켓몬"}]}
Rules:
- "id" MUST be an integer between 1 and 1025.
- "reason" MUST be a concise Korean explanation (under 35 characters).`;

    try {
      let items = null;
      for (const model of ['gemini-2.5-flash', 'gemini-2.0-flash']) {
        try {
          const resp = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-goog-api-key': state.geminiApiKey.trim() },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: { temperature: 0.1, responseMimeType: 'application/json' },
            }),
          });
          if (!resp.ok) continue;
          const json = await resp.json();
          const text = (json.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('');
          const parsed = JSON.parse(text.replace(/```json|```/g, '').trim());
          const mapped = (parsed.matches || [])
            .map(m => ({ id: Number(m.id), reason: String(m.reason || '') }))
            .filter(m => state.catalogMap.has(m.id));
          if (mapped.length > 0) { items = mapped; break; }
        } catch (_) {}
      }
      if (!items) throw new Error('응답을 해석하지 못했습니다');

      state.aiSearchResults = { query: q, items };
      state.sortBy = 'relevance';
      sortSelect.value = 'relevance';
      aiSentenceResult.textContent = `✨ AI 정밀 해석 완료 — 가장 잘 맞는 포켓몬 ${items.length}종을 최상단에 배치했습니다.`;
      applyFilters();
    } catch (err) {
      aiSentenceResult.textContent = `AI 해석에 실패했습니다 (${String(err.message || err).slice(0, 60)}). API 키나 네트워크 상태를 확인해 주세요.`;
    } finally {
      aiSentenceBtn.disabled = false;
      aiSentenceBtn.textContent = '✨ AI 정밀 해석';
    }
  }

  function createCardHTML(p) {
    const caught = state.caughtIds.has(p.id);
    const fav = state.favIds.has(p.id);
    const meta = state.isSentenceMode ? state.matchMeta.get(p.id) : null;
    const matchTagsHTML = meta && meta.tags.length
      ? `<div class="card-match-pills">${meta.tags.map(t => `<span class="match-tag-mini">${escapeHtml(t)}</span>`).join('')}</div>`
      : '';
    const snippetHTML = meta && (meta.aiReason || meta.snippet)
      ? `<div class="card-match-snippet">${meta.aiReason ? `✨ ${escapeHtml(meta.aiReason)}` : meta.snippet}</div>`
      : '';

    return `
      <button type="button" class="poke-card" data-id="${p.id}">
        <div class="card-art-wrap">
          <div class="card-badges">
            <span class="card-status-icons">${caught ? '🔴' : ''}${fav ? '❤️' : ''}</span>
            <span class="card-gen-tag">${p.gen}세대</span>
          </div>
          <img src="${spriteUrl(p.id)}" alt="${p.nameKo}" loading="lazy" decoding="async" />
        </div>
        <div class="card-info">
          <span class="card-num">${formatNo(p.id)}</span>
          <span class="card-name">${p.nameKo}</span>
          <span class="card-name-en">${p.nameEn}</span>
          <div class="type-row">${p.types.map(t => typePillHTML(t)).join('')}</div>
          ${matchTagsHTML}
          ${snippetHTML}
        </div>
      </button>
    `;
  }

  function applyFilters() {
    const evalRes = evaluateSearchQuery(state.query);
    let list = evalRes.list.filter(p => {
      if (state.genFilter > 0 && p.gen !== state.genFilter) return false;
      if (state.typeFilter !== 'all' && !p.types.includes(state.typeFilter)) return false;
      return true;
    });

    // Auto-switch to relevance sort when user enters a descriptive sentence
    if (evalRes.isSentence && !state.userPinnedSort) {
      state.sortBy = 'relevance';
      sortSelect.value = 'relevance';
    } else if (!evalRes.isSentence && state.sortBy === 'relevance') {
      state.sortBy = 'id-asc';
      sortSelect.value = 'id-asc';
    }

    // Update sentence UI bar
    if (evalRes.isSentence) {
      sentenceBar.classList.remove('hidden');
      const hasAi = state.aiSearchResults && state.aiSearchResults.query === state.query.trim();
      sentenceModeBadge.textContent = hasAi ? '✨ AI + 문장 설명 검색' : '💬 문장 설명 검색';
      sentenceTagsText.textContent = evalRes.detectedTags.length
        ? `추출 키워드: ${evalRes.detectedTags.join(' · ')}`
        : '공식 도감 설명 5,136개에서 유사 포켓몬 검색 중';
      if (!hasAi && aiSentenceResult.textContent.startsWith('✨ AI 정밀 해석 완료')) {
        aiSentenceResult.classList.add('hidden');
      }
    } else {
      sentenceBar.classList.add('hidden');
      aiSentenceResult.classList.add('hidden');
    }

    switch (state.sortBy) {
      case 'relevance':
        list.sort((a, b) => ((state.matchMeta.get(b.id)?.score || 0) - (state.matchMeta.get(a.id)?.score || 0)) || a.id - b.id);
        break;
      case 'id-desc': list.sort((a, b) => b.id - a.id); break;
      case 'name-asc': list.sort((a, b) => a.nameKo.localeCompare(b.nameKo, 'ko')); break;
      case 'total-desc': list.sort((a, b) => b.total - a.total || a.id - b.id); break;
      case 'height-desc': list.sort((a, b) => b.height - a.height || a.id - b.id); break;
      case 'weight-desc': list.sort((a, b) => b.weight - a.weight || a.id - b.id); break;
      default: list.sort((a, b) => a.id - b.id); break;
    }

    state.filtered = list;
    state.renderedCount = 0;
    resultCount.textContent = list.length.toLocaleString('ko-KR');

    const hasFilter = Boolean(state.query.trim()) || state.genFilter !== 0 || state.typeFilter !== 'all';
    resetFilterBtn.classList.toggle('hidden', !hasFilter);
    activeFilterDot.classList.toggle('hidden', state.genFilter === 0 && state.typeFilter === 'all');

    zoomAnimSeq++;
    clearTimeout(zoomCleanupTimer);
    clearZoomInlineStyles(pokedexGrid);
    pokedexGrid.innerHTML = '';
    emptyState.classList.toggle('hidden', list.length > 0);
    if (list.length > 0) appendNextBatch();
    else loadMoreWrap.classList.add('hidden');
  }

  function appendNextBatch(customCount = 0) {
    const start = state.renderedCount;
    const batchSize = customCount > 0 ? customCount : state.gridCols * 12;
    const end = Math.min(state.filtered.length, start + batchSize);
    if (start >= end) { loadMoreWrap.classList.add('hidden'); return; }
    const frag = document.createElement('div');
    frag.innerHTML = state.filtered.slice(start, end).map(createCardHTML).join('');
    while (frag.firstElementChild) {
      const card = frag.firstElementChild;
      card.addEventListener('click', () => {
        if (state.justPinched) return;
        openDetail(Number(card.dataset.id));
      });
      pokedexGrid.appendChild(card);
    }
    state.renderedCount = end;
    const remaining = state.filtered.length - state.renderedCount;
    if (remaining > 0) {
      loadMoreWrap.classList.remove('hidden');
      loadMoreBtn.textContent = `더 보기 (남은 ${remaining.toLocaleString('ko-KR')}마리)`;
    } else {
      loadMoreWrap.classList.add('hidden');
    }
  }

  // iOS Photos-style Continuous Smooth FLIP Grid Density Zoom (2 / 3 / 4 / 5 columns)
  const ZOOM_ANIM_MS = 440;
  const ZOOM_EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
  let zoomToastTimer = null;
  let zoomAnimSeq = 0;
  let zoomCleanupTimer = null;
  let activeZoomCards = [];

  function showZoomToast(cols) {
    if (!zoomToast) return;
    const desc = cols === 2 ? '확대 · 크게 보기'
      : cols === 3 ? '보통 보기'
      : cols === 4 ? '축소 · 많이 보기'
      : '최대 축소 · 한눈에 보기';
    zoomToast.textContent = `${cols}열 (${desc})`;
    zoomToast.setAttribute('aria-hidden', 'false');
    zoomToast.classList.add('visible');
    clearTimeout(zoomToastTimer);
    zoomToastTimer = setTimeout(() => {
      zoomToast.classList.remove('visible');
      zoomToast.setAttribute('aria-hidden', 'true');
    }, 1250);
  }

  function clearZoomInlineStyles(gridEl) {
    for (const card of activeZoomCards) {
      card.style.transition = '';
      card.style.transform = '';
      card.style.opacity = '';
      card.style.willChange = '';
      card.style.transformOrigin = '';
    }
    activeZoomCards = [];
    if (gridEl) gridEl.classList.remove('is-zooming');
  }

  function setGridCols(cols, opts = false) {
    const showToast = typeof opts === 'boolean' ? opts : Boolean(opts && opts.showToast);
    const wantsAnim = typeof opts === 'boolean' ? opts : (!opts || opts.animate !== false);
    const originX = (opts && typeof opts === 'object' && typeof opts.originX === 'number') ? opts.originX : null;
    const originY = (opts && typeof opts === 'object' && typeof opts.originY === 'number') ? opts.originY : null;
    const animMs = (opts && typeof opts === 'object' && typeof opts.duration === 'number') ? opts.duration : ZOOM_ANIM_MS;

    const clamped = Math.min(MAX_GRID_COLS, Math.max(MIN_GRID_COLS, Math.round(Number(cols) || 3)));
    const changed = clamped !== state.gridCols;
    const activeGrid = state.activeTab === 'collection' ? collectionGrid : pokedexGrid;
    const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const shouldAnimate = changed && wantsAnim && !reducedMotion && activeGrid && activeGrid.children.length > 0 && (state.activeTab === 'dex' || state.activeTab === 'collection');

    // Step 1 (First): Capture current live on-screen rects BEFORE clearing any in-flight FLIP or pinch transforms
    const vh = window.innerHeight || 800;
    const stickyHeader = document.querySelector(`#view-${state.activeTab} .sticky-nav`);
    const headerH = stickyHeader ? stickyHeader.getBoundingClientRect().height : 84;
    const firstMap = new Map();
    let anchorCard = null;
    let anchorOldTop = 0;

    if (shouldAnimate) {
      const targetX = originX !== null ? originX : (window.innerWidth || 400) * 0.5;
      const targetY = originY !== null ? originY : headerH + Math.min(120, vh * 0.16);
      let bestAnchorDist = Infinity;

      const cards = activeGrid.querySelectorAll('.poke-card');
      for (let i = 0; i < cards.length; i++) {
        const card = cards[i];
        const r = card.getBoundingClientRect();
        if (r.bottom < -460 || r.top > vh + 720) continue;
        const cx = r.left + r.width * 0.5;
        const cy = r.top + r.height * 0.5;
        firstMap.set(card, { left: r.left, top: r.top, width: r.width, height: r.height, cx, cy });

        // Pick anchor card closest to pinch midpoint (or top-center below sticky header)
        if (r.bottom > headerH && r.top < vh) {
          const d = Math.hypot(cx - targetX, cy - targetY);
          if (d < bestAnchorDist) {
            bestAnchorDist = d;
            anchorCard = card;
            anchorOldTop = r.top;
          }
        }
      }
    }

    // Cancel any previous FLIP cleanup and reset inline transforms before mutating grid layout
    clearTimeout(zoomCleanupTimer);
    if (shouldAnimate) {
      activeGrid.style.transition = 'none';
      activeGrid.style.transform = '';
      activeGrid.style.transformOrigin = '';
      activeGrid.style.willChange = '';
      clearZoomInlineStyles(activeGrid);
    }

    state.gridCols = clamped;
    writeStorage(STORAGE_COLS, String(clamped));

    pokedexGrid.dataset.cols = String(clamped);
    collectionGrid.dataset.cols = String(clamped);

    if (showToast) showZoomToast(clamped);

    // Ensure complete rows & fill viewport cleanly when zooming out (especially toward 4-5 cols)
    if (state.activeTab === 'dex' && state.renderedCount < state.filtered.length) {
      const rem = state.renderedCount % clamped;
      if (rem !== 0) appendNextBatch(clamped - rem);
      let fillLoops = 0;
      while (changed && state.renderedCount < state.filtered.length && document.body.offsetHeight < vh + 420 && fillLoops < 2) {
        appendNextBatch();
        fillLoops++;
      }
    }

    if (!shouldAnimate || firstMap.size === 0) {
      if (activeGrid) activeGrid.style.transition = '';
      return;
    }

    // Step 2: Keep scrolled viewport anchored on the same Pokémon so the list never jumps away
    if (window.scrollY >= 36 && anchorCard && firstMap.has(anchorCard)) {
      const newAnchorTop = anchorCard.getBoundingClientRect().top;
      const scrollDelta = newAnchorTop - anchorOldTop;
      if (Math.abs(scrollDelta) > 1) {
        window.scrollBy(0, scrollDelta);
      }
    }

    // Step 3 (Last): Batch-read all final rects in one pass to prevent layout thrashing
    const allCards = activeGrid.querySelectorAll('.poke-card');
    const animPlan = [];
    for (let i = 0; i < allCards.length; i++) {
      const card = allCards[i];
      const first = firstMap.get(card);
      const last = card.getBoundingClientRect();
      const inView = last.bottom >= -260 && last.top <= vh + 420;
      if (!first && !inView) continue;

      if (first) {
        const lastCx = last.left + last.width * 0.5;
        const lastCy = last.top + last.height * 0.5;
        const dx = first.cx - lastCx;
        const dy = first.cy - lastCy;
        const s = last.width > 0 ? Math.max(0.4, Math.min(2.5, first.width / last.width)) : 1;
        if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5 && Math.abs(s - 1) < 0.005) continue;
        animPlan.push({ card, kind: 'move', dx, dy, s });
      } else {
        animPlan.push({ card, kind: 'enter' });
      }
    }

    if (animPlan.length === 0) {
      activeGrid.style.transition = '';
      return;
    }

    // Step 4 (Invert): Position every card at its exact previous visual spot without transition
    const seq = ++zoomAnimSeq;
    activeGrid.classList.add('is-zooming');
    activeZoomCards = animPlan.map(item => item.card);

    for (let i = 0; i < animPlan.length; i++) {
      const item = animPlan[i];
      const st = item.card.style;
      st.transition = 'none';
      st.transformOrigin = 'center center';
      if (item.kind === 'move') {
        st.willChange = 'transform';
        st.transform = `translate3d(${item.dx.toFixed(2)}px, ${item.dy.toFixed(2)}px, 0) scale(${item.s.toFixed(4)})`;
      } else {
        st.willChange = 'transform, opacity';
        st.opacity = '0';
        st.transform = 'translate3d(0, 22px, 0) scale(0.9)';
      }
    }

    // Flush inverted styles so frame 0 commits before starting the GPU transition
    void activeGrid.offsetWidth;
    activeGrid.style.transition = '';

    // Step 5 (Play): Smoothly glide all cards to their target slots
    requestAnimationFrame(() => {
      if (seq !== zoomAnimSeq) return;
      requestAnimationFrame(() => {
        if (seq !== zoomAnimSeq) return;
        for (let i = 0; i < animPlan.length; i++) {
          const item = animPlan[i];
          const st = item.card.style;
          if (item.kind === 'move') {
            st.transition = `transform ${animMs}ms ${ZOOM_EASE}`;
            st.transform = 'translate3d(0, 0, 0) scale(1)';
          } else {
            st.transition = `transform ${animMs}ms ${ZOOM_EASE}, opacity ${Math.round(animMs * 0.85)}ms ease-out`;
            st.opacity = '1';
            st.transform = 'translate3d(0, 0, 0) scale(1)';
          }
        }
        zoomCleanupTimer = setTimeout(() => {
          if (seq !== zoomAnimSeq) return;
          clearZoomInlineStyles(activeGrid);
        }, animMs + 60);
      });
    });
  }

  function attachPinchZoom(gridEl) {
    if (!gridEl) return;
    // Continuous zero-lock multi-step pinch: 1.18x per step => full 2 <-> 5 sweep in one natural pinch
    const STEP_RATIO = 1.18;
    const STEP_LOG = Math.log(STEP_RATIO);
    let pinching = false;
    let lastStepDist = 0;
    let pinchDidStep = false;
    let pinchResetTimer = null;
    let wheelAccum = 0;
    let wheelLockUntil = 0;

    const touchDist = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
    const touchMid = (t) => ({ x: (t[0].clientX + t[1].clientX) * 0.5, y: (t[0].clientY + t[1].clientY) * 0.5 });

    gridEl.addEventListener('touchstart', (e) => {
      if (e.touches.length === 2) {
        clearTimeout(pinchResetTimer);
        pinching = true;
        pinchDidStep = false;
        lastStepDist = Math.max(12, touchDist(e.touches));
        const mid = touchMid(e.touches);
        const rect = gridEl.getBoundingClientRect();
        gridEl.style.transformOrigin = `${(mid.x - rect.left).toFixed(1)}px ${(mid.y - rect.top).toFixed(1)}px`;
        gridEl.style.transition = 'none';
        gridEl.style.willChange = 'transform';
      }
    }, { passive: true });

    gridEl.addEventListener('touchmove', (e) => {
      if (e.touches.length !== 2) return;
      e.preventDefault();
      const curDist = Math.max(12, touchDist(e.touches));
      const mid = touchMid(e.touches);
      if (!pinching) {
        clearTimeout(pinchResetTimer);
        pinching = true;
        pinchDidStep = false;
        lastStepDist = curDist;
        const rect = gridEl.getBoundingClientRect();
        gridEl.style.transformOrigin = `${(mid.x - rect.left).toFixed(1)}px ${(mid.y - rect.top).toFixed(1)}px`;
        gridEl.style.transition = 'none';
        gridEl.style.willChange = 'transform';
        return;
      }
      const logRatio = Math.log(curDist / lastStepDist);

      if (logRatio >= STEP_LOG && state.gridCols > MIN_GRID_COLS) {
        const steps = Math.min(state.gridCols - MIN_GRID_COLS, Math.floor(logRatio / STEP_LOG));
        setGridCols(state.gridCols - steps, { showToast: true, animate: true, originX: mid.x, originY: mid.y, duration: 360 });
        pinchDidStep = true;
        lastStepDist = curDist;
      } else if (logRatio <= -STEP_LOG && state.gridCols < MAX_GRID_COLS) {
        const steps = Math.min(MAX_GRID_COLS - state.gridCols, Math.floor(-logRatio / STEP_LOG));
        setGridCols(state.gridCols + steps, { showToast: true, animate: true, originX: mid.x, originY: mid.y, duration: 360 });
        pinchDidStep = true;
        lastStepDist = curDist;
      } else {
        // Continuous 1:1 elastic feedback between steps + soft boundary clamp so reversal is instant
        const atMin = logRatio > 0 && state.gridCols <= MIN_GRID_COLS;
        const atMax = logRatio < 0 && state.gridCols >= MAX_GRID_COLS;
        if (atMin && logRatio > STEP_LOG * 0.25) lastStepDist = curDist / Math.exp(STEP_LOG * 0.25);
        if (atMax && logRatio < -STEP_LOG * 0.25) lastStepDist = curDist / Math.exp(-STEP_LOG * 0.25);

        const clampedLog = Math.log(curDist / lastStepDist);
        const scalePow = (atMin || atMax) ? 0.22 : 0.65;
        const liveScale = Math.max(0.88, Math.min(1.13, Math.exp(clampedLog * scalePow)));
        if (!gridEl.style.transformOrigin) {
          const rect = gridEl.getBoundingClientRect();
          gridEl.style.transformOrigin = `${(mid.x - rect.left).toFixed(1)}px ${(mid.y - rect.top).toFixed(1)}px`;
        }
        gridEl.style.transition = 'none';
        gridEl.style.willChange = 'transform';
        gridEl.style.transform = `scale(${liveScale.toFixed(4)})`;
      }
    }, { passive: false });

    const endPinch = (e) => {
      if (!pinching || (e && e.touches && e.touches.length >= 2)) return;
      pinching = false;
      if (gridEl.style.transform) {
        gridEl.style.transition = `transform 340ms ${ZOOM_EASE}`;
        gridEl.style.transform = 'scale(1)';
        clearTimeout(pinchResetTimer);
        pinchResetTimer = setTimeout(() => {
          gridEl.style.transition = '';
          gridEl.style.transform = '';
          gridEl.style.transformOrigin = '';
          gridEl.style.willChange = '';
        }, 360);
      } else {
        gridEl.style.transition = '';
        gridEl.style.transformOrigin = '';
        gridEl.style.willChange = '';
      }
      if (pinchDidStep) {
        state.justPinched = true;
        setTimeout(() => { state.justPinched = false; }, 280);
      }
    };
    gridEl.addEventListener('touchend', endPinch, { passive: true });
    gridEl.addEventListener('touchcancel', endPinch, { passive: true });

    // Prevent iOS Safari native gesture pinch on grid container
    gridEl.addEventListener('gesturestart', (e) => e.preventDefault(), { passive: false });
    gridEl.addEventListener('gesturechange', (e) => e.preventDefault(), { passive: false });

    // Desktop trackpad pinch / Ctrl + Mouse Wheel continuous 2 <-> 5 zoom
    gridEl.addEventListener('wheel', (e) => {
      if (!e.ctrlKey) return;
      e.preventDefault();
      const now = Date.now();
      if (now < wheelLockUntil) return;
      wheelAccum += e.deltaY;
      if (wheelAccum <= -28) {
        setGridCols(state.gridCols - 1, { showToast: true, animate: true, originX: e.clientX, originY: e.clientY, duration: 380 });
        wheelAccum = 0;
        wheelLockUntil = now + 130;
      } else if (wheelAccum >= 28) {
        setGridCols(state.gridCols + 1, { showToast: true, animate: true, originX: e.clientX, originY: e.clientY, duration: 380 });
        wheelAccum = 0;
        wheelLockUntil = now + 130;
      }
    }, { passive: false });
  }

  function resetAllFilters() {
    state.query = ''; state.genFilter = 0; state.typeFilter = 'all'; state.sortBy = 'id-asc';
    state.userPinnedSort = false; state.aiSearchResults = null;
    searchInput.value = ''; clearSearchBtn.classList.add('hidden'); sortSelect.value = 'id-asc';
    renderFilters(); applyFilters();
  }

  // =========================================================================
  // 5. DETAIL SHEET MODAL & COLLECTION TOGGLES
  // =========================================================================
  function updateDetailCollectionButtons(id) {
    const caught = state.caughtIds.has(id);
    const fav = state.favIds.has(id);
    toggleCaughtBtn.textContent = caught ? '🔴 포획함' : '⚪ 미포획';
    toggleCaughtBtn.classList.toggle('btn-primary', caught);
    toggleCaughtBtn.classList.toggle('btn-outline', !caught);
    toggleFavBtn.textContent = fav ? '❤️' : '🤍';
  }

  function renderEvoNode(id, currentId) {
    const ep = state.catalogMap.get(id);
    if (!ep) return '';
    return `
      <button type="button" class="evo-node ${id === currentId ? 'current' : ''}" data-evo-id="${ep.id}">
        <img src="${spriteUrl(ep.id)}" alt="${ep.nameKo}" loading="lazy" />
        <span class="evo-node-num">${formatNo(ep.id)}</span>
        <span class="evo-node-name">${ep.nameKo}</span>
        <div class="type-row" style="justify-content:center;">${ep.types.map(t => typePillHTML(t)).join('')}</div>
      </button>
    `;
  }

  function buildEvolutionHTML(p) {
    const chain = state.evolutions[String(p.evoChainId)] || [];
    if (chain.length <= 1) {
      const note = p.isMythical ? '환상의 포켓몬 — 진화하지 않음'
        : p.isLegendary ? '전설의 포켓몬 — 진화하지 않음'
        : '진화하지 않는 단일 형태 포켓몬입니다.';
      return `<div class="evo-stage-row">${renderEvoNode(p.id, p.id)}<span class="section-sub">${note}</span></div>`;
    }
    const byFrom = new Map();
    let root = chain.find(n => !n.from) || chain[0];
    for (const n of chain) {
      if (n.from) {
        if (!byFrom.has(n.from)) byFrom.set(n.from, []);
        byFrom.get(n.from).push(n);
      }
    }
    const stage1 = [root];
    const stage2 = byFrom.get(root.id) || [];
    const stage3 = [];
    for (const s2 of stage2) for (const s3 of (byFrom.get(s2.id) || [])) stage3.push(s3);

    if (stage2.length >= 3 && stage3.length === 0) {
      return `
        <div class="evo-tree">
          <div class="evo-stage-row">${renderEvoNode(root.id, p.id)}</div>
          <div class="evo-arrow"><span>▼ 조건에 따라 분기 진화</span></div>
          <div class="evo-branch-col">
            ${stage2.map(n => `<div style="display:flex;flex-direction:column;align-items:center;gap:4px;"><span class="evo-cond">${n.cond || '진화'}</span>${renderEvoNode(n.id, p.id)}</div>`).join('')}
          </div>
        </div>
      `;
    }
    let html = `<div class="evo-stage-row">${stage1.map(n => renderEvoNode(n.id, p.id)).join('')}`;
    if (stage2.length > 0) {
      html += `<div class="evo-arrow"><span class="evo-cond">${stage2[0].cond || '진화'}</span><span>→</span></div>`;
      html += `<div class="evo-branch-col">${stage2.map(n => renderEvoNode(n.id, p.id)).join('')}</div>`;
    }
    if (stage3.length > 0) {
      html += `<div class="evo-arrow"><span class="evo-cond">${stage3[0].cond || '진화'}</span><span>→</span></div>`;
      html += `<div class="evo-branch-col">${stage3.map(n => renderEvoNode(n.id, p.id)).join('')}</div>`;
    }
    return html + `</div>`;
  }

  function renderMovesList(id) {
    const container = document.getElementById('movesListContainer');
    const countEl = document.getElementById('movesCountLabel');
    if (!container) return;
    const pairs = state.movesByPoke[String(id)] || [];
    const all = pairs.map(([mid, lvl]) => {
      const d = state.movesDict[String(mid)];
      return d ? { name: d[0], nameEn: d[1], type: d[2], category: d[3], power: d[4], acc: d[5], pp: d[6], desc: d[7] || '공식 습득 기술', learn: lvl > 0 ? `Lv. ${lvl}` : '기본' } : null;
    }).filter(Boolean);
    const filtered = state.moveCatFilter === '전체' ? all : all.filter(m => m.category === state.moveCatFilter);
    if (countEl) countEl.textContent = `${filtered.length}개 기술`;
    if (filtered.length === 0) {
      container.innerHTML = `<p class="section-sub">선택한 분류에 해당하는 기술이 없습니다.</p>`;
      return;
    }
    container.innerHTML = `<div class="moves-grid">${filtered.map(m => `
      <div class="move-card">
        <div class="move-top"><div><span class="move-name">${m.name}</span><span class="move-en">${m.nameEn}</span></div><span class="move-learn">${m.learn}</span></div>
        <div class="move-meta">${typePillHTML(m.type)}<span class="cat-badge cat-${m.category}">${m.category}</span><span class="move-nums">위력 ${m.power ?? '—'} · 명중 ${m.acc ?? '필중'} · PP ${m.pp ?? '—'}</span></div>
        <p class="move-desc">${m.desc}</p>
      </div>
    `).join('')}</div>`;
  }

  function openDetail(id) {
    const p = state.catalogMap.get(id);
    if (!p) return;
    state.detailId = id;
    state.moveCatFilter = '전체';

    detailHeaderNo.textContent = formatNo(p.id);
    detailHeaderName.textContent = p.nameKo;
    prevPokemonBtn.disabled = id <= 1;
    nextPokemonBtn.disabled = id >= state.catalog.length;
    updateDetailCollectionButtons(id);

    const matchups = getDefenseMatchups(p.types);
    const genObj = GENERATIONS.find(g => g.id === p.gen);
    const statSpecs = [
      { label: 'HP', key: 'hp', color: '#22C55E' },
      { label: '공격', key: 'atk', color: '#EF4444' },
      { label: '방어', key: 'def', color: '#F59E0B' },
      { label: '특수공격', key: 'spa', color: '#3B82F6' },
      { label: '특수방어', key: 'spd', color: '#14B8A6' },
      { label: '스피드', key: 'spe', color: '#EC4899' },
    ];

    detailBody.innerHTML = `
      <div class="detail-hero">
        <div class="hero-art-card">
          <img id="detailHeroImg" data-pid="${p.id}" src="${spriteUrl(p.id)}" alt="${p.nameKo} 공식 일러스트" />
        </div>
        <div>
          <div class="hero-badges">
            <span class="meta-pill">${genObj ? genObj.label : p.gen + '세대'}</span>
            <span class="meta-pill">${p.genus}</span>
            ${p.isLegendary ? '<span class="meta-pill special">전설의 포켓몬</span>' : ''}
            ${p.isMythical ? '<span class="meta-pill special">환상의 포켓몬</span>' : ''}
          </div>
          <div class="detail-name-row">
            <h2 id="detailTitle" class="detail-name-ko">${p.nameKo}</h2>
            <span class="detail-name-sub">${p.nameEn}${p.nameJa ? ' · ' + p.nameJa : ''}</span>
          </div>
          <div class="type-row" style="margin-top:8px;">${p.types.map(t => typePillHTML(t, true)).join('')}</div>
          <p class="detail-desc">${p.description}</p>
          <div class="spec-grid">
            <div class="spec-box"><div class="spec-label">신장</div><div class="spec-val">${p.height.toFixed(1)} m</div></div>
            <div class="spec-box"><div class="spec-label">체중</div><div class="spec-val">${p.weight.toFixed(1)} kg</div></div>
            <div class="spec-box"><div class="spec-label">종족값</div><div class="spec-val">${p.total}</div></div>
          </div>
          <button id="ttsBtn" type="button" class="btn btn-sm btn-ghost">🗣️ 도감 설명 읽기</button>
        </div>
      </div>

      <section class="detail-section">
        <div class="section-head"><h3>속성 상성 및 특성</h3><span class="section-sub">방어 기준 배율</span></div>
        <div class="matchup-grid">
          <div class="matchup-card"><div class="matchup-title weak">약점 (2× / 4×)</div><div class="type-row">${matchups.weak.length ? matchups.weak.map(m => typePillHTML(m.type, false, ` ${m.mult}×`)).join('') : '<span class="section-sub">없음</span>'}</div></div>
          <div class="matchup-card"><div class="matchup-title resist">반감 (0.5× / 0.25×)</div><div class="type-row">${matchups.resist.length ? matchups.resist.map(m => typePillHTML(m.type, false, ` ${m.mult}×`)).join('') : '<span class="section-sub">없음</span>'}</div></div>
          <div class="matchup-card"><div class="matchup-title immune">효과 없음 (0×)</div><div class="type-row">${matchups.immune.length ? matchups.immune.map(m => typePillHTML(m.type, false, ' 0×')).join('') : '<span class="section-sub">없음</span>'}</div></div>
        </div>
        <div class="ability-list">
          ${p.abilities.map(a => `<div class="ability-chip"><strong>${a.name}</strong>${a.hidden ? ' <span class="section-sub">(숨김)</span>' : ''}${a.desc ? `: <span class="section-sub">${a.desc}</span>` : ''}</div>`).join('')}
        </div>
      </section>

      <section class="detail-section">
        <div class="section-head"><h3>진화 정보</h3><span class="section-sub">탭하면 바로 이동</span></div>
        ${buildEvolutionHTML(p)}
      </section>

      <section class="detail-section">
        <div class="section-head"><h3>스킬 · 주요 습득 기술</h3><span id="movesCountLabel" class="section-sub"></span></div>
        <div class="move-filters">
          <div class="chip-scroll" id="moveCatChips">
            <button type="button" data-cat="전체" class="chip active">전체</button>
            <button type="button" data-cat="물리" class="chip">물리</button>
            <button type="button" data-cat="특수" class="chip">특수</button>
            <button type="button" data-cat="변화" class="chip">변화</button>
          </div>
        </div>
        <div id="movesListContainer"></div>
      </section>

      <section class="detail-section">
        <div class="section-head"><h3>종족값</h3><span class="section-sub">총합 ${p.total}</span></div>
        <div class="stat-list">
          ${statSpecs.map(st => {
            const val = p.stats[st.key] || 0;
            const pct = Math.min(100, Math.round((val / 200) * 100));
            return `<div class="stat-row"><span class="stat-name">${st.label}</span><span class="stat-val">${val}</span><div class="stat-track"><div class="stat-bar" style="width:${pct}%;background:${st.color};"></div></div></div>`;
          }).join('')}
        </div>
      </section>
    `;

    // Upgrade detail hero to official HD artwork when online
    if (navigator.onLine) {
      const heroImg = document.getElementById('detailHeroImg');
      const pad4 = String(p.id).padStart(4, '0');
      const hi = new Image();
      hi.onload = () => { if (heroImg && heroImg.dataset.pid === String(p.id) && hi.naturalWidth > 200) heroImg.src = hi.src; };
      hi.src = `https://pokemonkorea.co.kr/public-assets/home/data/data1_www/newdata/pokedex/full/${pad4}01.png`;
    }

    document.getElementById('ttsBtn').addEventListener('click', () => {
      if (!('speechSynthesis' in window)) return;
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(`${p.nameKo}. ${p.genus}. ${p.types.map(t => TYPES[t].ko).join(', ')} 타입. ${p.description}`);
      u.lang = 'ko-KR';
      window.speechSynthesis.speak(u);
    });

    detailBody.querySelectorAll('[data-evo-id]').forEach(b => b.addEventListener('click', () => openDetail(Number(b.dataset.evoId))));
    detailBody.querySelectorAll('#moveCatChips button').forEach(btn => {
      btn.addEventListener('click', () => {
        state.moveCatFilter = btn.dataset.cat;
        detailBody.querySelectorAll('#moveCatChips button').forEach(b => b.classList.toggle('active', b === btn));
        renderMovesList(p.id);
      });
    });

    renderMovesList(p.id);
    detailModal.classList.remove('hidden');
    detailBody.scrollTop = 0;
  }

  function closeDetail() {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    detailModal.classList.add('hidden');
  }

  // =========================================================================
  // 6. MY COLLECTION (포획 · 즐겨찾기)
  // =========================================================================
  function renderCollection() {
    const caughtN = state.caughtIds.size;
    const favN = state.favIds.size;
    const pct = state.catalog.length ? ((caughtN / state.catalog.length) * 100).toFixed(1) : '0.0';
    caughtCountNum.textContent = caughtN.toLocaleString('ko-KR');
    caughtPctNum.textContent = `${pct}%`;
    caughtProgressFill.style.width = `${Math.min(100, Number(pct))}%`;
    favCountNum.textContent = favN.toLocaleString('ko-KR');

    const ids = Array.from(state.collectionMode === 'caught' ? state.caughtIds : state.favIds).sort((a, b) => a - b);
    const items = ids.map(id => state.catalogMap.get(id)).filter(Boolean);
    collectionGrid.innerHTML = items.map(createCardHTML).join('');
    collectionGrid.querySelectorAll('.poke-card').forEach(card => {
      card.addEventListener('click', () => {
        if (state.justPinched) return;
        openDetail(Number(card.dataset.id));
      });
    });
    collectionEmpty.classList.toggle('hidden', items.length > 0);
    collectionEmptyTitle.textContent = state.collectionMode === 'caught'
      ? '아직 포획 기록이 없습니다' : '즐겨찾기한 포켓몬이 없습니다';
  }

  // =========================================================================
  // 7. INTERACTIVE CROPPER + 2-TIER AI PHOTO RECOGNITION
  // =========================================================================
  function clampCropPan() {
    if (!state.cropImg) return;
    const iw = state.cropImg.naturalWidth || state.cropImg.width;
    const ih = state.cropImg.naturalHeight || state.cropImg.height;
    const S = 240, baseScale = Math.min(S / iw, S / ih);
    const maxX = Math.max(0, (iw * baseScale * state.cropZoom - S) / 2) + 40;
    const maxY = Math.max(0, (ih * baseScale * state.cropZoom - S) / 2) + 40;
    state.cropPanX = Math.max(-maxX, Math.min(maxX, state.cropPanX));
    state.cropPanY = Math.max(-maxY, Math.min(maxY, state.cropPanY));
  }

  function drawCropCanvas(target = cropCanvas, outSize = 240, fillWhite = false) {
    if (!state.cropImg) return;
    target.width = outSize; target.height = outSize;
    const ctx = target.getContext('2d', { willReadFrequently: true });
    ctx.clearRect(0, 0, outSize, outSize);
    if (fillWhite) { ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, outSize, outSize); }
    const iw = state.cropImg.naturalWidth || state.cropImg.width;
    const ih = state.cropImg.naturalHeight || state.cropImg.height;
    const ratio = outSize / 240;
    const baseScale = Math.min(outSize / iw, outSize / ih);
    const dw = iw * baseScale * state.cropZoom, dh = ih * baseScale * state.cropZoom;
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(state.cropImg, (outSize - dw) / 2 + state.cropPanX * ratio, (outSize - dh) / 2 + state.cropPanY * ratio, dw, dh);
  }

  function setCropImage(img, hint = '') {
    state.cropImg = img; state.cropFilenameHint = hint;
    state.cropZoom = 1.0; state.cropPanX = 0; state.cropPanY = 0;
    cropZoomSlider.value = '1.0'; cropZoomVal.textContent = '1.0×';
    drawCropCanvas(cropCanvas, 240, false);
  }

  // IndexedDB ONNX Model Cache
  function idbOp(mode, fn) {
    return new Promise((resolve) => {
      try {
        const req = indexedDB.open('pokedex_ios_ai_v1', 1);
        req.onupgradeneeded = () => { req.result.createObjectStore('models'); };
        req.onerror = () => resolve(null);
        req.onsuccess = () => {
          try {
            const tx = req.result.transaction('models', mode);
            fn(tx.objectStore('models'), resolve, tx);
          } catch (_) { resolve(null); }
        };
      } catch (_) { resolve(null); }
    });
  }
  const idbGetModel = (k) => idbOp('readonly', (s, res) => { const g = s.get(k); g.onsuccess = () => res(g.result || null); g.onerror = () => res(null); });
  const idbPutModel = (k, v) => idbOp('readwrite', (s, res, tx) => { s.put(v, k); tx.oncomplete = () => res(true); tx.onerror = () => res(false); });
  const idbDelModel = (k) => idbOp('readwrite', (s, res, tx) => { s.delete(k); tx.oncomplete = () => res(true); tx.onerror = () => res(false); });

  function loadOrtScript() {
    if (window.ort) return Promise.resolve(window.ort);
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = ORT_CDN_BASE + 'ort.wasm.min.js';
      s.async = true;
      s.onload = () => (window.ort ? resolve(window.ort) : reject(new Error('ORT init error')));
      s.onerror = () => reject(new Error('CDN_BLOCKED'));
      document.head.appendChild(s);
    });
  }

  async function fetchModelWithProgress(url, onProgress) {
    const resp = await fetch(url);
    if (!resp.ok) throw new Error('HTTP ' + resp.status);
    const total = Number(resp.headers.get('content-length')) || 32412951;
    if (!resp.body || !resp.body.getReader) {
      const buf = await resp.arrayBuffer(); onProgress(100, buf.byteLength, total);
      return new Uint8Array(buf);
    }
    const reader = resp.body.getReader();
    const chunks = [];
    let rec = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value); rec += value.length;
      onProgress(Math.min(99, Math.round((rec / total) * 100)), rec, total);
    }
    const out = new Uint8Array(rec);
    let off = 0;
    for (const c of chunks) { out.set(c, off); off += c.length; }
    onProgress(100, rec, total);
    return out;
  }

  async function ensureOnnxSession() {
    if (state.onnxSession) return state.onnxSession;
    if (state.onnxLoading) {
      while (state.onnxLoading) await new Promise(r => setTimeout(r, 120));
      return state.onnxSession;
    }
    state.onnxLoading = true;
    onnxProgressTrack.classList.remove('hidden');
    onnxProgressFill.style.width = '10%';
    preloadOnnxBtn.disabled = true;

    try {
      onnxStatusText.textContent = '1/3 AI 엔진(ONNX Runtime) 불러오는 중...';
      const ort = await loadOrtScript();
      ort.env.wasm.wasmPaths = ORT_CDN_BASE;
      ort.env.wasm.numThreads = 1;
      ort.env.wasm.proxy = false;

      onnxProgressFill.style.width = '20%';
      let bytes = await idbGetModel(ONNX_CACHE_KEY);
      if (!bytes) {
        onnxStatusText.textContent = '2/3 1,025종 딥러닝 AI 다운로드 중 (최초 1회 약 31MB)...';
        bytes = await fetchModelWithProgress(ONNX_MODEL_URL, (pct, rec, tot) => {
          onnxProgressFill.style.width = `${20 + Math.round(pct * 0.68)}%`;
          onnxStatusText.textContent = `2/3 1,025종 AI 다운로드 중... ${pct}% (${(rec / 1048576).toFixed(1)}/${(tot / 1048576).toFixed(1)} MB)`;
        });
        await idbPutModel(ONNX_CACHE_KEY, bytes);
      } else {
        onnxProgressFill.style.width = '88%';
      }

      onnxStatusText.textContent = '3/3 AI 신경망 초기화 중...';
      const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
      state.onnxSession = await ort.InferenceSession.create(u8, { executionProviders: ['wasm'] });
      onnxProgressFill.style.width = '100%';
      onnxStatusText.textContent = '✅ 1,025종 딥러닝 AI 준비 완료 (기기 저장됨 · 무료)';
      preloadOnnxBtn.classList.add('hidden');
      setTimeout(() => onnxProgressTrack.classList.add('hidden'), 500);
      refreshSettingsStatus();
      return state.onnxSession;
    } catch (_) {
      onnxProgressTrack.classList.add('hidden');
      preloadOnnxBtn.disabled = false;
      onnxStatusText.textContent = '⚠️ AI 모델을 불러오지 못했습니다. Wi-Fi 연결 상태에서 1회 내려받으면 이후 오프라인에서도 인식합니다.';
      return null;
    } finally {
      state.onnxLoading = false;
    }
  }

  function canvasToOnnxTensor(srcCanvas, flipH = false) {
    const tmp = document.createElement('canvas');
    tmp.width = 224; tmp.height = 224;
    const ctx = tmp.getContext('2d', { willReadFrequently: true });
    ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, 224, 224);
    ctx.save();
    if (flipH) { ctx.translate(224, 0); ctx.scale(-1, 1); }
    ctx.drawImage(srcCanvas, 0, 0, 224, 224);
    ctx.restore();
    const data = ctx.getImageData(0, 0, 224, 224).data;
    const f32 = new Float32Array(3 * 224 * 224);
    const mean = [0.485, 0.456, 0.406], std = [0.229, 0.224, 0.225], plane = 224 * 224;
    for (let i = 0; i < plane; i++) {
      f32[i]             = (data[i * 4]     / 255 - mean[0]) / std[0];
      f32[plane + i]     = (data[i * 4 + 1] / 255 - mean[1]) / std[1];
      f32[2 * plane + i] = (data[i * 4 + 2] / 255 - mean[2]) / std[2];
    }
    return new window.ort.Tensor('float32', f32, [1, 3, 224, 224]);
  }

  async function runOnnxRecognition(croppedCanvas, genFilter) {
    const session = await ensureOnnxSession();
    if (!session) return null;
    const inName = session.inputNames[0], outName = session.outputNames[0];
    const l1 = (await session.run({ [inName]: canvasToOnnxTensor(croppedCanvas, false) }))[outName].data;
    const l2 = (await session.run({ [inName]: canvasToOnnxTensor(croppedCanvas, true) }))[outName].data;

    const avg = new Float32Array(l1.length);
    let maxL = -Infinity;
    for (let i = 0; i < l1.length; i++) {
      const p = state.catalogMap.get(i + 1);
      if (genFilter > 0 && (!p || p.gen !== genFilter)) avg[i] = -1e9;
      else { avg[i] = (l1[i] + l2[i]) * 0.5; if (avg[i] > maxL) maxL = avg[i]; }
    }
    let sum = 0;
    const probs = new Float32Array(avg.length);
    for (let i = 0; i < avg.length; i++) {
      if (avg[i] < -1e8) continue;
      const e = Math.exp(avg[i] - maxL); probs[i] = e; sum += e;
    }
    const ranked = [];
    for (let i = 0; i < probs.length; i++) {
      if (probs[i] <= 0) continue;
      const p = state.catalogMap.get(i + 1);
      if (p) ranked.push({ id: p.id, nameKo: p.nameKo, types: p.types, score: probs[i] / (sum || 1), reason: '' });
    }
    ranked.sort((a, b) => b.score - a.score);
    return { matches: ranked.slice(0, 6), badge: '🧠 1,025종 딥러닝 AI (DenseNet121)' };
  }

  async function runGeminiRecognition(genFilter) {
    const apiKey = state.geminiApiKey.trim();
    if (!apiKey) throw new Error('NO_KEY');
    const sendCanvas = document.createElement('canvas');
    drawCropCanvas(sendCanvas, 512, true);
    const b64 = sendCanvas.toDataURL('image/jpeg', 0.85).split(',')[1];
    const genHint = genFilter > 0 ? ` Prefer Generation ${genFilter} if ambiguous.` : '';
    const prompt = `Identify the Pokémon shown in this image (plush toy, figurine, trading card, anime screenshot, drawing, or artwork). Return ONLY valid JSON with no markdown:
{"matches":[{"id":25,"confidence":0.98,"reason":"노란 몸체와 번개 모양 꼬리 특징"}]}
Top 3 most likely Pokémon ranked by confidence (0.0-1.0). "id" MUST be official National Pokédex integer 1..1025. "reason" MUST be a short 1-sentence Korean visual explanation.${genHint}`;

    let lastErr = null;
    for (const model of ['gemini-2.5-flash', 'gemini-2.0-flash']) {
      try {
        const resp = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }, { inline_data: { mime_type: 'image/jpeg', data: b64 } }] }],
            generationConfig: { temperature: 0.1, responseMimeType: 'application/json' },
          }),
        });
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        const json = await resp.json();
        const text = (json.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('');
        const parsed = JSON.parse(text.replace(/```json|```/g, '').trim());
        const matches = (parsed.matches || []).map(m => {
          const p = state.catalogMap.get(Number(m.id));
          return p ? { id: p.id, nameKo: p.nameKo, types: p.types, score: Math.max(0.01, Math.min(0.99, Number(m.confidence) || 0.8)), reason: String(m.reason || '') } : null;
        }).filter(Boolean);
        if (matches.length > 0) return { matches, badge: `✨ Gemini Vision (${model})` };
      } catch (e) { lastErr = e; }
    }
    throw lastErr || new Error('Gemini 호출 실패');
  }

  function renderMatchResults(res) {
    scanMethodBadge.textContent = res.badge;
    scanMatchList.innerHTML = res.matches.map((m, idx) => `
      <button type="button" class="match-item ${idx === 0 ? 'top' : ''}" data-pick-id="${m.id}">
        <img src="${spriteUrl(m.id)}" alt="${m.nameKo}" />
        <div class="match-info">
          <div class="match-row-top">
            <span class="match-name">${idx === 0 ? '★ ' : ''}${m.nameKo} <span class="section-sub">${formatNo(m.id)}</span></span>
            <span class="match-score">${Math.round(m.score * 100)}%</span>
          </div>
          <div class="type-row">${m.types.map(t => typePillHTML(t)).join('')}</div>
          ${m.reason ? `<div class="match-reason">${m.reason}</div>` : ''}
        </div>
      </button>
    `).join('');
    scanMatchList.querySelectorAll('[data-pick-id]').forEach(btn => {
      btn.addEventListener('click', () => openDetail(Number(btn.dataset.pickId)));
    });
  }

  async function runRecognitionOnCurrentCrop() {
    if (!state.cropImg) return;
    scanResultSection.classList.remove('hidden');
    scanLaser.classList.remove('hidden');

    const cropped = document.createElement('canvas');
    drawCropCanvas(cropped, 240, false);
    const genFilter = Number(scanGenSelect.value) || 0;

    try {
      if (state.scanEngine === 'gemini') {
        if (!state.geminiApiKey.trim()) {
          scanLaser.classList.add('hidden');
          scanMethodBadge.textContent = 'API 키 필요';
          scanMatchList.innerHTML = `<p class="section-sub">위 입력창에 Google AI Studio API 키를 저장하거나 <b>딥러닝 AI (추천)</b>을 선택해 주세요.</p>`;
          return;
        }
        laserText.textContent = 'Gemini Vision 분석 중...';
        scanMatchList.innerHTML = `<p class="section-sub">Gemini Vision AI가 사진을 정밀 판별하고 있습니다...</p>`;
        const res = await runGeminiRecognition(genFilter);
        scanLaser.classList.add('hidden');
        renderMatchResults(res);
        return;
      }

      laserText.textContent = state.onnxSession ? '딥러닝 AI 추론 중...' : '1,025종 AI 준비 중...';
      scanMatchList.innerHTML = `<p class="section-sub">1,025종 DenseNet121 AI가 얼굴·형태·색상을 분석 중입니다...</p>`;
      const res = await runOnnxRecognition(cropped, genFilter);
      scanLaser.classList.add('hidden');
      if (res) {
        renderMatchResults(res);
      } else {
        scanMethodBadge.textContent = 'AI 모델 필요';
        scanMatchList.innerHTML = `<p class="section-sub">인터넷에 연결된 상태에서 1회 <b>AI 미리 받기</b>를 완료하면 이후 오프라인에서도 인식할 수 있습니다.</p>`;
      }
    } catch (err) {
      scanLaser.classList.add('hidden');
      scanMethodBadge.textContent = '오류';
      scanMatchList.innerHTML = `<p class="section-sub">인식 오류 (${String(err.message || err).slice(0, 70)}). 다른 엔진으로 시도해 보세요.</p>`;
    }
  }

  function loadPhotoAndScan(url, hint = '') {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      scanResultSection.classList.remove('hidden');
      setCropImage(img, hint);
      runRecognitionOnCurrentCrop();
      scanResultSection.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    };
    img.src = url;
  }

  // Camera controls
  async function startCamera() {
    stopCamera();
    cameraVideo.classList.add('hidden'); viewfinderGuides.classList.add('hidden');
    cameraStatus.classList.remove('hidden'); captureBtn.disabled = true;
    if (!navigator.mediaDevices?.getUserMedia) {
      cameraStatus.innerHTML = '이 환경에서는 실시간 카메라 연결이 지원되지 않습니다.<br/><b>사진 촬영 / 앨범 선택</b> 탭을 이용해 주세요.';
      return;
    }
    cameraStatus.textContent = '카메라 연결 중...';
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: state.facingMode, width: { ideal: 720 }, height: { ideal: 960 } },
        audio: false,
      });
      state.cameraStream = stream;
      cameraVideo.srcObject = stream;
      await cameraVideo.play();
      cameraStatus.classList.add('hidden');
      cameraVideo.classList.remove('hidden');
      viewfinderGuides.classList.remove('hidden');
      captureBtn.disabled = false;
    } catch (_) {
      cameraStatus.innerHTML = '카메라 권한이 거부되었거나 장치가 없습니다.<br/><b>사진 촬영 / 앨범 선택</b> 탭을 이용해 주세요.';
    }
  }

  function stopCamera() {
    if (state.cameraStream) { state.cameraStream.getTracks().forEach(t => t.stop()); state.cameraStream = null; }
    cameraVideo.srcObject = null;
  }

  function setPhotoTab(mode) {
    if (mode === 'upload') {
      stopCamera();
      tabUploadBtn.classList.add('active'); tabCameraBtn.classList.remove('active');
      uploadPane.classList.remove('hidden'); cameraPane.classList.add('hidden');
    } else {
      tabCameraBtn.classList.add('active'); tabUploadBtn.classList.remove('active');
      uploadPane.classList.add('hidden'); cameraPane.classList.remove('hidden');
      startCamera();
    }
  }

  function setScanEngine(eng) {
    const mode = eng === 'gemini' ? 'gemini' : 'onnx';
    state.scanEngine = mode;
    engineOnnxBtn.classList.toggle('active', mode === 'onnx');
    engineGeminiBtn.classList.toggle('active', mode === 'gemini');
    onnxStatusBox.classList.toggle('hidden', mode !== 'onnx');
    geminiQuickBox.classList.toggle('hidden', mode !== 'gemini');
    if (state.cropImg && !scanResultSection.classList.contains('hidden')) runRecognitionOnCurrentCrop();
  }

  function syncGeminiKeyUI() {
    geminiKeyInputCam.value = state.geminiApiKey;
    geminiKeyInputSet.value = state.geminiApiKey;
    const msg = state.geminiApiKey ? '✅ API 키가 이 기기 브라우저에 저장되어 있습니다.' : 'API 키 미설정 (선택 입력)';
    geminiKeyStatusCam.textContent = msg;
    geminiKeyStatusSet.textContent = msg;
  }

  // =========================================================================
  // 8. PWA INSTALL DETECTION, SERVICE WORKER & OFFLINE BATCH CACHING
  // =========================================================================
  function isStandalonePWA() {
    return window.navigator.standalone === true || window.matchMedia('(display-mode: standalone)').matches;
  }

  function isIOSDevice() {
    return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  }

  function setupInstallExperience() {
    if (isStandalonePWA()) {
      installStatusBadge.textContent = '✅ 홈 화면 앱(전체화면 PWA)으로 정상 실행 중입니다!';
      iosInstallBanner.classList.add('hidden');
    } else if (isIOSDevice()) {
      installStatusBadge.textContent = '📱 iOS Safari 감지됨 — 아래 3단계로 홈 화면에 앱을 추가하세요.';
      if (!readStorage(STORAGE_BANNER_DISMISSED)) {
        iosInstallBanner.classList.remove('hidden');
      }
    } else {
      installStatusBadge.textContent = '💻 현재 브라우저에서 실행 중 — 아이폰 Safari로 열면 홈 화면에 앱으로 설치할 수 있습니다.';
    }

    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      state.deferredInstallPrompt = e;
      pwaNativeInstallBtn.classList.remove('hidden');
    });

    pwaNativeInstallBtn.addEventListener('click', async () => {
      if (!state.deferredInstallPrompt) return;
      state.deferredInstallPrompt.prompt();
      await state.deferredInstallPrompt.userChoice;
      state.deferredInstallPrompt = null;
      pwaNativeInstallBtn.classList.add('hidden');
    });

    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
  }

  async function refreshSettingsStatus() {
    const cachedModel = await idbGetModel(ONNX_CACHE_KEY);
    aiCacheInfo.textContent = cachedModel
      ? '✅ 1,025종 딥러닝 AI 모델(31MB)이 기기에 저장되어 있어 오프라인에서도 작동합니다.'
      : '아직 AI 모델이 저장되지 않았습니다. Wi-Fi에서 미리 내려받으면 오프라인에서도 고속 인식합니다.';

    if ('caches' in window) {
      try {
        const cache = await caches.open('pokedex-ios-sprites-v1');
        const keys = await cache.keys();
        spriteCacheStatus.textContent = `${keys.length.toLocaleString('ko-KR')} / 1,025장 오프라인 저장됨`;
      } catch (_) {}
    }
  }

  async function cacheAllSpritesForOffline() {
    if (!('caches' in window)) {
      spriteCacheStatus.textContent = '이 환경에서는 Cache API가 제한됩니다 (HTTPS에서 동작).';
      return;
    }
    cacheAllSpritesBtn.disabled = true;
    spriteCacheTrack.classList.remove('hidden');
    const cache = await caches.open('pokedex-ios-sprites-v1');
    const total = state.catalog.length || 1025;
    let done = 0;
    const batchSize = 20;
    for (let i = 1; i <= total; i += batchSize) {
      const batch = [];
      for (let id = i; id < i + batchSize && id <= total; id++) {
        const url = spriteUrl(id);
        batch.push(cache.match(url).then(hit => hit ? null : fetch(url).then(r => r.ok ? cache.put(url, r) : null)).catch(() => null));
      }
      await Promise.all(batch);
      done = Math.min(total, i + batchSize - 1);
      spriteCacheFill.style.width = `${Math.round((done / total) * 100)}%`;
      spriteCacheStatus.textContent = `${done.toLocaleString('ko-KR')} / ${total.toLocaleString('ko-KR')}장 저장 중...`;
    }
    spriteCacheStatus.textContent = `✅ 전체 ${total.toLocaleString('ko-KR')}장 오프라인 저장 완료!`;
    cacheAllSpritesBtn.disabled = false;
  }

  // =========================================================================
  // 9. EVENTS & BOOTSTRAP
  // =========================================================================
  document.querySelectorAll('.ios-tabbar .tab-item').forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });
  document.getElementById('openInstallGuideBtn').addEventListener('click', () => switchTab('settings'));
  document.getElementById('dismissBannerBtn').addEventListener('click', () => {
    iosInstallBanner.classList.add('hidden');
    writeStorage(STORAGE_BANNER_DISMISSED, '1');
  });
  document.getElementById('goDexFromColBtn').addEventListener('click', () => switchTab('dex'));

  toggleFiltersBtn.addEventListener('click', () => {
    const open = filterDrawer.classList.toggle('open');
    toggleFiltersBtn.setAttribute('aria-expanded', String(open));
  });

  searchInput.addEventListener('input', () => {
    state.query = searchInput.value;
    state.userPinnedSort = false;
    clearSearchBtn.classList.toggle('hidden', !state.query);
    applyFilters();
  });
  searchInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && state.filtered.length > 0) openDetail(state.filtered[0].id);
  });
  clearSearchBtn.addEventListener('click', () => {
    searchInput.value = ''; state.query = ''; state.userPinnedSort = false; state.aiSearchResults = null;
    clearSearchBtn.classList.add('hidden');
    applyFilters(); searchInput.focus();
  });
  aiSentenceBtn.addEventListener('click', runGeminiSentenceSearch);
  sortSelect.addEventListener('change', () => {
    state.sortBy = sortSelect.value;
    state.userPinnedSort = true;
    applyFilters();
  });
  document.getElementById('brandResetBtn').addEventListener('click', () => { resetAllFilters(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
  resetFilterBtn.addEventListener('click', resetAllFilters);
  document.getElementById('emptyResetBtn').addEventListener('click', resetAllFilters);
  loadMoreBtn.addEventListener('click', () => appendNextBatch());

  document.getElementById('randomBtn').addEventListener('click', () => {
    if (state.catalog.length) openDetail(state.catalog[Math.floor(Math.random() * state.catalog.length)].id);
  });

  prevPokemonBtn.addEventListener('click', () => { if (state.detailId > 1) openDetail(state.detailId - 1); });
  nextPokemonBtn.addEventListener('click', () => { if (state.detailId < state.catalog.length) openDetail(state.detailId + 1); });
  closeDetailBtn.addEventListener('click', closeDetail);
  detailModal.addEventListener('click', (e) => { if (e.target === detailModal) closeDetail(); });

  toggleCaughtBtn.addEventListener('click', () => {
    if (!state.detailId) return;
    if (state.caughtIds.has(state.detailId)) state.caughtIds.delete(state.detailId);
    else state.caughtIds.add(state.detailId);
    saveIdSet(STORAGE_CAUGHT, state.caughtIds);
    updateDetailCollectionButtons(state.detailId);
    applyFilters();
    if (state.activeTab === 'collection') renderCollection();
  });

  toggleFavBtn.addEventListener('click', () => {
    if (!state.detailId) return;
    if (state.favIds.has(state.detailId)) state.favIds.delete(state.detailId);
    else state.favIds.add(state.detailId);
    saveIdSet(STORAGE_FAV, state.favIds);
    updateDetailCollectionButtons(state.detailId);
    applyFilters();
    if (state.activeTab === 'collection') renderCollection();
  });

  colCaughtTab.addEventListener('click', () => {
    state.collectionMode = 'caught';
    colCaughtTab.classList.add('active'); colFavTab.classList.remove('active');
    renderCollection();
  });
  colFavTab.addEventListener('click', () => {
    state.collectionMode = 'fav';
    colFavTab.classList.add('active'); colCaughtTab.classList.remove('active');
    renderCollection();
  });

  // Camera & Cropper Events
  engineOnnxBtn.addEventListener('click', () => setScanEngine('onnx'));
  engineGeminiBtn.addEventListener('click', () => setScanEngine('gemini'));
  preloadOnnxBtn.addEventListener('click', () => ensureOnnxSession());
  document.getElementById('settingsPreloadAiBtn').addEventListener('click', () => { switchTab('camera'); ensureOnnxSession(); });
  document.getElementById('settingsClearAiBtn').addEventListener('click', async () => {
    await idbDelModel(ONNX_CACHE_KEY);
    state.onnxSession = null;
    preloadOnnxBtn.classList.remove('hidden');
    preloadOnnxBtn.disabled = false;
    onnxStatusText.textContent = 'AI 캐시가 삭제되었습니다. 다시 스캔하거나 미리 받기를 눌러 내려받을 수 있습니다.';
    refreshSettingsStatus();
  });
  cacheAllSpritesBtn.addEventListener('click', cacheAllSpritesForOffline);

  function saveGeminiKey(val) {
    state.geminiApiKey = val.trim();
    writeStorage(STORAGE_GEMINI, state.geminiApiKey);
    syncGeminiKeyUI();
  }
  document.getElementById('saveGeminiKeyCamBtn').addEventListener('click', () => {
    saveGeminiKey(geminiKeyInputCam.value);
    if (state.cropImg && state.geminiApiKey) runRecognitionOnCurrentCrop();
  });
  document.getElementById('saveGeminiKeySetBtn').addEventListener('click', () => saveGeminiKey(geminiKeyInputSet.value));
  document.getElementById('clearGeminiKeySetBtn').addEventListener('click', () => saveGeminiKey(''));

  tabUploadBtn.addEventListener('click', () => setPhotoTab('upload'));
  tabCameraBtn.addEventListener('click', () => setPhotoTab('camera'));
  switchCameraBtn.addEventListener('click', () => { state.facingMode = state.facingMode === 'environment' ? 'user' : 'environment'; startCamera(); });
  stopCameraBtn.addEventListener('click', () => setPhotoTab('upload'));
  captureBtn.addEventListener('click', () => {
    if (!cameraVideo.videoWidth) return;
    const snap = document.createElement('canvas');
    snap.width = cameraVideo.videoWidth; snap.height = cameraVideo.videoHeight;
    snap.getContext('2d').drawImage(cameraVideo, 0, 0);
    loadPhotoAndScan(snap.toDataURL('image/jpeg', 0.9), '');
  });

  function handleFile(file) {
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = (ev) => loadPhotoAndScan(ev.target.result, file.name || '');
    reader.readAsDataURL(file);
  }
  photoFileInput.addEventListener('change', (e) => { if (e.target.files?.[0]) { handleFile(e.target.files[0]); photoFileInput.value = ''; } });
  albumOnlyInput.addEventListener('change', (e) => { if (e.target.files?.[0]) { handleFile(e.target.files[0]); albumOnlyInput.value = ''; } });
  dropZone.addEventListener('dragover', (e) => { e.preventDefault(); dropZone.classList.add('dragover'); });
  dropZone.addEventListener('dragleave', () => dropZone.classList.remove('dragover'));
  dropZone.addEventListener('drop', (e) => { e.preventDefault(); dropZone.classList.remove('dragover'); if (e.dataTransfer.files?.[0]) handleFile(e.dataTransfer.files[0]); });

  document.addEventListener('paste', (e) => {
    if (state.activeTab !== 'camera') return;
    for (const item of (e.clipboardData?.items || [])) {
      if (item.type?.startsWith('image/')) { const f = item.getAsFile(); if (f) { handleFile(f); e.preventDefault(); break; } }
    }
  });

  cropStage.addEventListener('pointerdown', (e) => {
    if (!state.cropImg) return;
    state.cropDragging = true; state.cropDragStartX = e.clientX; state.cropDragStartY = e.clientY;
    state.cropOriginPanX = state.cropPanX; state.cropOriginPanY = state.cropPanY;
    cropStage.setPointerCapture(e.pointerId);
  });
  cropStage.addEventListener('pointermove', (e) => {
    if (!state.cropDragging || !state.cropImg) return;
    const scale = 240 / Math.max(1, cropStage.getBoundingClientRect().width);
    state.cropPanX = state.cropOriginPanX + (e.clientX - state.cropDragStartX) * scale;
    state.cropPanY = state.cropOriginPanY + (e.clientY - state.cropDragStartY) * scale;
    clampCropPan(); drawCropCanvas(cropCanvas, 240, false);
  });
  cropStage.addEventListener('pointerup', () => { state.cropDragging = false; });
  cropStage.addEventListener('pointercancel', () => { state.cropDragging = false; });
  cropZoomSlider.addEventListener('input', () => {
    state.cropZoom = Number(cropZoomSlider.value);
    cropZoomVal.textContent = state.cropZoom.toFixed(1) + '×';
    clampCropPan(); drawCropCanvas(cropCanvas, 240, false);
  });
  cropResetBtn.addEventListener('click', () => {
    if (!state.cropImg) return;
    state.cropZoom = 1.0; state.cropPanX = 0; state.cropPanY = 0;
    cropZoomSlider.value = '1.0'; cropZoomVal.textContent = '1.0×';
    drawCropCanvas(cropCanvas, 240, false);
  });
  rescanCropBtn.addEventListener('click', () => { if (state.cropImg) runRecognitionOnCurrentCrop(); });
  scanGenSelect.addEventListener('change', () => { if (state.cropImg && !scanResultSection.classList.contains('hidden')) runRecognitionOnCurrentCrop(); });

  document.getElementById('themeAutoBtn').addEventListener('click', () => applyTheme('auto'));
  document.getElementById('themeLightBtn').addEventListener('click', () => applyTheme('light'));
  document.getElementById('themeDarkBtn').addEventListener('click', () => applyTheme('dark'));

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !detailModal.classList.contains('hidden')) closeDetail();
    else if (!detailModal.classList.contains('hidden')) {
      if (e.key === 'ArrowLeft' && state.detailId > 1) openDetail(state.detailId - 1);
      if (e.key === 'ArrowRight' && state.detailId < state.catalog.length) openDetail(state.detailId + 1);
    }
  });

  window.addEventListener('scroll', () => {
    if (state.activeTab !== 'dex' || state.renderedCount >= state.filtered.length) return;
    if (window.innerHeight + window.scrollY >= document.body.offsetHeight - 500) appendNextBatch();
  }, { passive: true });

  // Bootstrap
  async function init() {
    applyTheme(state.themePref);
    syncGeminiKeyUI();
    setupInstallExperience();
    setGridCols(state.gridCols, false);
    attachPinchZoom(pokedexGrid);
    attachPinchZoom(collectionGrid);

    const params = new URLSearchParams(location.search);
    const startTab = params.get('tab');
    if (['dex', 'camera', 'collection', 'settings'].includes(startTab)) switchTab(startTab);

    try {
      const [cat, evos, moves, searchMeta] = await Promise.all([
        fetch('./data/catalog.json').then(r => r.json()),
        fetch('./data/evolutions.json').then(r => r.json()),
        fetch('./data/moves.json').then(r => r.json()),
        fetch('./data/search_meta.json').then(r => r.json()).catch(() => ({})),
      ]);
      state.evolutions = evos;
      state.movesDict = moves.dict || {};
      state.movesByPoke = moves.byPokemon || {};
      state.searchMeta = searchMeta || {};

      state.catalog = cat.map(p => {
        const sm = state.searchMeta[String(p.id)] || {};
        const descs = (sm.t && sm.t.length) ? sm.t : [p.description || ''];
        const moveNames = (state.movesByPoke[String(p.id)] || []).map(([mid]) => (state.movesDict[String(mid)] || [])[0] || '').join(' ');
        const abText = (p.abilities || []).map(a => `${a.name} ${a.desc || ''}`).join(' ');
        const abMoveText = `${abText} ${moveNames}`.toLowerCase();
        const fullText = `${p.nameKo} ${p.genus} ${descs.join(' ')} ${abMoveText}`.toLowerCase();
        return {
          ...p,
          _chosung: toChosung(p.nameKo),
          _color: sm.c || '',
          _shape: sm.s || '',
          _habitat: sm.h || '',
          _descs: descs,
          _genusLower: (p.genus || '').toLowerCase(),
          _abMoveText: abMoveText,
          _fullText: fullText,
        };
      });
      state.catalogMap = new Map(state.catalog.map(p => [p.id, p]));
      dfCache.clear();

      catalogLoader.classList.add('hidden');
      renderFilters();
      applyFilters();
      refreshSettingsStatus();
    } catch (_) {
      catalogLoader.innerHTML = `<p>도감 데이터를 불러오지 못했습니다. HTTPS 또는 로컬 웹 서버 환경에서 열어주세요.</p>`;
    }
  }

  init();
})();
