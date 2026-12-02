var database = require("../database/config");

function listarServidoresDisco(hospitalId) {
    var filtroHospital = hospitalId ? `WHERE e.hospital_id = ${Number(hospitalId)}` : "";

    var instrucaoSql = `
        SELECT 
            e.id AS idEquipamento,
            e.mac_adress AS macAddress,
            COALESCE(e.fabricante, CONCAT('Servidor PACS #', e.id)) AS fabricante,
            h.nome AS hospital,
            c.id AS idComponente,
            c.valor AS capacidadeTotalGb,
            p.id AS idParametro,
            COALESCE(p.metrica, 90) AS limiteCriticoPct,
            (
                SELECT l.valor
                FROM leitura l
                WHERE l.fkEquipamento = e.id
                  AND l.fkComponente = c.id
                  AND l.valor <= 100
                ORDER BY l.data_hora DESC
                LIMIT 1
            ) AS ocupacaoAtualPct,
            (
                SELECT l.data_hora
                FROM leitura l
                WHERE l.fkEquipamento = e.id
                  AND l.fkComponente = c.id
                  AND l.valor <= 100
                ORDER BY l.data_hora DESC
                LIMIT 1
            ) AS ultimaLeitura
        FROM equipamento e
        JOIN hospital h ON h.id = e.hospital_id
        JOIN parametro p ON p.fkEquipamento = e.id
        JOIN componente c ON c.id = p.fkComponente
        JOIN tipoComponente tc ON tc.id = c.fkTipo
        JOIN unidade u ON u.id = c.fkUnidade
        ${filtroHospital}
        ${filtroHospital ? "AND" : "WHERE"} tc.tipo = 'Disco'
          AND u.medida = 'GB'
        ORDER BY e.id ASC;
    `;

    console.log("Executando listarServidoresDisco:\n" + instrucaoSql);
    return database.executar(instrucaoSql);
}

function buscarHistoricoDiarioDisco(idEquipamento, dias = 30) {
    var instrucaoSql = `
        SELECT 
            DATE(l.data_hora) AS dataLeitura,
            DATE_FORMAT(DATE(l.data_hora), '%d/%m') AS dataFormatada,
            ROUND(MAX(l.valor), 2) AS ocupacaoPct,
            MAX(c.valor) AS capacidadeTotalGb
        FROM leitura l
        JOIN componente c ON c.id = l.fkComponente
        JOIN tipoComponente tc ON tc.id = c.fkTipo
        WHERE l.fkEquipamento = ${Number(idEquipamento)}
          AND tc.tipo = 'Disco'
          AND l.valor <= 100
          AND l.data_hora >= DATE_SUB(CURDATE(), INTERVAL ${Number(dias)} DAY)
        GROUP BY DATE(l.data_hora), DATE_FORMAT(DATE(l.data_hora), '%d/%m')
        ORDER BY dataLeitura ASC;
    `;

    console.log("Executando buscarHistoricoDiarioDisco:\n" + instrucaoSql);
    return database.executar(instrucaoSql);
}

function buscarLeiturasRecentesDisco(idEquipamento, limite = 15) {
    var instrucaoSql = `
        SELECT 
            DATE_FORMAT(l.data_hora, '%H:%i:%s') AS horaFormatada,
            ROUND(l.valor, 2) AS ocupacaoPct,
            l.data_hora AS dataHora
        FROM leitura l
        JOIN componente c ON c.id = l.fkComponente
        JOIN tipoComponente tc ON tc.id = c.fkTipo
        WHERE l.fkEquipamento = ${Number(idEquipamento)}
          AND tc.tipo = 'Disco'
          AND l.valor <= 100
        ORDER BY l.data_hora DESC
        LIMIT ${Number(limite)};
    `;

    return database.executar(instrucaoSql);
}

module.exports = {
    listarServidoresDisco,
    buscarHistoricoDiarioDisco,
    buscarLeiturasRecentesDisco
};