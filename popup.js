(() => {
  "use strict";

  const defaults = {
    dashboardButtons: true,
    articleCloneButton: true,
    secretFavoritesButton: true,
  };
  const dashboardCheckbox = document.getElementById("dashboard-buttons");
  const articleCheckbox = document.getElementById("article-clone-button");
  const secretFavoritesCheckbox = document.getElementById("secret-favorites-button");

  chrome.storage.sync.get(defaults, (settings) => {
    dashboardCheckbox.checked = settings.dashboardButtons !== false;
    articleCheckbox.checked = settings.articleCloneButton !== false;
    secretFavoritesCheckbox.checked = settings.secretFavoritesButton !== false;
  });

  dashboardCheckbox.addEventListener("change", () => {
    chrome.storage.sync.set({ dashboardButtons: dashboardCheckbox.checked });
  });

  articleCheckbox.addEventListener("change", () => {
    chrome.storage.sync.set({ articleCloneButton: articleCheckbox.checked });
  });

  secretFavoritesCheckbox.addEventListener("change", () => {
    chrome.storage.sync.set(
      { secretFavoritesButton: secretFavoritesCheckbox.checked },
      () => {
        if (chrome.runtime.lastError) {
          console.error(
            "LebonCoinPro: unable to save secret favorites preference",
            chrome.runtime.lastError,
          );
        }
      },
    );
  });
})();