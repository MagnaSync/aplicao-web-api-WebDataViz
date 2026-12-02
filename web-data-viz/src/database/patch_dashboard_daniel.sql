-- ============================================================================
-- MagnaSync — Dados de demonstração e Views da Dashboard Executiva (Daniel)
-- Execute depois de rodar o script oficial magnasync_script.sql (em um banco limpo).
-- ============================================================================
USE magnasync;

-- 1. Componentes monitorados complementares ao script oficial (1 a 5 já são de Rede)
INSERT INTO componente (id, valor, fkTipo, fkUnidade) VALUES
(6, NULL, 3, 6),
(7, NULL, 1, 6),
(8, NULL, 2, 6);

-- 2. Hospitais clientes (IDs 1 e 2 já existem no script oficial)
INSERT INTO hospital (id, nome, cnpj, telefone, email) VALUES
(3, 'Hospital Albert Einstein',   '60765823000130', '(11) 2151-1233', 'ti.pacs@einstein.br'),
(4, 'Hospital Sírio-Libanês',     '61590410000124', '(11) 3394-5000', 'infra@hsl.org.br'),
(5, 'Hospital Santa Catarina',    '60922168000186', '(11) 3016-4133', 'suporte.dicom@hsc.org.br'),
(6, 'Hospital São Luiz Rede DOr', '06047087000139', '(11) 3040-1100', 'noc@rededor.com.br'),
(7, 'Hospital Oswaldo Cruz',      '60726502000189', '(11) 3549-1000', 'pacs.admin@haoc.com.br'),
(8, 'Hospital Das Dores',         '01234567891011', '(11) 11111-1111', 'hospitaldasdores@gmail.com');

-- 3. Servidores PACS (equipamentos) de cada hospital cliente
INSERT INTO equipamento (id, fabricante, mac_adress, hospital_id) VALUES
(1,  'GE Centricity PACS-01',      '00:1B:44:11:3A:01', 3),
(2,  'GE Centricity PACS-02',      '00:1B:44:11:3A:02', 3),
(3,  'Dell PowerEdge R750-DICOM',  '00:1B:44:11:3A:03', 3),
(4,  'HPE ProLiant DL380-Archive', '00:1B:44:11:3A:04', 3),
(5,  'GE PACS Storage-SL1',        '00:1B:44:22:4B:01', 4),
(6,  'Philips IntelliSpace-SL2',   '00:1B:44:22:4B:02', 4),
(7,  'Dell PowerEdge PACS-SL3',    '00:1B:44:22:4B:03', 4),
(8,  'GE Centricity PACS-SC1',     '00:1B:44:33:5C:01', 5),
(9,  'Lenovo ThinkSystem SR650',   '00:1B:44:33:5C:02', 5),
(10, 'Dell PACS Backup-SC3',       '00:1B:44:33:5C:03', 5),
(11, 'GE PACS Central-RD1',        '00:1B:44:44:6D:01', 6),
(12, 'HPE ProLiant PACS-RD2',      '00:1B:44:44:6D:02', 6),
(13, 'GE Centricity PACS-OC1',     '00:1B:44:55:7E:01', 7),
(14, 'Dell PACS Index-OC2',        '00:1B:44:55:7E:02', 7),
(15, 'GE PACS Legado-HD1',         '00:1B:44:66:8F:01', 8),
(16, 'GE Centricity PACS-HC1',     '00:1B:44:77:9A:01', 2);

