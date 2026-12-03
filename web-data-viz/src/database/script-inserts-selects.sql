-- Arquivo de carga inicial, dados de demonstração e consultas do MagnaSync (MySQL).
-- Execute após rodar script-tabelas.sql em um banco limpo.

USE magnasync;

-- ============================================================
-- INSERTS BASE DO SISTEMA
-- ============================================================

INSERT INTO status_chamado (descricao) VALUES
('Aberto'),
('Em Andamento'),
('Finalizado'),
('Cancelado');

INSERT INTO unidade (medida) VALUES
('GB'),
('MB'),
('TB'),
('NucleosFisicos'),
('NucleosLogicos'),
('%'),
('Mhz'),
('MB/s'),
('ms');

INSERT INTO tipoComponente (tipo) VALUES
('Ram'),
('Disco'),
('Processador'),
('Rede - Download'),
('Rede - Upload'),
('Rede - Latência'),
('Rede - Download (%)'),
('Rede - Upload (%)');

-- Componentes de rede (IDs 1 a 5; valor fica NULL; fkTipo e fkUnidade vêm das tabelas acima)
INSERT INTO componente (fkTipo, fkUnidade) VALUES
(
    (SELECT id FROM tipoComponente WHERE tipo = 'Rede - Download'),
    (SELECT id FROM unidade WHERE medida = 'MB/s')
),
(
    (SELECT id FROM tipoComponente WHERE tipo = 'Rede - Upload'),
    (SELECT id FROM unidade WHERE medida = 'MB/s')
),
(
    (SELECT id FROM tipoComponente WHERE tipo = 'Rede - Latência'),
    (SELECT id FROM unidade WHERE medida = 'ms')
),
(
    (SELECT id FROM tipoComponente WHERE tipo = 'Rede - Download (%)'),
    (SELECT id FROM unidade WHERE medida = '%')
),
(
    (SELECT id FROM tipoComponente WHERE tipo = 'Rede - Upload (%)'),
    (SELECT id FROM unidade WHERE medida = '%')
);

-- Componentes monitorados complementares (IDs 6 a 8: CPU %, RAM %, Disco %)
INSERT INTO componente (id, valor, fkTipo, fkUnidade) VALUES
(6, NULL, 3, 6),
(7, NULL, 1, 6),
(8, NULL, 2, 6);

-- Comandos de monitoramento de cada tipo (menu do Python)
-- Colunas de comandos: fkTipo, biblioteca, comando, descricao
INSERT INTO comandos (fkTipo, biblioteca, comando, descricao) VALUES
(1, 'psutil', 'virtual_memory.percent', 'Percentual de uso'),
(1, 'psutil', 'virtual_memory.total', 'Total'),
(1, 'psutil', 'virtual_memory.available', 'Disponível'),
(2, 'psutil', 'disk_usage.percent', 'Percentual de uso'),
(2, 'psutil', 'disk_usage.total', 'Total'),
(2, 'psutil', 'disk_usage.free', 'Disponível'),
(3, 'psutil', 'cpu_percent', 'Percentual de uso'),
(3, 'psutil', 'cpu_freq', 'Frequência atual'),
(3, 'psutil', 'cpu_count', 'Núcleos lógicos');

INSERT INTO cargo (funcao) VALUES
('Gerente'),
('Analista'),
('Administração');

-- Hospitais base (IDs 1 e 2)
INSERT INTO hospital (nome, cnpj, telefone, email, cep, numero) VALUES
('Hospital_MagnaSync', '00000000000000', '1100000000', 'magnasync@hospital.com', '00000000', '100'),
('Hospital_das_Clinicas', '10000000000011', '1110000000', 'hospitaldasclinicas@hospital.com', '00000090', '101');

-- Endereços base
INSERT INTO endereco (cep, logradouro, numero, complemento) VALUES
('00000000', 'Rua MagnaSync', '100', 'Sala 1'),
('00000090', 'Avenida das Clínicas', '101', NULL);

INSERT INTO categoria_alerta (classificacao) VALUES
('Atenção'),
('Crítico'),
('Bloqueio');

