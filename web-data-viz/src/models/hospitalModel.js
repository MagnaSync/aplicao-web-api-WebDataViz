var database = require("../database/config");

function cadastrar(nome, cnpj, telefone, email, cep, numero) {
    console.log("ACESSEI O HOSPITAL MODEL - function cadastrar():", nome, cnpj, telefone, email, cep, numero);
    var instrucaoSql = `
        INSERT INTO hospital (nome, cnpj, telefone, email) VALUES ('${nome}', '${cnpj}', '${telefone}', '${email}');
    `;
    console.log("Executando a instrução SQL: \n" + instrucaoSql);
    return database.executar(instrucaoSql);
}

function listar() {
    console.log("ACESSEI O HOSPITAL MODEL - function listar()");
    var instrucaoSql = `
        SELECT id, nome, cnpj, telefone, email 
        FROM hospital 
        WHERE id != 1;
    `;
    console.log("Executando a instrução SQL: \n" + instrucaoSql);
    return database.executar(instrucaoSql);
}

function editar(id, nome, cnpj, telefone, email, cep, numero) {
    console.log("ACESSEI O HOSPITAL MODEL - function editar():", id, nome);
    var instrucaoSql = `
        UPDATE hospital 
        SET nome = '${nome}', cnpj = '${cnpj}', telefone = '${telefone}', 
            email = '${email}'
        WHERE id = ${id};
    `;
    console.log("Executando a instrução SQL: \n" + instrucaoSql);
    return database.executar(instrucaoSql);
}

async function deletar(id) {
    var hospitalId = Number(id);
    console.log("ACESSEI O HOSPITAL MODEL - function deletar():", hospitalId);

    await database.executar(`DELETE ch FROM chamado ch JOIN alerta a ON a.id = ch.fkAlerta JOIN leitura l ON l.id = a.leitura_id JOIN equipamento e ON e.id = l.fkEquipamento WHERE e.hospital_id = ${hospitalId};`);
    await database.executar(`DELETE a FROM alerta a JOIN leitura l ON l.id = a.leitura_id JOIN equipamento e ON e.id = l.fkEquipamento WHERE e.hospital_id = ${hospitalId};`);
    await database.executar(`DELETE l FROM leitura l JOIN equipamento e ON e.id = l.fkEquipamento WHERE e.hospital_id = ${hospitalId};`);
    await database.executar(`DELETE p FROM parametro p JOIN equipamento e ON e.id = p.fkEquipamento WHERE e.hospital_id = ${hospitalId};`);
    await database.executar(`DELETE pr FROM processo_ram pr JOIN equipamento e ON e.id = pr.fkEquipamento WHERE e.hospital_id = ${hospitalId};`);
    await database.executar(`DELETE FROM equipamento WHERE hospital_id = ${hospitalId};`);
    await database.executar(`DELETE c FROM contato c JOIN funcionario f ON f.id = c.fkFuncionario WHERE f.hospital_id = ${hospitalId};`);
    await database.executar(`DELETE FROM funcionario WHERE hospital_id = ${hospitalId};`);

    var instrucaoSql = `
        DELETE FROM hospital WHERE id = ${hospitalId};
    `;
    console.log("Executando a instrução SQL: \n" + instrucaoSql);
    return database.executar(instrucaoSql);
}

module.exports = {
    cadastrar,
    listar,
    editar,
    deletar
};
