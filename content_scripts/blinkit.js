function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitForElement(selector, timeout = 10000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    const el = document.querySelector(selector);
    if (el) return el;
    await sleep(300);
  }
  return null;
}

function similarity(suggestion, ingredient) {
  const s = suggestion.toLowerCase().trim();
  const ing = ingredient.toLowerCase().trim();
  if (s === ing) return 1.0;
  if (s.startsWith(ing + " ")) return 0.95;
  if (s.startsWith(ing)) return 0.9;
  if (ing.startsWith(s)) return 0.85;
  const ingWords = ing.split(" ");
  const allWordsMatch = ingWords.every(w => s.includes(w));
  if (allWordsMatch) return 0.8;
  const firstWord = ing.split(" ")[0];
  if (s.split(" ")[0] === firstWord) return 0.7;
  if (s.includes(ing)) return 0.6;
  const matchCount = ingWords.filter(w => s.includes(w)).length;
  return matchCount / ingWords.length * 0.5;
}

async function searchAndAdd(itemName) {
  console.log(`SG: ── starting "${itemName}" ──`);

  // Step 1 — click fake search bar
  const fakeBar = document.querySelector('[class*="SearchBar__PlaceholderContainer"]');
  if (fakeBar) {
    fakeBar.click();
    await sleep(1500);
  }

  // Step 2 — find real input
  const realInput = await waitForElement('input', 5000);
  console.log(`SG: input found: ${!!realInput}`);
  if (!realInput) return false;

  // Step 3 — type slowly
  realInput.focus();
  realInput.value = "";
  realInput.dispatchEvent(new Event("input", { bubbles: true }));
  await sleep(500);

  for (const char of itemName) {
    realInput.value += char;
    realInput.dispatchEvent(new Event("input", { bubbles: true }));
    await sleep(100);
  }

  console.log(`SG: typed "${itemName}", waiting for suggestions...`);

  // Step 4 — wait for suggestions
  let suggestionContainer = null;
  for (let i = 0; i < 12; i++) {
    await sleep(500);
    const el = document.querySelector('.tw-grid.tw-grid-cols-12');
    if (el) {
      const children = Array.from(el.children).filter(c => {
        const t = c.innerText?.trim();
        return t && t.length > 0 && t.length < 60 && !t.includes('\n');
      });
      console.log(`SG: attempt ${i+1} — container found, valid children: ${children.length}`);
      if (children.length > 0) {
        suggestionContainer = el;
        break;
      }
    } else {
      console.log(`SG: attempt ${i+1} — no container`);
    }
  }

  if (!suggestionContainer) {
    console.log("SG: no suggestions — pressing Enter");
    realInput.dispatchEvent(new KeyboardEvent("keydown", {
      key: "Enter", keyCode: 13, bubbles: true,
    }));
  } else {
    // Step 5 — score suggestions and click best
    const children = Array.from(suggestionContainer.children).filter(c => {
      const t = c.innerText?.trim();
      return t && t.length > 0 && t.length < 60 && !t.includes('\n');
    });

    let best = null;
    let bestScore = -1;

    children.forEach(el => {
      const text = el.innerText?.trim();
      if (!text) return;
      const score = similarity(text, itemName);
      console.log(`  SG: suggestion "${text}" → score ${score.toFixed(2)}`);
      if (score > bestScore) {
        bestScore = score;
        best = { el, text, score };
      }
    });

    if (best) {
      console.log(`SG: clicking suggestion "${best.text}" score=${best.score.toFixed(2)}`);
      best.el.click();
    }
  }

  // Wait for results page to load
  await sleep(4000);

  // Step 6 — find ALL add buttons and score their product names
  console.log("SG: scoring product results...");
  const addButtons = document.querySelectorAll('[class*="tw-bg-green-050"]');
  console.log(`SG: found ${addButtons.length} add buttons`);

  let bestProduct = null;
  let bestProductScore = -1;

  addButtons.forEach((btn, i) => {
    // Walk up 2 levels to get product container
    const productContainer = btn?.parentElement?.parentElement;
    if (!productContainer) return;

    // Find all short non-price text nodes in the container
    const textNodes = Array.from(productContainer.querySelectorAll('*')).filter(el => {
      const t = el.innerText?.trim();
      return t &&
        t.length > 2 &&
        t.length < 100 &&
        !t.includes('₹') &&
        !t.includes('ADD') &&
        !t.includes('\n') &&
        el.children.length === 0;
    });

    if (textNodes.length === 0) return;

    // Use the longest text node as the product name (most descriptive)
    const productName = textNodes.reduce((a, b) =>
      a.innerText.length > b.innerText.length ? a : b
    ).innerText.trim();

    const score = similarity(productName, itemName);
    console.log(`  SG: product ${i} "${productName}" → score ${score.toFixed(2)}`);

    if (score > bestProductScore) {
      bestProductScore = score;
      bestProduct = { btn, productName, score };
    }
  });

  if (bestProduct) {
    console.log(`SG: best product "${bestProduct.productName}" score=${bestProduct.score.toFixed(2)}`);
    bestProduct.btn.click();
    console.log(`SG: ✓ added "${itemName}"`);
    await sleep(1000);
    return true;
  }

  // Fallback — click first add button
  const fallbackBtn = document.querySelector('[class*="tw-bg-green-050"]');
  if (fallbackBtn) {
    console.log("SG: fallback — clicking first add button");
    fallbackBtn.click();
    await sleep(800);
    return true;
  }

  console.log(`SG: ✗ could not add "${itemName}"`);
  return false;
}

async function run() {
  console.log("SG: blinkit.js loaded, waiting 5s...");
  await sleep(5000);

  // Log everything in storage so we can see what's there
  const everything = await chrome.storage.local.get(null);
  console.log("SG: full storage:", JSON.stringify(everything));

  const data = await chrome.storage.local.get([
    "sg_cart",
    "sg_blinkit_index", 
    "sg_blinkit_done",
  ]);

  const cart = data.sg_cart;
  const currentIndex = data.sg_blinkit_index || 0;
  const alreadyDone = data.sg_blinkit_done || false;

  console.log("SG: state:", { cartLength: cart?.length, index: currentIndex, done: alreadyDone });

  // Stop conditions
  if (alreadyDone) { console.log("SG: done flag set, stopping"); return; }
  if (!cart || cart.length === 0) { console.log("SG: no cart, stopping"); return; }
  if (currentIndex >= cart.length) {
    console.log("SG: all items complete!");
    // Set done BEFORE any navigation
    await chrome.storage.local.set({ sg_blinkit_done: true });
    await sleep(200);
    chrome.runtime.sendMessage({ type: "BLINKIT_DONE" });
    return;
  }

  const item = cart[currentIndex];
  console.log(`SG: item ${currentIndex + 1}/${cart.length} — "${item.name}"`);

  const success = await searchAndAdd(item.name);

  chrome.runtime.sendMessage({
    type: "BLINKIT_PROGRESS",
    item: { name: item.name, status: success ? "added" : "not_found" },
  });

  // Increment index BEFORE navigating
  await chrome.storage.local.set({ sg_blinkit_index: currentIndex + 1 });
  console.log(`SG: index saved as ${currentIndex + 1}, navigating home...`);
  await sleep(800);

  window.location.href = "https://blinkit.com/";
}

run();