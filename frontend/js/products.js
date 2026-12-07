const productFilter = { category: "全部", keyword: "" };
let draftItems = readStorage("aero_draft", []);

function renderProductsPage() {
  const app = document.getElementById("app");
  app.innerHTML = `
    <section class="box">
      <h2>Aero 新品規格與篩選</h2>
      <div class="filter-row">
        <label>
          分類：
          <select id="category-select">
            <option value="全部">全部</option>
            <option value="輸入裝置">輸入裝置</option>
            <option value="簡報配件">簡報配件</option>
            <option value="儲存裝置">儲存裝置</option>
            <option value="音訊裝置">音訊裝置</option>
            <option value="電腦主機">電腦主機</option>
          </select>
        </label>
        <label>
          關鍵字：
          <input type="text" id="keyword-input" placeholder="輸入產品名稱或規格..." />
        </label>
        <button type="button" id="btn-search">篩選</button>
      </div>
      <div id="product-grid" class="product-grid">載入中...</div>
    </section>

    <section class="box">
      <h2>詢價暫存清單</h2>
      <ul id="draft-list"></ul>
      <button type="button" id="btn-clear-draft">清空暫存清單</button>
    </section>
  `;

  const categorySelect = document.getElementById("category-select");
  const keywordInput = document.getElementById("keyword-input");
  categorySelect.value = productFilter.category;
  keywordInput.value = productFilter.keyword;

  categorySelect.addEventListener("change", loadProducts);
  document.getElementById("btn-search").addEventListener("click", loadProducts);
  keywordInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") loadProducts();
  });
  document.getElementById("btn-clear-draft").addEventListener("click", () => {
    draftItems = [];
    saveDraft();
  });
  document.getElementById("product-grid").addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-add]");
    if (btn) addToDraft(btn.dataset.add);
  });

  renderDraftList();
  loadProducts();
}

let shownProducts = [];

async function loadProducts() {
  productFilter.category = document.getElementById("category-select").value;
  productFilter.keyword = document.getElementById("keyword-input").value.trim();

  const params = new URLSearchParams();
  params.set("active_only", "true");
  if (productFilter.category !== "全部") params.set("category", productFilter.category);
  if (productFilter.keyword) params.set("keyword", productFilter.keyword);

  const grid = document.getElementById("product-grid");
  grid.textContent = "載入中...";

  try {
    shownProducts = await apiGet(`/api/products?${params.toString()}`);
    if (!document.getElementById("product-grid")) return;

    if (!shownProducts.length) {
      grid.innerHTML = "<p>找不到符合條件的產品。</p>";
      return;
    }

    grid.innerHTML = shownProducts
      .map(
        (p) => `
        <div class="product-card">
          <img src="${escapeHtml(p.image_url)}" alt="${escapeHtml(p.name)}" />
          <h3>${escapeHtml(p.name)}</h3>
          <div class="muted">編號：${escapeHtml(p.id)} ｜ 分類：${escapeHtml(p.category)}</div>
          <p>${escapeHtml(p.specs)}</p>
          <div class="price-text">${formatPrice(p.price)}</div>
          <div class="card-actions">
            <button type="button" data-add="${escapeHtml(p.id)}">加入暫存清單</button>
            <a class="button-link" href="/inquiry?product=${encodeURIComponent(p.id)}" data-link>立即詢價</a>
          </div>
        </div>
      `
      )
      .join("");
  } catch (err) {
    grid.innerHTML = `<p class="error-text">載入產品失敗：${escapeHtml(err.message)}</p>`;
  }
}

function addToDraft(id) {
  const product = shownProducts.find((p) => p.id === id);
  if (!product) return;
  draftItems.push({ id: product.id, name: product.name, price: Number(product.price) });
  saveDraft();
}

function saveDraft() {
  writeStorage("aero_draft", draftItems);
  renderDraftList();
}

function renderDraftList() {
  const ul = document.getElementById("draft-list");
  if (!ul) return;
  if (!draftItems.length) {
    ul.innerHTML = '<li class="muted">尚未加入任何產品</li>';
    return;
  }
  ul.innerHTML = draftItems
    .map(
      (item, idx) =>
        `<li>#${idx + 1} [${escapeHtml(item.id)}] ${escapeHtml(item.name)} - ${formatPrice(item.price)}
         <a href="/inquiry?product=${encodeURIComponent(item.id)}" data-link>詢價</a></li>`
    )
    .join("");
}
