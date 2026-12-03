-- Dados de apresentação para o usuário 9.
-- Use em nexus_finance. O script é idempotente e não apaga nem modifica
-- dados existentes; reconhece os lançamentos pelos nomes abaixo.
-- Ele só insere dados se a conta 1 estiver ativa e pertencer ao usuário 9.

START TRANSACTION;

SET @apresentacao_usuario := 9;
SET @apresentacao_conta := (
  SELECT id_conta FROM contas
  WHERE id_conta = 1 AND id_usuario = @apresentacao_usuario AND ativa = TRUE
  LIMIT 1
);
SET @apresentacao_receita := (SELECT id_tipo_transacao FROM tipos_transacao WHERE nome = 'Receita' LIMIT 1);
SET @apresentacao_despesa := (SELECT id_tipo_transacao FROM tipos_transacao WHERE nome = 'Despesa' LIMIT 1);
SET @apresentacao_confirmada := (SELECT id_status_transacao FROM status_transacao WHERE nome = 'Confirmada' LIMIT 1);
SET @apresentacao_pendente := (SELECT id_status_transacao FROM status_transacao WHERE nome = 'Pendente' LIMIT 1);
SET @apresentacao_cat_salario := (
  SELECT id_categoria FROM categorias
  WHERE nome = 'Salário' AND id_tipo_transacao = @apresentacao_receita AND ativa = TRUE
    AND (id_usuario IS NULL OR id_usuario = @apresentacao_usuario)
  ORDER BY (id_usuario = @apresentacao_usuario) DESC, padrao DESC LIMIT 1
);
SET @apresentacao_cat_freelance := (
  SELECT id_categoria FROM categorias
  WHERE nome = 'Freelance' AND id_tipo_transacao = @apresentacao_receita AND ativa = TRUE
    AND (id_usuario IS NULL OR id_usuario = @apresentacao_usuario)
  ORDER BY (id_usuario = @apresentacao_usuario) DESC, padrao DESC LIMIT 1
);
SET @apresentacao_cat_outros_receita := (
  SELECT id_categoria FROM categorias
  WHERE nome = 'Outros' AND id_tipo_transacao = @apresentacao_receita AND ativa = TRUE
    AND (id_usuario IS NULL OR id_usuario = @apresentacao_usuario)
  ORDER BY (id_usuario = @apresentacao_usuario) DESC, padrao DESC LIMIT 1
);
SET @apresentacao_cat_alimentacao := (
  SELECT id_categoria FROM categorias
  WHERE nome = 'Alimentação' AND id_tipo_transacao = @apresentacao_despesa AND ativa = TRUE
    AND (id_usuario IS NULL OR id_usuario = @apresentacao_usuario)
  ORDER BY (id_usuario = @apresentacao_usuario) DESC, padrao DESC LIMIT 1
);
SET @apresentacao_cat_transporte := (
  SELECT id_categoria FROM categorias
  WHERE nome = 'Transporte' AND id_tipo_transacao = @apresentacao_despesa AND ativa = TRUE
    AND (id_usuario IS NULL OR id_usuario = @apresentacao_usuario)
  ORDER BY (id_usuario = @apresentacao_usuario) DESC, padrao DESC LIMIT 1
);
SET @apresentacao_cat_assinaturas := (
  SELECT id_categoria FROM categorias
  WHERE nome = 'Assinaturas' AND id_tipo_transacao = @apresentacao_despesa AND ativa = TRUE
    AND (id_usuario IS NULL OR id_usuario = @apresentacao_usuario)
  ORDER BY (id_usuario = @apresentacao_usuario) DESC, padrao DESC LIMIT 1
);

-- Meta em andamento com prazo para acompanhar a economia diária.
INSERT INTO metas (
  id_usuario, nome, descricao, valor_objetivo, data_inicio, data_prazo, status
)
SELECT @apresentacao_usuario, 'Viagem de fim de ano',
       'Plano de economia para uma viagem no fim do ano.',
       3500.00, '2026-12-01', '2026-12-31', 'em_andamento'
FROM DUAL
WHERE @apresentacao_conta IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM metas
    WHERE id_usuario = @apresentacao_usuario AND nome = 'Viagem de fim de ano'
  );
SET @apresentacao_meta_viagem := (
  SELECT id_meta FROM metas
  WHERE id_usuario = @apresentacao_usuario AND nome = 'Viagem de fim de ano'
  ORDER BY id_meta DESC LIMIT 1
);

