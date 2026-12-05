-- Arquivo de criação das tabelas e views do banco MagnaSync (MySQL).
-- Execute este arquivo primeiro; em seguida execute script-inserts-selects.sql.

CREATE DATABASE IF NOT EXISTS magnasync;
USE magnasync;

CREATE TABLE hospital (
    id INT PRIMARY KEY AUTO_INCREMENT,
    nome VARCHAR(150) NOT NULL,
    cnpj CHAR(14) NOT NULL,
    telefone VARCHAR(20) NOT NULL,
    email VARCHAR(150) NOT NULL,
    cep CHAR(8) NULL,
    numero VARCHAR(45) NULL
);

CREATE TABLE endereco (
    id INT PRIMARY KEY AUTO_INCREMENT,
    cep CHAR(8) NOT NULL,
    logradouro VARCHAR(150) NOT NULL,
    numero VARCHAR(45) NOT NULL,
    complemento VARCHAR(45) NULL
);

CREATE TABLE cargo (
    id INT PRIMARY KEY AUTO_INCREMENT,
    funcao VARCHAR(60) NOT NULL
);

CREATE TABLE funcionario (
    id INT PRIMARY KEY AUTO_INCREMENT,
    nome VARCHAR(100) NOT NULL,
    senha VARCHAR(145) NOT NULL DEFAULT 'sptech@123',
    hospital_id INT NOT NULL,
    cargo_id INT NOT NULL,
    FOREIGN KEY (hospital_id) REFERENCES hospital(id),
    FOREIGN KEY (cargo_id) REFERENCES cargo(id)
);

CREATE TABLE contato (
    id INT PRIMARY KEY AUTO_INCREMENT,
    telefone VARCHAR(11),
    email VARCHAR(45),
    fkFuncionario INT NOT NULL,
    FOREIGN KEY (fkFuncionario) REFERENCES funcionario(id)
);

CREATE TABLE equipamento (
    id INT PRIMARY KEY AUTO_INCREMENT,
    nome VARCHAR(100) NULL,
    fabricante VARCHAR(60) NULL,
    mac_adress CHAR(17) NOT NULL,
    hospital_id INT NOT NULL,
    FOREIGN KEY (hospital_id) REFERENCES hospital(id)
);

CREATE TABLE status_equipamento (
    id INT PRIMARY KEY AUTO_INCREMENT,
    fkEquipamento INT NOT NULL,
    status ENUM('online', 'offline') NOT NULL,
    data_hora DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (fkEquipamento) REFERENCES equipamento(id)
);

CREATE TABLE unidade (
    id INT PRIMARY KEY AUTO_INCREMENT,
    medida VARCHAR(45) UNIQUE NOT NULL
);

CREATE TABLE tipoComponente (
    id INT PRIMARY KEY AUTO_INCREMENT,
    tipo VARCHAR(45) UNIQUE NOT NULL
);

CREATE TABLE componente (
    id INT PRIMARY KEY AUTO_INCREMENT,
    valor BIGINT,
    fkTipo INT,
    fkUnidade INT,
    FOREIGN KEY (fkTipo) REFERENCES tipoComponente(id),
    FOREIGN KEY (fkUnidade) REFERENCES unidade(id)
);

CREATE TABLE comandos (
    id INT AUTO_INCREMENT,
    fkTipo INT NOT NULL,
    biblioteca VARCHAR(45),
    comando VARCHAR(45),
    descricao VARCHAR(60) NOT NULL,
    PRIMARY KEY (id, fkTipo),
    FOREIGN KEY (fkTipo) REFERENCES tipoComponente(id)
);

CREATE TABLE parametro (
    id INT,
    fkEquipamento INT NOT NULL,
    fkComponente INT NOT NULL,
    metrica INT,
    PRIMARY KEY (id, fkEquipamento, fkComponente),
    FOREIGN KEY (fkEquipamento) REFERENCES equipamento(id),
    FOREIGN KEY (fkComponente) REFERENCES componente(id)
);

CREATE TABLE leitura (
    id INT PRIMARY KEY AUTO_INCREMENT,
    fkEquipamento INT NOT NULL,
    fkComponente INT NOT NULL,
    fkMetrica INT NOT NULL,
    valor DOUBLE NOT NULL,
    data_hora DATETIME NOT NULL,
    FOREIGN KEY (
        fkMetrica,
        fkEquipamento,
        fkComponente
    ) REFERENCES parametro (
        id,
        fkEquipamento,
        fkComponente
    )
);

