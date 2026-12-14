const bcrypt = require('bcryptjs');
const db = require('../config/database');

function makeValidCnpj(base12) {
  const calc = (slice, weights) => {
    const sum = slice.split('').reduce((acc, n, i) => acc + Number(n) * weights[i], 0);
    const mod = sum % 11;
    return mod < 2 ? 0 : 11 - mod;
  };
  const d1 = calc(base12, [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
  const d2 = calc(base12 + d1, [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
  return `${base12}${d1}${d2}`;
}

function offsetDate(daysOffset) {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function monthDayDate(monthsAgo, dayOfMonth = 15) {
  const d = new Date();
  d.setDate(1);
  d.setMonth(d.getMonth() - monthsAgo);
  const maxDay = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(dayOfMonth, maxDay));
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function seedIfEmpty({ reset = false } = {}) {
  const userCount = db.prepare('SELECT COUNT(*) AS count FROM users').get().count;
  if (userCount > 0 && !reset) return false;

  const passwordHash = bcrypt.hashSync('datacaixa123', 10);

  const tx = db.transaction(() => {
    if (reset) {
      db.prepare('DELETE FROM implementation_history').run();
      db.prepare('DELETE FROM implementations').run();
      db.prepare('DELETE FROM appointment_history').run();
      db.prepare('DELETE FROM appointments').run();
      db.prepare('DELETE FROM clients').run();
      db.prepare('DELETE FROM users').run();
      db.prepare("DELETE FROM sqlite_sequence WHERE name IN ('users','clients','appointments','appointment_history','implementations','implementation_history')").run();
    }
    const insertUser = db.prepare(
      `INSERT INTO users (name, username, email, password_hash, role, color_hex, phone)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    );

    const uVinicius = insertUser.run(
      'Vinicius Andrade',
      'vinicius',
      'vinicius@datacaixa.com.br',
      passwordHash,
      'implantador',
      '#0B304B',
      '(12) 99189-3778'
    ).lastInsertRowid;

    const uRafael = insertUser.run(
      'Rafael',
      'rafael',
      'rafael@datacaixa.com.br',
      passwordHash,
      'implantador',
      '#F47A16',
      '(12) 99240-1122'
    ).lastInsertRowid;

    const uLuis = insertUser.run(
      'Luis',
      'luis',
      'luis@datacaixa.com.br',
      passwordHash,
      'supervisor',
      '#0D9488',
      '(12) 99315-8890'
    ).lastInsertRowid;

    const insertClient = db.prepare(
      `INSERT INTO clients (
        cnpj, razao_social, nome_fantasia, segment, plan, city, state, address,
        contact_name, contact_phone, contact_email, notes, created_by
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );

    const clientsSeed = [
      ['123456780001', 'SABOR TROPICAL ACAI E SORVETES LTDA', 'Açaí Tropical', 'AÇAITERIA / SORVETERIA', 'Empresarial', 'São José dos Campos', 'SP', 'Av. Adhemar de Barros, 450 - Jardim São Dimas', 'Carlos Eduardo', '(12) 98112-4401', 'contato@acaitropical.com.br', '2 caixas PDV + Cardápio Digital PedeDaki.', uVinicius],
      ['234567890001', 'RESTAURANTE FOGAO MINEIRO EIRELI', 'Fogão Mineiro', 'RESTAURANTE', 'Corporativo', 'Taubaté', 'SP', 'Rua Visconde do Rio Branco, 120 - Centro', 'Fernanda Souza', '(12) 99741-3310', 'gerencia@fogaomineiro.com.br', 'Datacaixa Garçom em 4 tablets e impressão na cozinha.', uRafael],
      ['345678900001', 'MERCADO BOM PRECO VALE LTDA', 'Mercado Bom Preço', 'MERCADO', 'Corporativo', 'Jacareí', 'SP', 'Av. Siqueira Campos, 890 - Centro', 'Roberto Lima', '(12) 98805-7721', 'roberto@mercadobompreco.com.br', 'Balança Toledo Prix + emissão de NFC-e.', uLuis],
      ['456789010001', 'BURGER HOUSE LANCHONETE LTDA', 'Burger House', 'LANCHONETE', 'Empresarial', 'São José dos Campos', 'SP', 'Av. Cassiano Ricardo, 1100 - Jardim Aquarius', 'Patrícia Mendes', '(12) 99122-6509', 'patricia@burgerhouse.com.br', 'Delivery iFood + PedeDaki integrado.', uVinicius],
      ['567890120001', 'PADARIA ESTRELA DO VALE LTDA', 'Padaria Estrela', 'PADARIA', 'Profissional', 'Caçapava', 'SP', 'Rua Capitão João Ramos, 310 - Vila Santos', 'José Antônio', '(12) 99601-2040', 'adm@padariaestrela.com.br', 'Comandas de balcão e estoque de produção.', uRafael],
      ['678901230001', 'MODA URBANA ROUPAS E ACESSORIOS LTDA', 'Moda Urbana', 'ROUPAS E ACESSÓRIOS', 'Empresarial', 'São José dos Campos', 'SP', 'Rua Sete de Setembro, 540 - Centro', 'Camila Duarte', '(12) 98210-9914', 'camila@modaurbana.com.br', 'Controle de grade (tamanho/cor) e NFC-e.', uLuis],
      ['789012340001', 'FORNO NOBRE PIZZARIA LTDA', 'Pizzaria Forno Nobre', 'PIZZARIA', 'Profissional', 'Pindamonhangaba', 'SP', 'Av. Nossa Senhora do Bom Sucesso, 710', 'Marcelo Prado', '(12) 99788-1023', 'marcelo@fornonobre.com.br', 'Pizza meio a meio no PDV e entrega própria.', uVinicius],
      ['890123450001', 'ADEGA DO VALE BEBIDAS LTDA', 'Adega do Vale', 'ADEGA', 'Profissional', 'São José dos Campos', 'SP', 'Av. Andrômeda, 2340 - Jardim Satélite', 'Thiago Nogueira', '(12) 98177-5520', 'thiago@adegadovale.com.br', 'Controle de combos, fardos e vendas no balcão.', uRafael],
      ['901234560001', 'GRAO FINO CAFETERIA EIRELI', 'Grão Fino Café', 'CAFETERIA', 'Básico', 'Campos do Jordão', 'SP', 'Av. Macedo Soares, 215 - Capivari', 'Juliana Alves', '(12) 99655-4312', 'juliana@graofinocafe.com.br', 'Atendimento de mesas e controle de caixa.', uLuis],
      ['112233440001', 'AMIGO FIEL PET SHOP LTDA', 'Amigo Fiel Pet Shop', 'PET SHOP', 'Empresarial', 'Guaratinguetá', 'SP', 'Rua Frei Galvão, 405 - Centro', 'Rodrigo Teixeira', '(12) 98841-9002', 'contato@amigofielpet.com.br', 'Venda de rações a granel e serviços de banho/tosa.', uVinicius],
      ['223344550001', 'CASA DE CARNES BOI NOBRE LTDA', 'Açougue Boi Nobre', 'AÇOUGUE', 'Profissional', 'Lorena', 'SP', 'Av. Peixoto de Castro, 618 - Vila Zélia', 'Sérgio Monteiro', '(12) 99145-7811', 'sergio@boinobre.com.br', 'Etiquetas de balança EAN-13 e NFC-e.', uRafael],
      ['334455660001', 'BOTECO DA PRACA BAR LTDA', 'Boteco da Praça', 'BAR', 'Empresarial', 'São José dos Campos', 'SP', 'Rua Paraibuna, 330 - Jardim São Dimas', 'André Vasconcelos', '(12) 98290-6670', 'andre@botecodapraca.com.br', 'Comandas eletrônicas e Datacaixa Garçom.', uLuis],
      ['445566770001', 'KONI PRIME TEMAKERIA LTDA', 'Koni Prime', 'TEMAKERIA', 'Corporativo', 'Taubaté', 'SP', 'Av. Itália, 920 - Jardim das Nações', 'Lucas Sato', '(12) 99710-3109', 'contato@koniprime.com.br', 'Integração iFood + impressão setorizada sushibar.', uVinicius],
      ['556677880001', 'DOCE ENCANTO CONFEITARIA LTDA', 'Doce Encanto', 'DOCERIA', 'Básico', 'Jacareí', 'SP', 'Rua Coronel Carlos Porto, 198 - Centro', 'Beatriz Ramos', '(12) 98133-2498', 'bia@doceencanto.com.br', 'Encomendas programadas e PDV de vitrine.', uRafael],
      ['667788990001', 'CHAMA AZUL DISTRIBUIDORA DE GAS LTDA', 'Chama Azul Gás', 'DISTRIBUIDORA DE GÁS', 'Profissional', 'Caçapava', 'SP', 'Av. Brasil, 1520 - Vila Antônio Augusto', 'Fábio Rezende', '(12) 99612-8871', 'fabio@chamaazul.com.br', 'Controle de entregadores e troca de vasilhames.', uLuis],
      ['778899000001', 'PASTELARIA DA FEIRA EXPRESS LTDA', 'Pastelaria da Feira', 'PASTELARIA', 'Básico', 'São José dos Campos', 'SP', 'Av. Rui Barbosa, 815 - Santana', 'Marcos Vinícius', '(12) 98899-1450', 'marcos@pasteldafeira.com.br', 'Senha de painel e pedido rápido no balcão.', uVinicius],
    ];

    const clientIds = clientsSeed.map((c) =>
      insertClient.run(
        makeValidCnpj(c[0]),
        c[1], c[2], c[3], c[4], c[5], c[6], c[7], c[8], c[9], c[10], c[11], c[12]
      ).lastInsertRowid
    );

    const insertApt = db.prepare(
      `INSERT INTO appointments (
        client_id, implementer_id, appointment_date, start_time, end_time,
        attendance_type, location_or_link, title, description, notes, status,
        reschedule_count, reschedule_reason, created_by
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );

    const insertAptHist = db.prepare(
      `INSERT INTO appointment_history (
        appointment_id, changed_by, action, previous_date, previous_start_time, previous_end_time,
        new_date, new_start_time, new_end_time, reason
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );

    const aptsSeed = [
      [clientIds[0], uVinicius, offsetDate(0), '09:00', '11:00', 'remoto', 'https://meet.datacaixa.com.br/acai-tropical', 'Configuração Cardápio Digital e PDV', 'Revisão de adicionais de açaí e treinamento final do caixa.', 'Cliente já enviou logotipo.', 'agendado', 0, ''],
      [clientIds[1], uRafael, offsetDate(0), '14:00', '16:30', 'presencial', 'Rua Visconde do Rio Branco, 120 - Taubaté/SP', 'Implantação Datacaixa Garçom e Cozinha', 'Instalação de impressora térmica e treinamento dos garçons.', 'Confirmar Wi-Fi do salão.', 'agendado', 1, 'Cliente solicitou mudança para período da tarde'],
      [clientIds[2], uLuis, offsetDate(1), '10:00', '12:00', 'presencial', 'Av. Siqueira Campos, 890 - Jacareí/SP', 'Treinamento Estoque, XML e Balança', 'Parametrização de NCM, entrada de XML e carga da balança.', 'Levar adaptador serial.', 'agendado', 0, ''],
      [clientIds[6], uVinicius, offsetDate(1), '15:00', '17:00', 'remoto', 'https://meet.datacaixa.com.br/forno-nobre', 'Parametrização Pizza Meio a Meio e Delivery', 'Configuração de bordas, tamanhos e taxas por bairro.', '', 'agendado', 0, ''],
      [clientIds[7], uRafael, offsetDate(2), '09:30', '11:30', 'presencial', 'Av. Andrômeda, 2340 - SJC/SP', 'Instalação PDV e Estoque de Bebidas', 'Cadastro de combos e leitura por código de barras.', '', 'agendado', 0, ''],
      [clientIds[9], uLuis, offsetDate(3), '14:00', '16:00', 'remoto', 'https://meet.datacaixa.com.br/amigo-fiel', 'Treinamento Financeiro e Caixa', 'Contas a pagar/receber e fechamento diário.', '', 'agendado', 0, ''],
      [clientIds[12], uVinicius, offsetDate(4), '10:00', '12:00', 'remoto', 'https://meet.datacaixa.com.br/koni-prime', 'Integração iFood + Impressão Cozinha', 'Homologação de cardápio integrado.', '', 'agendado', 1, 'Contabilidade atrasou liberação do token fiscal'],
      [clientIds[14], uLuis, offsetDate(5), '09:00', '11:00', 'presencial', 'Av. Brasil, 1520 - Caçapava/SP', 'Implantação Controle de Entregas', 'Configuração de entregadores e vasilhames.', '', 'agendado', 0, ''],
      [clientIds[4], uRafael, offsetDate(-3), '09:00', '11:30', 'presencial', 'Rua Capitão João Ramos, 310 - Caçapava/SP', 'Instalação Completa PDV + Comandas', 'Implantação inicial dos dois terminais do balcão.', '', 'concluido', 0, ''],
    ];

    const aptIds = aptsSeed.map((a) => {
      const id = insertApt.run(...a, a[1]).lastInsertRowid;
      insertAptHist.run(
        id,
        a[1],
        a[11] > 0 ? 'remarcado' : 'criado',
        a[11] > 0 ? offsetDate(-2) : null,
        a[11] > 0 ? '09:00' : null,
        a[11] > 0 ? '11:00' : null,
        a[2],
        a[3],
        a[4],
        a[12] || 'Agendamento inicial'
      );
      return id;
    });

    const insertImpl = db.prepare(
      `INSERT INTO implementations (
        client_id, implementer_id, appointment_id,
        implementation_date, start_time, end_time, duration_minutes,
        attendance_type, status, operation_description,
        training_done, training_audience, training_audience_other, trained_people_count,
        modules_presented, training_description, training_notes,
        client_delayed, implementer_delayed, delay_reason,
        had_reschedule, reschedule_count, reschedule_reason,
        completed, client_able_to_use, has_pending_issues, pending_description, general_notes,
        created_by
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );

    const insertImplHist = db.prepare(
      `INSERT INTO implementation_history (implementation_id, changed_by, action, summary)
       VALUES (?, ?, 'criado', ?)`
    );

    const implsSeed = [
      // Mês atual
      [clientIds[4], uRafael, aptIds[8], offsetDate(-3), '09:15', '11:45', 150, 'presencial', 'concluido', 'Padaria com 2 terminais de balcão, comandas e NFC-e.', 1, ['Proprietário', 'Gerente', 'Funcionário'], '', 5, ['PDV: Controle de caixa', 'PDV: Comandas', 'PDV: NFC-e', 'PDV: Estoque'], 'Treinamento prático de abertura de caixa, comandas e fechamento.', 'Equipe assimilou rápido.', 1, 0, 'Cliente iniciou 15 min depois por movimento matinal.', 0, 0, '', 1, 1, 0, '', 'Implantação finalizada com NFC-e em produção.'],
      [clientIds[0], uVinicius, null, monthDayDate(0, 4), '14:00', '16:00', 120, 'remoto', 'pendente', 'Loja de açaí com autoatendimento e Cardápio Digital.', 1, ['Proprietário'], '', 2, ['PDV: Controle de caixa', 'PDV: Complementos', 'Outros: Pededaki'], 'Cadastro de tamanhos e adicionais.', 'Aguardando certificado digital A1.', 0, 0, '', 1, 1, 'Contabilidade atrasou envio do certificado digital', 0, 1, 1, 'Aguardando certificado digital A1 para habilitar NFC-e.', 'Retorno agendado na agenda.'],
      [clientIds[7], uRafael, null, monthDayDate(0, 2), '10:00', '12:00', 120, 'presencial', 'concluido', 'Adega com venda de combos e controle de estoque por caixa.', 1, ['Proprietário', 'Funcionário'], '', 3, ['PDV: Venda balcão', 'PDV: Estoque', 'PDV: Controle de caixa'], 'Entrada de mercadorias e venda rápida no caixa.', 'Sem dificuldades.', 0, 0, '', 0, 0, '', 1, 1, 0, '', 'Operando em produção.'],
      [clientIds[15], uVinicius, null, monthDayDate(0, 1), '09:00', '10:45', 105, 'remoto', 'concluido', 'Pastelaria com painel de senhas e pedidos no balcão.', 1, ['Proprietário', 'Funcionário'], '', 3, ['PDV: Venda balcão', 'PDV: Pedidos', 'Outros: KDS'], 'Configuração de sabores e impressão na fritura.', 'Tudo validado.', 0, 0, '', 0, 0, '', 1, 1, 0, '', 'Cliente elogiou agilidade no atendimento.'],
      [clientIds[11], uLuis, null, monthDayDate(0, 3), '13:30', '16:00', 150, 'presencial', 'pendente', 'Bar com mesas externas e Datacaixa Garçom.', 1, ['Gerente', 'Funcionário'], '', 4, ['PDV: Mesas', 'PDV: Pedidos', 'Outros: Datacaixa Garçom'], 'Abertura de mesas e envio de pedidos para cozinha e bar.', 'Roteador Wi-Fi da área externa instável.', 1, 0, 'Cliente aguardava técnico de internet no local.', 0, 0, '', 0, 1, 1, 'Repetidor Wi-Fi precisa ser instalado na área externa.', 'Retorno previsto após ajuste de rede.'],

      // 1 mês atrás
      [clientIds[5], uLuis, null, monthDayDate(1, 22), '09:00', '11:30', 150, 'presencial', 'concluido', 'Loja de roupas com controle de grade tamanho/cor e NFC-e.', 1, ['Gerente', 'Funcionário'], '', 3, ['Gestão: Cadastro de grupos/produtos', 'Gestão: Estoque', 'PDV: NFC-e', 'Outros: TEF'], 'Importação de produtos, etiquetas e vendas no caixa.', 'Solicitaram reforço em comissão.', 0, 0, '', 0, 0, '', 1, 1, 0, '', 'Operando normalmente após validação de etiquetas.'],
      [clientIds[3], uVinicius, null, monthDayDate(1, 16), '10:00', '12:15', 135, 'remoto', 'concluido', 'Hamburgueria com delivery iFood e retirada.', 1, ['Proprietário', 'Funcionário'], '', 4, ['PDV: Delivery', 'PDV: Pedidos', 'Outros: Pededaki', 'Outros: Sincronização WEB'], 'Recebimento de pedidos online e despacho.', 'Boa aderência.', 1, 0, 'Internet oscilou no início da sessão.', 1, 1, 'Falta de energia no bairro na primeira tentativa', 1, 1, 0, '', 'Cliente apto a operar todos os canais.'],
      [clientIds[10], uRafael, null, monthDayDate(1, 10), '08:30', '11:00', 150, 'presencial', 'concluido', 'Açougue com balanças integradas e frente fiscal.', 1, ['Proprietário', 'Gerente'], '', 3, ['PDV: Balança', 'PDV: NFC-e', 'PDV: Estoque'], 'Leitura de código EAN-13 da balança e fechamento de caixa.', 'Etiquetas calibradas.', 0, 0, '', 0, 0, '', 1, 1, 0, '', 'Sistema rodando sem ocorrências.'],
      [clientIds[8], uLuis, null, monthDayDate(1, 5), '14:00', '16:00', 120, 'remoto', 'concluido', 'Cafeteria turística com atendimento em mesas.', 1, ['Gerente', 'Funcionário'], '', 4, ['PDV: Controle de caixa', 'PDV: Mesas', 'PDV: Relatórios'], 'Controle de turno, sangria e suprimento.', 'Equipe bem treinada.', 0, 0, '', 1, 1, 'Cliente solicitou alteração de data por reforma na loja', 1, 1, 0, '', 'Concluída dentro do previsto.'],

      // 2 meses atrás
      [clientIds[1], uRafael, null, monthDayDate(2, 24), '13:30', '16:00', 150, 'presencial', 'concluido', 'Restaurante por quilo e à la carte com controle de mesas.', 1, ['Gerente', 'Funcionário'], '', 6, ['PDV: Mesas', 'PDV: Controle de caixa', 'PDV: NFC-e', 'Outros: Datacaixa Garçom'], 'Lançamento de pedidos, transferência de mesa e divisão de conta.', 'Teste assistido fluido.', 0, 1, 'Trânsito intenso na rodovia Dutra atrasou chegada em 15 min.', 0, 0, '', 1, 1, 0, '', 'Primeira etapa concluída com sucesso.'],
      [clientIds[6], uVinicius, null, monthDayDate(2, 14), '15:00', '17:30', 150, 'remoto', 'concluido', 'Pizzaria delivery com montagem de sabores.', 1, ['Proprietário', 'Funcionário'], '', 4, ['PDV: Delivery', 'PDV: Complementos', 'Outros: Pededaki'], 'Montagem de pizzas meio a meio e impressão térmica.', 'Atendentes praticaram pedidos simulados.', 0, 0, '', 0, 0, '', 1, 1, 0, '', 'Implantação aprovada pelo proprietário.'],
      [clientIds[13], uRafael, null, monthDayDate(2, 7), '09:30', '11:30', 120, 'remoto', 'concluido', 'Doceria com encomendas e venda direta no balcão.', 1, ['Proprietário'], '', 2, ['Gestão: Cadastro de clientes/fornecedores', 'Gestão: Pedidos de venda', 'PDV: Venda balcão'], 'Cadastro de kits/bolos e controle de recebimentos.', 'Treinamento objetivo.', 0, 0, '', 0, 0, '', 1, 1, 0, '', 'Tudo certo para operação diária.'],

      // 3 meses atrás
      [clientIds[2], uLuis, null, monthDayDate(3, 21), '08:30', '11:30', 180, 'presencial', 'concluido', 'Supermercado de bairro com 3 checkouts e NFC-e.', 1, ['Proprietário', 'Gerente', 'Funcionário'], '', 7, ['PDV: NFC-e', 'PDV: Balança', 'Gestão: Baixar XML', 'Gestão: NF-e', 'Gestão: Estoque'], 'Caixa rápido, código de barras e importação de notas XML.', 'Simulações reais com operadores.', 0, 0, '', 0, 0, '', 1, 1, 0, '', 'Loja entrou em produção no dia seguinte.'],
      [clientIds[12], uVinicius, null, monthDayDate(3, 11), '14:00', '16:15', 135, 'remoto', 'concluido', 'Temakeria com alto volume no iFood.', 1, ['Gerente', 'Outro'], 'Consultor de Operações', 3, ['PDV: Delivery', 'PDV: Pedidos', 'Outros: KDS'], 'Fluxo de pedidos iFood e cancelamentos.', 'Consultor acompanhou parametrização.', 1, 0, 'Cliente atrasou 20 min por recebimento de mercadoria.', 0, 0, '', 1, 1, 0, '', 'Operação validada.'],

      // 4 meses atrás
      [clientIds[9], uLuis, null, monthDayDate(4, 18), '09:00', '11:00', 120, 'remoto', 'concluido', 'Pet shop com venda fracionada e controle de estoque.', 1, ['Proprietário', 'Funcionário'], '', 3, ['Gestão: Cadastro de grupos/produtos', 'Gestão: Ordem de serviço', 'PDV: NFC-e'], 'Cadastro de produtos por kg e vendas rápidas.', 'Equipe adaptou-se bem.', 0, 0, '', 1, 1, 'Falta de computador disponível na data anterior', 1, 1, 0, '', 'Concluído com sucesso.'],
      [clientIds[14], uRafael, null, monthDayDate(4, 9), '13:30', '15:30', 120, 'presencial', 'concluido', 'Distribuidora de gás com controle de entregas.', 1, ['Proprietário', 'Funcionário'], '', 4, ['PDV: Delivery', 'PDV: Controle de caixa', 'Gestão: Faturamento de contrato'], 'Lançamento de entregas e acerto de motoristas.', 'Treinamento prático no balcão.', 0, 0, '', 0, 0, '', 1, 1, 0, '', 'Sistema operando normalmente.'],
    ];

    implsSeed.forEach((imp) => {
      const id = insertImpl.run(
        imp[0], imp[1], imp[2], imp[3], imp[4], imp[5], imp[6], imp[7], imp[8], imp[9],
        imp[10], JSON.stringify(imp[11]), imp[12], imp[13], JSON.stringify(imp[14]),
        imp[15], imp[16], imp[17], imp[18], imp[19], imp[20], imp[21], imp[22],
        imp[23], imp[24], imp[25], imp[26], imp[27], imp[1]
      ).lastInsertRowid;
      insertImplHist.run(id, imp[1], `Registro inicial criado (situação: "${imp[8]}").`);
    });
  });

  tx();
  console.log('[Datacaixa Seed] Base inicial populada com Rafael, Luis e Vinicius Andrade, 16 estabelecimentos, 9 agendamentos e 16 implantações.');
  return true;
}

if (require.main === module) {
  const reset = process.argv.includes('--reset');
  const seeded = seedIfEmpty({ reset });
  if (!seeded) {
    console.log('[Datacaixa Seed] Banco já possui registros.');
  }
}

module.exports = { seedIfEmpty };
