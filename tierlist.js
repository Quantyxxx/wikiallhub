const players = [
  { id: "peri", name: "Пери", image: "players/peri.jpg" },
  { id: "rusalka", name: "Русалка", image: "players/rusalka.jpg" },
  { id: "nursik", name: "Нурсик", image: "players/nursik.jpg" },
  { id: "daukot", name: "Даукотен", image: "players/daukot.jpg" },
  { id: "nur", name: "Нур", image: "players/nur.jpg" },
  { id: "tamer", name: "Тумблер", image: "players/tamer.jpg" },
  { id: "dias", name: "Диас (Геас)", image: "players/dias.jpg" },
  { id: "kon", name: "Бешбармак (Конь)", image: "players/kon.jpg" },
  { id: "aidyn", name: "Айдын", image: "players/aidyn.jpg" },
  { id: "nazar", name: "Назар", image: "players/nazar.jpg" },
  { id: "elman", name: "Эльман", image: "firstgame.jpg" },
  { id: "manu", name: "Ману", image: "players/manu.jpg" },
  { id: "tfu", name: "TFU", image: "players/tfu.jpg" },
  { id: "eldario", name: "Эльдарио", image: "players/eldario.jpg" },
  { id: "ranyanya", name: "Раняняня", image: "players/ranyanya.jpg" },
  { id: "arsen", name: "Арсений", image: "players/arsen.jpg" },
  { id: "azat", name: "Азат", image: "players/azat.jpg" },
  { id: "din", name: "Дин", image: "players/din.jpg" },
  { id: "janna", name: "Жанна", image: "players/janna.jpg" },
  { id: "turly", name: "Турлы", image: "players/vip.jpg" }
];

const lines = [
  { id: "mid", name: "Мид" },
  { id: "jungle", name: "Лес" },
  { id: "roam", name: "Роум" },
  { id: "xp", name: "Эксп" },
  { id: "gold", name: "Голд" }
];

const tiers = ["S", "A", "B", "C", "D", "E", "F"];
const editorEmail = "editor@allhub.kz";
const firebaseConfig = {
  apiKey: "AIzaSyCkkE8PYDfsTmDIzClZgvvGoZOypaAZEHM",
  authDomain: "alhub-368f9.firebaseapp.com",
  projectId: "alhub-368f9",
  storageBucket: "alhub-368f9.firebasestorage.app",
  messagingSenderId: "538346215757",
  appId: "1:538346215757:web:46ed71e8f428da354eff04"
};

firebase.initializeApp(firebaseConfig);
const firebaseAuth = firebase.auth();
const firestore = firebase.firestore();
const tierListDocument = firestore.collection("tier-list").doc("main");
let draggedPlayerId = null;
let isEditorUnlocked = false;

function createEmptyLine() {
  return {
    S: [],
    A: [],
    B: [],
    C: [],
    D: [],
    E: [],
    F: [],
    unranked: players.map((player) => player.id)
  };
}

function createDefaultState() {
  return {
    currentLine: "mid",
    lists: {
      mid: createEmptyLine(),
      jungle: createEmptyLine(),
      roam: createEmptyLine(),
      xp: createEmptyLine(),
      gold: createEmptyLine()
    },
    images: {},
    imageNames: {}
  };
}

async function loadState() {
  try {
    const snapshot = await tierListDocument.get();
    if (snapshot.exists) {
      return normalizeState(snapshot.data());
    }

    return createDefaultState();
  } catch (error) {
    console.error("Не удалось загрузить общий тир-лист:", error);
    showStatus("Не удалось загрузить общий тир-лист");
    return createDefaultState();
  }
}

