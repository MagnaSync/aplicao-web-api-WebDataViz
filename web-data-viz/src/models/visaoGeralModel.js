var database = require("../database/config");

function ultimoIncidente(id_equipamento) {
    console.log("ACESSEI O VISAO GERAL MODEL - ultimoIncidente()");

    var instrucao = `
        SELECT
            alerta_id AS id,
            nome_cliente AS hospital,
            mac_adress,
            componente,
            severidade AS classificacao,
            valor_leitura AS valor,
            data_hora
        FROM vw_incidentes
        WHERE equipamento_id = ${id_equipamento}
        ORDER BY data_hora DESC
        LIMIT 1;
    `;

    return database.executar(instrucao);
}

function qtdAlertas(id_equipamento) {
    console.log("ACESSEI O VISAO GERAL MODEL - qtdAlertas()");

    var instrucao = `
        SELECT COUNT(DISTINCT alerta_id) AS Total_Alertas
        FROM vw_incidentes
        WHERE equipamento_id = ${id_equipamento}
          AND data_hora >= NOW() - INTERVAL 7 DAY;
    `;

    return database.executar(instrucao);
}

function ultimaLeituraComponente(id_equipamento, componente, metrica) {
    var filtroMetrica = metrica ? `AND metrica = '${metrica}'` : "";
    var instrucao = `
        SELECT
            data_hora,
            valor_captura AS valor
        FROM vw_historico_leituras
        WHERE componente = '${componente}'
          AND id_equipamento = ${id_equipamento}
          AND data_hora >= NOW() - INTERVAL 30 SECOND
          ${filtroMetrica}
        ORDER BY data_hora DESC, id_leitura DESC
        LIMIT 1;
    `;

    return database.executar(instrucao);
}

function usoCpu(id_equipamento) {
    console.log("ACESSEI O VISAO GERAL MODEL - usoCpu()");
    return ultimaLeituraComponente(id_equipamento, "Processador", "Percentual de uso");
}

function usoRam(id_equipamento) {
    console.log("ACESSEI O VISAO GERAL MODEL - usoRam()");
    return ultimaLeituraComponente(id_equipamento, "Ram", "Percentual de uso");
}

function usoDisco(id_equipamento) {
    console.log("ACESSEI O VISAO GERAL MODEL - usoDisco()");
    return ultimaLeituraComponente(id_equipamento, "Disco", "Percentual de uso");
}

function trafegoRede(id_equipamento) {
    console.log("ACESSEI O VISAO GERAL MODEL - trafegoRede()");
    return ultimaLeituraComponente(id_equipamento, "rede - download");
}

function listarServidores(hospitalId) {
    console.log("ACESSEI O VISAO GERAL MODEL - listarServidores()");
    var filtroHospital = Number(hospitalId) > 0 ? `WHERE hospital_id = ${Number(hospitalId)}` : "";

    var instrucao = `
        SELECT
            id,
            COALESCE(NULLIF(TRIM(nome), ''), fabricante, mac_adress) AS nome
        FROM equipamento
        ${filtroHospital}
        ORDER BY id;
    `;

    return database.executar(instrucao);
}

function alertasPorComponente(id_equipamento) {
    console.log("ACESSEI O VISAO GERAL MODEL - alertasPorComponente()");

    var instrucao = `
        SELECT
            componente,
            COUNT(DISTINCT alerta_id) AS qtd
        FROM vw_incidentes
        WHERE equipamento_id = ${id_equipamento}
          AND data_hora >= NOW() - INTERVAL 7 DAY
        GROUP BY componente;
    `;

    return database.executar(instrucao);
}

function gerarRelatorio(id_equipamento) {
    id_equipamento = Number(id_equipamento);
    if (!Number.isSafeInteger(id_equipamento) || id_equipamento <= 0) {
        return Promise.reject(new Error("ID inválido"));
    }
    var instrucao = `
        INSERT INTO relatorio (tipo, fkEquipamento)
        VALUES ('visao_geral', ${id_equipamento});
    `;
    return database.executar(instrucao);
}
module.exports = {
    listarServidores,
    alertasPorComponente,
    gerarRelatorio,
    ultimoIncidente,
    qtdAlertas,
    usoCpu,
    usoRam,
    usoDisco,
    trafegoRede
};
