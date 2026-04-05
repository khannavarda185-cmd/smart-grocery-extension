function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitForElement(selector, timeout = 8000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    const el = document.querySelector(selector);
    if (el) return el;
    await sleep(300);
  }
  return null;
}

async function searchAndAdd(itemName) {
  // BigBasket search selectors
  const searchSelectors = [
    'input[placeholder*="Search"]',
    'input[placeholder*="search"]',
    '#search',
    'input[name="search"]',
    'input[class*="search"]',
  ];

  let searchBox = null;
  for (const sel of searchSelectors) {
    searchBox = await waitForElement(sel, 2000);
    if (searchBox) break;
  }

  if (!searchBox) {
    console.log("Smart Grocery BigBasket: search box not found");
    return false;
  }

  // Clear and fill search
  searchBox.focus();
  searchBox.value = "";
  searchBox.dispatchEvent(new Event("input", { bubbles: true }));
  await sleep(200);

  for (const char of itemName) {
    searchBox.value += char;
    searchBox.dispatchEvent(new Event("input", { bubbles: true }));
    await sleep(50);
  }

  // Submit search
  searchBox.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", keyCode: 13, bubbles: true }));
  await sleep(3000); // BigBasket is slower to load results

  // Try to click Add button on first product
  const addSelectors = [
    'button[class*="add"]',
    'button[class*="Add"]',
    '[class*="add-to-basket"]',
    '[class*="addToBasket"]',
    '[data-qa="add-to-cart"]',
    'button[class*="btn-add"]',
  ];

  for (const sel of addSelectors) {
    const btn = document.querySelector(sel);
    if (btn) {
      btn.click();
      await sleep(500);
      return true;
    }
  }

  return false;
}

async function run() {
  await sleep(4000); // BigBasket needs more load time

  const data = await chrome.storage.local.get("sg_cart");
  const cart = data.sg_cart;

  if (!cart || cart.length === 0) return;

  for (const item of cart) {
    console.log(`Smart Grocery BigBasket: adding ${item.name}`);
    const success = await searchAndAdd(item.name);

    chrome.runtime.sendMessage({
      type: "BIGBASKET_PROGRESS",
      item: {
        name: item.name,
        status: success ? "added" : "not_found",
      },
    });

    await sleep(2000);
  }

  chrome.runtime.sendMessage({ type: "BIGBASKET_DONE" });
}

run();