-- 4. Parâmetros de monitoramento (a tabela leitura exige esse cadastro antes)
INSERT INTO parametro (id, fkEquipamento, fkComponente, metrica) VALUES
(1, 1,  6, 80),
(1, 2,  6, 80),
(1, 2,  8, 80),
(1, 3,  3, 80),
(1, 3,  6, 80),
(1, 4,  7, 80),
(1, 5,  6, 80),
(1, 5,  8, 80),
(1, 6,  3, 80),
(1, 6,  8, 80),
(1, 7,  7, 80),
(1, 8,  3, 80),
(1, 8,  6, 80),
(1, 9,  3, 80),
(1, 10, 8, 80),
(1, 11, 6, 80),
(1, 11, 7, 80),
(1, 12, 7, 80),
(1, 13, 6, 80),
(1, 13, 8, 80),
(1, 14, 6, 80),
(1, 15, 6, 80),
(1, 15, 7, 80),
(1, 15, 8, 80),
(1, 16, 6, 80);

-- 5. Leituras iniciais (definem desde quando cada hospital é monitorado)
INSERT INTO leitura (id, fkEquipamento, fkComponente, fkMetrica, valor, data_hora) VALUES
(1, 16, 6, 1, 41.0, NOW() - INTERVAL 260 DAY),
(2, 15, 6, 1, 43.0, NOW() - INTERVAL 240 DAY),
(3, 13, 6, 1, 39.5, NOW() - INTERVAL 195 DAY),
(4, 8,  6, 1, 40.2, NOW() - INTERVAL 150 DAY),
(5, 1,  6, 1, 44.0, NOW() - INTERVAL 115 DAY),
(6, 5,  6, 1, 38.7, NOW() - INTERVAL 70 DAY),
(7, 11, 6, 1, 42.3, NOW() - INTERVAL 28 DAY);

-- 6. Telemetria recente (últimos 10 minutos) para Saúde da Coleta (15 de 16 servidores online)
INSERT INTO leitura (id, fkEquipamento, fkComponente, fkMetrica, valor, data_hora) VALUES
(8,  1,  6, 1, 52.0, NOW() - INTERVAL 2 MINUTE),
(9,  2,  6, 1, 48.5, NOW() - INTERVAL 3 MINUTE),
(10, 3,  6, 1, 61.2, NOW() - INTERVAL 4 MINUTE),
(11, 4,  7, 1, 58.0, NOW() - INTERVAL 2 MINUTE),
(12, 5,  6, 1, 44.1, NOW() - INTERVAL 5 MINUTE),
(13, 6,  8, 1, 63.4, NOW() - INTERVAL 3 MINUTE),
(14, 7,  7, 1, 55.8, NOW() - INTERVAL 6 MINUTE),
(15, 8,  6, 1, 49.0, NOW() - INTERVAL 2 MINUTE),
(16, 9,  3, 1, 18.5, NOW() - INTERVAL 4 MINUTE),
(17, 10, 8, 1, 67.0, NOW() - INTERVAL 5 MINUTE),
(18, 11, 6, 1, 51.3, NOW() - INTERVAL 3 MINUTE),
(19, 12, 7, 1, 60.2, NOW() - INTERVAL 7 MINUTE),
(20, 13, 6, 1, 46.8, NOW() - INTERVAL 2 MINUTE),
(21, 14, 6, 1, 43.9, NOW() - INTERVAL 4 MINUTE),
(22, 16, 6, 1, 39.2, NOW() - INTERVAL 3 MINUTE);

