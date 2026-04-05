window.addEventListener("sg_cart_updated", () => {
  const raw = localStorage.getItem("sg_cart");
  if (!raw) return;

  try {
    const cart = JSON.parse(raw);
    console.log("Smart Grocery Bridge: sending cart via runtime message", cart.length, "items");

    // Use runtime messaging instead of storage
    chrome.runtime.sendMessage({
      type: "SG_CART_FROM_BRIDGE",
      cart: cart,
    }, (response) => {
      if (chrome.runtime.lastError) {
        console.error("Bridge error:", chrome.runtime.lastError.message);
      } else {
        console.log("Bridge: message sent successfully", response);
      }
    });

  } catch (e) {
    console.error("Smart Grocery Bridge: error", e);
  }
});

console.log("Smart Grocery Bridge: ready, chrome.runtime available:", typeof chrome?.runtime !== 'undefined');