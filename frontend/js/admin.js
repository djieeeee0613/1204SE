function renderAdminPage() {
  const app = document.getElementById("app");

  if (!isAdmin()) {
    app.innerHTML = `
      <section class="box">
        <h2>後台管理</h2>
        <p class="notice-warn">此頁面僅限管理員使用，請先在右上角以 jack 或 merry 帳號登入。</p>
      </section>
    `;
    return;
  }

  app.innerHTML = `
    <section class="box">
      <h2>商品定價與上下架管理</h2>
      <p class="muted">調整商品定價或切換上架狀態，儲存後立即生效；已下架商品不會出現在前台與詢價選單。</p>
      <div class="table-wrap">
        <table>
          <thead>
            <tr><th>編號</th><th>產品名稱</th><th>分類</th><th>目前狀態</th><th>定價 (NT$)</th><th>操作</th></tr>
          </thead>
          <tbody id="admin-products-tbody"><tr><td colspan="6">載入中...</td></tr></tbody>
        </table>
      </div>
    </section>

    <section class="box">
      <h2>客戶詢價單管理</h2>
      <div class="table-wrap">
        <table>
          <thead>
            <tr><th>單號</th><th>客戶 / 單位</th><th>產品 / 數量</th><th>預估總金額</th><th>狀態</th><th>回覆內容</th><th>儲存</th></tr>
          </thead>
          <tbody id="admin-inquiries-tbody"><tr><td colspan="7">載入中...</td></tr></tbody>
        </table>
      </div>
      <span id="admin-message"></span>
    </section>
  `;

  document.getElementById("admin-products-tbody").addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-action]");
    if (!btn) return;
    if (btn.dataset.action === "price") savePrice(btn.dataset.id);
    if (btn.dataset.action === "toggle") toggleActive(btn.dataset.id, btn.dataset.next === "true");
  });
  document.getElementById("admin-inquiries-tbody").addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-reply]");
    if (btn) saveInquiryReply(Number(btn.dataset.reply));
  });

  loadAdminProducts().catch((err) => showAdminMessage(`載入商品失敗：${err.message}`, true));
  loadAdminInquiries().catch((err) => showAdminMessage(`載入詢價單失敗：${err.message}`, true));
}

function showAdminMessage(text, isError) {
  const msg = document.getElementById("admin-message");
  if (!msg) return;
  msg.className = isError ? "error-text" : "ok-text";
  msg.textContent = text;
}

async function loadAdminProducts() {
  const tbody = document.getElementById("admin-products-tbody");
  const products = await apiGet("/api/products");
  if (!document.getElementById("admin-products-tbody")) return;

  tbody.innerHTML = products
    .map(
      (p) => `
      <tr>
        <td>${escapeHtml(p.id)}</td>
        <td>${escapeHtml(p.name)}</td>
        <td>${escapeHtml(p.category)}</td>
        <td>${p.is_active ? '<span class="badge-on">上架中</span>' : '<span class="badge-off">已下架</span>'}</td>
        <td><input type="number" id="price-${escapeHtml(p.id)}" value="${p.price}" min="0" step="1" class="price-input" /></td>
        <td class="actions">
          <button type="button" data-action="price" data-id="${escapeHtml(p.id)}">更新定價</button>
          <button type="button" data-action="toggle" data-id="${escapeHtml(p.id)}" data-next="${!p.is_active}">
            ${p.is_active ? "設為下架" : "重新上架"}
          </button>
        </td>
      </tr>
    `
    )
    .join("");
}

async function savePrice(productId) {
  const price = Math.floor(Number(document.getElementById(`price-${productId}`).value));
  if (!Number.isFinite(price) || price < 0) {
    alert("定價必須是 0 以上的整數");
    return;
  }
  try {
    await apiSend("PATCH", `/api/products/${encodeURIComponent(productId)}`, { price });
    alert(`已更新 ${productId} 定價為 ${formatPrice(price)}`);
    loadAdminProducts();
  } catch (err) {
    alert(`更新定價失敗：${err.message}`);
  }
}

async function toggleActive(productId, nextActive) {
  try {
    await apiSend("PATCH", `/api/products/${encodeURIComponent(productId)}`, { is_active: nextActive });
    alert(`已將 ${productId} 狀態改為：${nextActive ? "上架中" : "已下架"}`);
    loadAdminProducts();
  } catch (err) {
    alert(`切換上下架失敗：${err.message}`);
  }
}

const STATUS_OPTIONS = ["待處理", "報價中", "已回覆", "已結案"];

async function loadAdminInquiries() {
  const tbody = document.getElementById("admin-inquiries-tbody");
  const rows = await apiGet("/api/inquiries");
  if (!document.getElementById("admin-inquiries-tbody")) return;

  if (!rows.length) {
    tbody.innerHTML = '<tr><td colspan="7">目前沒有詢價單。</td></tr>';
    return;
  }

  tbody.innerHTML = rows
    .map(
      (r) => `
      <tr>
        <td>#${r.id}</td>
        <td>${escapeHtml(r.customer_name)}<br /><span class="muted">${escapeHtml(r.company)}</span><br /><span class="muted">${escapeHtml(r.email)}</span></td>
        <td>${escapeHtml(r.product_name)}<br />數量：${r.quantity}</td>
        <td>${formatPrice(r.estimated_total)}</td>
        <td>
          <select id="status-${r.id}">
            ${STATUS_OPTIONS.map((s) => `<option value="${s}" ${r.status === s ? "selected" : ""}>${s}</option>`).join("")}
          </select>
        </td>
        <td><textarea id="reply-${r.id}" rows="2" class="reply-input">${escapeHtml(r.admin_reply || "")}</textarea></td>
        <td><button type="button" data-reply="${r.id}">儲存回覆</button></td>
      </tr>
    `
    )
    .join("");
}

async function saveInquiryReply(inquiryId) {
  const status = document.getElementById(`status-${inquiryId}`).value;
  const admin_reply = document.getElementById(`reply-${inquiryId}`).value.trim();
  try {
    await apiSend("PATCH", `/api/inquiries/${inquiryId}`, { status, admin_reply });
    showAdminMessage(`已更新詢價單 #${inquiryId}`, false);
    loadAdminInquiries();
  } catch (err) {
    showAdminMessage(`更新詢價單失敗：${err.message}`, true);
  }
}
