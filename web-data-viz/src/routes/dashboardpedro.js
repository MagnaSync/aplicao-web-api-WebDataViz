var express = require("express");
var router = express.Router();

var dashboardpedroController = require("../controllers/dashboardpedroController");
var relatorioPedroController = require("../controllers/relatorioPedroController");

// Sem nenhuma validação de usuário/cargo: as rotas são abertas.
router.get("/servidores", dashboardpedroController.listarServidores);
router.get("/ram/:equipamentoId", dashboardpedroController.dadosRam);
// Emite o relatório em PDF e envia para o canal do Slack
router.post("/relatorio/:equipamentoId", relatorioPedroController.emitirRelatorio);

module.exports = router;