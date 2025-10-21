const API_BASE = "http://113.161.151.124:8180/manager";

/** Hàm tiện ích chung **/
const truncate = (str, max = 20) => (str?.length > max ? str.slice(0, max) + "..." : str);
const jsonFetch = async (url, options = {}) => {
  const res = await fetch(url, options);
  if (!res.ok) throw new Error(`Fetch failed: ${res.status}`);
  return res.json();
};

/** Tải danh sách service **/
async function loadServices() {
  const tableBody = document.getElementById("service-list");
  tableBody.innerHTML = `<tr><td colspan="6" style="text-align:center;">Đang tải...</td></tr>`;

  try {
    const services = await jsonFetch(`${API_BASE}/services`);
    tableBody.innerHTML = "";

    for (const service of services) {
      const row = document.createElement("tr");
      row.innerHTML = `
        <td><span class="status-dot ${service.is_running ? "running" : "stopped"}"></span></td>
        <td title="${service.name}">${truncate(service.name)}</td>
        <td title="${service.id || "-"}">${truncate(service.id || "-")}</td>
        <td>${service.execute_directory || "-"}</td>
        <td>-</td>
        <td>${service.is_running ? "Running" : "Stopped"}</td>
      `;
      row.addEventListener("click", () => showServiceDetails(service));
      tableBody.appendChild(row);
    }
  } catch (err) {
    console.error("Lỗi tải danh sách service:", err);
    tableBody.innerHTML = `<tr><td colspan="6" style="color:red;">Không thể tải danh sách service</td></tr>`;
  }
}

/** Lấy metrics cho service **/
async function getMetrics(serviceId) {
  try {
    return await jsonFetch(`${API_BASE}/metrics`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ service_id: serviceId }),
    });
  } catch (err) {
    console.warn("Không thể tải metrics:", err);
    return { cpu_percent: 0, ram_usage: 0, uptime: 0 };
  }
}

/** Render chi tiết service **/
async function showServiceDetails(service) {
  const detailsPanel = document.getElementById("service-details");
  detailsPanel.innerHTML = `<p style="text-align:center;">Đang tải chi tiết...</p>`;

  const metrics = await getMetrics(service.id);

  detailsPanel.innerHTML = `
    <div class="service-info-layout">
      <div class="info-card">
        <h3>Thông tin Service</h3>
        <p><b>ID:</b> ${service.id}</p>
        <p><b>Tên:</b> ${service.name}</p>
        <p><b>Trạng thái:</b> ${service.is_running ? "Đang chạy 🟢" : "Đã dừng 🔴"}</p>
      </div>
      <div class="info-card">
        <h3>Thông tin Mạng</h3>
        <p><b>IP:</b> 192.168.1.1</p>
        <p><b>Port:</b> 8080</p>
      </div>
      <div class="info-card">
        <h3>Thông số Hệ thống</h3>
        <p><b>CPU:</b> ${metrics.cpu_percent}%</p>
        <p><b>RAM:</b> ${metrics.ram_usage} MB</p>
        <p><b>Uptime:</b> ${metrics.uptime}</p>
      </div>
    </div>

    <div class="service-detail-box">
      <div class="top-row">
        <div class="box name">
          <label>Name</label>
          <div>${service.cmd?.name || "-"}</div>
        </div>
        <div class="box args">
          <label>Args</label>
          <div>${service.cmd?.args?.join(" ") || "-"}</div>
        </div>
      </div>
      <div class="bottom-row">
        <label>Execute Directory</label>
        <div>${service.execute_directory || "-"}</div>
      </div>
    </div>

    <div class="action-buttons">
      <button class="run">Run</button>
      <button class="stop">Stop</button>
      <button class="logs">Edit</button>
      <button class="console">Delete</button>
    </div>
  `;

  // Gắn sự kiện nút
  bindActionButtons(service);
}

/** Xử lý các nút hành động **/
function bindActionButtons(service) {
  const detailsPanel = document.getElementById("service-details");
  const runBtn = detailsPanel.querySelector(".run");
  const stopBtn = detailsPanel.querySelector(".stop");

  const handleAction = async (endpoint, successMsg, errorMsg) => {
    try {
      await jsonFetch(`${API_BASE}/${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ service_id: service.id }),
      });
      alert(successMsg);
      await loadServices();
      await showServiceDetails(service);
    } catch {
      alert(errorMsg);
    }
  };

  runBtn.addEventListener("click", () =>
    handleAction("start", "✅ Service đã được khởi động!", "❌ Không thể start service.")
  );
  stopBtn.addEventListener("click", () =>
    handleAction("stop", "🛑 Service đã được dừng!", "❌ Không thể stop service.")
  );
}


// =============================
// 🎯 Chuyển tab Terminal Panel
// =============================
document.addEventListener("DOMContentLoaded", () => {
  const tabs = document.querySelectorAll(".terminal-tab");
  const contents = document.querySelectorAll(".terminal-content");

  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      tabs.forEach((t) => t.classList.remove("active"));
      contents.forEach((c) => c.classList.remove("active"));

      tab.classList.add("active");
      document.getElementById(`${tab.dataset.tab}-tab`).classList.add("active");
    });
  });
});

/** Ghi log **/
function appendLog(type, message) {
  const logEl = document.getElementById(`${type}-log`);
  if (!logEl) return;

  const p = document.createElement("p");
  p.textContent = message;
  logEl.appendChild(p);

  // Tự động cuộn xuống cuối
  logEl.scrollTop = logEl.scrollHeight;
}

// Ví dụ:
appendLog("error", "[ERROR] Service không phản hồi");
appendLog("system", "[SYS] Service khởi động lúc 10:45:12");



/** Khởi động khi load trang **/
window.addEventListener("DOMContentLoaded", loadServices);
