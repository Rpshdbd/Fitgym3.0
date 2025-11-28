const mysql = require('mysql2');

console.log('🔌 Testando conexão MySQL...');
console.log('================================');

function testarMySQL() {
    const connection = mysql.createConnection({
        host: 'localhost',
        user: 'root',
        password: '',
        port: 3306,
        connectTimeout: 10000
    });

    console.log('🔄 Tentando conectar na porta 3306...');

    connection.connect((err) => {
        if (err) {
            console.log('❌ FALHA NA CONEXÃO:', err.code);
            console.log('📋 Mensagem:', err.message);
            
            mostrarSolucoes(err.code);
            return;
        }
        
        console.log('✅ CONEXÃO BEM-SUCEDIDA!');
        console.log('🗄️ Iniciando configuração do banco...');
        
        configurarBanco(connection);
    });

    connection.on('error', (err) => {
        console.log('❌ Erro durante a conexão:', err.message);
    });
}

function mostrarSolucoes(errorCode) {
    console.log('\n💡 SOLUÇÕES RECOMENDADAS:');
    console.log('================================');
    
    switch(errorCode) {
        case 'ECONNREFUSED':
            console.log('1. ✅ ABRIR XAMPP CONTROL PANEL');
            console.log('2. ✅ Encontrar "MySQL" na lista');
            console.log('3. ✅ Clicar no botão "Start"');
            console.log('4. ✅ Aguardar status "Running"');
            break;
            
        case 'ER_ACCESS_DENIED_ERROR':
            console.log('1. 🔑 Problema de senha');
            console.log('2. 💡 Tentar senha: "root"');
            console.log('3. 💡 Ou deixar senha vazia');
            break;
            
        case 'PROTOCOL_CONNECTION_LOST':
            console.log('1. 🔄 MySQL caiu');
            console.log('2. 💡 Reiniciar o MySQL no XAMPP');
            break;
            
        default:
            console.log('1. 🚀 Executar XAMPP como Administrador');
            console.log('2. 🔄 Reiniciar o computador');
            console.log('3. 📥 Reinstalar o XAMPP');
    }
    
    console.log('\n🔄 Após corrigir, execute este teste novamente.');
}

function configurarBanco(connection) {
    // Criar banco
    connection.query('CREATE DATABASE IF NOT EXISTS fitgym', (err) => {
        if (err) {
            console.error('❌ Erro ao criar banco:', err.message);
            connection.end();
            return;
        }
        
        console.log('✅ Banco "fitgym" criado/verificado');
        
        // Usar banco
        connection.query('USE fitgym', (err) => {
            if (err) {
                console.error('❌ Erro ao usar banco:', err.message);
                connection.end();
                return;
            }
            
            console.log('✅ Usando banco "fitgym"');
            criarTabelas(connection);
        });
    });
}

function criarTabelas(connection) {
    const tabelas = [
        `CREATE TABLE IF NOT EXISTS gestores (
            id INT AUTO_INCREMENT PRIMARY KEY,
            nome VARCHAR(100) NOT NULL,
            email VARCHAR(100) UNIQUE NOT NULL,
            senha VARCHAR(255) NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )`,
        
        `CREATE TABLE IF NOT EXISTS alunos (
            id INT AUTO_INCREMENT PRIMARY KEY,
            nome VARCHAR(100) NOT NULL,
            email VARCHAR(100) UNIQUE NOT NULL,
            telefone VARCHAR(20),
            senha VARCHAR(255) NOT NULL,
            data_cadastro DATE,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )`,
        
        `CREATE TABLE IF NOT EXISTS equipamentos (
            id INT AUTO_INCREMENT PRIMARY KEY,
            nome VARCHAR(100) NOT NULL,
            status ENUM('ativo', 'manutencao', 'inativo') DEFAULT 'ativo',
            localizacao VARCHAR(100),
            data_cadastro DATE,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )`,
        
        `CREATE TABLE IF NOT EXISTS exercicios (
            id INT AUTO_INCREMENT PRIMARY KEY,
            nome VARCHAR(100) NOT NULL,
            musculo VARCHAR(50),
            equipamento VARCHAR(100),
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )`
    ];

    let tabelasCriadas = 0;
    
    tabelas.forEach((sql, index) => {
        connection.query(sql, (err) => {
            if (err) {
                console.error(`❌ Erro ao criar tabela ${index + 1}:`, err.message);
            } else {
                console.log(`✅ Tabela ${index + 1} criada/verificada`);
            }
            
            tabelasCriadas++;
            
            // Quando todas as tabelas forem processadas
            if (tabelasCriadas === tabelas.length) {
                inserirDadosIniciais(connection);
            }
        });
    });
}

function inserirDadosIniciais(connection) {
    // Verificar se já existe gestor
    connection.query('SELECT COUNT(*) as total FROM gestores', (err, results) => {
        if (err) {
            console.error('❌ Erro ao verificar gestores:', err.message);
            finalizarTeste(connection);
            return;
        }
        
        if (results[0].total === 0) {
            connection.query(
                'INSERT INTO gestores (nome, email, senha) VALUES (?, ?, ?)',
                ['Administrador', 'admin@fitgym.com', '123456'],
                (err) => {
                    if (err) {
                        console.error('❌ Erro ao inserir gestor:', err.message);
                    } else {
                        console.log('✅ Gestor padrão criado: admin@fitgym.com / 123456');
                    }
                    finalizarTeste(connection);
                }
            );
        } else {
            console.log('✅ Gestor já existe no banco');
            finalizarTeste(connection);
        }
    });
}

function finalizarTeste(connection) {
    console.log('\n🎉 CONFIGURAÇÃO COMPLETA!');
    console.log('📊 Banco de dados FITGYM pronto para uso.');
    console.log('🚀 Agora execute: node server.js');
    connection.end();
}

// Iniciar teste
testarMySQL();