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

    var ehGerente = cargo.includes("gerente") || cargo.includes("gestor") || cargo.includes("administrac") || cargo.includes("administrador");
    var ehAnalista = cargo.includes("analista");
    var pagina = window.location.pathname.split("/").pop() || "";

    var paginasAnalista = ["dashboardCpu.html", "dashboardpedro.html", "dashboard-rede.html"];
    var paginasGerente = ["dashboardDisco.html"];

    // Bloqueia acesso direto por URL a páginas de outro cargo
    if (ehGerente && paginasAnalista.indexOf(pagina) !== -1) {
        window.location.replace("./dashboard.html");
        return;
    }

    if (ehAnalista && paginasGerente.indexOf(pagina) !== -1) {
        window.location.replace("./dashboard.html");
        return;
    }

    function bloquearCadastroParaAnalista() {
        if (!ehAnalista || pagina !== "dashboard.html") return;
        if (window.location.hash === "#cadastro") {
            if (typeof window.switchView === "function") {
                window.switchView("overview");
            } else {
                window.location.hash = "overview";
            }
        }
    }

    function ocultarLinks(seletores) {
        for (var i = 0; i < seletores.length; i++) {
            var links = document.querySelectorAll(seletores[i]);
            for (var j = 0; j < links.length; j++) {
                links[j].style.display = "none";
            }
        }
    }

    function aplicarPermissoesSidebar() {
        if (ehGerente) {
            ocultarLinks([
                '.sidebar-nav a[href*="dashboardCpu.html"]',
                '.sidebar-nav a[href*="dashboardpedro.html"]',
                '.sidebar-nav a[href*="dashboard-rede.html"]'
            ]);
        } else if (ehAnalista) {
            ocultarLinks([
                '.sidebar-nav a[href*="dashboardDisco.html"]',
                '.sidebar-nav a[href="#cadastro"]',
                '.sidebar-nav a[href*="dashboard.html#cadastro"]'
            ]);
            bloquearCadastroParaAnalista();
        }
    }

    window.addEventListener("hashchange", bloquearCadastroParaAnalista);
    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", aplicarPermissoesSidebar);
    } else {
        aplicarPermissoesSidebar();
    }
})();
