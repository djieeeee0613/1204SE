const routes = {
  "/": { title: "產品展示", render: renderProductsPage },
  "/index.html": { title: "產品展示", render: renderProductsPage },
  "/inquiry": { title: "客戶詢價", render: renderInquiryPage },
  "/admin": { title: "後台管理", render: renderAdminPage },
};

function renderRoute() {
  const path = window.location.pathname;
  const route = routes[path];
  const navPath = path === "/index.html" ? "/" : path;

  document.querySelectorAll("[data-nav]").forEach((a) => {
    a.classList.toggle("active", a.dataset.nav === navPath);
  });

  if (!route) {
    document.title = "找不到頁面 | Aero 產品平台";
    document.getElementById("app").innerHTML = `
      <section class="box"><h2>找不到頁面</h2><p><a href="/" data-link>回到產品展示</a></p></section>
    `;
    return;
  }

  document.title = `${route.title} | Aero 產品平台`;
  route.render();
}

function navigateTo(url) {
  if (url === window.location.pathname + window.location.search) return;
  history.pushState(null, "", url);
  renderRoute();
  window.scrollTo(0, 0);
}

document.addEventListener("click", (e) => {
  const link = e.target.closest("a[data-link]");
  if (!link) return;
  if (e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0) return;
  e.preventDefault();
  navigateTo(link.getAttribute("href"));
});

window.addEventListener("popstate", renderRoute);

document.addEventListener("DOMContentLoaded", () => {
  renderUserPanel();
  renderRoute();
});