CREATE TABLE categoria_alerta (
    id INT PRIMARY KEY AUTO_INCREMENT,
    classificacao VARCHAR(45) NOT NULL
);

CREATE TABLE alerta (
    id INT PRIMARY KEY AUTO_INCREMENT,
    data_hora DATETIME NOT NULL,
    leitura_id INT NOT NULL,
    categoria_alerta_id INT NOT NULL,
    FOREIGN KEY (leitura_id) REFERENCES leitura(id),
    FOREIGN KEY (categoria_alerta_id) REFERENCES categoria_alerta(id)
);

CREATE TABLE status_chamado (
    id INT PRIMARY KEY AUTO_INCREMENT,
    descricao VARCHAR(20) NOT NULL
);

CREATE TABLE chamado (
    id INT PRIMARY KEY AUTO_INCREMENT,
    slack_canal_id VARCHAR(50) NOT NULL,
    slack_mensagem_ts VARCHAR(50) NOT NULL,
    data_abertura DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL,
    data_fim DATETIME NOT NULL,
    fkAlerta INT NOT NULL,
    fkStatus INT NOT NULL DEFAULT 1,
    FOREIGN KEY (fkAlerta) REFERENCES alerta(id),
    FOREIGN KEY (fkStatus) REFERENCES status_chamado(id)
);

CREATE TABLE processo_ram (
    id INT PRIMARY KEY AUTO_INCREMENT,
    fkEquipamento INT NOT NULL,
    nome VARCHAR(100) NOT NULL,
    pid INT NOT NULL,
    instancias INT NOT NULL DEFAULT 1,
    mb DOUBLE NOT NULL,
    data_hora DATETIME NOT NULL,
    FOREIGN KEY (fkEquipamento) REFERENCES equipamento(id),
    INDEX idx_processo_ram (fkEquipamento, data_hora)
);

CREATE TABLE relatorio (
    id INT PRIMARY KEY AUTO_INCREMENT,
    tipo VARCHAR(50) NOT NULL,
    nome_arquivo VARCHAR(255),
    arquivo MEDIUMBLOB,
    tamanho_arquivo INT,

    status ENUM(
        'PENDENTE',
        'PROCESSANDO',
        'CONCLUIDO',
        'ERRO'
    ) NOT NULL DEFAULT 'PENDENTE',

    data_solicitacao DATETIME DEFAULT CURRENT_TIMESTAMP,
    data_conclusao DATETIME,
    mensagem_erro TEXT,

    fkEquipamento INT NOT NULL,

    FOREIGN KEY (fkEquipamento)
        REFERENCES equipamento(id)
        
);

-- ============================================================
-- VIEWS
-- ============================================================

-- View do histórico de leituras (a unidade vem de componente.fkUnidade)
CREATE OR REPLACE VIEW vw_historico_leituras AS
SELECT
    l.id AS id_leitura,
    h.nome AS hospital,
    e.id AS id_equipamento,
    e.mac_adress AS mac_address,
    tc.tipo AS componente,
    cmd.descricao AS metrica,
    ROUND(l.valor, 2) AS valor_captura,
    u.medida AS unidade,
    l.data_hora AS data_hora
FROM leitura l
JOIN parametro p
    ON l.fkMetrica = p.id
    AND l.fkEquipamento = p.fkEquipamento
    AND l.fkComponente = p.fkComponente
JOIN equipamento e
    ON l.fkEquipamento = e.id
JOIN hospital h
    ON e.hospital_id = h.id
JOIN componente c
    ON l.fkComponente = c.id
JOIN tipoComponente tc
    ON c.fkTipo = tc.id
LEFT JOIN comandos cmd
    ON p.metrica = cmd.id
    AND cmd.fkTipo = tc.id
LEFT JOIN unidade u
    ON c.fkUnidade = u.id;

-- Views para a Dashboard Executiva e Relatório PDF (Admin Geral)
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

CREATE OR REPLACE VIEW vw_quedas_equipamento AS
SELECT
    e.hospital_id,
    s.fkEquipamento,
    s.status,
    s.data_hora,
    LEAD(s.data_hora) OVER (
        PARTITION BY s.fkEquipamento
        ORDER BY s.data_hora, s.id
    ) AS prox_data_hora
FROM status_equipamento s
JOIN equipamento e ON e.id = s.fkEquipamento;
