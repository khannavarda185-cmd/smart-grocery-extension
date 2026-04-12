Smart Grocery — Chrome Extension

Automatically adds ingredients from the [Smart Grocery app](https://github.com/khannavarda185-cmd/ai-grocery-shopper) to your Blinkit cart.

The problem it solves

Indian quick commerce apps — Blinkit, Instamart, Zepto — don't expose public APIs for adding items to cart. Every third-party grocery tool in India hits this wall and resorts to "here's a search link, go add it yourself."

This extension removes that last manual step. It runs inside the actual Blinkit tab and automates the search and add-to-cart flow for every ingredient in your Smart Grocery cart.



How it works

User clicks Sends cart via Clears old state, "Send to Extension" chrome.runtime sets fresh cart, .sendMessage() reloads Blinkit tab. For each ingredient: 
1. Click search bar overlay
2. Type ingredient slowly (triggers React state) 
3. Score suggestions → click best match 
4. Wait for results page 
5. Score every product → click best match's add button 6. Navigate home, repeat

---

The similarity scoring approach

The naive approach — click the first result — fails on Blinkit because sponsored and popular items outrank literal matches.

Searching "onion" returns suggestions like "Onion Pakoda", "Onion Rings", "White Onion". The results page shows "Garden Onion Pakoda Namkeen" as the first add button.

The extension uses a scoring function at two levels:

Level 1 — Suggestion scoring
"Onion" → score 1.00 ← clicked 
"Onion rings" → score 0.90
"White onion" → score 0.85 
"Small onion" → score 0.70 
"Sambhar onion" → score 0.70

Level 2 — Product scoring on results page
"Fresh Onion 500g" → score 0.90 ← add button clicked 
"Garden Onion Pakoda Namkeen" → score 0.30 
"Onion Flavoured Chips" → score 0.25

Scoring rules in order: exact match (1.0) >  starts with ingredient (0.9) > ingredient starts with suggestion (0.85) > all words match (0.8) > first word matches (0.7) > contains ingredient (0.6) > partial word overlap (0–0.5).
