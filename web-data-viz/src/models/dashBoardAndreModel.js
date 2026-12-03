var database = require("../database/config");

/**
 * KPI 1: Total de alertas e alertas graves (Crítico/Bloqueio) nos últimos 30 dias.
 */
function buscarResumoCriticidade() {
    var instrucaoSql = `
        SELECT
            COUNT(*) AS total,
            SUM(CASE WHEN ca.classificacao IN ('Crítico', 'Bloqueio') THEN 1 ELSE 0 END) AS graves
        FROM alerta a
        JOIN categoria_alerta ca ON ca.id = a.categoria_alerta_id
        WHERE a.data_hora >= NOW() - INTERVAL 30 DAY;
    `;
    return database.executar(instrucaoSql);
}

/**
 * KPI 2: Componente com maior volume de alertas graves nos últimos 30 dias.
 */
function buscarComponenteCritico() {
    var instrucaoSql = `
        SELECT
            tc.tipo AS componente,
            COUNT(*) AS total_alertas,
            SUM(CASE WHEN ca.classificacao IN ('Crítico', 'Bloqueio') THEN 1 ELSE 0 END) AS graves
        FROM alerta a
        JOIN categoria_alerta ca ON ca.id = a.categoria_alerta_id
        JOIN leitura l ON l.id = a.leitura_id
        JOIN componente c ON c.id = l.fkComponente
        JOIN tipoComponente tc ON tc.id = c.fkTipo
        WHERE a.data_hora >= NOW() - INTERVAL 30 DAY
        GROUP BY tc.id, tc.tipo
        ORDER BY graves DESC, total_alertas DESC
        LIMIT 1;
    `;
    return database.executar(instrucaoSql);
}

/**
 * KPI 3: Alertas repetidos no mesmo servidor e componente entre 15 min e 24h (30 dias).
 */
function buscarTaxaReincidencia() {
    var instrucaoSql = `
        SELECT
            COUNT(*) AS total,
            SUM(
                CASE WHEN EXISTS (
                    SELECT 1
                    FROM alerta a2
                    JOIN leitura l2 ON l2.id = a2.leitura_id
                    WHERE l2.fkEquipamento = l.fkEquipamento
                      AND l2.fkComponente = l.fkComponente
                      AND a2.data_hora >= a.data_hora - INTERVAL 24 HOUR
                      AND a2.data_hora <= a.data_hora - INTERVAL 15 MINUTE
                ) THEN 1 ELSE 0 END
            ) AS reincidentes
        FROM alerta a
        JOIN leitura l ON l.id = a.leitura_id
        WHERE a.data_hora >= NOW() - INTERVAL 30 DAY;
    `;
    return database.executar(instrucaoSql);
}

/**
 * KPI 4: Servidor (MAC address) com maior quantidade de alertas nos últimos 30 dias.
 */
function buscarServidorTopOfensor() {
    var instrucaoSql = `
        SELECT
            e.mac_adress AS servidor,
            COUNT(*) AS total_alertas
        FROM alerta a
        JOIN leitura l ON l.id = a.leitura_id
        JOIN equipamento e ON e.id = l.fkEquipamento
        WHERE a.data_hora >= NOW() - INTERVAL 30 DAY
        GROUP BY e.id, e.mac_adress
        ORDER BY total_alertas DESC
        LIMIT 1;
    `;
    return database.executar(instrucaoSql);
}

/**
 * Gráfico 1: Distribuição de alertas por turno hospitalar nos últimos 7 dias.
 */
function listarAlertasPorTurno() {
    var instrucaoSql = `
        SELECT
            CASE
                WHEN HOUR(a.data_hora) >= 6  AND HOUR(a.data_hora) < 14 THEN 'Manhã'
                WHEN HOUR(a.data_hora) >= 14 AND HOUR(a.data_hora) < 20 THEN 'Tarde'
                ELSE 'Noite'
            END AS turno,
            ca.classificacao AS categoria,
            COUNT(*) AS qtd
        FROM alerta a
        JOIN categoria_alerta ca ON ca.id = a.categoria_alerta_id
        WHERE a.data_hora >= NOW() - INTERVAL 7 DAY
        GROUP BY turno, ca.classificacao
        ORDER BY turno, ca.classificacao;
    `;
    return database.executar(instrucaoSql);
}

/**
 * Gráfico 2: Quantidade diária de alertas por tipo de componente nos últimos 7 dias.
 */
function listarAlertasPorComponente() {
    var instrucaoSql = `
        SELECT
            tc.tipo AS componente,
            DATE_FORMAT(a.data_hora, '%Y-%m-%d') AS dia,
            COUNT(*) AS qtd
        FROM alerta a
        JOIN leitura l ON l.id = a.leitura_id
        JOIN componente c ON c.id = l.fkComponente
        JOIN tipoComponente tc ON tc.id = c.fkTipo
        WHERE a.data_hora >= NOW() - INTERVAL 7 DAY
        GROUP BY tc.tipo, dia
        ORDER BY dia, tc.tipo;
    `;
    return database.executar(instrucaoSql);
}

/**
 * Tabela: Fila dos incidentes pendentes mais recentes (valores percentuais em %).
 */
function listarIncidentesRecentes() {
    var instrucaoSql = `
       SELECT
    a.id AS alerta_id,
    e.mac_adress AS servidor,
    tc.tipo AS componente,
    ROUND(l.valor, 2) AS valor,
    CASE
        WHEN tc.tipo IN ('Ram', 'Disco', 'Processador') THEN '%'
        ELSE COALESCE(u.medida, '%')
    END AS unidade,
    ca.classificacao AS gravidade,
    TIMESTAMPDIFF(MINUTE, a.data_hora, NOW()) AS minutos_aberto
FROM alerta a
JOIN leitura l ON l.id = a.leitura_id
JOIN equipamento e ON e.id = l.fkEquipamento
JOIN componente c ON c.id = l.fkComponente
JOIN tipoComponente tc ON tc.id = c.fkTipo
LEFT JOIN unidade u ON u.id = c.fkUnidade
JOIN categoria_alerta ca ON ca.id = a.categoria_alerta_id
LEFT JOIN chamado ch ON ch.fkAlerta = a.id
LEFT JOIN status_chamado sc ON sc.id = ch.fkStatus
WHERE (sc.descricao IS NULL OR sc.descricao NOT IN ('Finalizado', 'Cancelado'))
ORDER BY a.data_hora DESC, ca.id DESC
LIMIT 50;
    `;
    return database.executar(instrucaoSql);
}

module.exports = {
    buscarResumoCriticidade,
    buscarComponenteCritico,
    buscarTaxaReincidencia,
    buscarServidorTopOfensor,
    listarAlertasPorTurno,
    listarAlertasPorComponente,
    listarIncidentesRecentes
};
