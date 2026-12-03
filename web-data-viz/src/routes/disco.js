var express = require("express");
var router = express.Router();

var discoController = require("../controllers/discoController");

router.get("/servidores", function (req, res) {
    discoController.listarResumoServidores(req, res);
});

router.get("/servidor/:idEquipamento", function (req, res) {
    discoController.obterDetalhesServidor(req, res);
});

router.post("/exportar-slack", function (req, res) {
    discoController.exportarRelatorioSlack(req, res);
});

module.exports = router;