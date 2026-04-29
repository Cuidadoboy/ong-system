from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, Text, Boolean
from sqlalchemy.orm import relationship
from datetime import datetime
from database import Base

class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    nome = Column(String, nullable=False)
    email = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    role = Column(String, default="Procurement Officer")
    ativo = Column(Integer, default=1)
    criado_em = Column(DateTime, default=datetime.utcnow)

class Projeto(Base):
    __tablename__ = "projetos"
    id = Column(Integer, primary_key=True, index=True)
    codigo = Column(String, unique=True, nullable=False)
    nome = Column(String, nullable=False)
    doador = Column(String, nullable=False)
    orcamento_total = Column(Float, nullable=False)
    data_inicio = Column(DateTime)
    data_fim = Column(DateTime)
    local = Column(String)
    ativo = Column(Integer, default=1)
    purchase_requests = relationship("PurchaseRequest", back_populates="projeto")
    budget_lines = relationship("BudgetLine", back_populates="projeto")

class BudgetLine(Base):
    __tablename__ = "budget_lines"
    id = Column(Integer, primary_key=True, index=True)
    projeto_id = Column(Integer, ForeignKey("projetos.id"), nullable=False)
    codigo = Column(String, nullable=False)
    descricao = Column(String, nullable=False)
    valor_aprovado = Column(Float, default=0)
    moeda = Column(String, default="MZN")
    projeto = relationship("Projeto", back_populates="budget_lines")
    despesas = relationship("Despesa", back_populates="budget_line")

class PurchaseRequest(Base):
    __tablename__ = "purchase_requests"
    id = Column(Integer, primary_key=True, index=True)
    numero_pr = Column(String, unique=True, nullable=False)
    titulo = Column(String, nullable=False)
    descricao = Column(Text)
    projeto_id = Column(Integer, ForeignKey("projetos.id"), nullable=False)
    solicitante_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    budget_line = Column(String)
    valor_estimado = Column(Float)
    moeda = Column(String, default="MZN")
    prioridade = Column(String, default="Normal")
    data_necessidade = Column(DateTime)
    status = Column(String, default="Pendente")
    justificativa = Column(Text)
    aprovado_por_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    data_aprovacao = Column(DateTime, nullable=True)
    observacao_aprovacao = Column(Text, nullable=True)
    criado_em = Column(DateTime, default=datetime.utcnow)
    atualizado_em = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    projeto = relationship("Projeto", back_populates="purchase_requests")
    solicitante = relationship("User", foreign_keys=[solicitante_id])
    aprovado_por = relationship("User", foreign_keys=[aprovado_por_id])
    itens = relationship("PRItem", back_populates="purchase_request")
    rfqs = relationship("RFQ", back_populates="purchase_request")

class PRItem(Base):
    __tablename__ = "pr_itens"
    id = Column(Integer, primary_key=True, index=True)
    pr_id = Column(Integer, ForeignKey("purchase_requests.id"), nullable=False)
    descricao = Column(String, nullable=False)
    quantidade = Column(Float, nullable=False)
    unidade = Column(String, nullable=False)
    valor_unitario_estimado = Column(Float)
    especificacoes = Column(Text)
    purchase_request = relationship("PurchaseRequest", back_populates="itens")

class Fornecedor(Base):
    __tablename__ = "fornecedores"
    id = Column(Integer, primary_key=True, index=True)
    nome = Column(String, nullable=False)
    nuit = Column(String, unique=True, nullable=True)
    contacto = Column(String)
    email = Column(String)
    telefone = Column(String)
    endereco = Column(Text)
    categoria = Column(String)
    ativo = Column(Integer, default=1)
    criado_em = Column(DateTime, default=datetime.utcnow)
    cotacoes = relationship("Cotacao", back_populates="fornecedor")

class RFQ(Base):
    __tablename__ = "rfqs"
    id = Column(Integer, primary_key=True, index=True)
    numero_rfq = Column(String, unique=True, nullable=False)
    pr_id = Column(Integer, ForeignKey("purchase_requests.id"), nullable=False)
    titulo = Column(String, nullable=False)
    descricao = Column(Text)
    data_limite = Column(DateTime, nullable=False)
    status = Column(String, default="Aberto")
    criado_por_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    criado_em = Column(DateTime, default=datetime.utcnow)
    purchase_request = relationship("PurchaseRequest", back_populates="rfqs")
    criado_por = relationship("User")
    cotacoes = relationship("Cotacao", back_populates="rfq")

