chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type !== "open-secret-favorites") return false;

  if (
    !sender.url ||
    !sender.url.startsWith("https://www.leboncoin.fr/ad/")
  ) {
    sendResponse({ ok: false, error: "Unexpected message sender" });
    return false;
  }

  chrome.tabs.create({ url: chrome.runtime.getURL("favorites.html") }, () => {
    if (chrome.runtime.lastError) {
      console.error(
        "LebonCoinPro: unable to create favorites tab",
        chrome.runtime.lastError,
      );
      sendResponse({ ok: false, error: chrome.runtime.lastError.message });
      return;
    }
    sendResponse({ ok: true });
  });
  return true;
});
