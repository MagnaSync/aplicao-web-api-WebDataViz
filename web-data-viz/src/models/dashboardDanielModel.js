var database = require("../database/config");

// Monta filtro SQL opcional de hospital
function filtroHospitalPorColuna(coluna, hospitalId) {
    return hospitalId ? `AND ${coluna} = ${Number(hospitalId)}` : "";
}

// Saúde da coleta nos últimos 10 minutos e contagem de hospitais/servidores
function obterSaudeColeta(hospitalId) {
    var filtro = filtroHospitalPorColuna("h.id", hospitalId);
    var instrucaoSql = `
        SELECT
            COUNT(DISTINCT h.id) AS total_hospitais,
            COUNT(DISTINCT e.id) AS total_servidores,
            COUNT(DISTINCT CASE WHEN l.data_hora >= NOW() - INTERVAL 10 MINUTE THEN e.id END) AS servidores_online,
            COALESCE(
                ROUND(
                    (COUNT(DISTINCT CASE WHEN l.data_hora >= NOW() - INTERVAL 10 MINUTE THEN e.id END) * 100.0) /
                    NULLIF(COUNT(DISTINCT e.id), 0),
                    0
                ),
                0
            ) AS saude_coleta_pct
        FROM hospital h
        LEFT JOIN equipamento e ON e.hospital_id = h.id
        LEFT JOIN leitura l ON l.fkEquipamento = e.id AND l.data_hora >= NOW() - INTERVAL 10 MINUTE
        WHERE h.id <> 1
          ${filtro};
    `;
    return database.executar(instrucaoSql);
}

// MTTR da semana atual, semana anterior e total de chamados nos últimos 7 dias
function obterMetricasChamados(hospitalId) {
    var filtro = filtroHospitalPorColuna("hospital_id", hospitalId);
    var instrucaoSql = `
        SELECT
            COALESCE(
                ROUND(
                    AVG(
                        CASE
                            WHEN data_fim >= NOW() - INTERVAL 7 DAY
                             AND data_fim <= NOW()
                            THEN tempo_resolucao_min
                        END
                    ),
                    0
                ),
                0
            ) AS mttr_semana_atual,
            COALESCE(
                ROUND(
                    AVG(
                        CASE
                            WHEN data_fim >= NOW() - INTERVAL 14 DAY
                             AND data_fim < NOW() - INTERVAL 7 DAY
                            THEN tempo_resolucao_min
                        END
                    ),
                    0
                ),
                0
            ) AS mttr_semana_anterior,
            COUNT(DISTINCT CASE WHEN data_abertura >= NOW() - INTERVAL 7 DAY THEN chamado_id END) AS total_chamados_semana
        FROM vw_incidentes
        WHERE chamado_id IS NOT NULL
          ${filtro};
    `;
    return database.executar(instrucaoSql);
}

// Quantidade de chamados abertos por dia nos últimos 7 dias
function obterChamadosAbertosPorDia(hospitalId) {
    var filtro = filtroHospitalPorColuna("hospital_id", hospitalId);
    var instrucaoSql = `
        SELECT
            DATE_FORMAT(data_abertura, '%Y-%m-%d') AS dia_iso,
            COUNT(DISTINCT chamado_id) AS qtd
        FROM vw_incidentes
        WHERE chamado_id IS NOT NULL
          AND DATE(data_abertura) >= CURDATE() - INTERVAL 6 DAY
          ${filtro}
        GROUP BY DATE_FORMAT(data_abertura, '%Y-%m-%d');
    `;
    return database.executar(instrucaoSql);
}

// Quantidade de chamados finalizados por dia nos últimos 7 dias
function obterChamadosFinalizadosPorDia(hospitalId) {
    var filtro = filtroHospitalPorColuna("hospital_id", hospitalId);
    var instrucaoSql = `
        SELECT
            DATE_FORMAT(data_fim, '%Y-%m-%d') AS dia_iso,
            COUNT(DISTINCT chamado_id) AS qtd
        FROM vw_incidentes
        WHERE status_chamado = 'Finalizado'
          AND DATE(data_fim) >= CURDATE() - INTERVAL 6 DAY
          AND DATE(data_fim) <= CURDATE()
          ${filtro}
        GROUP BY DATE_FORMAT(data_fim, '%Y-%m-%d');
    `;
    return database.executar(instrucaoSql);
}

// Evolução semanal do MTTR nas últimas 4 semanas (Sem 1 = mais antiga, Sem 4 = atual)
function obterEvolucaoMttrSemanal(hospitalId) {
    var filtro = filtroHospitalPorColuna("hospital_id", hospitalId);
    var instrucaoSql = `
        SELECT
            CASE
                WHEN data_fim >= NOW() - INTERVAL 7 DAY THEN 4
                WHEN data_fim >= NOW() - INTERVAL 14 DAY THEN 3
                WHEN data_fim >= NOW() - INTERVAL 21 DAY THEN 2
                ELSE 1
            END AS semana_num,
            COALESCE(ROUND(AVG(tempo_resolucao_min), 0), 0) AS mttr_minutos
        FROM vw_incidentes
        WHERE status_chamado = 'Finalizado'
          AND tempo_resolucao_min IS NOT NULL
          AND data_fim >= NOW() - INTERVAL 28 DAY
          AND data_fim <= NOW()
          ${filtro}
        GROUP BY semana_num
        ORDER BY semana_num ASC;
    `;
    return database.executar(instrucaoSql);
}

