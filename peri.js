const firebaseConfig = {
  apiKey: "AIzaSyCkkE8PYDfsTmDIzClZgvvGoZOypaAZEHM",
  authDomain: "alhub-368f9.firebaseapp.com",
  projectId: "alhub-368f9",
  storageBucket: "alhub-368f9.firebasestorage.app",
  messagingSenderId: "538346215757",
  appId: "1:538346215757:web:46ed71e8f428da354eff04"
};

const maximumFileSize = 100 * 1024 * 1024;
const cloudinaryConfig = {
  cloudName: "kkeayap5",
  uploadPreset: "JSTfiles"
};

firebase.initializeApp(firebaseConfig);

const firestore = firebase.firestore();
const momentsCollection = firestore.collection("peri-moments");

function showStatus(message) {
  const status = document.getElementById("peri-status");
  status.textContent = message;
  window.setTimeout(() => {
    status.textContent = "";
  }, 3000);
}

function createMediaElement(moment) {
  const wrapper = document.createElement("article");
  wrapper.className = "peri-moment";

  let media;

  if (moment.mediaType?.startsWith("video/")) {
    media = document.createElement("video");
    media.controls = true;
    media.preload = "metadata";
  } else {
    media = document.createElement("img");
    media.alt = moment.fileName || "Фото";
  }

  media.src = moment.url;
  media.className = "peri-moment-media";

  const name = document.createElement("p");
  name.textContent = moment.fileName || "Материал";

  wrapper.append(media, name);
  return wrapper;
}

function renderMoments(snapshot) {
  const turlyContainer = document.getElementById("turly-moments");
  const othersContainer = document.getElementById("others-moments");
  turlyContainer.textContent = "";
  othersContainer.textContent = "";

  const moments = snapshot.docs
    .map((document) => ({ id: document.id, ...document.data() }))
    .sort((first, second) => {
      const firstTime = first.createdAt?.toMillis?.() || 0;
      const secondTime = second.createdAt?.toMillis?.() || 0;
      return secondTime - firstTime;
    });

  if (!moments.length) {
    turlyContainer.textContent = "Пока нет материалов";
    othersContainer.textContent = "Пока нет материалов";
    return;
  }

  moments.forEach((moment) => {
    if (!moment.url || !moment.category) {
      return;
    }

    const card = createMediaElement(moment);
    if (moment.category === "turly") {
      turlyContainer.append(card);
    } else if (moment.category === "others") {
      othersContainer.append(card);
    }
  });

  if (!turlyContainer.children.length) {
    turlyContainer.textContent = "Пока нет материалов";
  }

  if (!othersContainer.children.length) {
    othersContainer.textContent = "Пока нет материалов";
  }
}

function subscribeToMoments() {
  momentsCollection.onSnapshot(
    renderMoments,
    (error) => {
      console.error("Не удалось загрузить материалы:", error);
      showStatus("Не удалось загрузить материалы");
    }
  );
}

async function uploadFile(file, category) {
  if (!file.type.startsWith("image/") && !file.type.startsWith("video/")) {
    showStatus("Можно загружать только фото и видео");
    return;
  }

  if (file.size > maximumFileSize) {
    showStatus("Файл больше 100 МБ");
    return;
  }

  try {
    showStatus("Загрузка...");
    const formData = new FormData();
    formData.append("file", file);
    formData.append("upload_preset", cloudinaryConfig.uploadPreset);
    formData.append("folder", `peri-moments/${category}`);

    const uploadResponse = await fetch(
      `https://api.cloudinary.com/v1_1/${cloudinaryConfig.cloudName}/auto/upload`,
      {
        method: "POST",
        body: formData
      }
    );

    const uploadData = await uploadResponse.json();

    if (!uploadResponse.ok) {
      throw new Error(uploadData.error?.message || "Cloudinary upload failed");
    }

    await momentsCollection.add({
      category,
      url: uploadData.secure_url,
      storagePath: uploadData.public_id,
      fileName: file.name,
      mediaType: file.type,
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });

    showStatus("Материал добавлен");
  } catch (error) {
    console.error("Не удалось загрузить материал:", error);
    if (error.code === "firestore/permission-denied") {
      showStatus("Нельзя сохранить запись в базе");
    } else if (error.message?.includes("Upload preset")) {
      showStatus("Неверный Cloudinary upload preset");
    } else if (error.message?.includes("Invalid cloud_name")) {
      showStatus("Неверный Cloudinary cloud name");
    } else {
      showStatus("Не удалось загрузить материал");
    }
  }
}

document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("peri-warning-confirm").addEventListener("click", () => {
    document.getElementById("peri-warning").hidden = true;
    document.getElementById("peri-content").hidden = false;
  });

  document.querySelectorAll(".peri-upload-button").forEach((button) => {
    button.addEventListener("click", () => {
      const input = document.querySelector(
        `.peri-file-input[data-category="${button.dataset.category}"]`
      );
      input.click();
    });
  });

  document.querySelectorAll(".peri-file-input").forEach((input) => {
    input.addEventListener("change", async () => {
      const file = input.files[0];
      if (file) {
        await uploadFile(file, input.dataset.category);
        input.value = "";
      }
    });
  });

  subscribeToMoments();
});
