function render() {
  chrome.storage.local.get(
    ["sg_cart", "sg_status", "sg_progress_blinkit"],
    (data) => {
      const root = document.getElementById("root");
      const cart = data.sg_cart || [];
      const status = data.sg_status || "idle";
      const blinkitProgress = data.sg_progress_blinkit || [];

      if (status === "idle" || cart.length === 0) {
        root.innerHTML = `
          <div class="status-idle">
            No cart received yet.<br/>
            Go to your Smart Grocery app,<br/>
            build a cart and click<br/>
            <strong>"Send to Extension"</strong>.
          </div>`;
        return;
      }

      const addedCount = blinkitProgress.filter(p => p.status === "added").length;
      const totalCount = cart.length;

      function renderItems(progress, cart) {
        return cart.map((item) => {
          const found = progress.find((p) => p.name === item.name);
          const badge = !found
            ? `<span class="badge badge-pending">adding...</span>`
            : found.status === "added"
            ? `<span class="badge badge-added">✓ added</span>`
            : `<span class="badge badge-notfound">not found</span>`;
          return `<div class="item-row"><span>${item.name}</span>${badge}</div>`;
        }).join("");
      }

      root.innerHTML = `
        <div class="store-section">
          <div class="store-title">
            ⚡ Blinkit
            <span style="margin-left:auto;font-size:0.75rem;font-weight:400;color:#888">
              ${addedCount}/${totalCount} added
            </span>
          </div>
          ${renderItems(blinkitProgress, cart)}
        </div>
        <button class="clear-btn" id="clear-btn">Clear & Reset</button>
      `;

      document.getElementById("clear-btn").addEventListener("click", () => {
        chrome.storage.local.set({
          sg_cart: [],
          sg_status: "idle",
          sg_progress_blinkit: [],
          sg_blinkit_index: 0,
          sg_blinkit_done: false,
        });
        render();
      });
    }
  );
}

render();
setInterval(render, 1000);