var database = require("../database/config");

function ultimoIncidente(id_equipamento) {
    console.log("ACESSEI O VISAO GERAL MODEL - ultimoIncidente()");

    var instrucao = `

    `;

    return database.executar(instrucao);
}

function qtdAlertas(id_equipamento) {
    console.log("ACESSEI O VISAO GERAL MODEL - qtdAlertas()");

    var instrucao = `

    `;

    return database.executar(instrucao);
}

function usoCpu(id_equipamento) {
    console.log("ACESSEI O VISAO GERAL MODEL - usoCpu()");

    var instrucao = `

    `;

    return database.executar(instrucao);
}

function usoRam(id_equipamento) {
    console.log("ACESSEI O VISAO GERAL MODEL - usoRam()");

    var instrucao = `

    `;

    return database.executar(instrucao);
}

function usoDisco(id_equipamento) {
    console.log("ACESSEI O VISAO GERAL MODEL - usoDisco()");

    var instrucao = `

    `;

    return database.executar(instrucao);
}

function trafegoRede(id_equipamento) {
    console.log("ACESSEI O VISAO GERAL MODEL - trafegoRede()");

    var instrucao = `

    `;

    return database.executar(instrucao);
}



module.exports = {
    ultimoIncidente,
    qtdAlertas,
    usoCpu,
    usoRam,
    usoDisco,
    trafegoRede
    
};