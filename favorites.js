(() => {
  "use strict";

  const favoritePrefix = "secretFavorite:";
  const list = document.getElementById("favorites-list");
  const status = document.getElementById("favorites-page-status");
  const heading = document.getElementById("favorites-heading");
  const sortSelect = document.getElementById("favorite-sort");
  let favoritesCache = [];

  const splitTitleAndPrice = (favorite) => {
    const originalTitle = String(favorite.title || "").trim();
    const match = originalTitle.match(
      /(?:^|\s)((?:\d{1,3}(?:\s\d{3})+|\d+)(?:[.,]\d{1,2})?\s*(?:€|EUR))$/i,
    );
    const price = String(favorite.price || match?.[1] || "").trim();
    let title = originalTitle;
    if (price) {
      const escapedPrice = price
        .split(/\s+/)
        .map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
        .join("\\s*");
      const optionalCurrency = /(?:€|EUR)/i.test(price)
        ? ""
        : "\\s*(?:€|EUR)?";
      title = title
        .replace(new RegExp(`\\s*${escapedPrice}${optionalCurrency}$`, "i"), "")
        .trim();
    } else if (match) {
      title = originalTitle
        .slice(0, match.index + match[0].length - match[1].length)
        .trim();
    }
    return { title, price };
  };

  const readFavorites = () => {
    chrome.storage.local.get(null, (items) => {
      if (chrome.runtime.lastError) {
        console.error("LebonCoinPro: unable to read secret favorites", chrome.runtime.lastError);
        status.textContent = "Impossible de charger les favoris secrets.";
        return;
      }

      const favorites = Object.entries(items)
        .filter(([key, value]) => key.startsWith(favoritePrefix) && value)
        .map(([storageKey, value]) => ({ ...value, storageKey }));
      renderFavorites(favorites);
    });
  };

  const renderFavorites = (favorites) => {
    favoritesCache = favorites;
    const [sortField, sortDirection] = sortSelect.value.split("-");
    const sortedFavorites = [...favoritesCache].sort((a, b) => {
      const comparison =
        sortField === "title"
          ? splitTitleAndPrice(a).title.localeCompare(
              splitTitleAndPrice(b).title,
              "fr",
              { sensitivity: "base", numeric: true },
            )
          : (Number(a.savedAt) || 0) - (Number(b.savedAt) || 0);
      return sortDirection === "desc" ? -comparison : comparison;
    });

    list.replaceChildren();
    heading.textContent = `Annonces enregistrées (${favorites.length})`;

    if (favorites.length === 0) {
      status.textContent = "Vous n’avez pas encore de favoris secrets.";
      return;
    }

    status.textContent = "";
    sortedFavorites.forEach((favorite) => {
      const { title, price } = splitTitleAndPrice(favorite);
      const item = document.createElement("article");
      item.className = "favorite-item";

      const image = document.createElement("img");
      image.className = "favorite-image";
      image.alt = title ? `Première photo de l’annonce : ${title}` : "";
      image.loading = "lazy";
      let imageUrl;
      if (favorite.image) {
        try {
          imageUrl = new URL(favorite.image);
        } catch (error) {
          console.error("LebonCoinPro: invalid secret favorite image URL", error);
        }
      }
      if (
        imageUrl &&
        imageUrl.protocol === "https:" &&
        /(^|\.)leboncoin\.fr$/i.test(imageUrl.hostname)
      ) {
        image.src = imageUrl.href;
      }

      const details = document.createElement("div");
      details.className = "favorite-details";
      const titlePrice = document.createElement("div");
      titlePrice.className = "favorite-title-price";

      const link = document.createElement("a");
      link.className = "favorite-title";
      let url;
      try {
        url = new URL(favorite.url);
      } catch (error) {
        console.error("LebonCoinPro: invalid secret favorite URL", error);
      }
      if (
        url &&
        url.protocol === "https:" &&
        /(^|\.)leboncoin\.fr$/i.test(url.hostname)
      ) {
        link.href = url.href;
      } else {
        console.error("LebonCoinPro: secret favorite has an unsupported URL");
        link.removeAttribute("href");
        link.setAttribute("aria-disabled", "true");
      }
      link.target = "_blank";
      link.rel = "noopener";
      link.textContent = title || "Annonce sans titre";
      titlePrice.append(link);

      if (price) {
        titlePrice.append(document.createTextNode("\t"));
        const priceElement = document.createElement("span");
        priceElement.className = "favorite-price";
        priceElement.textContent = price;
        titlePrice.append(priceElement);
      }
      details.append(titlePrice);

      const savedDate = document.createElement("p");
      savedDate.className = "favorite-date";
      savedDate.textContent = `Ajoutée le ${new Date(favorite.savedAt).toLocaleDateString("fr-FR")}`;

      const removeButton = document.createElement("button");
      removeButton.className = "remove-favorite";
      removeButton.type = "button";
      removeButton.textContent = "Supprimer";
      removeButton.setAttribute("aria-label", `Supprimer ${title || "cette annonce"} des favoris secrets`);
      removeButton.addEventListener("click", () => {
        removeButton.disabled = true;
        chrome.storage.local.remove(favorite.storageKey, () => {
          if (chrome.runtime.lastError) {
            console.error("LebonCoinPro: unable to remove secret favorite", chrome.runtime.lastError);
            removeButton.disabled = false;
            status.textContent = "Impossible de supprimer ce favori. Réessayez.";
            return;
          }
          readFavorites();
        });
      });

      details.append(savedDate);
      if (image.hasAttribute("src")) {
        if (link.hasAttribute("href")) {
          const imageLink = document.createElement("a");
          imageLink.className = "favorite-image-link";
          imageLink.href = link.href;
          imageLink.target = "_blank";
          imageLink.rel = "noopener";
          imageLink.setAttribute(
            "aria-label",
            `Ouvrir l’annonce ${title || "en favori"}`,
          );
          imageLink.append(image);
          item.append(imageLink);
        } else {
          item.append(image);
        }
      }
      item.append(details, removeButton);
      list.append(item);
    });
  };

  sortSelect.addEventListener("change", () => renderFavorites(favoritesCache));

  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (
      areaName === "local" &&
      Object.keys(changes).some((key) => key.startsWith(favoritePrefix))
    ) {
      readFavorites();
    }
  });

  readFavorites();
})();
