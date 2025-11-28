const express = require("express");
const mysql = require("mysql2");
const cors = require("cors");
const path = require("path");

const app = express();
app.use(express.json());
app.use(cors());
app.use(express.static("."));

// CONFIGURAÇÃO MYSQL
const connection = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'fitgym'
});

// CONECTAR AO MYSQL
connection.connect((err) => {
    if (err) {
        console.error('❌ ERRO MySQL:', err.message);
        console.log('💡 Verifique:');
        console.log('   • MySQL está rodando (XAMPP/WAMP)');
        console.log('   • Senha está correta');
        console.log('   • Banco existe');
        return;
    }
    console.log('✅ Conectado ao MySQL!');
    criarTabelas();
});

// CRIAR TABELAS - VERSÃO CORRIGIDA
function criarTabelas() {
    console.log('🗃️ Criando tabelas...');
    
    const tabelas = [
        `CREATE TABLE IF NOT EXISTS gestores (
            id INT AUTO_INCREMENT PRIMARY KEY,
            nome VARCHAR(100),
            email VARCHAR(100),
            senha VARCHAR(255)
        ) ENGINE=InnoDB`,
        
        `CREATE TABLE IF NOT EXISTS alunos (
            id INT AUTO_INCREMENT PRIMARY KEY,
            nome VARCHAR(100) NOT NULL,
            email VARCHAR(100) NOT NULL,
            telefone VARCHAR(20),
            senha VARCHAR(255) NOT NULL,
            data_cadastro DATE
        ) ENGINE=InnoDB`,
        
        `CREATE TABLE IF NOT EXISTS equipamentos (
            id INT AUTO_INCREMENT PRIMARY KEY,
            nome VARCHAR(100),
            status VARCHAR(20),
            localizacao VARCHAR(100)
        ) ENGINE=InnoDB`,
        
        `CREATE TABLE IF NOT EXISTS exercicios (
            id INT AUTO_INCREMENT PRIMARY KEY,
            nome VARCHAR(100),
            musculo VARCHAR(50),
            equipamento VARCHAR(100)
        ) ENGINE=InnoDB`,
        
        `CREATE TABLE IF NOT EXISTS treinos (
            id INT AUTO_INCREMENT PRIMARY KEY,
            aluno_id INT,
            nome_treino VARCHAR(100),  -- CORRIGIDO: nome_treino em vez de nome
            data_criacao TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB`,
        
        `CREATE TABLE IF NOT EXISTS treino_exercicios (
            id INT AUTO_INCREMENT PRIMARY KEY,
            treino_id INT,
            exercicio_id INT,
            series INT DEFAULT 3,
            repeticoes VARCHAR(20) DEFAULT '8-12',
            FOREIGN KEY (treino_id) REFERENCES treinos(id) ON DELETE CASCADE,
            FOREIGN KEY (exercicio_id) REFERENCES exercicios(id) ON DELETE CASCADE
        ) ENGINE=InnoDB`
    ];

    tabelas.forEach(sql => {
        connection.query(sql, (err) => {
            if (err) console.error('Erro tabela:', err.message);
        });
    });
    
    // INSERIR DADOS INICIAIS
    setTimeout(inserirDadosIniciais, 1000);
}

function inserirDadosIniciais() {
    // Gestor padrão
    connection.query('SELECT COUNT(*) as total FROM gestores', (err, results) => {
        if (err) return;
        
        if (results[0].total === 0) {
            connection.query(
                'INSERT INTO gestores (nome, email, senha) VALUES (?, ?, ?)',
                ['Admin', 'admin@fitgym.com', '123456'],
                (err) => {
                    if (!err) console.log('✅ Gestor padrão criado: admin@fitgym.com / 123456');
                }
            );
        }
    });

    // Exercícios padrão
    connection.query('SELECT COUNT(*) as total FROM exercicios', (err, results) => {
        if (err) return;
        
        if (results[0].total === 0) {
            const exercicios = [
                ['Supino Reto', 'Peito', 'Banco'],
                ['Supino Inclinado', 'Peito', 'Banco Inclinado'],
                ['Crucifixo', 'Peito', 'Halteres'],
                ['Agachamento Livre', 'Pernas', 'Barra'],
                ['Leg Press', 'Pernas', 'Máquina'],
                ['Cadeira Extensora', 'Pernas', 'Máquina'],
                ['Remada Curvada', 'Costas', 'Barra'],
                ['Puxada Alta', 'Costas', 'Máquina'],
                ['Desenvolvimento', 'Ombros', 'Barra'],
                ['Elevação Lateral', 'Ombros', 'Halteres'],
                ['Rosca Direta', 'Bíceps', 'Barra'],
                ['Tríceps Pulley', 'Tríceps', 'Máquina'],
                ['Abdominal Crunch', 'Abdômen', 'Colchonete']
            ];
            
            exercicios.forEach(exercicio => {
                connection.query(
                    'INSERT INTO exercicios (nome, musculo, equipamento) VALUES (?, ?, ?)',
                    exercicio
                );
            });
            console.log('✅ Exercícios padrão inseridos');
        }
    });
}

