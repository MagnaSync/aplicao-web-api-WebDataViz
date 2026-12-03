var database = require("../database/config");

function listarServidoresDisco(hospitalId) {
    var filtroHospital = hospitalId ? `WHERE e.hospital_id = ${Number(hospitalId)}` : "";

    var instrucaoSql = `
        SELECT
            e.id AS idEquipamento,
            e.mac_adress AS macAddress,
            COALESCE(NULLIF(TRIM(e.nome), ''), e.fabricante, CONCAT('Servidor PACS #', e.id)) AS nomeServidor,
            COALESCE(e.fabricante, CONCAT('Servidor PACS #', e.id)) AS fabricante,
            h.nome AS hospital,
            COALESCE(
                (
                    SELECT MAX(c.valor)
                    FROM parametro p
                    JOIN componente c ON c.id = p.fkComponente
                    JOIN tipoComponente tc ON tc.id = c.fkTipo
                    JOIN unidade u ON u.id = c.fkUnidade
                    WHERE p.fkEquipamento = e.id
                      AND tc.tipo = 'Disco'
                      AND u.medida = 'GB'
                ),
                1000
            ) AS capacidadeTotalGb,
            90 AS limiteCriticoPct,
            (
                SELECT valor_captura
                FROM vw_historico_leituras
                WHERE id_equipamento = e.id
                  AND componente = 'Disco'
                  AND metrica = 'Percentual de uso'
                ORDER BY data_hora DESC, id_leitura DESC
                LIMIT 1
            ) AS ocupacaoAtualPct,
            (
                SELECT data_hora
                FROM vw_historico_leituras
                WHERE id_equipamento = e.id
                  AND componente = 'Disco'
                  AND metrica = 'Percentual de uso'
                ORDER BY data_hora DESC, id_leitura DESC
                LIMIT 1
            ) AS ultimaLeitura
        FROM equipamento e
        JOIN hospital h ON h.id = e.hospital_id
        ${filtroHospital}
        ORDER BY e.id ASC;
    `;

    console.log("Executando listarServidoresDisco:\n" + instrucaoSql);
    return database.executar(instrucaoSql);
}

function buscarHistoricoDiarioDisco(idEquipamento, dias = 30) {
    var instrucaoSql = `
        SELECT
            DATE(data_hora) AS dataLeitura,
            DATE_FORMAT(DATE(data_hora), '%d/%m') AS dataFormatada,
            ROUND(MAX(valor_captura), 2) AS ocupacaoPct
        FROM vw_historico_leituras
        WHERE id_equipamento = ${Number(idEquipamento)}
          AND componente = 'Disco'
          AND metrica = 'Percentual de uso'
          AND data_hora >= DATE_SUB(CURDATE(), INTERVAL ${Number(dias)} DAY)
        GROUP BY DATE(data_hora), DATE_FORMAT(DATE(data_hora), '%d/%m')
        ORDER BY dataLeitura ASC;
    `;

    console.log("Executando buscarHistoricoDiarioDisco:\n" + instrucaoSql);
    return database.executar(instrucaoSql);
}

function buscarLeiturasRecentesDisco(idEquipamento, limite = 15) {
    var instrucaoSql = `
        SELECT
            DATE_FORMAT(data_hora, '%H:%i:%s') AS horaFormatada,
            ROUND(valor_captura, 2) AS ocupacaoPct,
            data_hora AS dataHora
        FROM vw_historico_leituras
        WHERE id_equipamento = ${Number(idEquipamento)}
          AND componente = 'Disco'
          AND metrica = 'Percentual de uso'
        ORDER BY data_hora DESC, id_leitura DESC
        LIMIT ${Number(limite)};
    `;

    return database.executar(instrucaoSql);
}

module.exports = {
    listarServidoresDisco,
    buscarHistoricoDiarioDisco,
    buscarLeiturasRecentesDisco
};
