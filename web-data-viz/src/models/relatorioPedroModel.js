var database = require("../database/config");

// Dados da máquina para o cabeçalho do relatório.
// O id chega já validado como inteiro (controller), então a montagem por texto é segura.
function equipamentoDetalhe(equipamentoId) {
    return database.executar(
        "SELECT e.id, e.mac_adress, " +
        "COALESCE(NULLIF(e.nome, ''), CONCAT('Equipamento ', e.id)) AS nome, " +
        "h.nome AS hospital " +
        "FROM equipamento e JOIN hospital h ON h.id = e.hospital_id " +
        "WHERE e.id = " + equipamentoId
    );
}

module.exports = { equipamentoDetalhe };
