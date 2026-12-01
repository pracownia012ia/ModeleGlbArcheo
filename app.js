const params = new URLSearchParams(window.location.search);
const wybranyOkres = params.get('okres') || "neolit";
const listaZabytkow = BAZA_OKRESOW[wybranyOkres] || [];

// --- REFERENCJE DO ELEMENTÓW DOM ---
const viewer = document.getElementById('viewer');
const statusBox = document.getElementById('status-box');
const buttonsContainer = document.getElementById('artifact-buttons');
const themeToggleBtn = document.getElementById('theme-toggle-btn');
const toggleSidebarBtn = document.getElementById('toggle-sidebar-btn');
const layoutContainer = document.getElementById('main-layout');
const sidebarIcon = document.getElementById('sidebar-icon');
const sidebarLabel = document.getElementById('sidebar-label');
const functionsSection = document.getElementById('functions-section');
const toggleMatBtn = document.getElementById('toggle-material-btn');
const toggleReconBtn = document.getElementById('toggle-recon-btn');
const toggleMeasureBtn = document.getElementById('toggle-measure');
const clearMeasureBtn = document.getElementById('clear-measure');
const measureOutput = document.getElementById('measure-output');
const viewerSection = document.querySelector('.viewer-section');
const fullscreenBtn = document.getElementById('fullscreen-btn');
const profileOverlay = document.getElementById('profile-overlay');
const profileImg = document.getElementById('profile-img');
const toggleProfileBtn = document.getElementById('toggle-profile-btn');



// --- ZMIENNE STANU APLIKACJI ---
let aktualnyZabytek = null;
let domyslnyTarget = "auto auto auto";
let trybRekonstrukcji = false;
let zachowanaKamera = null;
let zapisaneMaterialy = [];
let trybSurowy = false;
let modelMaWarianty = false;
let trybMiarki = false;
let punktyPomiaru = [];
let pozStartX = 0;
let pozStartY = 0;
let trybProfilu = false;

// --- ZMIANA MOTYWU (Jasny / Ciemny) ---
themeToggleBtn.addEventListener('click', () => {
  const isDark = document.body.classList.toggle('dark-theme');
  themeToggleBtn.innerHTML = isDark ? "☀️ Jasny motyw" : "🌙 Ciemny motyw";
});

// --- ZWIJANIE PANELU BOCZNEGO ---
toggleSidebarBtn.addEventListener('click', () => {
  const czyZwiniety = layoutContainer.classList.toggle('sidebar-collapsed');
  if (czyZwiniety) {
    sidebarIcon.textContent = "◀";
    sidebarLabel.textContent = "Pokaż informacje";
  } else {
    sidebarIcon.textContent = "▶";
    sidebarLabel.textContent = "Zwiń informacje";
  }
  setTimeout(() => {
    if (typeof viewer.updateFraming === 'function') viewer.updateFraming();
  }, 320);
});

// --- WIDOCZNOŚĆ SEKCJI FUNKCJI ---
function aktualizujSekcjeFunkcji() {
  const przyciski = document.querySelectorAll('#artifact-actions button');
  const maWidocznyPrzycisk = Array.from(przyciski).some(btn => btn.style.display !== 'none');
  functionsSection.style.display = maWidocznyPrzycisk ? 'block' : 'none';
}

function ustawWidokProfilu(pokaz) {
  trybProfilu = pokaz;
  toggleProfileBtn.classList.toggle('active', trybProfilu);

  if (trybProfilu && aktualnyZabytek && aktualnyZabytek.profil) {
    profileImg.src = `${BAZA_URL}/Profile/${aktualnyZabytek.profil}`;
    profileOverlay.style.display = 'flex';
    toggleProfileBtn.textContent = "📐 Ukryj profil";
    viewer.autoRotate = false;

    // Wyłączamy aktywną miarkę 3D, aby nie wisiała nad rysunkiem 2D
    if (trybMiarki) toggleMeasureBtn.click();
    toggleMeasureBtn.style.display = 'none';
  } else {
    profileOverlay.style.display = 'none';
    profileImg.src = "";
    toggleProfileBtn.textContent = "📐 Profil";
    toggleMeasureBtn.style.display = 'inline-block';
    if (!trybMiarki) viewer.autoRotate = true;
  }
}

toggleProfileBtn.addEventListener('click', () => {
  ustawWidokProfilu(!trybProfilu);
});