class Cotacao(Base):
    __tablename__ = "cotacoes"
    id = Column(Integer, primary_key=True, index=True)
    rfq_id = Column(Integer, ForeignKey("rfqs.id"), nullable=False)
    fornecedor_id = Column(Integer, ForeignKey("fornecedores.id"), nullable=False)
    valor_total = Column(Float, nullable=False)
    moeda = Column(String, default="MZN")
    prazo_entrega_dias = Column(Integer)
    condicoes_pagamento = Column(String)
    validade_dias = Column(Integer)
    observacoes = Column(Text)
    selecionada = Column(Boolean, default=False)
    criado_em = Column(DateTime, default=datetime.utcnow)
    rfq = relationship("RFQ", back_populates="cotacoes")
    fornecedor = relationship("Fornecedor", back_populates="cotacoes")
    itens = relationship("CotacaoItem", back_populates="cotacao")

class CotacaoItem(Base):
    __tablename__ = "cotacao_itens"
    id = Column(Integer, primary_key=True, index=True)
    cotacao_id = Column(Integer, ForeignKey("cotacoes.id"), nullable=False)
    descricao = Column(String, nullable=False)
    quantidade = Column(Float, nullable=False)
    unidade = Column(String)
    valor_unitario = Column(Float, nullable=False)
    cotacao = relationship("Cotacao", back_populates="itens")

class Despesa(Base):
    __tablename__ = "despesas"
    id = Column(Integer, primary_key=True, index=True)
    numero = Column(String, unique=True, nullable=False)
    descricao = Column(String, nullable=False)
    budget_line_id = Column(Integer, ForeignKey("budget_lines.id"), nullable=True)
    fornecedor_id = Column(Integer, ForeignKey("fornecedores.id"), nullable=True)
    valor = Column(Float, nullable=False)
    moeda = Column(String, default="MZN")
    data_despesa = Column(DateTime, nullable=False)
    tipo = Column(String, default="Operacional")
    status = Column(String, default="Pendente")
    referencia = Column(String)
    observacoes = Column(Text)
    registado_por_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    aprovado_por_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    criado_em = Column(DateTime, default=datetime.utcnow)
    budget_line = relationship("BudgetLine", back_populates="despesas")
    fornecedor = relationship("Fornecedor")
    registado_por = relationship("User", foreign_keys=[registado_por_id])
    aprovado_por = relationship("User", foreign_keys=[aprovado_por_id])

# ═══════════════════════════════════════════
#  TESOURARIA
# ═══════════════════════════════════════════

class ContaBancaria(Base):
    __tablename__ = "contas_bancarias"
    id = Column(Integer, primary_key=True, index=True)
    nome = Column(String, nullable=False)
    banco = Column(String, nullable=False)
    numero_conta = Column(String, nullable=False)
    moeda = Column(String, default="MZN")
    tipo = Column(String, default="Conta Corrente")
    saldo_inicial = Column(Float, default=0)
    ativa = Column(Boolean, default=True)
    criado_em = Column(DateTime, default=datetime.utcnow)
    movimentos = relationship("MovimentoBancario", back_populates="conta")

class MovimentoBancario(Base):
    __tablename__ = "movimentos_bancarios"
    id = Column(Integer, primary_key=True, index=True)
    conta_id = Column(Integer, ForeignKey("contas_bancarias.id"), nullable=False)
    tipo = Column(String, nullable=False)  # Entrada / Saída
    valor = Column(Float, nullable=False)
    data_movimento = Column(DateTime, nullable=False)
    descricao = Column(String, nullable=False)
    referencia = Column(String)
    beneficiario = Column(String)
    reconciliado = Column(Boolean, default=False)
    registado_por_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    criado_em = Column(DateTime, default=datetime.utcnow)
    conta = relationship("ContaBancaria", back_populates="movimentos")
    registado_por = relationship("User")

class PettyCash(Base):
    __tablename__ = "petty_cash"
    id = Column(Integer, primary_key=True, index=True)
    nome = Column(String, nullable=False)
    moeda = Column(String, default="MZN")
    saldo_inicial = Column(Float, default=0)
    limite_maximo = Column(Float, default=5000)
    responsavel_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    ativo = Column(Boolean, default=True)
    criado_em = Column(DateTime, default=datetime.utcnow)
    responsavel = relationship("User")
    movimentos = relationship("MovimentoPettyCash", back_populates="caixa")