-- 7. Leituras que geraram alertas ao longo das últimas 4 semanas (Sem 1 a Sem 4)
INSERT INTO leitura (id, fkEquipamento, fkComponente, fkMetrica, valor, data_hora) VALUES
-- Semana 1 (22 a 28 dias atrás)
(23, 1,  6, 1, 98.4, NOW() - INTERVAL 26 DAY - INTERVAL 4 HOUR),
(24, 5,  8, 1, 93.1, NOW() - INTERVAL 24 DAY - INTERVAL 3 HOUR),
(25, 8,  3, 1, 142.0, NOW() - INTERVAL 23 DAY - INTERVAL 2 HOUR),
(26, 13, 6, 1, 83.5, NOW() - INTERVAL 22 DAY - INTERVAL 5 HOUR),
-- Semana 2 (15 a 21 dias atrás)
(27, 2,  8, 1, 97.6, NOW() - INTERVAL 20 DAY - INTERVAL 3 HOUR),
(28, 6,  8, 1, 91.8, NOW() - INTERVAL 18 DAY - INTERVAL 4 HOUR),
(29, 9,  3, 1, 134.0, NOW() - INTERVAL 17 DAY - INTERVAL 2 HOUR),
(30, 11, 7, 1, 84.2, NOW() - INTERVAL 16 DAY - INTERVAL 6 HOUR),
-- Semana 3 (8 a 14 dias atrás — semana anterior à atual)
(31, 3,  6, 1, 96.9, NOW() - INTERVAL 13 DAY - INTERVAL 4 HOUR),
(32, 7,  7, 1, 92.4, NOW() - INTERVAL 11 DAY - INTERVAL 3 HOUR),
(33, 8,  6, 1, 90.8, NOW() - INTERVAL 10 DAY - INTERVAL 5 HOUR),
(34, 15, 8, 1, 85.1, NOW() - INTERVAL 9 DAY - INTERVAL 2 HOUR),
-- Semana 4 (últimos 7 dias — distribuído diariamente)
(35, 1,  6, 1, 99.1, NOW() - INTERVAL 6 DAY - INTERVAL 3 HOUR),
(36, 4,  7, 1, 93.2, NOW() - INTERVAL 6 DAY - INTERVAL 1 HOUR),
(37, 5,  8, 1, 97.8, NOW() - INTERVAL 5 DAY - INTERVAL 4 HOUR),
(38, 10, 8, 1, 84.9, NOW() - INTERVAL 5 DAY - INTERVAL 2 HOUR),
(39, 2,  6, 1, 92.7, NOW() - INTERVAL 4 DAY - INTERVAL 5 HOUR),
(40, 11, 6, 1, 90.5, NOW() - INTERVAL 4 DAY - INTERVAL 2 HOUR),
(41, 8,  3, 1, 185.0, NOW() - INTERVAL 3 DAY - INTERVAL 4 HOUR),
(42, 12, 7, 1, 83.4, NOW() - INTERVAL 3 DAY - INTERVAL 1 HOUR),
(43, 3,  3, 1, 128.0, NOW() - INTERVAL 2 DAY - INTERVAL 3 HOUR),
(44, 6,  3, 1, 62.5, NOW() - INTERVAL 2 DAY - INTERVAL 1 HOUR),
(45, 1,  6, 1, 96.4, NOW() - INTERVAL 1 DAY - INTERVAL 4 HOUR),
(46, 13, 8, 1, 82.9, NOW() - INTERVAL 1 DAY - INTERVAL 2 HOUR),
(47, 5,  6, 1, 94.8, NOW() - INTERVAL 3 HOUR),
(48, 14, 6, 1, 81.6, NOW() - INTERVAL 2 HOUR);