// --- ŁADOWANIE MODELI I GENEROWANIE KAFELKÓW ---
function wybierzZabytek(index) {
  const zabytek = listaZabytkow[index];
  if (!zabytek) return;
  aktualnyZabytek = zabytek;

  document.querySelectorAll('.artifact-btn').forEach((btn, i) => {
    btn.classList.toggle('active', i === index);
  });

  document.getElementById('info-tytul').textContent = zabytek.tytul;
  document.getElementById('info-stanowisko').textContent = zabytek.stanowisko || "Brak danych";
  document.getElementById('info-opis').textContent = zabytek.opis || "Brak danych";
  document.getElementById('info-badania').textContent = zabytek.badania || "Brak danych";
  document.getElementById('info-miejsce').textContent = zabytek.miejsce || "Brak danych";

  const sekcjaLit = document.getElementById('sekcja-literatura');
  if (zabytek.literatura && zabytek.literatura.trim() !== "") {
    sekcjaLit.style.display = "block";
    document.getElementById('info-literatura').textContent = zabytek.literatura;
  } else {
    sekcjaLit.style.display = "none";
  }

  // Reset przycisku rekonstrukcji
  trybRekonstrukcji = false;
  zachowanaKamera = null;
  toggleReconBtn.classList.remove('active');
  toggleReconBtn.textContent = "Rekonstrukcja";

  if (zabytek.rekonstrukcja && zabytek.rekonstrukcja.trim() !== "") {
    toggleReconBtn.style.display = "inline-block";
  } else {
    toggleReconBtn.style.display = "none";
  }
	ustawWidokProfilu(false);
  if (zabytek.profil && zabytek.profil.trim() !== "") {
    toggleProfileBtn.style.display = "inline-block";
  } else {
    toggleProfileBtn.style.display = "none";
  }
  aktualizujSekcjeFunkcji();

  const docelowyUrl = `${BAZA_URL}/Modele/${zabytek.plik}`;
  if (viewer.src && viewer.src.endsWith(zabytek.plik) && viewer.loaded) {
    statusBox.style.display = "none";
    return;
  }

  statusBox.style.display = "block";
  statusBox.textContent = `Trwa pobieranie: ${zabytek.tytul} (0%)`;
  if (zabytek.poster) viewer.poster = `${BAZA_URL}/Postery/${zabytek.poster}`;
  viewer.src = docelowyUrl;
}

viewer.addEventListener('progress', (event) => {
  const procent = Math.round(event.detail.totalProgress * 100);
  if (aktualnyZabytek) statusBox.textContent = `Trwa pobieranie: ${aktualnyZabytek.tytul} (${procent}%)`;
  if (procent >= 100) setTimeout(() => { statusBox.style.display = "none"; }, 200);
});

viewer.addEventListener('error', () => {
  statusBox.style.display = "block";
  statusBox.textContent = `Błąd 404: Nie znaleziono pliku.`;
});

customElements.whenDefined('model-viewer').then(() => {
  if (listaZabytkow.length > 0) {
    document.getElementById('liczba-zabytkow').textContent = `Zabytki - (${listaZabytkow.length}):`;
    listaZabytkow.forEach((zabytek, index) => {
      const btn = document.createElement('button');
      btn.className = 'artifact-btn';
      btn.type = 'button';
      btn.onclick = () => wybierzZabytek(index);

      const title = document.createElement('span');
      title.className = 'artifact-btn-title';
      title.textContent = `${index + 1}. ${zabytek.tytul}`;

      const img = document.createElement('img');
      img.className = 'artifact-btn-img';
      img.alt = zabytek.tytul;
      if (zabytek.poster) img.src = `${BAZA_URL}/Postery/${zabytek.poster}`;

      btn.appendChild(title);
      btn.appendChild(img);
      buttonsContainer.appendChild(btn);
    });
    wybierzZabytek(0);
  }
});

// --- REKONSTRUKCJA (Ten sam kąt widzenia) ---
toggleReconBtn.addEventListener('click', () => {
  if (!aktualnyZabytek || !aktualnyZabytek.rekonstrukcja) return;

  trybRekonstrukcji = !trybRekonstrukcji;
  toggleReconBtn.classList.toggle('active', trybRekonstrukcji);
  toggleReconBtn.textContent = trybRekonstrukcji ? "Oryginał" : "Rekonstrukcja";

  zachowanaKamera = {
    orbit: viewer.getCameraOrbit().toString(),
    target: viewer.getCameraTarget().toString()
  };

  const plikDocelowy = trybRekonstrukcji ? aktualnyZabytek.rekonstrukcja : aktualnyZabytek.plik;
  const nazwaStanu = trybRekonstrukcji ? "rekonstrukcji" : "oryginału";

  statusBox.style.display = "block";
  statusBox.textContent = `Ładowanie ${nazwaStanu}: ${aktualnyZabytek.tytul}...`;
  viewer.src = `${BAZA_URL}/Modele/${plikDocelowy}`;
});