function normalizeState(parsedData) {
  const defaultState = createDefaultState();
  const normalizedLists = {};

  lines.forEach((line) => {
    const savedLine = parsedData.lists?.[line.id] || {};
    const normalizedLine = {
      S: Array.isArray(savedLine.S) ? savedLine.S : [],
      A: Array.isArray(savedLine.A) ? savedLine.A : [],
      B: Array.isArray(savedLine.B) ? savedLine.B : [],
      C: Array.isArray(savedLine.C) ? savedLine.C : [],
      D: Array.isArray(savedLine.D) ? savedLine.D : [],
      E: Array.isArray(savedLine.E) ? savedLine.E : [],
      F: Array.isArray(savedLine.F) ? savedLine.F : [],
      unranked: Array.isArray(savedLine.unranked)
        ? savedLine.unranked
        : players.map((player) => player.id)
    };

    const assignedPlayerIds = new Set(
      tiers.flatMap((tier) => normalizedLine[tier]).concat(normalizedLine.unranked)
    );

    players.forEach((player) => {
      if (!assignedPlayerIds.has(player.id)) {
        normalizedLine.unranked.push(player.id);
      }
    });

    normalizedLists[line.id] = normalizedLine;
  });

  return {
    currentLine: lines.some((line) => line.id === parsedData.currentLine)
      ? parsedData.currentLine
      : defaultState.currentLine,
    lists: normalizedLists,
    images: parsedData.images || {},
    imageNames: parsedData.imageNames || {}
  };
}

let state = createDefaultState();

async function saveState(showMessage = true, lockEditor = true) {
  if (!isEditorUnlocked) {
    showStatus("Сначала войдите в редактор");
    return false;
  }

  try {
    await tierListDocument.set(state);
  } catch (error) {
    console.error("Не удалось сохранить тир-лист:", error);
    showStatus("Не удалось сохранить тир-лист");
    return false;
  }

  if (lockEditor) {
    try {
      await firebaseAuth.signOut();
    } catch (error) {
      console.error("Тир-лист сохранен, но не удалось выйти из редактора:", error);
      showStatus("Тир-лист сохранен, но выйти не удалось");
      return true;
    }
  }

  if (showMessage) {
    showStatus(lockEditor ? "Тир-лист сохранен. Редактор закрыт" : "Тир-лист сохранен");
  }

  return true;
}

function showStatus(message) {
  const status = document.getElementById("tier-status");
  status.textContent = message;
  window.setTimeout(() => {
    status.textContent = "";
  }, 2500);
}

function getPlayer(playerId) {
  return players.find((player) => player.id === playerId);
}

function getPlayerImage(player) {
  return state.images[player.id] || player.image;
}

function createPlayerCard(player) {
  const item = document.createElement("div");
  item.className = "tier-player-item";

  const card = document.createElement("article");
  card.className = "tier-player-card";
  card.draggable = isEditorUnlocked;
  card.dataset.playerId = player.id;

  const image = document.createElement("img");
  image.src = getPlayerImage(player);
  image.alt = player.name;

  const name = document.createElement("strong");
  name.textContent = player.name;

  card.append(image, name);

  item.append(card);

  card.addEventListener("dragstart", (event) => {
    if (!isEditorUnlocked) {
      return;
    }

    draggedPlayerId = player.id;
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", player.id);
    card.classList.add("is-dragging");
  });

  card.addEventListener("dragend", () => {
    draggedPlayerId = null;
    card.classList.remove("is-dragging");
  });

  return item;
}

function movePlayer(playerId, targetTier) {
  if (!isEditorUnlocked) {
    showStatus("Сначала войдите в редактор");
    return;
  }

  const currentList = state.lists[state.currentLine];

  tiers.concat("unranked").forEach((tier) => {
    currentList[tier] = currentList[tier].filter((id) => id !== playerId);
  });

  currentList[targetTier].push(playerId);
  renderTierList();
}

function renderLineButtons() {
  const container = document.getElementById("line-buttons");
  container.textContent = "";

  lines.forEach((line) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = line.name;
    button.dataset.line = line.id;
    button.classList.toggle("is-active", line.id === state.currentLine);

    button.addEventListener("click", () => {
      state.currentLine = line.id;
      renderTierList();
    });

    container.append(button);
  });
}