-- 8. Alertas vinculados às leituras (1 = Atenção, 2 = Crítico, 3 = Bloqueio)
INSERT INTO alerta (id, data_hora, leitura_id, categoria_alerta_id) VALUES
(1,  NOW() - INTERVAL 26 DAY - INTERVAL 4 HOUR, 23, 3),
(2,  NOW() - INTERVAL 24 DAY - INTERVAL 3 HOUR, 24, 2),
(3,  NOW() - INTERVAL 23 DAY - INTERVAL 2 HOUR, 25, 2),
(4,  NOW() - INTERVAL 22 DAY - INTERVAL 5 HOUR, 26, 1),
(5,  NOW() - INTERVAL 20 DAY - INTERVAL 3 HOUR, 27, 3),
(6,  NOW() - INTERVAL 18 DAY - INTERVAL 4 HOUR, 28, 2),
(7,  NOW() - INTERVAL 17 DAY - INTERVAL 2 HOUR, 29, 2),
(8,  NOW() - INTERVAL 16 DAY - INTERVAL 6 HOUR, 30, 1),
(9,  NOW() - INTERVAL 13 DAY - INTERVAL 4 HOUR, 31, 3),
(10, NOW() - INTERVAL 11 DAY - INTERVAL 3 HOUR, 32, 2),
(11, NOW() - INTERVAL 10 DAY - INTERVAL 5 HOUR, 33, 2),
(12, NOW() - INTERVAL 9 DAY - INTERVAL 2 HOUR,  34, 1),
(13, NOW() - INTERVAL 6 DAY - INTERVAL 3 HOUR,  35, 3),
(14, NOW() - INTERVAL 6 DAY - INTERVAL 1 HOUR,  36, 2),
(15, NOW() - INTERVAL 5 DAY - INTERVAL 4 HOUR,  37, 3),
(16, NOW() - INTERVAL 5 DAY - INTERVAL 2 HOUR,  38, 1),
(17, NOW() - INTERVAL 4 DAY - INTERVAL 5 HOUR,  39, 2),
(18, NOW() - INTERVAL 4 DAY - INTERVAL 2 HOUR,  40, 2),
(19, NOW() - INTERVAL 3 DAY - INTERVAL 4 HOUR,  41, 3),
(20, NOW() - INTERVAL 3 DAY - INTERVAL 1 HOUR,  42, 1),
(21, NOW() - INTERVAL 2 DAY - INTERVAL 3 HOUR,  43, 2),
(22, NOW() - INTERVAL 2 DAY - INTERVAL 1 HOUR,  44, 1),
(23, NOW() - INTERVAL 1 DAY - INTERVAL 4 HOUR,  45, 2),
(24, NOW() - INTERVAL 1 DAY - INTERVAL 2 HOUR,  46, 1),
(25, NOW() - INTERVAL 3 HOUR,                   47, 2),
(26, NOW() - INTERVAL 2 HOUR,                   48, 1);