// --- ZMIANA MATERIAŁU / WIDOK DETALI (AO TYLKO W TRYBIE DETALI) ---
toggleMatBtn.addEventListener('click', () => {
  trybSurowy = !trybSurowy;
  toggleMatBtn.classList.toggle('active', trybSurowy);

  if (modelMaWarianty) {
    const docelowyWariant = trybSurowy ? viewer.availableVariants[1] : viewer.availableVariants[0];
    viewer.variantName = docelowyWariant;
  } else {
    zapisaneMaterialy.forEach((dane) => {
      const pbr = dane.material.pbrMetallicRoughness;

      if (trybSurowy) {
        if (pbr.metallicRoughnessTexture && dane.metRoughTex) {
          pbr.metallicRoughnessTexture.setTexture(null);
        }

        if (dane.aoTex) {
          if (pbr.baseColorTexture) {
            pbr.baseColorTexture.setTexture(dane.aoTex);
          }
          if (dane.material.occlusionTexture) {
            dane.material.occlusionTexture.setTexture(dane.aoTex);
          }
        } else if (pbr.baseColorTexture) {
          pbr.baseColorTexture.setTexture(null);
        }

        pbr.setBaseColorFactor([0.75, 0.73, 0.70, 1.0]);
        pbr.setMetallicFactor(0.0);
        pbr.setRoughnessFactor(0.75);
        viewer.exposure = 0.88;
      } else {
        if (pbr.baseColorTexture) {
          pbr.baseColorTexture.setTexture(dane.kolorTex);
        }
        if (pbr.metallicRoughnessTexture && dane.metRoughTex) {
          pbr.metallicRoughnessTexture.setTexture(dane.metRoughTex);
        }
        if (dane.material.occlusionTexture && dane.aoTex) {
          dane.material.occlusionTexture.setTexture(null);
        }

        pbr.setBaseColorFactor(dane.kolorFactor);
        pbr.setMetallicFactor(dane.metallic);
        pbr.setRoughnessFactor(dane.roughness);
        viewer.exposure = 1.0;
      }
    });
  }

  toggleMatBtn.textContent = trybSurowy ? "Włącz teksturę" : "Widok detali";
});

// --- MIARKA Z OBSŁUGĄ OBRACANIA KAMERY ---
toggleMeasureBtn.addEventListener('click', () => {
  trybMiarki = !trybMiarki;
  toggleMeasureBtn.classList.toggle('active', trybMiarki);

  if (trybMiarki) {
    toggleMeasureBtn.textContent = "Wyłącz miarkę";
    measureOutput.textContent = "Kliknij 1. punkt na modelu...";
    clearMeasureBtn.style.display = "inline-block";
    viewer.autoRotate = false;
  } else {
    toggleMeasureBtn.textContent = "Włącz miarkę";
    measureOutput.textContent = "";
    clearMeasureBtn.style.display = "none";
    viewer.autoRotate = true;
    usunZnaczniki();
  }
});

clearMeasureBtn.addEventListener('click', () => {
  usunZnaczniki();
  if (trybMiarki) measureOutput.textContent = "Kliknij 1. punkt na modelu...";
});

function usunZnaczniki() {
  punktyPomiaru = [];
  const p1 = document.getElementById('hotspot-pt-1');
  const p2 = document.getElementById('hotspot-pt-2');
  if (p1) p1.remove();
  if (p2) p2.remove();
}

viewer.addEventListener('pointerdown', (e) => {
  if (trybMiarki) {
    e.stopPropagation();
  }
  pozStartX = e.clientX;
  pozStartY = e.clientY;
});

