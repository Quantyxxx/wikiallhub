const btn = document.getElementById("menu-toggle");
const sitebar = document.getElementById("sitebar");

btn.addEventListener("click", () => {
  sitebar.classList.toggle("open");
});

const wikiPlayerIds = {
  "Пери": "peri",
  "Русалка": "rusalka",
  "Нурсик": "nursik",
  "Даукотен": "daukot",
  "Нур": "nur",
  "Тумблер": "tamer",
  "Диас(Геас)": "dias",
  "Бешбармак(Конь)": "kon",
  "Айдын": "aidyn",
  "Назар": "nazar",
  "Эльман": "elman",
  "Ману": "manu",
  "TFU": "tfu",
  "Эльдарио": "eldario",
  "Раняняня": "ranyanya",
  "Арсений": "arsen",
  "Азат": "azat",
  "Дин": "din",
  "Турлы": "turly"
};

const wikiLines = [
  { id: "mid", name: "Мид" },
  { id: "jungle", name: "Лес" },
  { id: "roam", name: "Роум" },
  { id: "xp", name: "Эксп" },
  { id: "gold", name: "Голд" }
];

const wikiTiers = ["S", "A", "B", "C", "D", "E", "F"];
const wikiTierColors = {
  S: "#ff7f7f",
  A: "#ffbf7f",
  B: "#ffdf7f",
  C: "#ffff7f",
  D: "#bfff7f",
  E: "#7fff7f",
  F: "#7fbfff"
};

function decodeFirestoreValue(value) {
  if ("stringValue" in value) {
    return value.stringValue;
  }

  if ("arrayValue" in value) {
    return (value.arrayValue.values || []).map(decodeFirestoreValue);
  }

  if ("mapValue" in value) {
    return Object.fromEntries(
      Object.entries(value.mapValue.fields || {}).map(([key, field]) => [
        key,
        decodeFirestoreValue(field)
      ])
    );
  }

  return null;
}

async function updateWikiTierInfo() {
  const wikiCards = document.querySelectorAll(".wiki-card");
  if (!wikiCards.length) {
    return;
  }

  let savedState = null;

  try {
    const response = await fetch(
      "https://firestore.googleapis.com/v1/projects/alhub-368f9/databases/%28default%29/documents/tier-list/main"
      + "?key=AIzaSyCkkE8PYDfsTmDIzClZgvvGoZOypaAZEHM"
    );

    if (response.ok) {
      const document = await response.json();
      savedState = decodeFirestoreValue({ mapValue: { fields: document.fields } });
    }
  } catch (error) {
    console.error("Не удалось загрузить тир-лист для Википедии:", error);
  }

  wikiCards.forEach((card) => {
    const title = card.querySelector("h2");
    const info = card.querySelector(".wiki-info");
    const playerId = wikiPlayerIds[title?.textContent.trim()];

    if (!title || !info || !playerId) {
      return;
    }

    const placements = [];

    wikiLines.forEach((line) => {
      const lineData = savedState?.lists?.[line.id];

      wikiTiers.forEach((tier) => {
        if (Array.isArray(lineData?.[tier]) && lineData[tier].includes(playerId)) {
          placements.push(`${line.name} — ${tier}`);
        }
      });
    });

    let tierInfo = info.querySelector(".wiki-tier-info");

    if (!tierInfo) {
      tierInfo = document.createElement("p");
      tierInfo.className = "wiki-tier-info";
      info.append(tierInfo);
    }

    tierInfo.textContent = "";

    const tierLabel = document.createElement("span");
    tierLabel.className = "wiki-tier-label";
    tierLabel.textContent = "Тир-лист:";
    tierInfo.append(tierLabel);

    if (!placements.length) {
      const emptyValue = document.createElement("span");
      emptyValue.className = "wiki-tier-empty";
      emptyValue.textContent = "Не распределен";
      tierInfo.append(emptyValue);
      return;
    }

    placements.forEach((placement, index) => {
      const separator = placement.indexOf(" — ");
      const lineName = placement.slice(0, separator);
      const tierName = placement.slice(separator + 3);

      const placementElement = document.createElement("span");
      placementElement.className = "wiki-tier-placement";

      const lineElement = document.createElement("span");
      lineElement.className = "wiki-tier-line";
      lineElement.textContent = lineName;

      const tierElement = document.createElement("span");
      tierElement.className = `wiki-tier-letter wiki-tier-${tierName}`;
      tierElement.textContent = tierName;
      tierElement.style.setProperty("--tier-color", wikiTierColors[tierName]);

      placementElement.append(lineElement, tierElement);

      if (index > 0) {
        placementElement.classList.add("wiki-tier-placement-separated");
      }

      tierInfo.append(placementElement);
    });
  });
}

function formatWikiInfoRows() {
  document.querySelectorAll(".wiki-info p").forEach((row) => {
    if (row.classList.contains("wiki-tier-info")) {
      return;
    }

    const text = row.textContent.trim();
    const separatorIndex = text.indexOf(":");

    row.textContent = "";

    if (separatorIndex === -1) {
      row.classList.add("wiki-info-text");
      row.textContent = text;
      return;
    }

    const label = document.createElement("span");
    label.className = "wiki-info-label";
    label.textContent = text.slice(0, separatorIndex + 1);

    const value = document.createElement("span");
    value.className = "wiki-info-value";
    value.textContent = text.slice(separatorIndex + 1).trim();

    row.append(label, value);
  });
}

document.addEventListener("DOMContentLoaded", () => {
  updateWikiTierInfo();
  formatWikiInfoRows();
});
