from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime

# ── Auth ──────────────────────────────────────────────
class UserCreate(BaseModel):
    nome: str
    email: str
    password: str
    role: str

class UserOut(BaseModel):
    id: int
    nome: str
    email: str
    role: str
    ativo: int
    class Config:
        from_attributes = True

class LoginRequest(BaseModel):
    email: str
    password: str

class Token(BaseModel):
    access_token: str
    token_type: str
    user: UserOut

# ── Projetos ──────────────────────────────────────────
class ProjetoCreate(BaseModel):
    codigo: str
    nome: str
    doador: str
    orcamento_total: float
    data_inicio: Optional[datetime] = None
    data_fim: Optional[datetime] = None
    local: Optional[str] = None

class ProjetoOut(BaseModel):
    id: int
    codigo: str
    nome: str
    doador: str
    orcamento_total: float
    data_inicio: Optional[datetime]
    data_fim: Optional[datetime]
    local: Optional[str]
    ativo: int
    class Config:
        from_attributes = True

# ── Budget Lines ──────────────────────────────────────
class BudgetLineCreate(BaseModel):
    projeto_id: int
    codigo: str
    descricao: str
    valor_aprovado: float
    moeda: str = "MZN"

class BudgetLineOut(BaseModel):
    id: int
    projeto_id: int
    codigo: str
    descricao: str
    valor_aprovado: float
    moeda: str
    class Config:
        from_attributes = True

# ── Purchase Request ──────────────────────────────────
class PRItemCreate(BaseModel):
    descricao: str
    quantidade: float
    unidade: str
    valor_unitario_estimado: Optional[float] = None
    especificacoes: Optional[str] = None

class PRItemOut(BaseModel):
    id: int
    descricao: str
    quantidade: float
    unidade: str
    valor_unitario_estimado: Optional[float]
    especificacoes: Optional[str]
    class Config:
        from_attributes = True

class PRCreate(BaseModel):
    titulo: str
    descricao: Optional[str] = None
    projeto_id: int
    budget_line: Optional[str] = None
    valor_estimado: Optional[float] = None
    moeda: str = "MZN"
    prioridade: str = "Normal"
    data_necessidade: Optional[datetime] = None
    justificativa: Optional[str] = None
    itens: List[PRItemCreate] = []

class PRAprovacao(BaseModel):
    status: str
    observacao: Optional[str] = None

class PROut(BaseModel):
    id: int
    numero_pr: str
    titulo: str
    descricao: Optional[str]
    projeto_id: int
    solicitante_id: int
    budget_line: Optional[str]
    valor_estimado: Optional[float]
    moeda: str
    prioridade: str
    data_necessidade: Optional[datetime]
    status: str
    justificativa: Optional[str]
    criado_em: datetime
    projeto: Optional[ProjetoOut]
    solicitante: Optional[UserOut]
    itens: List[PRItemOut] = []
    class Config:
        from_attributes = True

# ── Fornecedores ──────────────────────────────────────
class FornecedorCreate(BaseModel):
    nome: str
    nuit: Optional[str] = None
    contacto: Optional[str] = None
    email: Optional[str] = None
    telefone: Optional[str] = None
    endereco: Optional[str] = None
    categoria: Optional[str] = None

class FornecedorOut(BaseModel):
    id: int
    nome: str
    nuit: Optional[str]
    contacto: Optional[str]
    email: Optional[str]
    telefone: Optional[str]
    endereco: Optional[str]
    categoria: Optional[str]
    ativo: int
    class Config:
        from_attributes = True

# ── RFQ ───────────────────────────────────────────────
class RFQCreate(BaseModel):
    pr_id: int
    titulo: str
    descricao: Optional[str] = None
    data_limite: datetime

class RFQOut(BaseModel):
    id: int
    numero_rfq: str
    pr_id: int
    titulo: str
    descricao: Optional[str]
    data_limite: datetime
    status: str
    criado_em: datetime
    purchase_request: Optional[PROut]
    criado_por: Optional[UserOut]
    class Config:
        from_attributes = True

# ── Cotações ──────────────────────────────────────────
class CotacaoItemCreate(BaseModel):
    descricao: str
    quantidade: float
    unidade: str
    valor_unitario: float

class CotacaoCreate(BaseModel):
    rfq_id: int
    fornecedor_id: int
    valor_total: float
    moeda: str = "MZN"
    prazo_entrega_dias: Optional[int] = None
    condicoes_pagamento: Optional[str] = None
    validade_dias: Optional[int] = None
    observacoes: Optional[str] = None
    itens: List[CotacaoItemCreate] = []

class CotacaoItemOut(BaseModel):
    id: int
    descricao: str
    quantidade: float
    unidade: str
    valor_unitario: float
    class Config:
        from_attributes = True

class CotacaoOut(BaseModel):
    id: int
    rfq_id: int
    fornecedor_id: int
    valor_total: float
    moeda: str
    prazo_entrega_dias: Optional[int]
    condicoes_pagamento: Optional[str]
    validade_dias: Optional[int]
    observacoes: Optional[str]
    selecionada: bool
    criado_em: datetime
    fornecedor: Optional[FornecedorOut]
    itens: List[CotacaoItemOut] = []
    class Config:
        from_attributes = True

# ── Despesas ──────────────────────────────────────────
class DespesaCreate(BaseModel):
    descricao: str
    budget_line_id: Optional[int] = None
    fornecedor_id: Optional[int] = None
    valor: float
    moeda: str = "MZN"
    data_despesa: datetime
    tipo: str = "Operacional"
    referencia: Optional[str] = None
    observacoes: Optional[str] = None

class DespesaOut(BaseModel):
    id: int
    numero: str
    descricao: str
    budget_line_id: Optional[int]
    fornecedor_id: Optional[int]
    valor: float
    moeda: str
    data_despesa: datetime
    tipo: str
    status: str
    referencia: Optional[str]
    observacoes: Optional[str]
    criado_em: datetime
    registado_por: Optional[UserOut]
    fornecedor: Optional[FornecedorOut]
    budget_line: Optional[BudgetLineOut]
    class Config:
        from_attributes = True