// Ranking ponderado de problemas por hospital ou por servidor PACS quando filtrado
function obterRankingProblemas(hospitalId) {
    var agrupamento = hospitalId
        ? "equipamento_id, COALESCE(servidor_fabricante, mac_adress)"
        : "hospital_id, nome_cliente";
    var selecaoNome = hospitalId
        ? "equipamento_id AS item_id, COALESCE(servidor_fabricante, mac_adress) AS label_nome"
        : "hospital_id AS item_id, nome_cliente AS label_nome";
    var whereHospital = hospitalId ? `WHERE hospital_id = ${Number(hospitalId)}` : "";

    var instrucaoSql = `
        SELECT
            ${selecaoNome},
            COUNT(DISTINCT CASE WHEN severidade = 'Bloqueio' THEN alerta_id END) AS bloqueio,
            COUNT(DISTINCT CASE WHEN severidade = 'Crítico' THEN alerta_id END) AS criticos,
            COUNT(DISTINCT CASE WHEN severidade = 'Atenção' THEN alerta_id END) AS atencao,
            COUNT(DISTINCT alerta_id) AS total_incidentes,
            (
                (COUNT(DISTINCT CASE WHEN severidade = 'Bloqueio' THEN alerta_id END) * 3) +
                (COUNT(DISTINCT CASE WHEN severidade = 'Crítico' THEN alerta_id END) * 2) +
                COUNT(DISTINCT CASE WHEN severidade = 'Atenção' THEN alerta_id END)
            ) AS indice_criticidade
        FROM vw_incidentes
        ${whereHospital}
        GROUP BY ${agrupamento}
        ORDER BY indice_criticidade DESC, bloqueio DESC, criticos DESC, label_nome ASC
        LIMIT 8;
    `;
    return database.executar(instrucaoSql);
}

// Tempo médio de resolução (MTTR) por nível de severidade
function obterMttrPorSeveridade(hospitalId) {
    var filtro = filtroHospitalPorColuna("hospital_id", hospitalId);
    var instrucaoSql = `
        SELECT
            severidade,
            COALESCE(ROUND(AVG(tempo_resolucao_min), 0), 0) AS mttr_minutos
        FROM vw_incidentes
        WHERE status_chamado = 'Finalizado'
          ${filtro}
        GROUP BY severidade;
    `;
    return database.executar(instrucaoSql);
}

// Histórico recente de incidentes e chamados dos hospitais
function obterHistoricoIncidentes() {
    var instrucaoSql = `
        SELECT *
        FROM vw_incidentes
        ORDER BY data_hora DESC, alerta_id DESC
        LIMIT 300;
    `;
    return database.executar(instrucaoSql);
}

// Dados base e antiguidade de cada hospital cliente
function listarHospitaisBase() {
    var instrucaoSql = `
        SELECT *
        FROM vw_hospitais_base;
    `;
    return database.executar(instrucaoSql);
}

// Contagem de alertas por hospital e severidade
function obterSeveridadesPorHospital() {
    var instrucaoSql = `
        SELECT
            hospital_id,
            severidade,
            COUNT(DISTINCT alerta_id) AS qtd
        FROM vw_incidentes
        GROUP BY hospital_id, severidade;
    `;
    return database.executar(instrucaoSql);
}

// Contagem de chamados e MTTR por hospital e status
function obterChamadosPorHospital() {
    var instrucaoSql = `
        SELECT
            hospital_id,
            status_chamado,
            COUNT(DISTINCT chamado_id) AS qtd,
            ROUND(AVG(tempo_resolucao_min), 0) AS mttr_minutos
        FROM vw_incidentes
        WHERE chamado_id IS NOT NULL
        GROUP BY hospital_id, status_chamado;
    `;
    return database.executar(instrucaoSql);
}

// Componentes com mais alertas por hospital (o primeiro de cada hospital é o gargalo principal)
function obterGargalosPorHospital() {
    var instrucaoSql = `
        SELECT
            hospital_id,
            componente,
            COUNT(DISTINCT alerta_id) AS qtd
        FROM vw_incidentes
        GROUP BY hospital_id, componente
        ORDER BY hospital_id, qtd DESC, componente ASC;
    `;
    return database.executar(instrucaoSql);
}

// Servidores em situação crítica nos últimos 7 dias por hospital
function contarServidoresCriticosPorHospital() {
    var instrucaoSql = `
        SELECT
            hospital_id,
            COUNT(DISTINCT equipamento_id) AS servidores_criticos
        FROM vw_incidentes
        WHERE severidade IN ('Crítico', 'Bloqueio')
          AND status_chamado IN ('Sem Chamado', 'Aberto', 'Em Andamento')
          AND data_hora >= (SELECT MAX(data_hora) - INTERVAL 7 DAY FROM alerta)
        GROUP BY hospital_id;
    `;
    return database.executar(instrucaoSql);
}

module.exports = {
    obterSaudeColeta,
    obterMetricasChamados,
    obterChamadosAbertosPorDia,
    obterChamadosFinalizadosPorDia,
    obterEvolucaoMttrSemanal,
    obterRankingProblemas,
    obterMttrPorSeveridade,
    obterHistoricoIncidentes,
    listarHospitaisBase,
    obterSeveridadesPorHospital,
    obterChamadosPorHospital,
    obterGargalosPorHospital,
    contarServidoresCriticosPorHospital
};