// ==================== ROTAS DA API ====================

// LOGIN
app.post("/api/login", (req, res) => {
    const { email, senha } = req.body;
    
    connection.query(
        'SELECT id, nome, email FROM gestores WHERE email = ? AND senha = ?',
        [email, senha],
        (err, results) => {
            if (err) {
                console.error('❌ Erro no login:', err);
                return res.status(500).json({ error: err.message });
            }
            
            if (results.length === 0) {
                return res.status(401).json({ message: "Credenciais inválidas" });
            }
            
            res.json({ 
                message: "Login realizado!", 
                gestor: results[0] 
            });
        }
    );
});

// CADASTRAR GESTOR
app.post("/api/cadastrarGestor", (req, res) => {
    const { nome, email, senha } = req.body;
    
    connection.query(
        'INSERT INTO gestores (nome, email, senha) VALUES (?, ?, ?)',
        [nome, email, senha],
        (err, results) => {
            if (err) {
                console.error('❌ Erro ao cadastrar gestor:', err);
                return res.status(400).json({ message: "Erro ao cadastrar" });
            }
            res.json({ message: "Gestor cadastrado!" });
        }
    );
});

// ALUNOS
app.get("/api/alunos", (req, res) => {
    connection.query('SELECT * FROM alunos', (err, results) => {
        if (err) {
            console.error('❌ Erro ao buscar alunos:', err);
            return res.status(500).json({ error: err.message });
        }
        res.json(results);
    });
});

// CADASTRAR ALUNO
app.post("/api/alunos", (req, res) => {
    console.log('📝 Recebendo dados do aluno:', req.body);
    
    const { nome, email, telefone, senha } = req.body;
    
    // VALIDAÇÃO
    if (!nome || !email || !senha) {
        return res.status(400).json({ 
            message: "Nome, email e senha são obrigatórios!" 
        });
    }

    // PRIMEIRO VERIFICAR SE EMAIL JÁ EXISTE
    connection.query(
        'SELECT id FROM alunos WHERE email = ?',
        [email],
        (err, results) => {
            if (err) {
                console.error('❌ Erro ao verificar email:', err);
                return res.status(500).json({ 
                    message: "Erro interno do servidor" 
                });
            }

            if (results.length > 0) {
                return res.status(400).json({ 
                    message: "Este email já está cadastrado!" 
                });
            }

            // SE NÃO EXISTIR, CADASTRAR
            connection.query(
                'INSERT INTO alunos (nome, email, telefone, senha) VALUES (?, ?, ?, ?)',
                [nome, email, telefone || '', senha],
                (err, results) => {
                    if (err) {
                        console.error('❌ Erro ao inserir aluno:', err);
                        return res.status(500).json({ 
                            message: "Erro ao cadastrar aluno no banco de dados" 
                        });
                    }

                    console.log('✅ Aluno cadastrado com ID:', results.insertId);
                    res.json({ 
                        message: "Aluno cadastrado com sucesso!",
                        alunoId: results.insertId 
                    });
                }
            );
        }
    );
});

app.delete("/api/alunos/:id", (req, res) => {
    const { id } = req.params;
    
    connection.query('DELETE FROM alunos WHERE id = ?', [id], (err, results) => {
        if (err) {
            console.error('❌ Erro ao excluir aluno:', err);
            return res.status(500).json({ error: err.message });
        }
        res.json({ message: "Aluno excluído!" });
    });
});

// EXERCÍCIOS
app.get("/api/exercicios", (req, res) => {
    connection.query('SELECT * FROM exercicios', (err, results) => {
        if (err) {
            console.error('❌ Erro ao buscar exercícios:', err);
            return res.status(500).json({ error: err.message });
        }
        res.json(results);
    });
});

// EQUIPAMENTOS
app.get("/api/equipamentos", (req, res) => {
    connection.query('SELECT * FROM equipamentos', (err, results) => {
        if (err) {
            console.error('❌ Erro ao buscar equipamentos:', err);
            return res.status(500).json({ error: err.message });
        }
        res.json(results);
    });
});

app.post("/api/equipamentos", (req, res) => {
    const { nome, status, localizacao } = req.body;
    
    connection.query(
        'INSERT INTO equipamentos (nome, status, localizacao) VALUES (?, ?, ?)',
        [nome, status, localizacao],
        (err, results) => {
            if (err) {
                console.error('❌ Erro ao adicionar equipamento:', err);
                return res.status(500).json({ error: err.message });
            }
            res.json({ message: "Equipamento adicionado!" });
        }
    );
});

