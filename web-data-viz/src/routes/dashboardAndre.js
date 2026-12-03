var express = require("express");
var router = express.Router();

var dashboardAndreController = require("../controllers/dashboardAndreController");

// KPIs
router.get("/kpi/criticidade", function (req, res) {
    dashboardAndreController.indiceCriticidade(req, res);
});

router.get("/kpi/componenteCritico", function (req, res) {
    dashboardAndreController.componenteCritico(req, res);
});

router.get("/kpi/reincidencia", function (req, res) {
    dashboardAndreController.taxaReincidencia(req, res);
});

router.get("/kpi/topOfensor", function (req, res) {
    dashboardAndreController.topOfensor(req, res);
});

// Gráficos
router.get("/graficos/porTurno", function (req, res) {
    dashboardAndreController.alertasPorTurno(req, res);
});

router.get("/graficos/porComponente", function (req, res) {
    dashboardAndreController.alertasPorComponente(req, res);
});

// Tabela de incidentes recentes
router.get("/incidentes", function (req, res) {
    dashboardAndreController.filaIncidentes(req, res);
});

// Relatório consolidado em PDF (download ou envio ao Slack)
router.get("/relatorio/pdf", function (req, res) {
    dashboardAndreController.baixarRelatorioPdf(req, res);
});

router.post("/relatorio/slack", function (req, res) {
    dashboardAndreController.enviarRelatorioSlack(req, res);
});

module.exports = router;