-- 9. Chamados ao longo das 4 semanas (1 = Aberto, 2 = Em Andamento, 3 = Finalizado, 4 = Cancelado)
INSERT INTO chamado (slack_canal_id, slack_mensagem_ts, data_abertura, data_fim, fkAlerta, fkStatus) VALUES
-- Sem 1 (MTTR médio ~95 min)
('C0CKP410QBT', '1700000101.0001', NOW() - INTERVAL 26 DAY - INTERVAL 4 HOUR, NOW() - INTERVAL 26 DAY - INTERVAL 4 HOUR + INTERVAL 120 MINUTE, 1, 3),
('C0CKP410QBT', '1700000102.0002', NOW() - INTERVAL 24 DAY - INTERVAL 3 HOUR, NOW() - INTERVAL 24 DAY - INTERVAL 3 HOUR + INTERVAL 95 MINUTE,  2, 3),
('C0CKP410QBT', '1700000103.0003', NOW() - INTERVAL 23 DAY - INTERVAL 2 HOUR, NOW() - INTERVAL 23 DAY - INTERVAL 2 HOUR + INTERVAL 90 MINUTE,  3, 3),
('C0CKP410QBT', '1700000104.0004', NOW() - INTERVAL 22 DAY - INTERVAL 5 HOUR, NOW() - INTERVAL 22 DAY - INTERVAL 5 HOUR + INTERVAL 75 MINUTE,  4, 3),
-- Sem 2 (MTTR médio ~78 min)
('C0CKP410QBT', '1700000201.0001', NOW() - INTERVAL 20 DAY - INTERVAL 3 HOUR, NOW() - INTERVAL 20 DAY - INTERVAL 3 HOUR + INTERVAL 100 MINUTE, 5, 3),
('C0CKP410QBT', '1700000202.0002', NOW() - INTERVAL 18 DAY - INTERVAL 4 HOUR, NOW() - INTERVAL 18 DAY - INTERVAL 4 HOUR + INTERVAL 82 MINUTE,  6, 3),
('C0CKP410QBT', '1700000203.0003', NOW() - INTERVAL 17 DAY - INTERVAL 2 HOUR, NOW() - INTERVAL 17 DAY - INTERVAL 2 HOUR + INTERVAL 70 MINUTE,  7, 3),
('C0CKP410QBT', '1700000204.0004', NOW() - INTERVAL 16 DAY - INTERVAL 6 HOUR, NOW() - INTERVAL 16 DAY - INTERVAL 6 HOUR + INTERVAL 60 MINUTE,  8, 3),
-- Sem 3 (MTTR médio ~68 min)
('C0CKP410QBT', '1700000301.0001', NOW() - INTERVAL 13 DAY - INTERVAL 4 HOUR, NOW() - INTERVAL 13 DAY - INTERVAL 4 HOUR + INTERVAL 90 MINUTE,  9, 3),
('C0CKP410QBT', '1700000302.0002', NOW() - INTERVAL 11 DAY - INTERVAL 3 HOUR, NOW() - INTERVAL 11 DAY - INTERVAL 3 HOUR + INTERVAL 72 MINUTE, 10, 3),
('C0CKP410QBT', '1700000303.0003', NOW() - INTERVAL 10 DAY - INTERVAL 5 HOUR, NOW() - INTERVAL 10 DAY - INTERVAL 5 HOUR + INTERVAL 65 MINUTE, 11, 3),
('C0CKP410QBT', '1700000304.0004', NOW() - INTERVAL 9 DAY - INTERVAL 2 HOUR,  NOW() - INTERVAL 9 DAY - INTERVAL 2 HOUR + INTERVAL 45 MINUTE,  12, 3),
-- Sem 4 (últimos 7 dias — MTTR médio ~54 min, mostrando melhora)
('C0CKP410QBT', '1700000401.0001', NOW() - INTERVAL 6 DAY - INTERVAL 3 HOUR,  NOW() - INTERVAL 6 DAY - INTERVAL 3 HOUR + INTERVAL 80 MINUTE,  13, 3),
('C0CKP410QBT', '1700000402.0002', NOW() - INTERVAL 6 DAY - INTERVAL 1 HOUR,  NOW() - INTERVAL 6 DAY - INTERVAL 1 HOUR + INTERVAL 55 MINUTE,  14, 3),
('C0CKP410QBT', '1700000403.0003', NOW() - INTERVAL 5 DAY - INTERVAL 4 HOUR,  NOW() - INTERVAL 5 DAY - INTERVAL 4 HOUR + INTERVAL 75 MINUTE,  15, 3),
('C0CKP410QBT', '1700000404.0004', NOW() - INTERVAL 5 DAY - INTERVAL 2 HOUR,  NOW() - INTERVAL 5 DAY - INTERVAL 2 HOUR + INTERVAL 32 MINUTE,  16, 3),
('C0CKP410QBT', '1700000405.0005', NOW() - INTERVAL 4 DAY - INTERVAL 5 HOUR,  NOW() - INTERVAL 4 DAY - INTERVAL 5 HOUR + INTERVAL 52 MINUTE,  17, 3),
('C0CKP410QBT', '1700000406.0006', NOW() - INTERVAL 4 DAY - INTERVAL 2 HOUR,  NOW() - INTERVAL 4 DAY - INTERVAL 2 HOUR + INTERVAL 48 MINUTE,  18, 3),
('C0CKP410QBT', '1700000407.0007', NOW() - INTERVAL 3 DAY - INTERVAL 4 HOUR,  NOW() + INTERVAL 2 HOUR,                                       19, 2),
('C0CKP410QBT', '1700000408.0008', NOW() - INTERVAL 3 DAY - INTERVAL 1 HOUR,  NOW() - INTERVAL 3 DAY - INTERVAL 1 HOUR + INTERVAL 35 MINUTE,  20, 3),
('C0CKP410QBT', '1700000409.0009', NOW() - INTERVAL 2 DAY - INTERVAL 3 HOUR,  NOW() - INTERVAL 2 DAY - INTERVAL 3 HOUR + INTERVAL 58 MINUTE,  21, 3),
('C0CKP410QBT', '1700000410.0010', NOW() - INTERVAL 2 DAY - INTERVAL 1 HOUR,  NOW() - INTERVAL 2 DAY - INTERVAL 1 HOUR + INTERVAL 30 MINUTE,  22, 3),
('C0CKP410QBT', '1700000411.0011', NOW() - INTERVAL 1 DAY - INTERVAL 4 HOUR,  NOW() + INTERVAL 2 HOUR,                                       23, 1),
('C0CKP410QBT', '1700000412.0012', NOW() - INTERVAL 1 DAY - INTERVAL 2 HOUR,  NOW() - INTERVAL 1 DAY - INTERVAL 2 HOUR + INTERVAL 28 MINUTE,  24, 3),
('C0CKP410QBT', '1700000413.0013', NOW() - INTERVAL 3 HOUR,                   NOW() + INTERVAL 2 HOUR,                                       25, 1),
('C0CKP410QBT', '1700000414.0014', NOW() - INTERVAL 2 HOUR,                   NOW() + INTERVAL 2 HOUR,                                       26, 2);