-- Meta concluída para mostrar objetivos alcançados.
INSERT INTO metas (
  id_usuario, nome, descricao, valor_objetivo, data_inicio, data_prazo, status
)
SELECT @apresentacao_usuario, 'Notebook novo',
       'Objetivo de compra concluído.',
       5000.00, '2026-11-01', '2026-12-03', 'concluida'
FROM DUAL
WHERE @apresentacao_conta IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM metas
    WHERE id_usuario = @apresentacao_usuario AND nome = 'Notebook novo'
  );
SET @apresentacao_meta_concluida := (
  SELECT id_meta FROM metas
  WHERE id_usuario = @apresentacao_usuario AND nome = 'Notebook novo'
  ORDER BY id_meta DESC LIMIT 1
);

INSERT INTO movimentacoes_metas (
  id_meta, id_transacao, tipo, valor, data_movimentacao, descricao
)
SELECT @apresentacao_meta_viagem, NULL, 'deposito', 300.00, '2026-12-01',
       'Valor inicial guardado para a viagem'
FROM DUAL
WHERE @apresentacao_meta_viagem IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM movimentacoes_metas
    WHERE id_meta = @apresentacao_meta_viagem
      AND descricao = 'Valor inicial guardado para a viagem'
  );

INSERT INTO movimentacoes_metas (
  id_meta, id_transacao, tipo, valor, data_movimentacao, descricao
)
SELECT @apresentacao_meta_concluida, NULL, 'deposito', 5000.00, '2026-12-03',
       'Valor guardado para o notebook'
FROM DUAL
WHERE @apresentacao_meta_concluida IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM movimentacoes_metas
    WHERE id_meta = @apresentacao_meta_concluida
      AND descricao = 'Valor guardado para o notebook'
  );

-- Receitas nos dias 1, 2 e 3 de dezembro, além de uma receita futura.
-- Inclui um bônus vinculado à meta de viagem.
INSERT INTO transacoes (
  id_usuario, id_conta, id_categoria, id_tipo_transacao, id_status_transacao,
  descricao, valor, data_transacao, observacao, parcela_atual, total_parcelas
)
SELECT @apresentacao_usuario, @apresentacao_conta, lancamento.id_categoria, lancamento.id_tipo, lancamento.id_status,
       lancamento.descricao, lancamento.valor, lancamento.data_transacao, lancamento.observacao, NULL, NULL
FROM (
  SELECT @apresentacao_cat_salario AS id_categoria, @apresentacao_receita AS id_tipo,
         @apresentacao_confirmada AS id_status, 'Salário - 01/12' AS descricao,
         4200.00 AS valor, CAST('2026-12-01' AS DATE) AS data_transacao,
         'Pagamento recebido.' AS observacao
  UNION ALL SELECT @apresentacao_cat_freelance, @apresentacao_receita, @apresentacao_confirmada,
         'Freelance - 01/12', 650.00, '2026-12-01',
         'Pagamento recebido.'
  UNION ALL SELECT @apresentacao_cat_freelance, @apresentacao_receita, @apresentacao_confirmada,
         'Consultoria - 02/12', 1250.00, '2026-12-02',
         'Pagamento recebido.'
  UNION ALL SELECT @apresentacao_cat_outros_receita, @apresentacao_receita, @apresentacao_confirmada,
         'Cashback - 02/12', 85.00, '2026-12-02',
         'Pagamento recebido.'
  UNION ALL SELECT @apresentacao_cat_freelance, @apresentacao_receita, @apresentacao_confirmada,
         'Projeto de design - 03/12', 950.00, '2026-12-03',
         'Pagamento recebido.'
  UNION ALL SELECT @apresentacao_cat_freelance, @apresentacao_receita, @apresentacao_confirmada,
         'Bônus reservado para viagem - 03/12', 500.00, '2026-12-03',
         'Valor separado para a viagem.'
  UNION ALL SELECT @apresentacao_cat_freelance, @apresentacao_receita, @apresentacao_pendente,
         'Pagamento previsto - 15/12', 1100.00, '2026-12-15',
         'Pagamento previsto para dezembro.'
  UNION ALL SELECT @apresentacao_cat_alimentacao, @apresentacao_despesa, @apresentacao_confirmada,
         'Mercado - 01/12', 165.70, '2026-12-01',
         'Compra do dia.'
  UNION ALL SELECT @apresentacao_cat_transporte, @apresentacao_despesa, @apresentacao_confirmada,
         'Transporte - 02/12', 38.50, '2026-12-02',
         'Compra do dia.'
  UNION ALL SELECT @apresentacao_cat_alimentacao, @apresentacao_despesa, @apresentacao_confirmada,
         'Almoço - 03/12', 46.90, '2026-12-03',
         'Compra do dia.'
  UNION ALL SELECT @apresentacao_cat_assinaturas, @apresentacao_despesa, @apresentacao_pendente,
         'Internet prevista - 06/12', 129.90, '2026-12-06',
         'Conta de internet com vencimento em dezembro.'
) AS lancamento
WHERE @apresentacao_conta IS NOT NULL
  AND lancamento.id_categoria IS NOT NULL
  AND lancamento.id_tipo IS NOT NULL
  AND lancamento.id_status IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM transacoes t
    WHERE t.id_usuario = @apresentacao_usuario AND t.descricao = lancamento.descricao
  );