-- Funcionários iniciais (senha usa o valor padrão '1234')
INSERT INTO funcionario (nome, hospital_id, cargo_id) VALUES
(
    'Carlos Magno',
    (SELECT id FROM hospital WHERE nome = 'Hospital_MagnaSync'),
    (SELECT id FROM cargo WHERE funcao = 'Administração')
),
(
    'Bianca Silva',
    (SELECT id FROM hospital WHERE nome = 'Hospital_das_Clinicas'),
    (SELECT id FROM cargo WHERE funcao = 'Gerente')
),
(
    'Bernardo Lopes',
    (SELECT id FROM hospital WHERE nome = 'Hospital_das_Clinicas'),
    (SELECT id FROM cargo WHERE funcao = 'Analista')
);

-- Contatos iniciais
INSERT INTO contato (telefone, email, fkFuncionario) VALUES
(
    '11999990001',
    'carlosmagno@magnasync.com',
    (SELECT id FROM funcionario WHERE nome = 'Carlos Magno')
),
(
    '11999990002',
    'bianca@hospital.com',
    (SELECT id FROM funcionario WHERE nome = 'Bianca Silva')
),
(
    '11999990002',
    'bernardo.analista@magnasync.com',
    (SELECT id FROM funcionario WHERE nome = 'Bernardo Lopes')
);

-- ============================================================
-- DADOS DE TELEMETRIA E DEMONSTRAÇÃO (3 SERVIDORES PACS - HOSPITAL DAS CLÍNICAS)
-- ============================================================

-- Servidores PACS (equipamentos 1 a 3 vinculados ao Hospital_das_Clinicas, id = 2)
INSERT INTO equipamento (id, nome, fabricante, mac_adress, hospital_id) VALUES
(1, 'Servidor PACS 01 – Armazenamento Principal', 'GE Centricity PACS-01',      '00:1B:44:11:3A:01', 2),
(2, 'Servidor PACS 02 – Contingência',            'GE Centricity PACS-02',      '00:1B:44:11:3A:02', 2),
(3, 'Servidor PACS 03 – Indexação DICOM',         'Dell PowerEdge R750-DICOM',  '00:1B:44:11:3A:03', 2);

-- Parâmetros de monitoramento (metrica = id de comandos: RAM=1, Disco=4, CPU=7; Rede=NULL)
INSERT INTO parametro (id, fkEquipamento, fkComponente, metrica) VALUES
(1, 1, 1, NULL), (1, 1, 3, NULL), (1, 1, 6, 7), (1, 1, 7, 1), (1, 1, 8, 4),
(1, 2, 1, NULL), (1, 2, 3, NULL), (1, 2, 6, 7), (1, 2, 7, 1), (1, 2, 8, 4),
(1, 3, 1, NULL), (1, 3, 3, NULL), (1, 3, 6, 7), (1, 3, 7, 1), (1, 3, 8, 4);

-- Leituras iniciais (tempo de monitoramento do Hospital das Clínicas)
INSERT INTO leitura (id, fkEquipamento, fkComponente, fkMetrica, valor, data_hora) VALUES
(1, 1, 6, 1, 41.0, NOW() - INTERVAL 120 DAY),
(2, 2, 6, 1, 39.5, NOW() - INTERVAL 90 DAY),
(3, 3, 6, 1, 43.2, NOW() - INTERVAL 60 DAY);

-- Telemetria recente (últimos minutos) para Visão Geral e Saúde da Coleta (3 de 3 online)
INSERT INTO leitura (id, fkEquipamento, fkComponente, fkMetrica, valor, data_hora) VALUES
-- Servidor 1
(4,  1, 6, 1, 64.2, NOW() - INTERVAL 2 MINUTE),
(5,  1, 7, 1, 78.5, NOW() - INTERVAL 2 MINUTE),
(6,  1, 8, 1, 71.0, NOW() - INTERVAL 2 MINUTE),
(7,  1, 1, 1, 42.8, NOW() - INTERVAL 2 MINUTE),
(8,  1, 3, 1, 18.4, NOW() - INTERVAL 2 MINUTE),
-- Servidor 2
(9,  2, 6, 1, 48.5, NOW() - INTERVAL 3 MINUTE),
(10, 2, 7, 1, 61.3, NOW() - INTERVAL 3 MINUTE),
(11, 2, 8, 1, 58.9, NOW() - INTERVAL 3 MINUTE),
(12, 2, 1, 1, 36.4, NOW() - INTERVAL 3 MINUTE),
(13, 2, 3, 1, 14.2, NOW() - INTERVAL 3 MINUTE),
-- Servidor 3
(14, 3, 6, 1, 55.1, NOW() - INTERVAL 4 MINUTE),
(15, 3, 7, 1, 69.0, NOW() - INTERVAL 4 MINUTE),
(16, 3, 8, 1, 66.4, NOW() - INTERVAL 4 MINUTE),
(17, 3, 1, 1, 51.2, NOW() - INTERVAL 4 MINUTE),
(18, 3, 3, 1, 22.0, NOW() - INTERVAL 4 MINUTE);

