// var ambiente_processo = 'producao';
var ambiente_processo = 'desenvolvimento';

var caminho_env = ambiente_processo === 'producao' ? '.env' : '.env.dev';
// Acima, temos o uso do operador ternário para definir o caminho do arquivo .env
// A sintaxe do operador ternário é: condição ? valor_se_verdadeiro : valor_se_falso

require("dotenv").config({ path: caminho_env });

var express = require("express");
var cors = require("cors");
var path = require("path");
var PORTA_APP = process.env.APP_PORT;
var HOST_APP = process.env.APP_HOST;

var app = express();

var indexRouter = require("./src/routes/index");
var usuarioRouter = require("./src/routes/usuarios");
var hospitalRouter = require("./src/routes/hospital");
var dashboardDanielRouter = require("./src/routes/dashboardDaniel");
var dashboardpedroRouter = require("./src/routes/dashboardpedro");
var cpuRouter = require("./src/routes/cpu");
var visaoGeralRouter = require("./src/routes/visaoGeral");
var dashboardRedeRouter = require("./src/routes/dashboardRede");
var dashboardAndreRouter = require("./src/routes/dashboardAndre");
var discoRouter = require("./src/routes/disco");

app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(express.static(path.join(__dirname, "public")));

app.use(cors());

app.use("/", indexRouter);
app.use("/usuarios", usuarioRouter);
app.use("/hospital", hospitalRouter);
app.use("/dashboardDaniel", dashboardDanielRouter);
app.use("/dashboardpedro", dashboardpedroRouter);
app.use("/cpu", cpuRouter);
app.use("/visaoGeral", visaoGeralRouter);
app.use("/dashboardRede", dashboardRedeRouter); 
app.use("/dashboardAndre", dashboardAndreRouter);
app.use("/disco", discoRouter);

app.listen(PORTA_APP, function () {
    console.log(`
    ##   ##  ######   #####             ####       ##     ######     ##              ##  ##    ####    ######  
    ##   ##  ##       ##  ##            ## ##     ####      ##      ####             ##  ##     ##         ##  
    ##   ##  ##       ##  ##            ##  ##   ##  ##     ##     ##  ##            ##  ##     ##        ##   
    ## # ##  ####     #####    ######   ##  ##   ######     ##     ######   ######   ##  ##     ##       ##    
    #######  ##       ##  ##            ##  ##   ##  ##     ##     ##  ##            ##  ##     ##      ##     
    ### ###  ##       ##  ##            ## ##    ##  ##     ##     ##  ##             ####      ##     ##      
    ##   ##  ######   #####             ####     ##  ##     ##     ##  ##              ##      ####    ######  
    \n\n\n                                                                                                 
    Servidor do seu site já está rodando! Acesse o caminho a seguir para visualizar .: http://${HOST_APP}:${PORTA_APP} :. \n\n
    Você está rodando sua aplicação em ambiente de .:${process.env.AMBIENTE_PROCESSO}:. \n\n
    \tSe .:desenvolvimento:. você está se conectando ao banco local. \n
    \tSe .:producao:. você está se conectando ao banco remoto. \n\n
    \t\tPara alterar o ambiente, comente ou descomente as linhas 1 ou 2 no arquivo 'app.js'\n\n`);
});

var database = require("./src/database/config");

async function verificarStatusEquipamentos() {
    try {
        await database.executar(`
            INSERT INTO status_equipamento (fkEquipamento, status, data_hora)
            SELECT e.id, 'offline', NOW()
            FROM equipamento e
            WHERE NOT EXISTS (
                SELECT 1 FROM leitura l
                WHERE l.fkEquipamento = e.id
                  AND l.data_hora >= NOW() - INTERVAL 30 SECOND
            )
            AND COALESCE((
                SELECT s.status FROM status_equipamento s
                WHERE s.fkEquipamento = e.id
                ORDER BY s.data_hora DESC, s.id DESC
                LIMIT 1
            ), 'online') <> 'offline';
        `);

        await database.executar(`
            INSERT INTO status_equipamento (fkEquipamento, status, data_hora)
            SELECT e.id, 'online', NOW()
            FROM equipamento e
            WHERE EXISTS (
                SELECT 1 FROM leitura l
                WHERE l.fkEquipamento = e.id
                  AND l.data_hora >= NOW() - INTERVAL 30 SECOND
            )
            AND (
                SELECT s.status FROM status_equipamento s
                WHERE s.fkEquipamento = e.id
                ORDER BY s.data_hora DESC, s.id DESC
                LIMIT 1
            ) = 'offline';
        `);
    } catch (erro) {
        console.error("Erro ao verificar status dos equipamentos:", erro.message);
    }
}

setInterval(verificarStatusEquipamentos, 15 * 1000);