-- 10. Views para simplificar os SELECTs da Dashboard Executiva e do Relatório PDF (Daniel)
CREATE OR REPLACE VIEW vw_incidentes AS
SELECT
    a.id AS alerta_id,
    a.data_hora,
    DATE_FORMAT(a.data_hora, '%d/%m/%Y %H:%i:%s') AS horario_alerta,
    DATE_FORMAT(a.data_hora, '%Y-%m-%d %H:%i:%s') AS horario_alerta_iso,
    h.id AS hospital_id,
    h.nome AS nome_cliente,
    e.id AS equipamento_id,
    e.fabricante AS servidor_fabricante,
    e.mac_adress,
    tc.tipo AS componente,
    ROUND(l.valor, 1) AS valor_leitura,
    u.medida AS unidade_medida,
    ca.classificacao AS severidade,
    ch.id AS chamado_id,
    ch.data_abertura,
    ch.data_fim,
    IFNULL(sc.descricao, 'Sem Chamado') AS status_chamado,
    IF(
        sc.descricao = 'Finalizado' AND ch.data_fim >= ch.data_abertura,
        TIMESTAMPDIFF(MINUTE, ch.data_abertura, ch.data_fim),
        NULL
    ) AS tempo_resolucao_min
FROM alerta a
JOIN categoria_alerta ca ON ca.id = a.categoria_alerta_id
JOIN leitura l ON l.id = a.leitura_id
JOIN equipamento e ON e.id = l.fkEquipamento
JOIN hospital h ON h.id = e.hospital_id
JOIN componente c ON c.id = l.fkComponente
JOIN tipoComponente tc ON tc.id = c.fkTipo
JOIN unidade u ON u.id = c.fkUnidade
LEFT JOIN chamado ch ON ch.fkAlerta = a.id
LEFT JOIN status_chamado sc ON sc.id = ch.fkStatus
WHERE h.id <> 1;

CREATE OR REPLACE VIEW vw_hospitais_base AS
SELECT
    h.id AS hospital_id,
    h.nome AS nome_cliente,
    h.cnpj,
    h.email,
    COUNT(DISTINCT e.id) AS total_maquinas,
    DATE_FORMAT(MIN(l.data_hora), '%d/%m/%Y') AS cliente_desde
FROM hospital h
LEFT JOIN equipamento e ON e.hospital_id = h.id
LEFT JOIN leitura l ON l.fkEquipamento = e.id
WHERE h.id <> 1
GROUP BY h.id, h.nome, h.cnpj, h.email;
