(() => {
  "use strict";

  const favoritePrefix = "secretFavorite:";
  let injectionTimer = 0;
  let favoritesButtonEnabled = false;

  const isLeboncoinPage = () =>
    window.location.protocol === "https:" &&
    window.location.hostname === "www.leboncoin.fr";

  const isAdPage = () =>
    isLeboncoinPage() &&
    window.location.hostname === "www.leboncoin.fr" &&
    window.location.pathname.startsWith("/ad/");

  const splitTrailingPrice = (text) => {
    const normalized = text.replace(/\s+/g, " ").trim();
    const match = normalized.match(
      /(?:^|\s)((?:\d{1,3}(?:\s\d{3})+|\d+)(?:[.,]\d{1,2})?\s*(?:€|EUR))$/i,
    );
    return {
      title: match
        ? normalized.slice(0, match.index + match[0].length - match[1].length).trim()
        : normalized,
      price: match?.[1]?.trim() || "",
    };
  };

  const getTitleElement = () =>
    document.querySelector('[data-qa-id="adview_title"], #adview_title') ||
    document.querySelector("h1");

  const getAdDetails = () => {
    if (!window.location.pathname.startsWith("/ad/")) return null;

    const titleElement = getTitleElement();
    const titleText =
      titleElement?.textContent?.trim() ||
      document.querySelector('meta[property="og:title"]')?.content?.trim() ||
      "";
    const parsedTitle = splitTrailingPrice(titleText);
    const { title } = parsedTitle;
    if (!title) return null;

    const priceElement = document.querySelector(
      '[data-qa-id="adview_price"], #adview_price, [itemprop="price"]',
    );
    const price =
      priceElement?.getAttribute("content")?.trim() ||
      priceElement?.textContent?.trim() ||
      parsedTitle.price;

    const galleryContainer = Array.from(
      document.querySelectorAll(".bg-background.sticky.top-0"),
    ).find((element) => element.classList.contains("custom:relative"));
    const galleryImage = galleryContainer?.querySelector("img");
    const imageSource =
      galleryImage?.currentSrc ||
      galleryImage?.getAttribute("src") ||
      galleryImage?.getAttribute("data-src") ||
      galleryImage?.getAttribute("data-lazy-src");
    let image;
    if (imageSource) {
      try {
        const parsedImage = new URL(imageSource, window.location.href);
        if (
          parsedImage.protocol === "https:" &&
          /(^|\.)leboncoin\.fr$/i.test(parsedImage.hostname)
        ) {
          image = parsedImage.href;
        }
      } catch (error) {
        console.error("LebonCoinPro: invalid secret favorite image URL", error);
      }
    }

    const url = new URL(window.location.href);
    url.search = "";
    url.hash = "";
    const id = url.pathname.match(/\/(\d+)\/?$/)?.[1] || url.pathname;
    return {
      storageKey: `${favoritePrefix}${id}`,
      favorite: {
        id,
        title,
        ...(price ? { price } : {}),
        ...(image ? { image } : {}),
        url: url.href,
        savedAt: Date.now(),
      },
    };
  };

  const renderButtonState = (button, isSaved) => {
    button.dataset.saved = String(isSaved);
    button.querySelector("path").setAttribute(
      "fill",
      isSaved ? "currentColor" : "none",
    );
    button.setAttribute("aria-pressed", String(isSaved));
    const label = isSaved
      ? "Supprimer des Favoris secret"
      : "Ajouter au Favoris secret";
    button.querySelector(".lbc-secret-favorite-label").textContent = label;
    button.title = label;
    button.setAttribute("aria-label", label);
  };

  const syncButtonState = (button, storageKey) => {
    chrome.storage.local.get(storageKey, (items) => {
      if (chrome.runtime.lastError) {
        console.error(
          "LebonCoinPro: unable to read secret favorite",
          chrome.runtime.lastError,
        );
        button.title = "Impossible de charger le favori secret.";
        return;
      }
      renderButtonState(button, Boolean(items[storageKey]));
    });
  };

  const createViewButton = () => {
    const viewButton = document.createElement("button");
    viewButton.type = "button";
    viewButton.title = "Ouvrir la page de vos favoris secrets";
    viewButton.textContent = "Voir";
    viewButton.addEventListener("click", (event) => {
      event.stopPropagation();
      viewButton.disabled = true;
      chrome.runtime.sendMessage(
        { type: "open-secret-favorites" },
        (response) => {
          if (chrome.runtime.lastError || !response?.ok) {
            console.error(
              "LebonCoinPro: unable to open secret favorites",
              chrome.runtime.lastError || response?.error,
            );
            viewButton.title = "Impossible d’ouvrir les favoris secrets.";
          }
          viewButton.disabled = false;
        },
      );
    });
    viewButton.style.cssText = [
      "box-sizing:border-box",
      "display:inline-flex",
      "align-items:center",
      "justify-content:center",
      "min-height:42px",
      "padding:0 14px",
      "border-radius:0 999px 999px 0",
      "border:0",
      "background:transparent",
      "color:inherit",
      "font:inherit",
      "cursor:pointer",
    ].join(";");
    return viewButton;
  };

  const createViewOnlyButton = () => {
    const wrapper = document.createElement("div");
    wrapper.dataset.lbcSecretFavorite = "true";
    wrapper.dataset.storageKey = "";
    wrapper.style.cssText = [
      "box-sizing:border-box",
      "position:fixed",
      "right:20px",
      "bottom:20px",
      "z-index:2147483647",
      "display:flex",
      "align-items:center",
      "justify-content:center",
      "max-width:calc(100vw - 32px)",
      "padding:2px",
      "border:1px solid rgba(255,255,255,.35)",
      "border-radius:999px",
      "background:linear-gradient(135deg,#7c3aed,#c026d3)",
      "box-shadow:0 8px 24px rgba(35,20,60,.3)",
      "color:#fff",
      "font:600 14px system-ui,sans-serif",
      "white-space:nowrap",
      "transition:transform .15s ease,filter .15s ease",
    ].join(";");
    const viewButton = createViewButton();
    viewButton.style.borderRadius = "999px";
    wrapper.append(viewButton);
    wrapper.addEventListener("mouseenter", () => {
      wrapper.style.filter = "brightness(1.1)";
      wrapper.style.transform = "translateY(-2px)";
    });
    wrapper.addEventListener("mouseleave", () => {
      wrapper.style.filter = "";
      wrapper.style.transform = "";
    });
    return wrapper;
  };

  const createButton = ({ storageKey, favorite }) => {
    const wrapper = document.createElement("div");
    wrapper.dataset.lbcSecretFavorite = "true";
    wrapper.dataset.storageKey = storageKey;
    wrapper.style.cssText = [
      "box-sizing:border-box",
      "position:fixed",
      "right:20px",
      "bottom:20px",
      "z-index:2147483647",
      "display:flex",
      "align-items:center",
      "justify-content:center",
      "max-width:calc(100vw - 32px)",
      "padding:2px",
      "border:1px solid rgba(255,255,255,.35)",
      "border-radius:999px",
      "background:linear-gradient(135deg,#7c3aed,#c026d3)",
      "box-shadow:0 8px 24px rgba(35,20,60,.3)",
      "color:#fff",
      "font:600 14px system-ui,sans-serif",
      "white-space:nowrap",
      "transition:transform .15s ease,filter .15s ease",
    ].join(";");

    const button = document.createElement("button");
    button.type = "button";
    button.className = "lbc-secret-favorite-button";
    button.style.cssText = [
      "box-sizing:border-box",
      "display:inline-flex",
      "align-items:center",
      "justify-content:center",
      "gap:9px",
      "min-height:42px",
      "padding:9px 14px",
      "border:0",
      "border-radius:999px 0 0 999px",
      "background:transparent",
      "color:inherit",
      "font:inherit",
      "white-space:nowrap",
      "cursor:pointer",
    ].join(";");
    button.innerHTML =
      '<svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg><span class="lbc-secret-favorite-label"></span>';

    const divider = document.createElement("span");
    divider.setAttribute("aria-hidden", "true");
    divider.style.cssText =
      "width:1px;height:22px;flex:0 0 1px;background:rgba(255,255,255,.42);";

    const viewButton = createViewButton();

    wrapper.addEventListener("mouseenter", () => {
      wrapper.style.filter = "brightness(1.1)";
      wrapper.style.transform = "translateY(-2px)";
    });
    wrapper.addEventListener("mouseleave", () => {
      wrapper.style.filter = "";
      wrapper.style.transform = "";
    });
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      button.disabled = true;
      chrome.storage.local.get(storageKey, (items) => {
        if (chrome.runtime.lastError) {
          console.error(
            "LebonCoinPro: unable to update secret favorite",
            chrome.runtime.lastError,
          );
          button.disabled = false;
          button.title = "Impossible de modifier le favori secret.";
          return;
        }

        const complete = () => {
          if (chrome.runtime.lastError) {
            console.error(
              "LebonCoinPro: unable to save secret favorite",
              chrome.runtime.lastError,
            );
            button.title = "Impossible d’enregistrer le favori secret.";
          } else {
            renderButtonState(button, !items[storageKey]);
          }
          button.disabled = false;
        };

        if (items[storageKey]) {
          chrome.storage.local.remove(storageKey, complete);
        } else {
          chrome.storage.local.set(
            {
              [storageKey]: {
                ...favorite,
                savedAt: Date.now(),
              },
            },
            complete,
          );
        }
      });
    });
    wrapper.append(button, divider, viewButton);
    renderButtonState(button, false);
    syncButtonState(button, storageKey);
    return wrapper;
  };

  const injectButton = () => {
    if (!favoritesButtonEnabled || !isLeboncoinPage()) {
      document.querySelector("[data-lbc-secret-favorite]")?.remove();
      return;
    }

    if (!isAdPage()) {
      const existing = document.querySelector("[data-lbc-secret-favorite]");
      if (existing && existing.dataset.storageKey !== "") existing.remove();
      const wrapper =
        existing?.dataset.storageKey === ""
          ? existing
          : createViewOnlyButton();
      if (wrapper.parentElement !== document.body) document.body.append(wrapper);
      return;
    }

    const details = getAdDetails();
    if (!details) return;

    const existing = document.querySelector("[data-lbc-secret-favorite]");
    if (existing && existing.dataset.storageKey !== details.storageKey)
      existing.remove();
    const wrapper =
      existing?.dataset.storageKey === details.storageKey
        ? existing
        : createButton(details);
    wrapper.dataset.storageKey = details.storageKey;
    if (wrapper.parentElement !== document.body) document.body.append(wrapper);
  };

  const scheduleInjection = () => {
    clearTimeout(injectionTimer);
    injectionTimer = setTimeout(injectButton, 300);
  };

  const observer = new MutationObserver(scheduleInjection);
  const start = () => {
    if (!document.body) return;
    observer.observe(document.body, { childList: true, subtree: true });
    scheduleInjection();
  };

  chrome.storage.sync.get({ secretFavoritesButton: true }, (settings) => {
    if (chrome.runtime.lastError) {
      console.error(
        "LebonCoinPro: unable to read secret favorites preference",
        chrome.runtime.lastError,
      );
      return;
    }
    favoritesButtonEnabled = settings.secretFavoritesButton !== false;
    scheduleInjection();
  });

  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName === "sync" && changes.secretFavoritesButton) {
      favoritesButtonEnabled = changes.secretFavoritesButton.newValue !== false;
      scheduleInjection();
      return;
    }
    if (areaName !== "local") return;
    const wrapper = document.querySelector("[data-lbc-secret-favorite]");
    const button = wrapper?.querySelector(".lbc-secret-favorite-button");
    const storageKey = wrapper?.dataset.storageKey;
    if (storageKey && changes[storageKey]) {
      renderButtonState(button, Boolean(changes[storageKey].newValue));
    }
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
  window.addEventListener("popstate", scheduleInjection);
})();