// TREINOS - ROTAS CORRIGIDAS
app.get("/api/treinos", (req, res) => {
    connection.query(`
        SELECT t.*, a.nome as aluno_nome 
        FROM treinos t 
        LEFT JOIN alunos a ON t.aluno_id = a.id
        ORDER BY t.data_criacao DESC
    `, (err, results) => {
        if (err) {
            console.error('❌ Erro ao buscar treinos:', err);
            return res.status(500).json({ error: err.message });
        }
        
        // Buscar exercícios para cada treino
        const treinosComExercicios = [];
        let processados = 0;
        
        if (results.length === 0) {
            return res.json([]);
        }
        
        results.forEach(treino => {
            connection.query(`
                SELECT e.*, te.series, te.repeticoes 
                FROM treino_exercicios te 
                JOIN exercicios e ON te.exercicio_id = e.id 
                WHERE te.treino_id = ?
            `, [treino.id], (err, exercicios) => {
                if (err) {
                    console.error('❌ Erro ao buscar exercícios do treino:', err);
                } else {
                    treino.exercicios = exercicios;
                }
                
                treinosComExercicios.push(treino);
                processados++;
                
                if (processados === results.length) {
                    res.json(treinosComExercicios);
                }
            });
        });
    });
});

// CRIAR TREINO - ROTA CORRIGIDA
app.post("/api/treinos", (req, res) => {
    console.log('💪 Criando treino:', req.body);
    
    const { aluno_id, nome, exercicios } = req.body;
    
    if (!aluno_id || !nome) {
        return res.status(400).json({ 
            message: "Aluno e nome do treino são obrigatórios!" 
        });
    }

    // Inserir o treino
    connection.query(
        'INSERT INTO treinos (aluno_id, nome_treino) VALUES (?, ?)',
        [aluno_id, nome],
        (err, results) => {
            if (err) {
                console.error('❌ Erro ao criar treino:', err);
                return res.status(500).json({ 
                    message: "Erro ao criar treino no banco de dados" 
                });
            }

            const treinoId = results.insertId;
            console.log('✅ Treino criado com ID:', treinoId);

            // Se houver exercícios, inserir na tabela treino_exercicios
            if (exercicios && exercicios.length > 0) {
                let exerciciosInseridos = 0;
                let erros = [];
                
                exercicios.forEach(exercicio => {
                    connection.query(
                        'INSERT INTO treino_exercicios (treino_id, exercicio_id, series, repeticoes) VALUES (?, ?, ?, ?)',
                        [treinoId, exercicio.id, exercicio.series || 3, exercicio.repeticoes || '8-12'],
                        (err) => {
                            if (err) {
                                console.error('❌ Erro ao inserir exercício no treino:', err);
                                erros.push(err.message);
                            } else {
                                exerciciosInseridos++;
                            }
                            
                            // Quando todos os exercícios forem processados
                            if (exerciciosInseridos + erros.length === exercicios.length) {
                                if (erros.length > 0) {
                                    console.log('⚠️ Alguns exercícios não foram inseridos:', erros);
                                }
                                
                                res.json({ 
                                    message: `Treino criado com sucesso! ${exerciciosInseridos} exercícios adicionados.`,
                                    treinoId: treinoId
                                });
                            }
                        }
                    );
                });
            } else {
                res.json({ 
                    message: "Treino criado com sucesso!",
                    treinoId: treinoId
                });
            }
        }
    );
});

app.delete("/api/treinos/:id", (req, res) => {
    const { id } = req.params;
    
    connection.query('DELETE FROM treinos WHERE id = ?', [id], (err, results) => {
        if (err) {
            console.error('❌ Erro ao excluir treino:', err);
            return res.status(500).json({ error: err.message });
        }
        res.json({ message: "Treino excluído!" });
    });
});

// ESTATÍSTICAS
app.get("/api/estatisticas", (req, res) => {
    connection.query('SELECT COUNT(*) as totalAlunos FROM alunos', (err, alunosResult) => {
        if (err) {
            console.error('❌ Erro ao contar alunos:', err);
            return res.status(500).json({ error: err.message });
        }
        
        connection.query('SELECT COUNT(*) as totalEquipamentos FROM equipamentos', (err, equipResult) => {
            if (err) {
                console.error('❌ Erro ao contar equipamentos:', err);
                return res.status(500).json({ error: err.message });
            }
            
            connection.query('SELECT COUNT(*) as totalTreinos FROM treinos', (err, treinosResult) => {
                if (err) {
                    console.error('❌ Erro ao contar treinos:', err);
                    return res.status(500).json({ error: err.message });
                }
                
                res.json({
                    totalAlunos: alunosResult[0].totalAlunos,
                    totalEquipamentos: equipResult[0].totalEquipamentos,
                    totalTreinos: treinosResult[0].totalTreinos
                });
            });
        });
    });
});

// ROTA DE TESTE
app.get("/api/teste", (req, res) => {
    res.json({ message: "API está funcionando!", status: "OK" });
});

// ROTA PRINCIPAL
app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// INICIAR SERVIDOR
const PORT = 3000;
app.listen(PORT, () => {
    console.log(`🚀 Servidor FITGYM rodando: http://localhost:${PORT}`);
    console.log('🔑 Login: admin@fitgym.com / 123456');
    console.log('📊 Acesse o painel administrativo');
});

// Graceful shutdown
process.on('SIGINT', () => {
    console.log('\n🛑 Encerrando servidor...');
    connection.end();
    process.exit(0);
});