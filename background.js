chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {

  if (message.type === "SG_CART_FROM_BRIDGE") {
    const cart = message.cart;
    console.log("Background: received cart from bridge:", cart.length, "items");

    // Background script has full storage access
    chrome.storage.local.clear(() => {
      chrome.storage.local.set({
        sg_cart: cart,
        sg_status: "running",
        sg_progress_blinkit: [],
        sg_blinkit_index: 0,
        sg_blinkit_done: false,
      }, () => {
        console.log("Background: storage set, opening Blinkit");
        sendResponse({ success: true });

        // Now open/reload Blinkit
        setTimeout(() => {
          chrome.tabs.query({ url: "https://blinkit.com/*" }, (tabs) => {
            if (tabs.length > 0) {
              chrome.storage.local.set({ sg_blinkit_tab: tabs[0].id }, () => {
                chrome.tabs.reload(tabs[0].id);
              });
            } else {
              chrome.tabs.create({ url: "https://blinkit.com/", active: false }, (tab) => {
                chrome.storage.local.set({ sg_blinkit_tab: tab.id });
              });
            }
          });
        }, 300);
      });
    });

    return true; // Keep channel open for async sendResponse
  }

  if (message.type === "BLINKIT_PROGRESS") {
    chrome.storage.local.get("sg_progress_blinkit", (data) => {
      const current = data.sg_progress_blinkit || [];
      current.push(message.item);
      chrome.storage.local.set({ sg_progress_blinkit: current });
    });
  }

  if (message.type === "BLINKIT_DONE") {
    chrome.storage.local.get("sg_blinkit_tab", (data) => {
      if (data.sg_blinkit_tab) {
        chrome.tabs.update(data.sg_blinkit_tab, { active: true });
      }
    });
  }
});