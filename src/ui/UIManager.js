/**
 * Gère l'interface utilisateur : carte poétique, infobulle au survol,
 * panneau de recherche, contrôles du dock et raccourcis clavier.
 */
export function createUIManager(words, specialWord, callbacks) {
  const introBanner = document.getElementById("intro-banner");
  const wordCountEl = document.getElementById("word-count");
  const hoverTooltip = document.getElementById("hover-tooltip");
  const hoverTooltipMot = hoverTooltip.querySelector(".hover-tooltip-mot");
  const hoverTooltipHint = hoverTooltip.querySelector(".hover-tooltip-hint");

  const btnRoseStatus = document.getElementById("btn-rose-status");
  const rosePillText = document.getElementById("rose-pill-text");
  const rosePillDots = document.getElementById("rose-pill-dots");
  const roseToast = document.getElementById("rose-toast");

  const wordCard = document.getElementById("word-card");
  const leafSymbol = wordCard.querySelector(".leaf-symbol");
  const cardIndex = document.getElementById("card-index");
  const cardMot = document.getElementById("card-mot");
  const cardSignification = document.getElementById("card-signification");
  const cardQuote = document.getElementById("card-quote");

  const btnCardClose = document.getElementById("btn-card-close");
  const btnBackTree = document.getElementById("btn-back-tree");
  const btnPrev = document.getElementById("btn-prev");
  const btnNext = document.getElementById("btn-next");

  const btnWalk = document.getElementById("btn-walk");
  const walkHint = document.getElementById("walk-hint");
  const btnReplay = document.getElementById("btn-replay");
  const btnRandom = document.getElementById("btn-random");
  const btnLabels = document.getElementById("btn-labels");
  const btnOrbit = document.getElementById("btn-orbit");
  const btnReset = document.getElementById("btn-reset");

  const btnSearchToggle = document.getElementById("btn-search-toggle");
  const btnSearchClose = document.getElementById("btn-search-close");
  const searchDrawer = document.getElementById("search-drawer");
  const searchInput = document.getElementById("search-input");
  const searchList = document.getElementById("search-list");

  wordCountEl.textContent = String(words.length);

  let currentIndex = -1;
  let showingSpecial = false;
  let labelsVisible = false;
  let orbitEnabled = true;
  let roseUnlocked = false;
  let toastTimer = null;

  const requiredCount = Math.max(1, Number(specialWord.feuillesRequises) || 4);

  function updateRoseProgress(readCount, unlocked) {
    roseUnlocked = unlocked;
    btnRoseStatus.classList.toggle("unlocked", unlocked);
    btnRoseStatus.classList.toggle("locked", !unlocked);

    if (unlocked) {
      rosePillText.textContent = "Rose ouverte · Découvrir";
      rosePillDots.innerHTML = "";
      btnRoseStatus.title = "Cliquer pour voler vers la Rose Secrète";
    } else {
      const remaining = Math.max(0, requiredCount - readCount);
      rosePillText.textContent = `Rose (${readCount}/${requiredCount})`;
      btnRoseStatus.title = `Lisez encore ${remaining} feuille${remaining > 1 ? "s" : ""} pour ouvrir la Rose Secrète`;
      rosePillDots.innerHTML = "";
      for (let i = 0; i < requiredCount; i++) {
        const dot = document.createElement("span");
        dot.className = "rose-dot" + (i < readCount ? " filled" : "");
        rosePillDots.appendChild(dot);
      }
    }
  }

  function pulseRosePill() {
    btnRoseStatus.classList.remove("pulse");
    void btnRoseStatus.offsetWidth;
    btnRoseStatus.classList.add("pulse");
    setTimeout(() => btnRoseStatus.classList.remove("pulse"), 550);
  }

  function showRoseUnlockedToast() {
    roseToast.classList.add("visible");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      roseToast.classList.remove("visible");
    }, 5200);
  }

  updateRoseProgress(0, false);

  btnRoseStatus.addEventListener("click", () => {
    if (roseUnlocked) {
      closeSearchDrawer();
      callbacks.onSelectSpecial();
    } else {
      pulseRosePill();
    }
  });

  // Masquer la bannière d'introduction après l'envol initial
  setTimeout(() => {
    introBanner.classList.add("fade-out");
    setTimeout(() => {
      introBanner.style.display = "none";
    }, 1500);
  }, 2600);

  // Construire la liste de l'herbier des mots
  function renderSearchList(filterText = "") {
    const query = filterText.trim().toLowerCase();
    searchList.innerHTML = "";

    words.forEach((item, idx) => {
      if (
        query &&
        !item.mot.toLowerCase().includes(query) &&
        !item.signification.toLowerCase().includes(query)
      ) {
        return;
      }

      const li = document.createElement("li");
      const btn = document.createElement("button");
      btn.className = "search-item" + (idx === currentIndex ? " active" : "");
      btn.innerHTML = `
        <span class="search-item-mot">${item.mot}</span>
        <span class="search-item-desc">${item.signification}</span>
      `;
      btn.addEventListener("click", () => {
        closeSearchDrawer();
        callbacks.onSelectWord(idx);
      });
      li.appendChild(btn);
      searchList.appendChild(li);
    });
  }

  function openSearchDrawer() {
    searchDrawer.classList.add("open");
    searchDrawer.setAttribute("aria-hidden", "false");
    renderSearchList(searchInput.value);
    setTimeout(() => searchInput.focus(), 120);
  }

  function closeSearchDrawer() {
    searchDrawer.classList.remove("open");
    searchDrawer.setAttribute("aria-hidden", "true");
  }

  function showHoverTooltip(word, clientX, clientY, customHint = "Cliquer pour approcher") {
    if (!word) {
      hoverTooltip.classList.remove("visible");
      return;
    }
    hoverTooltipMot.textContent = typeof word === "string" ? word : word.mot;
    hoverTooltipHint.textContent = customHint;
    hoverTooltip.style.left = `${clientX}px`;
    hoverTooltip.style.top = `${clientY}px`;
    hoverTooltip.classList.add("visible");
  }

  function showWordCard(index) {
    currentIndex = index;
    showingSpecial = false;
    const item = words[index];
    if (!item) return;

    const padded = String(index + 1).padStart(2, "0");
    wordCard.classList.remove("special");
    leafSymbol.textContent = "✦";
    cardIndex.textContent = `${padded} / ${String(words.length).padStart(2, "0")}`;
    cardMot.textContent = item.mot;
    cardSignification.textContent = item.signification;
    cardQuote.textContent = item.quote;

    wordCard.classList.add("visible");
    wordCard.setAttribute("aria-hidden", "false");
    hoverTooltip.classList.remove("visible");
    renderSearchList(searchInput.value);
  }

  function showSpecialCard() {
    currentIndex = -1;
    showingSpecial = true;
    wordCard.classList.add("special");
    leafSymbol.textContent = "🌹";
    cardIndex.textContent = "Mot Spécial · Cœur de l'Arbre";
    cardMot.textContent = specialWord.mot;
    cardSignification.textContent = specialWord.signification;
    cardQuote.textContent = specialWord.quote;

    wordCard.classList.add("visible");
    wordCard.setAttribute("aria-hidden", "false");
    hoverTooltip.classList.remove("visible");
  }

  function hideWordCard() {
    currentIndex = -1;
    showingSpecial = false;
    wordCard.classList.remove("visible", "special");
    wordCard.setAttribute("aria-hidden", "true");
    renderSearchList(searchInput.value);
  }

  // Événements des boutons
  btnCardClose.addEventListener("click", () => callbacks.onCloseWord());
  btnBackTree.addEventListener("click", () => callbacks.onCloseWord());

  btnPrev.addEventListener("click", () => {
    if (currentIndex < 0) return;
    const prev = (currentIndex - 1 + words.length) % words.length;
    callbacks.onSelectWord(prev);
  });

  btnNext.addEventListener("click", () => {
    if (currentIndex < 0) return;
    const next = (currentIndex + 1) % words.length;
    callbacks.onSelectWord(next);
  });

  btnWalk.addEventListener("click", () => {
    callbacks.onToggleWalk();
  });

  function setWalkModeUI(active) {
    btnWalk.classList.toggle("active", active);
    walkHint.classList.toggle("visible", active);
    walkHint.setAttribute("aria-hidden", active ? "false" : "true");
  }

  btnReplay.addEventListener("click", () => {
    hideWordCard();
    callbacks.onReplay();
  });

  btnRandom.addEventListener("click", () => {
    let next = Math.floor(Math.random() * words.length);
    if (next === currentIndex && words.length > 1) {
      next = (next + 1) % words.length;
    }
    callbacks.onSelectWord(next);
  });

  btnLabels.addEventListener("click", () => {
    labelsVisible = !labelsVisible;
    btnLabels.classList.toggle("active", labelsVisible);
    callbacks.onToggleLabels(labelsVisible);
  });

  btnOrbit.addEventListener("click", () => {
    orbitEnabled = !orbitEnabled;
    btnOrbit.classList.toggle("active", orbitEnabled);
    callbacks.onToggleOrbit(orbitEnabled);
  });

  btnReset.addEventListener("click", () => {
    callbacks.onCloseWord();
  });

  btnSearchToggle.addEventListener("click", () => {
    if (searchDrawer.classList.contains("open")) {
      closeSearchDrawer();
    } else {
      openSearchDrawer();
    }
  });

  btnSearchClose.addEventListener("click", closeSearchDrawer);
  searchInput.addEventListener("input", () => renderSearchList(searchInput.value));

  // Raccourcis clavier
  window.addEventListener("keydown", (e) => {
    if (document.activeElement === searchInput) {
      if (e.key === "Escape") closeSearchDrawer();
      return;
    }

    if (e.key === "Escape") {
      closeSearchDrawer();
      if (currentIndex >= 0 || showingSpecial) callbacks.onCloseWord();
    } else if (e.key === "ArrowRight" && currentIndex >= 0) {
      callbacks.onSelectWord((currentIndex + 1) % words.length);
    } else if (e.key === "ArrowLeft" && currentIndex >= 0) {
      callbacks.onSelectWord((currentIndex - 1 + words.length) % words.length);
    }
  });

  renderSearchList();

  return {
    showHoverTooltip,
    showWordCard,
    showSpecialCard,
    hideWordCard,
    updateRoseProgress,
    pulseRosePill,
    showRoseUnlockedToast,
    setWalkModeUI
  };
}
