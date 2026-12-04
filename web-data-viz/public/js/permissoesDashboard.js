(function () {
    function normalizarCargo(cargo) {
        return String(cargo || "")
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .trim()
            .toLowerCase();
    }

    var cargo = normalizarCargo(sessionStorage.CARGO_USUARIO);
    if (!cargo) return;

    var ehAdminMagnaSync = cargo.includes("administrac") || cargo.includes("administrador");
    var ehGerente = !ehAdminMagnaSync && (cargo.includes("gerente") || cargo.includes("gestor"));
    var ehTecnicoOuAnalista = !ehAdminMagnaSync && !ehGerente && (cargo.includes("analista") || cargo.includes("tecnico"));
    var pagina = window.location.pathname.split("/").pop() || "";

    // Bloqueia acesso direto por URL entre Admin MagnaSync e demais perfis
    if (ehAdminMagnaSync && pagina !== "dashboardDaniel.html") {
        window.location.replace("./dashboardDaniel.html");
        return;
    }

    if (!ehAdminMagnaSync && pagina === "dashboardDaniel.html") {
        window.location.replace("./dashboard.html");
        return;
    }

    function bloquearCadastroParaNaoGerente() {
        if (ehGerente || ehAdminMagnaSync || pagina !== "dashboard.html") return;
        if (window.location.hash === "#cadastro") {
            if (typeof window.switchView === "function") {
                window.switchView("overview");
            } else {
                window.location.hash = "overview";
            }
        }
    }

    function definirDisplayLinks(seletores, display) {
        for (var i = 0; i < seletores.length; i++) {
            var links = document.querySelectorAll(seletores[i]);
            for (var j = 0; j < links.length; j++) {
                links[j].style.display = display;
            }
        }
    }

    function exibirHospitalTopbar() {
        var nomeHospital = String(sessionStorage.NOME_HOSPITAL || "").replace(/_/g, " ").trim();
        if (!nomeHospital) return;

        var labels = document.querySelectorAll(".dash-topbar .unit-badge small");
        for (var i = 0; i < labels.length; i++) {
            if (labels[i].textContent.trim() === "Servidor PACS Monitorado") {
                labels[i].textContent = nomeHospital + " · Servidor PACS Monitorado";
            }
        }
    }

    function aplicarPermissoesSidebar() {
        if (ehAdminMagnaSync) return;
        exibirHospitalTopbar();

        if (ehGerente) {
            definirDisplayLinks([
                '.sidebar-nav a[href*="dashboardCpu.html"]',
                '.sidebar-nav a[href*="dashboardpedro.html"]',
                '.sidebar-nav a[href*="dashboard-rede.html"]',
                '.sidebar-nav a[href*="dashboardDisco.html"]',
                '.sidebar-nav a[href*="dashboardAndre.html"]',
                '.sidebar-nav a[href="#cadastro"]',
                '.sidebar-nav a[href*="dashboard.html#cadastro"]'
            ], "flex");
        } else if (ehTecnicoOuAnalista || !ehGerente) {
            definirDisplayLinks([
                '.sidebar-nav a[href*="dashboardCpu.html"]',
                '.sidebar-nav a[href*="dashboardpedro.html"]',
                '.sidebar-nav a[href*="dashboard-rede.html"]',
                '.sidebar-nav a[href*="dashboardDisco.html"]',
                '.sidebar-nav a[href*="dashboardAndre.html"]'
            ], "flex");
            definirDisplayLinks([
                '.sidebar-nav a[href="#cadastro"]',
                '.sidebar-nav a[href*="dashboard.html#cadastro"]'
            ], "none");
            bloquearCadastroParaNaoGerente();
        }
    }

    window.addEventListener("hashchange", bloquearCadastroParaNaoGerente);
    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", aplicarPermissoesSidebar);
    } else {
        aplicarPermissoesSidebar();
    }
})();
