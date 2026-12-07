let inquiryProducts = [];

function renderInquiryPage() {
  const app = document.getElementById("app");
  app.innerHTML = `
    <section class="box">
      <h2>產品詢價單與數量試算</h2>
      <form id="inquiry-form">
        <div class="form-group">
          <label for="customer-name">聯絡人姓名</label>
          <input type="text" id="customer-name" required placeholder="例如：王大明" />
        </div>
        <div class="form-group">
          <label for="company">公司 / 學校單位</label>
          <input type="text" id="company" required placeholder="例如：暨大資工系" />
        </div>
        <div class="form-group">
          <label for="email">聯絡 Email</label>
          <input type="email" id="email" required placeholder="name@example.com" />
        </div>
        <div class="form-group">
          <label for="product-select">詢價產品</label>
          <select id="product-select" required></select>
        </div>
        <div class="form-group">
          <label for="quantity">採購數量</label>
          <input type="number" id="quantity" min="1" step="1" value="2" required />
        </div>

        <div class="estimate-box">
          <div>單價：<span id="unit-price">NT$ 0</span></div>
          <div>固定物流處理費：${formatPrice(SHIPPING_FEE)}</div>
          <div class="estimate-total">
            <strong>預估總金額（含運）：<span id="estimated-total">NT$ 0</span></strong>
          </div>
        </div>

        <div class="form-group">
          <label for="notes">備註需求</label>
          <textarea id="notes" rows="3" placeholder="例如：交期需求、開立統編..."></textarea>
        </div>

        <button type="submit">送出詢價單</button>
        <span id="form-message"></span>
      </form>
    </section>

    <section class="box">
      <h2>詢價單狀態追蹤</h2>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>單號</th><th>客戶 / 單位</th><th>產品</th><th>數量</th>
              <th>預估總金額</th><th>狀態</th><th>業務回覆</th><th>建立時間</th>
            </tr>
          </thead>
          <tbody id="inquiry-tbody"><tr><td colspan="8">載入中...</td></tr></tbody>
        </table>
      </div>
    </section>
  `;

  document.getElementById("product-select").addEventListener("change", updateEstimate);
  document.getElementById("quantity").addEventListener("input", updateEstimate);
  document.getElementById("inquiry-form").addEventListener("submit", handleInquirySubmit);

  loadProductOptions();
  loadInquiries();
}

async function loadProductOptions() {
  const select = document.getElementById("product-select");
  try {
    inquiryProducts = await apiGet("/api/products?active_only=true");
  } catch (err) {
    select.innerHTML = `<option value="">載入失敗</option>`;
    return;
  }
  if (!document.getElementById("product-select")) return;

  select.innerHTML = inquiryProducts
    .map((p) => `<option value="${escapeHtml(p.id)}">${escapeHtml(p.id)} - ${escapeHtml(p.name)} (${formatPrice(p.price)})</option>`)
    .join("");

  const preselected = new URLSearchParams(window.location.search).get("product");
  if (preselected && inquiryProducts.some((p) => p.id === preselected)) {
    select.value = preselected;
  }
  updateEstimate();
}

function calcEstimate(unitPrice, quantity) {
  const price = Number(unitPrice);
  const qty = Math.max(1, Math.floor(Number(quantity) || 1));
  return price * qty + SHIPPING_FEE;
}

function updateEstimate() {
  const select = document.getElementById("product-select");
  const selected = inquiryProducts.find((p) => p.id === select.value);
  if (!selected) return;

  const qty = document.getElementById("quantity").value;
  const total = calcEstimate(selected.price, qty);

  document.getElementById("unit-price").textContent = formatPrice(selected.price);
  document.getElementById("estimated-total").textContent = formatPrice(total);
}

async function loadInquiries() {
  const tbody = document.getElementById("inquiry-tbody");
  let rows = [];
  try {
    rows = await apiGet("/api/inquiries");
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="8" class="error-text">${escapeHtml(err.message)}</td></tr>`;
    return;
  }
  if (!document.getElementById("inquiry-tbody")) return;

  if (!rows.length) {
    tbody.innerHTML = '<tr><td colspan="8">目前沒有詢價紀錄。</td></tr>';
    return;
  }

  tbody.innerHTML = rows
    .map(
      (r) => `
      <tr>
        <td>#${r.id}</td>
        <td>${escapeHtml(r.customer_name)}<br /><span class="muted">${escapeHtml(r.company)}</span></td>
        <td>${escapeHtml(r.product_name)} (${escapeHtml(r.product_id)})</td>
        <td>${r.quantity}</td>
        <td>${formatPrice(r.estimated_total)}</td>
        <td><strong>${escapeHtml(r.status)}</strong></td>
        <td>${r.admin_reply ? escapeHtml(r.admin_reply) : '<span class="muted">尚未回覆</span>'}</td>
        <td>${escapeHtml(r.created_at)}</td>
      </tr>
    `
    )
    .join("");
}

async function handleInquirySubmit(event) {
  event.preventDefault();
  const msg = document.getElementById("form-message");
  msg.className = "";
  msg.textContent = "送出中...";

  const productId = document.getElementById("product-select").value;
  const selected = inquiryProducts.find((p) => p.id === productId);
  const quantity = Math.floor(Number(document.getElementById("quantity").value));

  const payload = {
    customer_name: document.getElementById("customer-name").value.trim(),
    company: document.getElementById("company").value.trim(),
    email: document.getElementById("email").value.trim(),
    product_id: productId,
    quantity,
    estimated_total: selected ? calcEstimate(selected.price, quantity) : 0,
    notes: document.getElementById("notes").value.trim(),
  };

  try {
    await apiSend("POST", "/api/inquiries", payload);
    msg.className = "ok-text";
    msg.textContent = "詢價單已成功送出，我們將盡快與您聯繫！";
    document.getElementById("inquiry-form").reset();
    document.getElementById("quantity").value = "2";
    await loadProductOptions();
    loadInquiries();
  } catch (err) {
    msg.className = "error-text";
    msg.textContent = `送出失敗：${err.message}`;
    loadProductOptions();
  }
}