-- Leituras que geraram alertas ao longo das últimas 4 semanas (Sem 1 a Sem 4)
INSERT INTO leitura (id, fkEquipamento, fkComponente, fkMetrica, valor, data_hora) VALUES
-- Semana 1 (22 a 28 dias atrás)
(19, 1, 6, 1, 98.4,  NOW() - INTERVAL 26 DAY - INTERVAL 4 HOUR),
(20, 2, 8, 1, 93.1,  NOW() - INTERVAL 24 DAY - INTERVAL 3 HOUR),
(21, 3, 3, 1, 142.0, NOW() - INTERVAL 23 DAY - INTERVAL 2 HOUR),
(22, 1, 7, 1, 83.5,  NOW() - INTERVAL 22 DAY - INTERVAL 5 HOUR),
-- Semana 2 (15 a 21 dias atrás)
(23, 2, 8, 1, 97.6,  NOW() - INTERVAL 20 DAY - INTERVAL 3 HOUR),
(24, 3, 8, 1, 91.8,  NOW() - INTERVAL 18 DAY - INTERVAL 4 HOUR),
(25, 1, 3, 1, 134.0, NOW() - INTERVAL 17 DAY - INTERVAL 2 HOUR),
(26, 2, 7, 1, 84.2,  NOW() - INTERVAL 16 DAY - INTERVAL 6 HOUR),
-- Semana 3 (8 a 14 dias atrás — semana anterior à atual)
(27, 3, 6, 1, 96.9,  NOW() - INTERVAL 13 DAY - INTERVAL 4 HOUR),
(28, 1, 7, 1, 92.4,  NOW() - INTERVAL 11 DAY - INTERVAL 3 HOUR),
(29, 2, 6, 1, 90.8,  NOW() - INTERVAL 10 DAY - INTERVAL 5 HOUR),
(30, 3, 8, 1, 85.1,  NOW() - INTERVAL 9 DAY - INTERVAL 2 HOUR),
-- Semana 4 (últimos 7 dias — distribuído diariamente)
(31, 1, 6, 1, 99.1,  NOW() - INTERVAL 6 DAY - INTERVAL 3 HOUR),
(32, 2, 7, 1, 93.2,  NOW() - INTERVAL 6 DAY - INTERVAL 1 HOUR),
(33, 3, 8, 1, 97.8,  NOW() - INTERVAL 5 DAY - INTERVAL 4 HOUR),
(34, 1, 8, 1, 84.9,  NOW() - INTERVAL 5 DAY - INTERVAL 2 HOUR),
(35, 2, 6, 1, 92.7,  NOW() - INTERVAL 4 DAY - INTERVAL 5 HOUR),
(36, 3, 6, 1, 90.5,  NOW() - INTERVAL 4 DAY - INTERVAL 2 HOUR),
(37, 1, 3, 1, 185.0, NOW() - INTERVAL 3 DAY - INTERVAL 4 HOUR),
(38, 2, 7, 1, 83.4,  NOW() - INTERVAL 3 DAY - INTERVAL 1 HOUR),
(39, 3, 3, 1, 128.0, NOW() - INTERVAL 2 DAY - INTERVAL 3 HOUR),
(40, 2, 3, 1, 62.5,  NOW() - INTERVAL 2 DAY - INTERVAL 1 HOUR),
(41, 1, 6, 1, 96.4,  NOW() - INTERVAL 1 DAY - INTERVAL 4 HOUR),
(42, 3, 8, 1, 82.9,  NOW() - INTERVAL 1 DAY - INTERVAL 2 HOUR),
(43, 1, 6, 1, 94.8,  NOW() - INTERVAL 3 HOUR),
(44, 2, 6, 1, 81.6,  NOW() - INTERVAL 2 HOUR);