class MovimentoPettyCash(Base):
    __tablename__ = "movimentos_petty_cash"
    id = Column(Integer, primary_key=True, index=True)
    caixa_id = Column(Integer, ForeignKey("petty_cash.id"), nullable=False)
    tipo = Column(String, nullable=False)  # Entrada / Saída
    valor = Column(Float, nullable=False)
    descricao = Column(String, nullable=False)
    data_movimento = Column(DateTime, nullable=False)
    referencia = Column(String)
    registado_por_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    criado_em = Column(DateTime, default=datetime.utcnow)
    caixa = relationship("PettyCash", back_populates="movimentos")
    registado_por = relationship("User")

class Adiantamento(Base):
    __tablename__ = "adiantamentos"
    id = Column(Integer, primary_key=True, index=True)
    numero = Column(String, unique=True, nullable=False)
    staff_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    finalidade = Column(String, nullable=False)
    valor = Column(Float, nullable=False)
    moeda = Column(String, default="MZN")
    data_adiantamento = Column(DateTime, nullable=False)
    data_limite_liquidacao = Column(DateTime)
    status = Column(String, default="Pendente")  # Pendente / Aprovado / Liquidado / Parcial
    valor_liquidado = Column(Float, default=0)
    aprovado_por_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    observacoes = Column(Text)
    criado_em = Column(DateTime, default=datetime.utcnow)
    staff = relationship("User", foreign_keys=[staff_id])
    aprovado_por = relationship("User", foreign_keys=[aprovado_por_id])

# ═══════════════════════════════════════════
#  RECURSOS HUMANOS
# ═══════════════════════════════════════════

class Funcionario(Base):
    __tablename__ = "funcionarios"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    nome = Column(String, nullable=False)
    numero_funcionario = Column(String, unique=True, nullable=False)
    cargo = Column(String, nullable=False)
    departamento = Column(String)
    data_admissao = Column(DateTime, nullable=False)
    data_fim_contrato = Column(DateTime, nullable=True)
    tipo_contrato = Column(String, default="Efectivo")
    salario_base = Column(Float, nullable=False)
    moeda = Column(String, default="MZN")
    nuit = Column(String)
    inss = Column(String)
    telefone = Column(String)
    email = Column(String)
    ativo = Column(Boolean, default=True)
    criado_em = Column(DateTime, default=datetime.utcnow)
    timesheets = relationship("Timesheet", back_populates="funcionario")
    ferias = relationship("SolicitacaoFerias", back_populates="funcionario")

class Timesheet(Base):
    __tablename__ = "timesheets"
    id = Column(Integer, primary_key=True, index=True)
    funcionario_id = Column(Integer, ForeignKey("funcionarios.id"), nullable=False)
    projeto_id = Column(Integer, ForeignKey("projetos.id"), nullable=True)
    mes = Column(Integer, nullable=False)
    ano = Column(Integer, nullable=False)
    dias_trabalhados = Column(Float, nullable=False)
    horas_normais = Column(Float, default=0)
    horas_extra = Column(Float, default=0)
    percentagem_projeto = Column(Float, default=100)
    status = Column(String, default="Rascunho")
    aprovado_por_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    observacoes = Column(Text)
    criado_em = Column(DateTime, default=datetime.utcnow)
    funcionario = relationship("Funcionario", back_populates="timesheets")
    projeto = relationship("Projeto")
    aprovado_por = relationship("User")

class SolicitacaoFerias(Base):
    __tablename__ = "solicitacoes_ferias"
    id = Column(Integer, primary_key=True, index=True)
    funcionario_id = Column(Integer, ForeignKey("funcionarios.id"), nullable=False)
    data_inicio = Column(DateTime, nullable=False)
    data_fim = Column(DateTime, nullable=False)
    dias_solicitados = Column(Integer, nullable=False)
    tipo = Column(String, default="Férias Anuais")
    motivo = Column(Text)
    status = Column(String, default="Pendente")
    aprovado_por_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    observacao_aprovacao = Column(Text)
    criado_em = Column(DateTime, default=datetime.utcnow)
    funcionario = relationship("Funcionario", back_populates="ferias")
    aprovado_por = relationship("User")

# ═══════════════════════════════════════════
#  SEGURANÇA OPERACIONAL
# ═══════════════════════════════════════════

