var express = require("express");
var router = express.Router();

var dashboardDanielController = require("../controllers/dashboardDanielController");

router.get("/kpis", function (req, res) {
    dashboardDanielController.obterKpisGlobais(req, res);
});

router.get("/chamados-diarios", function (req, res) {
    dashboardDanielController.obterChamadosDiarios(req, res);
});

router.get("/evolucao-mttr", function (req, res) {
    dashboardDanielController.obterEvolucaoMttr(req, res);
});

router.get("/ranking-incidentes", function (req, res) {
    dashboardDanielController.obterRankingIncidentes(req, res);
});

router.get("/mttr-severidade", function (req, res) {
    dashboardDanielController.obterMttrPorSeveridade(req, res);
});

router.get("/historico-saude", function (req, res) {
    dashboardDanielController.obterHistoricoSaudeColeta(req, res);
});

router.get("/relatorio-carteira", function (req, res) {
    dashboardDanielController.obterRelatorioCarteira(req, res);
});

router.get("/historico-incidentes", function (req, res) {
    dashboardDanielController.obterHistoricoIncidentes(req, res);
});

router.get("/exportar-pdf", function (req, res) {
    dashboardDanielController.exportarRelatorioPdf(req, res);
});

module.exports = router;
