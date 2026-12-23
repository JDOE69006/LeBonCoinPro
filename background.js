chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type !== "open-secret-favorites") return false;

  const senderUrl = sender.tab?.url || sender.url || "";
  let isLeboncoinUrl = false;
  try {
    const url = new URL(senderUrl);
    isLeboncoinUrl =
      url.protocol === "https:" &&
      url.hostname === "www.leboncoin.fr";
  } catch (error) {
    console.error("LebonCoinPro: invalid favorites-page sender URL", error);
  }
  if (!isLeboncoinUrl) {
    console.error("LebonCoinPro: rejected favorites-page request", senderUrl);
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