-- Vincula o bônus de 03/12 à meta, uma única vez.
SET @apresentacao_receita_meta := (
  SELECT id_transacao FROM transacoes
  WHERE id_usuario = @apresentacao_usuario
    AND descricao = 'Bônus reservado para viagem - 03/12'
  ORDER BY id_transacao DESC LIMIT 1
);
INSERT INTO movimentacoes_metas (
  id_meta, id_transacao, tipo, valor, data_movimentacao, descricao
)
SELECT @apresentacao_meta_viagem, t.id_transacao, 'deposito', t.valor,
       t.data_transacao, t.descricao
FROM transacoes t
WHERE @apresentacao_conta IS NOT NULL
  AND t.id_transacao = @apresentacao_receita_meta
  AND @apresentacao_meta_viagem IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM movimentacoes_metas mm
    WHERE mm.id_transacao = t.id_transacao AND mm.tipo = 'deposito'
  );

-- Avisos para a tela de notificações.
INSERT INTO notificacoes (id_usuario, id_tipo_notificacao, titulo, descricao)
SELECT @apresentacao_usuario, tn.id_tipo_notificacao,
       'Meta: viagem de fim de ano',
       'Você já tem R$ 800,00 guardados para a viagem. Continue economizando para chegar ao objetivo.'
FROM tipos_notificacao tn
WHERE @apresentacao_conta IS NOT NULL AND tn.nome = 'Meta'
  AND NOT EXISTS (
    SELECT 1 FROM notificacoes n
    WHERE n.id_usuario = @apresentacao_usuario
      AND n.titulo = 'Meta: viagem de fim de ano'
  );

INSERT INTO notificacoes (id_usuario, id_tipo_notificacao, titulo, descricao)
SELECT @apresentacao_usuario, tn.id_tipo_notificacao,
       'Receitas de dezembro',
       'Receitas registradas para os dias 1, 2 e 3 de dezembro.'
FROM tipos_notificacao tn
WHERE @apresentacao_conta IS NOT NULL AND tn.nome = 'Financeira'
  AND NOT EXISTS (
    SELECT 1 FROM notificacoes n
    WHERE n.id_usuario = @apresentacao_usuario
      AND n.titulo = 'Receitas de dezembro'
  );

COMMIT;

-- Resultado da carga e confirmação da conta usada.
SELECT
  CASE
    WHEN @apresentacao_conta IS NULL THEN 'ERRO: a conta 1 não está ativa ou não pertence ao usuário 9; nenhum dado foi inserido.'
    ELSE CONCAT('Dados de apresentação carregados. Usuário ', @apresentacao_usuario,
                ', conta ', @apresentacao_conta, ', registros ',
                (SELECT COUNT(*) FROM transacoes
                 WHERE id_usuario = @apresentacao_usuario AND descricao IN ('Salário - 01/12', 'Freelance - 01/12', 'Consultoria - 02/12', 'Cashback - 02/12', 'Projeto de design - 03/12', 'Bônus reservado para viagem - 03/12', 'Pagamento previsto - 15/12', 'Mercado - 01/12', 'Transporte - 02/12', 'Almoço - 03/12', 'Internet prevista - 06/12')), '.')
  END AS resultado;

SELECT id_transacao, descricao, valor, data_transacao
FROM transacoes
WHERE id_usuario = @apresentacao_usuario
  AND descricao IN ('Salário - 01/12', 'Freelance - 01/12', 'Consultoria - 02/12', 'Cashback - 02/12', 'Projeto de design - 03/12', 'Bônus reservado para viagem - 03/12', 'Pagamento previsto - 15/12', 'Mercado - 01/12', 'Transporte - 02/12', 'Almoço - 03/12', 'Internet prevista - 06/12')
ORDER BY data_transacao, id_transacao;
