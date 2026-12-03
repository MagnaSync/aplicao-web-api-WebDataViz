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
INSERT INTO hospital (nome, cnpj, telefone, email) VALUES
('Hospital_MagnaSync', '00000000000000', '1100000000', 'magnasync@hospital.com'),
('Hospital_das_Clinicas', '10000000000011', '1110000000', 'hospitaldasclinicas@hospital.com');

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
