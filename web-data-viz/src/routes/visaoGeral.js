var express = require("express");
var router = express.Router();

var visaoGeralController = require("../controllers/visaoGeralController");

router.get("/ultimoIncidente/:id_equipamento", function(req, res){
    visaoGeralController.ultimoIncidente(req, res);
});

router.get("/qtdAlertas/:id_equipamento", function(req, res){
    visaoGeralController.qtdAlertas(req, res);
});

router.get("/usoCpu/:id_equipamento", function(req, res){
    visaoGeralController.usoCpu(req, res);
});

router.get("/usoRam/:id_equipamento", function(req, res){
    visaoGeralController.usoRam(req, res);
});

router.get("/usoDisco/:id_equipamento", function(req, res){
    visaoGeralController.usoDisco(req, res);
});

router.get("/trafegoRede/:id_equipamento", function(req, res){
    visaoGeralController.trafegoRede(req, res);
});


router.post("/gerarRelatorio/:id_equipamento", function(req, res) {
    visaoGeralController.gerarRelatorio(req, res);
});

module.exports = router;