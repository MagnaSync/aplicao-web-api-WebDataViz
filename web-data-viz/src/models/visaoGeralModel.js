var database = require("../database/config");

function ultimoIncidente(id_equipamento) {
    console.log("ACESSEI O VISAO GERAL MODEL - ultimoIncidente()");

    var instrucao = `
        SELECT a.id, h.nome AS hospital, e.mac_adress, t.tipo AS componente,
        ca.classificacao, l.valor, a.data_hora
        FROM alerta a
        JOIN categoria_alerta ca ON ca.id = a.categoria_alerta_id
        JOIN leitura l ON l.id = a.leitura_id
        JOIN equipamento e ON e.id = l.fkEquipamento
        JOIN hospital h ON h.id = e.hospital_id
        JOIN componente c ON c.id = l.fkComponente
        JOIN tipoComponente t ON t.id = c.fkTipo
        WHERE l.fkEquipamento = ${id_equipamento}
        ORDER BY a.data_hora DESC
        LIMIT 1;
    `;

    return database.executar(instrucao);
}

function qtdAlertas(id_equipamento) {
    console.log("ACESSEI O VISAO GERAL MODEL - qtdAlertas()");

    var instrucao = `
         SELECT COUNT(a.id) AS Total_Alertas
         FROM alerta a
            JOIN categoria_alerta ca ON ca.id = a.categoria_alerta_id
            JOIN leitura l ON l.id = a.leitura_id
            JOIN equipamento e ON e.id = l.fkEquipamento
            JOIN hospital h ON h.id = e.hospital_id
            JOIN componente c ON c.id = l.fkComponente
            JOIN tipoComponente t ON t.id = c.fkTipo
                WHERE l.fkEquipamento = ${id_equipamento} AND a.data_hora >= NOW() - INTERVAL 7 DAY;
    `;

    return database.executar(instrucao);
}

function usoCpu(id_equipamento) {
    console.log("ACESSEI O VISAO GERAL MODEL - usoCpu()");

    var instrucao = `
        SELECT
            data_hora,
            valor_captura AS valor
        FROM vw_historico_leituras
            WHERE componente = 'Processador'
                AND id_equipamento = ${id_equipamento}
        ORDER BY data_hora DESC
        LIMIT 1;
    `;

    return database.executar(instrucao);
}

function usoRam(id_equipamento) {
    console.log("ACESSEI O VISAO GERAL MODEL - usoRam()");

    var instrucao = `
        SELECT
            data_hora,
            valor_captura AS valor
        FROM vw_historico_leituras
            WHERE componente = 'Ram'
                AND id_equipamento = ${id_equipamento}
        ORDER BY data_hora DESC
        LIMIT 1;
    `;

    return database.executar(instrucao);
}

function usoDisco(id_equipamento) {
    console.log("ACESSEI O VISAO GERAL MODEL - usoDisco()");

    var instrucao = `
        SELECT
            data_hora,
            valor_captura AS valor
        FROM vw_historico_leituras
            WHERE componente = 'Disco'
                AND id_equipamento = ${id_equipamento}
        ORDER BY data_hora DESC
        LIMIT 1;
    `;

    return database.executar(instrucao);
}

function trafegoRede(id_equipamento) {
    console.log("ACESSEI O VISAO GERAL MODEL - trafegoRede()");

    var instrucao = `
        SELECT
            data_hora,
            valor_captura AS valor
        FROM vw_historico_leituras
            WHERE componente = 'Rede - Download'
                AND id_equipamento = ${id_equipamento}
        ORDER BY data_hora DESC
        LIMIT 1;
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
    gerarRelatorio,
    ultimoIncidente,
    qtdAlertas,
    usoCpu,
    usoRam,
    usoDisco,
    trafegoRede
    
};