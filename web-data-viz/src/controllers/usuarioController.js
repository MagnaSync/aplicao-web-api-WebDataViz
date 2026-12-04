var usuarioModel = require("../models/usuarioModel");

function ehCargoAdmin(funcao) {
    var f = String(funcao || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .trim()
        .toLowerCase();
    return f.includes("administrac") || f.includes("administrador") || f === "admin";
}

function autenticar(req, res) {
    var email = req.body.emailServer;
    var senha = req.body.senhaServer;

    if (email == undefined) {
        res.status(400).send("Seu email está undefined!");
    } else if (senha == undefined) {
        res.status(400).send("Sua senha está indefinida!");
    } else {
        usuarioModel.autenticar(email, senha)
            .then(
                function (resultadoAutenticar) {
                    console.log(`\nResultados encontrados: ${resultadoAutenticar.length}`);

                    if (resultadoAutenticar.length == 1) {
                        res.json(resultadoAutenticar[0]);
                    } else if (resultadoAutenticar.length == 0) {
                        res.status(403).send("Email e/ou senha inválido(s)");
                    } else {
                        res.status(403).send("Mais de um usuário com o mesmo login e senha!");
                    }
                }
            ).catch(
                function (erro) {
                    console.log(erro);
                    console.log("\nHouve um erro ao realizar o login! Erro: ", erro.sqlMessage);
                    res.status(500).json(erro.sqlMessage);
                }
            );
    }
}

function cadastrar(req, res) {
    var nome = req.body.nomeServer;
    var email = req.body.emailServer;
    var senha = req.body.senhaServer;
    var cargo_id = req.body.cargoServer;
    var hospital_id = req.body.idHospitalVincularServer;

    if (nome == undefined) {
        res.status(400).send("Seu nome está undefined!");
    } else if (email == undefined) {
        res.status(400).send("Seu email está undefined!");
    } else if (senha == undefined) {
        res.status(400).send("Sua senha está undefined!");
    } else if (hospital_id == undefined) {
        res.status(400).send("Seu hospital a vincular está undefined!");
    } else if (cargo_id == undefined) {
        res.status(400).send("Seu cargo a vincular está undefined!");
    } else {
        usuarioModel.buscarCargoPorId(cargo_id)
            .then(function (cargos) {
                if (!cargos || cargos.length === 0) {
                    return res.status(400).send("Cargo inválido.");
                }
                if (ehCargoAdmin(cargos[0].funcao)) {
                    return res.status(403).send("Não é permitido cadastrar funcionário com cargo de Administração.");
                }
                return usuarioModel.cadastrar(nome, email, senha, hospital_id, cargo_id)
                    .then(
                        function (resultado) {
                            res.json(resultado);
                        }
                    ).catch(
                        function (erro) {
                            console.log(erro);
                            console.log(
                                "\nHouve um erro ao realizar o cadastro! Erro: ",
                                erro.sqlMessage
                            );
                            res.status(500).json(erro.sqlMessage);
                        }
                    );
            })
            .catch(function (erro) {
                console.log(erro);
                res.status(500).json(erro.sqlMessage);
            });
    }
}

function listarCargos(req, res) {
    usuarioModel.listarCargos()
        .then(
            function (resultado) {
                res.json(resultado);
            }
        ).catch(
            function (erro) {
                console.log(erro);
                console.log(
                    "\nHouve um erro ao buscar os cargos! Erro: ",
                    erro.sqlMessage
                );
                res.status(500).json(erro.sqlMessage);
            }
        );
}

function listarFuncionarios(req, res) {
    var idHospital = req.query.idHospital;
    usuarioModel.listarFuncionarios(idHospital)
        .then(function (resultado) {
            res.json(resultado);
        })
        .catch(function (erro) {
            console.log(erro);
            res.status(500).json(erro.sqlMessage);
        });
}

function editar(req, res) {
    var id = req.params.id;
    var nome = req.body.nomeServer;
    var email = req.body.emailServer;
    var cargo_id = req.body.cargoServer;
    var senha = req.body.senhaServer;

    if (!id || !nome || !email || !cargo_id || cargo_id == "null") {
        res.status(400).send("Dados obrigatórios para edição estão faltando!");
    } else {
        usuarioModel.buscarCargoPorId(cargo_id)
            .then(function (cargos) {
                if (!cargos || cargos.length === 0) {
                    return res.status(400).send("Cargo inválido.");
                }
                if (ehCargoAdmin(cargos[0].funcao)) {
                    return res.status(403).send("Não é permitido cadastrar funcionário com cargo de Administração.");
                }
                return usuarioModel.editar(id, nome, email, cargo_id, senha)
                    .then(function (resultado) {
                        res.json(resultado);
                    })
                    .catch(function (erro) {
                        console.log(erro);
                        res.status(500).json(erro.sqlMessage);
                    });
            })
            .catch(function (erro) {
                console.log(erro);
                res.status(500).json(erro.sqlMessage);
            });
    }
}

function deletar(req, res) {
    var id = req.params.id;

    if (!id) {
        res.status(400).send("O id do funcionário está undefined!");
    } else {
        usuarioModel.deletar(id)
            .then(function (resultado) {
                res.json(resultado);
            })
            .catch(function (erro) {
                console.log(erro);
                res.status(500).json(erro.sqlMessage);
            });
    }
}

function cadastrarCargo(req, res) {
    var funcao = req.body.funcaoServer;

    if (funcao == undefined || funcao.trim() == "") {
        res.status(400).send("A função do cargo está undefined!");
    } else {
        usuarioModel.cadastrarCargo(funcao)
            .then(function (resultado) {
                res.json(resultado);
            })
            .catch(function (erro) {
                console.log(erro);
                res.status(500).json(erro.sqlMessage);
            });
    }
}

function editarCargo(req, res) {
    var id = req.params.id;
    var funcao = req.body.funcaoServer;

    if (id == undefined) {
        res.status(400).send("O id do cargo está undefined!");
    } else if (funcao == undefined || funcao.trim() == "") {
        res.status(400).send("A função do cargo está undefined!");
    } else {
        usuarioModel.editarCargo(id, funcao)
            .then(function (resultado) {
                res.json(resultado);
            })
            .catch(function (erro) {
                console.log(erro);
                res.status(500).json(erro.sqlMessage);
            });
    }
}

function deletarCargo(req, res) {
    var id = req.params.id;

    if (id == undefined) {
        res.status(400).send("O id do cargo está undefined!");
    } else {
        usuarioModel.deletarCargo(id)
            .then(function (resultado) {
                res.json(resultado);
            })
            .catch(function (erro) {
                console.log(erro);
                if (erro.code === "ER_ROW_IS_REFERENCED_2") {
                    res.status(409).send("Não é possível excluir um cargo com funcionários vinculados.");
                } else {
                    res.status(500).json(erro.sqlMessage);
                }
            });
    }
}

function redefinirSenha(req, res) {
    var email = req.body.emailServer;
    var novaSenha = req.body.novaSenhaServer;

    if (!email || !novaSenha) {
        res.status(400).send("E-mail e nova senha são obrigatórios!");
    } else {
        usuarioModel.redefinirSenha(email, novaSenha)
            .then(function (resultado) {
                if (resultado.affectedRows === 0) {
                    res.status(404).send("E-mail não encontrado no sistema.");
                } else {
                    res.json({ mensagem: "Senha redefinida com sucesso!" });
                }
            })
            .catch(function (erro) {
                console.log(erro);
                res.status(500).json(erro.sqlMessage);
            });
    }
}

module.exports = {
    autenticar,
    listarCargos,
    listarFuncionarios,
    editar,
    deletar,
    cadastrar,
    cadastrarCargo,
    editarCargo,
    deletarCargo,
    redefinirSenha
};