viewer.addEventListener('pointerup', (e) => {
  if (!trybMiarki || punktyPomiaru.length >= 2) return;
  if (Math.abs(e.clientX - pozStartX) > 6 || Math.abs(e.clientY - pozStartY) > 6) return;

  e.stopPropagation();
  e.preventDefault();
  const rect = viewer.getBoundingClientRect();
  const hit = viewer.positionAndNormalFromPoint(e.clientX - rect.left, e.clientY - rect.top);
  if (!hit) return;

  const punkt = hit.position;
  punktyPomiaru.push(punkt);

  const numer = punktyPomiaru.length;
  const dot = document.createElement('div');
  dot.id = `hotspot-pt-${numer}`;
  dot.slot = `hotspot-point-${numer}`;
  dot.dataset.position = `${punkt.x} ${punkt.y} ${punkt.z}`;
  dot.className = 'measure-point';
  viewer.appendChild(dot);

  if (punktyPomiaru.length === 1) {
    measureOutput.textContent = "Kliknij 2. punkt na modelu...";
  } else if (punktyPomiaru.length === 2) {
    const p1 = punktyPomiaru[0];
    const p2 = punktyPomiaru[1];
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const dz = p2.z - p1.z;
    const dystansM = Math.sqrt(dx * dx + dy * dy + dz * dz);
    measureOutput.textContent = `Odległość: ${(dystansM * 100).toFixed(2)} cm (${(dystansM * 1000).toFixed(1)} mm)`;
  }
});

// --- FULLSCREEN (Z OBEJŚCIEM BLOKADY IFRAME) ---
fullscreenBtn.addEventListener('click', () => {
  if (!document.fullscreenElement) {
    viewerSection.requestFullscreen().catch(() => {
      window.open(window.location.href, '_blank', 'noopener,noreferrer');
    });
  } else {
    document.exitFullscreen();
  }
});

document.addEventListener('fullscreenchange', () => {
  if (document.fullscreenElement) {
    fullscreenBtn.textContent = "✕ Zamknij pełny ekran";
    fullscreenBtn.classList.add('active');
    toggleSidebarBtn.style.display = "none";
  } else {
    fullscreenBtn.textContent = "⛶ Pełny ekran";
    fullscreenBtn.classList.remove('active');
    toggleSidebarBtn.style.display = "";
  }
});

// --- ZJEDNOCZONE ZDARZENIE LOAD (WSZYSTKO W ODPOWIEDNIEJ KOLEJNOŚCI) ---
viewer.addEventListener('load', () => {
  // 1. Ukrycie paska ładowania
  statusBox.style.display = "none";

  // 2. Przywrócenie kamery przy zmianie oryginał <-> rekonstrukcja
  if (zachowanaKamera) {
    viewer.cameraOrbit = zachowanaKamera.orbit;
    viewer.cameraTarget = zachowanaKamera.target;
    viewer.jumpCameraToGoal();
    domyslnyTarget = zachowanaKamera.target;
    zachowanaKamera = null;
  } else {
    domyslnyTarget = viewer.getCameraTarget().toString();
  }

  // 3. Reset miarki
  usunZnaczniki();
  if (trybMiarki) {
    measureOutput.textContent = "Kliknij 1. punkt na modelu...";
  }

  // 4. Odczyt i konfiguracja materiałów (Widok detali / AO)
  trybSurowy = false;
  zapisaneMaterialy = [];
  toggleMatBtn.textContent = "Widok detali";
  toggleMatBtn.classList.remove('active');
  viewer.exposure = 1.0;

  if (viewer.availableVariants && viewer.availableVariants.length > 0) {
    modelMaWarianty = true;
    toggleMatBtn.style.display = 'inline-block';
  } else {
    modelMaWarianty = false;
    let maJakakolwiekTekstureLubAO = false;

    viewer.model.materials.forEach((material) => {
      const pbr = material.pbrMetallicRoughness;
      const texKolor = pbr.baseColorTexture ? pbr.baseColorTexture.texture : null;
      const texMetRough = pbr.metallicRoughnessTexture ? pbr.metallicRoughnessTexture.texture : null;
      const texAO = material.occlusionTexture ? material.occlusionTexture.texture : null;

      if (texKolor || texMetRough || texAO) {
        maJakakolwiekTekstureLubAO = true;
      }

      zapisaneMaterialy.push({
        material: material,
        kolorTex: texKolor,
        metRoughTex: texMetRough,
        kolorFactor: [...pbr.baseColorFactor],
        roughness: pbr.roughnessFactor,
        metallic: pbr.metallicFactor,
        aoTex: texAO
      });

      if (material.occlusionTexture && texAO) {
        material.occlusionTexture.setTexture(null);
      }
    });

    toggleMatBtn.style.display = maJakakolwiekTekstureLubAO ? 'inline-block' : 'none';
  }

  // 5. Aktualizacja widoczności paska funkcji na samym końcu (gdy oba przyciski są już ustalone)
  aktualizujSekcjeFunkcji();
});