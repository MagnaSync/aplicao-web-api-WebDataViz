var express = require("express");
var router = express.Router();

var dashboardpedroController = require("../controllers/dashboardpedroController");

// Sem nenhuma validação de usuário/cargo: as rotas são abertas.
router.get("/servidores", dashboardpedroController.listarServidores);
router.get("/ram/:equipamentoId", dashboardpedroController.dadosRam);

module.exports = router;