-- Alertas vinculados às leituras (1 = Atenção, 2 = Crítico, 3 = Bloqueio)
INSERT INTO alerta (id, data_hora, leitura_id, categoria_alerta_id) VALUES
(1,  NOW() - INTERVAL 26 DAY - INTERVAL 4 HOUR, 19, 3),
(2,  NOW() - INTERVAL 24 DAY - INTERVAL 3 HOUR, 20, 2),
(3,  NOW() - INTERVAL 23 DAY - INTERVAL 2 HOUR, 21, 2),
(4,  NOW() - INTERVAL 22 DAY - INTERVAL 5 HOUR, 22, 1),
(5,  NOW() - INTERVAL 20 DAY - INTERVAL 3 HOUR, 23, 3),
(6,  NOW() - INTERVAL 18 DAY - INTERVAL 4 HOUR, 24, 2),
(7,  NOW() - INTERVAL 17 DAY - INTERVAL 2 HOUR, 25, 2),
(8,  NOW() - INTERVAL 16 DAY - INTERVAL 6 HOUR, 26, 1),
(9,  NOW() - INTERVAL 13 DAY - INTERVAL 4 HOUR, 27, 3),
(10, NOW() - INTERVAL 11 DAY - INTERVAL 3 HOUR, 28, 2),
(11, NOW() - INTERVAL 10 DAY - INTERVAL 5 HOUR, 29, 2),
(12, NOW() - INTERVAL 9 DAY - INTERVAL 2 HOUR,  30, 1),
(13, NOW() - INTERVAL 6 DAY - INTERVAL 3 HOUR,  31, 3),
(14, NOW() - INTERVAL 6 DAY - INTERVAL 1 HOUR,  32, 2),
(15, NOW() - INTERVAL 5 DAY - INTERVAL 4 HOUR,  33, 3),
(16, NOW() - INTERVAL 5 DAY - INTERVAL 2 HOUR,  34, 1),
(17, NOW() - INTERVAL 4 DAY - INTERVAL 5 HOUR,  35, 2),
(18, NOW() - INTERVAL 4 DAY - INTERVAL 2 HOUR,  36, 2),
(19, NOW() - INTERVAL 3 DAY - INTERVAL 4 HOUR,  37, 3),
(20, NOW() - INTERVAL 3 DAY - INTERVAL 1 HOUR,  38, 1),
(21, NOW() - INTERVAL 2 DAY - INTERVAL 3 HOUR,  39, 2),
(22, NOW() - INTERVAL 2 DAY - INTERVAL 1 HOUR,  40, 1),
(23, NOW() - INTERVAL 1 DAY - INTERVAL 4 HOUR,  41, 2),
(24, NOW() - INTERVAL 1 DAY - INTERVAL 2 HOUR,  42, 1),
(25, NOW() - INTERVAL 3 HOUR,                   43, 2),
(26, NOW() - INTERVAL 2 HOUR,                   44, 1);

-- Chamados ao longo das 4 semanas (1 = Aberto, 2 = Em Andamento, 3 = Finalizado, 4 = Cancelado)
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

-- ============================================================
-- CONSULTAS DE CONFERÊNCIA
-- ============================================================

-- Alertas acionados
SELECT a.id, h.nome AS hospital, e.mac_adress, t.tipo AS componente,
       ca.classificacao, l.valor, a.data_hora
FROM alerta a
JOIN categoria_alerta ca ON ca.id = a.categoria_alerta_id
JOIN leitura l ON l.id = a.leitura_id
JOIN equipamento e ON e.id = l.fkEquipamento
JOIN hospital h ON h.id = e.hospital_id
JOIN componente c ON c.id = l.fkComponente
JOIN tipoComponente t ON t.id = c.fkTipo
ORDER BY a.data_hora DESC;

-- Funcionários, cargos, hospitais e contatos
SELECT
    f.nome AS "Nome do funcionário",
    h.nome AS "Nome do Hospital",
    c.funcao AS "Função",
    ct.email AS "E-mail",
    ct.telefone AS "Telefone"
FROM funcionario AS f
JOIN cargo AS c ON f.cargo_id = c.id
JOIN hospital AS h ON f.hospital_id = h.id
LEFT JOIN contato AS ct ON ct.fkFuncionario = f.id;

SELECT * FROM funcionario;
SELECT * FROM contato;
SELECT * FROM hospital;
SELECT * FROM endereco;
SELECT * FROM leitura;
SELECT * FROM equipamento;
SELECT * FROM unidade;
SELECT * FROM componente;
SELECT funcao FROM cargo;

-- Views
SELECT * FROM vw_historico_leituras;
SELECT * FROM vw_incidentes;
SELECT * FROM vw_hospitais_base;