class TravelRequest(Base):
    __tablename__ = "travel_requests"
    id = Column(Integer, primary_key=True, index=True)
    numero = Column(String, unique=True, nullable=False)
    solicitante_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    destino = Column(String, nullable=False)
    origem = Column(String, nullable=False)
    data_partida = Column(DateTime, nullable=False)
    data_retorno = Column(DateTime, nullable=False)
    finalidade = Column(Text, nullable=False)
    meios_transporte = Column(String)
    projeto_id = Column(Integer, ForeignKey("projetos.id"), nullable=True)
    nivel_risco = Column(String, default="Baixo")
    status = Column(String, default="Pendente")
    aprovado_por_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    observacoes = Column(Text)
    criado_em = Column(DateTime, default=datetime.utcnow)
    solicitante = relationship("User", foreign_keys=[solicitante_id])
    aprovado_por = relationship("User", foreign_keys=[aprovado_por_id])
    projeto = relationship("Projeto")

class IncidenteSeguranca(Base):
    __tablename__ = "incidentes_seguranca"
    id = Column(Integer, primary_key=True, index=True)
    numero = Column(String, unique=True, nullable=False)
    titulo = Column(String, nullable=False)
    descricao = Column(Text, nullable=False)
    local = Column(String, nullable=False)
    data_incidente = Column(DateTime, nullable=False)
    tipo = Column(String, nullable=False)
    severidade = Column(String, default="Baixa")
    pessoas_afetadas = Column(Integer, default=0)
    staff_envolvido = Column(String)
    acoes_tomadas = Column(Text)
    status = Column(String, default="Aberto")
    reportado_por_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    criado_em = Column(DateTime, default=datetime.utcnow)
    reportado_por = relationship("User")

# ═══════════════════════════════════════════
#  M&E — MONITORING AND EVALUATION
# ═══════════════════════════════════════════

class Indicador(Base):
    __tablename__ = "indicadores"
    id = Column(Integer, primary_key=True, index=True)
    projeto_id = Column(Integer, ForeignKey("projetos.id"), nullable=False)
    codigo = Column(String, nullable=False)
    nome = Column(String, nullable=False)
    descricao = Column(Text)
    unidade = Column(String, nullable=False)
    meta_total = Column(Float, nullable=False)
    linha_de_base = Column(Float, default=0)
    frequencia = Column(String, default="Trimestral")
    ativo = Column(Boolean, default=True)
    criado_em = Column(DateTime, default=datetime.utcnow)
    projeto = relationship("Projeto")
    medicoes = relationship("MedicaoIndicador", back_populates="indicador")

class MedicaoIndicador(Base):
    __tablename__ = "medicoes_indicadores"
    id = Column(Integer, primary_key=True, index=True)
    indicador_id = Column(Integer, ForeignKey("indicadores.id"), nullable=False)
    valor = Column(Float, nullable=False)
    data_medicao = Column(DateTime, nullable=False)
    periodo = Column(String)
    fonte = Column(String)
    observacoes = Column(Text)
    registado_por_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    criado_em = Column(DateTime, default=datetime.utcnow)
    indicador = relationship("Indicador", back_populates="medicoes")
    registado_por = relationship("User")

class AtividadeRealizada(Base):
    __tablename__ = "atividades_realizadas"
    id = Column(Integer, primary_key=True, index=True)
    projeto_id = Column(Integer, ForeignKey("projetos.id"), nullable=False)
    titulo = Column(String, nullable=False)
    descricao = Column(Text)
    local = Column(String)
    data_inicio = Column(DateTime, nullable=False)
    data_fim = Column(DateTime)
    num_participantes = Column(Integer, default=0)
    num_beneficiarios = Column(Integer, default=0)
    status = Column(String, default="Planeado")
    responsavel_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    observacoes = Column(Text)
    criado_em = Column(DateTime, default=datetime.utcnow)
    projeto = relationship("Projeto")
    responsavel = relationship("User")

class Beneficiario(Base):
    __tablename__ = "beneficiarios"
    id = Column(Integer, primary_key=True, index=True)
    projeto_id = Column(Integer, ForeignKey("projetos.id"), nullable=False)
    nome = Column(String, nullable=False)
    sexo = Column(String)
    idade = Column(Integer)
    distrito = Column(String)
    provincia = Column(String)
    tipo = Column(String, default="Directo")
    data_registo = Column(DateTime, default=datetime.utcnow)
    ativo = Column(Boolean, default=True)
    projeto = relationship("Projeto")