function renderTierList() {
  renderLineButtons();

  const tierContainer = document.getElementById("tier-list");
  const unrankedContainer = document.getElementById("unranked-players");
  tierContainer.textContent = "";
  unrankedContainer.textContent = "";

  const currentList = state.lists[state.currentLine];

  tiers.forEach((tierName) => {
    const tier = document.createElement("section");
    tier.className = "tier-row";
    tier.dataset.tier = tierName;

    const label = document.createElement("div");
    label.className = "tier-label";
    label.textContent = tierName;

    const dropZone = document.createElement("div");
    dropZone.className = "tier-drop-zone";

    currentList[tierName].forEach((playerId) => {
      const player = getPlayer(playerId);
      if (player) {
        dropZone.append(createPlayerCard(player));
      }
    });

    setupDropZone(dropZone, tierName);
    tier.append(label, dropZone);
    tierContainer.append(tier);
  });

  currentList.unranked.forEach((playerId) => {
    const player = getPlayer(playerId);
    if (player) {
      unrankedContainer.append(createPlayerCard(player));
    }
  });

  setupDropZone(unrankedContainer, "unranked");
}

function setupDropZone(dropZone, targetTier) {
  dropZone.addEventListener("dragover", (event) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    dropZone.classList.add("is-drop-target");
  });

  dropZone.addEventListener("dragenter", (event) => {
    event.preventDefault();
  });

  dropZone.addEventListener("dragleave", () => {
    dropZone.classList.remove("is-drop-target");
  });

  dropZone.addEventListener("drop", (event) => {
    event.preventDefault();
    dropZone.classList.remove("is-drop-target");

    const playerId = event.dataTransfer.getData("text/plain") || draggedPlayerId;

    if (playerId) {
      movePlayer(playerId, targetTier);
      draggedPlayerId = null;
    }
  });
}

function resetCurrentLine() {
  if (!isEditorUnlocked) {
    showStatus("Сначала войдите в редактор");
    return;
  }

  state.lists[state.currentLine] = createEmptyLine();
  renderTierList();
  showStatus("Линия сброшена");
}

function setEditorUnlocked(unlocked) {
  isEditorUnlocked = unlocked;

  document.body.classList.toggle("editor-unlocked", unlocked);
  document.getElementById("editor-login").textContent = unlocked
    ? "Выйти из редактора"
    : "Войти в редактор";
  document.getElementById("save-tier-list").disabled = !unlocked;
  document.getElementById("reset-tier-list").disabled = !unlocked;
  document.querySelectorAll(".tier-player-card").forEach((card) => {
    card.draggable = unlocked;
  });
  renderTierList();
}

function openEditorAuth() {
  if (isEditorUnlocked) {
    firebaseAuth.signOut().then(() => {
      showStatus("Редактор закрыт");
    }).catch((error) => {
      console.error("Не удалось выйти из редактора:", error);
      showStatus("Не удалось выйти из редактора");
    });
    return;
  }

  const auth = document.getElementById("editor-auth");
  auth.hidden = false;
  document.getElementById("editor-password").focus();
}

function closeEditorAuth() {
  document.getElementById("editor-auth").hidden = true;
  document.getElementById("editor-auth-error").textContent = "";
  document.getElementById("editor-password").value = "";
}

document.addEventListener("DOMContentLoaded", async () => {
  document.getElementById("editor-login").addEventListener("click", openEditorAuth);
  document.getElementById("editor-auth-close").addEventListener("click", closeEditorAuth);
  document.getElementById("editor-auth-form").addEventListener("submit", async (event) => {
    event.preventDefault();

    const password = document.getElementById("editor-password").value;
    const error = document.getElementById("editor-auth-error");

    try {
      await firebaseAuth.signInWithEmailAndPassword(editorEmail, password);
      closeEditorAuth();
      showStatus("Редактор открыт");
    } catch (requestError) {
      console.error("Не удалось войти в редактор:", requestError);
      if (requestError.code === "auth/invalid-credential"
        || requestError.code === "auth/wrong-password"
        || requestError.code === "auth/user-not-found") {
        error.textContent = "Неверный пароль";
        return;
      }

      error.textContent = "Не удалось войти в редактор";
    }
  });

  document.getElementById("save-tier-list").addEventListener("click", () => saveState());
  document.getElementById("reset-tier-list").addEventListener("click", resetCurrentLine);
  firebaseAuth.onAuthStateChanged((user) => {
    setEditorUnlocked(Boolean(user && user.email === editorEmail));
  });
  state = await loadState();
  renderTierList();
});
