from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import List, Optional
from datetime import datetime
from pydantic import BaseModel
from database import get_db
from auth import get_current_user
import models

router = APIRouter(prefix="/api/tesouraria", tags=["Tesouraria"])

# ── Schemas inline ────────────────────────────────────
class ContaCreate(BaseModel):
    nome: str
    banco: str
    numero_conta: str
    moeda: str = "MZN"
    tipo: str = "Conta Corrente"
    saldo_inicial: float = 0

class MovimentoCreate(BaseModel):
    conta_id: int
    tipo: str
    valor: float
    data_movimento: datetime
    descricao: str
    referencia: Optional[str] = None
    beneficiario: Optional[str] = None

class PettyCashCreate(BaseModel):
    nome: str
    moeda: str = "MZN"
    saldo_inicial: float = 0
    limite_maximo: float = 5000
    responsavel_id: int

class MovPettyCashCreate(BaseModel):
    caixa_id: int
    tipo: str
    valor: float
    descricao: str
    data_movimento: datetime
    referencia: Optional[str] = None

class AdiantamentoCreate(BaseModel):
    staff_id: int
    finalidade: str
    valor: float
    moeda: str = "MZN"
    data_adiantamento: datetime
    data_limite_liquidacao: Optional[datetime] = None
    observacoes: Optional[str] = None

# ── Contas Bancárias ──────────────────────────────────
@router.get("/contas")
def listar_contas(db: Session = Depends(get_db), user=Depends(get_current_user)):
    contas = db.query(models.ContaBancaria).filter(models.ContaBancaria.ativa == True).all()
    resultado = []
    for c in contas:
        entradas = db.query(func.sum(models.MovimentoBancario.valor)).filter(
            models.MovimentoBancario.conta_id == c.id,
            models.MovimentoBancario.tipo == "Entrada"
        ).scalar() or 0
        saidas = db.query(func.sum(models.MovimentoBancario.valor)).filter(
            models.MovimentoBancario.conta_id == c.id,
            models.MovimentoBancario.tipo == "Saída"
        ).scalar() or 0
        saldo_atual = c.saldo_inicial + entradas - saidas
        resultado.append({
            "id": c.id, "nome": c.nome, "banco": c.banco,
            "numero_conta": c.numero_conta, "moeda": c.moeda,
            "tipo": c.tipo, "saldo_inicial": c.saldo_inicial,
            "saldo_atual": saldo_atual, "ativa": c.ativa
        })
    return resultado

@router.post("/contas")
def criar_conta(data: ContaCreate, db: Session = Depends(get_db), user=Depends(get_current_user)):
    if user.role not in ["Finance Manager", "Country Director"]:
        raise HTTPException(403, "Sem permissão")
    c = models.ContaBancaria(**data.model_dump())
    db.add(c)
    db.commit()
    db.refresh(c)
    return c

@router.get("/contas/{conta_id}/movimentos")
def movimentos_conta(conta_id: int, db: Session = Depends(get_db), user=Depends(get_current_user)):
    return db.query(models.MovimentoBancario).filter(
        models.MovimentoBancario.conta_id == conta_id
    ).order_by(models.MovimentoBancario.data_movimento.desc()).all()

@router.post("/movimentos")
def registar_movimento(data: MovimentoCreate, db: Session = Depends(get_db), user=Depends(get_current_user)):
    conta = db.query(models.ContaBancaria).filter(models.ContaBancaria.id == data.conta_id).first()
    if not conta:
        raise HTTPException(404, "Conta não encontrada")
    m = models.MovimentoBancario(**data.model_dump(), registado_por_id=user.id)
    db.add(m)
    db.commit()
    db.refresh(m)
    return m

# ── Petty Cash ────────────────────────────────────────
@router.get("/petty-cash")
def listar_caixas(db: Session = Depends(get_db), user=Depends(get_current_user)):
    caixas = db.query(models.PettyCash).filter(models.PettyCash.ativo == True).all()
    resultado = []
    for c in caixas:
        entradas = db.query(func.sum(models.MovimentoPettyCash.valor)).filter(
            models.MovimentoPettyCash.caixa_id == c.id,
            models.MovimentoPettyCash.tipo == "Entrada"
        ).scalar() or 0
        saidas = db.query(func.sum(models.MovimentoPettyCash.valor)).filter(
            models.MovimentoPettyCash.caixa_id == c.id,
            models.MovimentoPettyCash.tipo == "Saída"
        ).scalar() or 0
        saldo_atual = c.saldo_inicial + entradas - saidas
        resultado.append({
            "id": c.id, "nome": c.nome, "moeda": c.moeda,
            "saldo_inicial": c.saldo_inicial, "saldo_atual": saldo_atual,
            "limite_maximo": c.limite_maximo, "ativo": c.ativo,
            "responsavel": {"id": c.responsavel.id, "nome": c.responsavel.nome} if c.responsavel else None
        })
    return resultado

@router.post("/petty-cash")
def criar_caixa(data: PettyCashCreate, db: Session = Depends(get_db), user=Depends(get_current_user)):
    if user.role not in ["Finance Manager", "Country Director"]:
        raise HTTPException(403, "Sem permissão")
    c = models.PettyCash(**data.model_dump())
    db.add(c)
    db.commit()
    db.refresh(c)
    return c

@router.get("/petty-cash/{caixa_id}/movimentos")
def movimentos_caixa(caixa_id: int, db: Session = Depends(get_db), user=Depends(get_current_user)):
    return db.query(models.MovimentoPettyCash).filter(
        models.MovimentoPettyCash.caixa_id == caixa_id
    ).order_by(models.MovimentoPettyCash.data_movimento.desc()).all()

@router.post("/petty-cash/movimentos")
def mov_petty_cash(data: MovPettyCashCreate, db: Session = Depends(get_db), user=Depends(get_current_user)):
    m = models.MovimentoPettyCash(**data.model_dump(), registado_por_id=user.id)
    db.add(m)
    db.commit()
    db.refresh(m)
    return m

# ── Adiantamentos ─────────────────────────────────────
def gerar_num_adiantamento(db):
    ano = datetime.utcnow().year
    count = db.query(models.Adiantamento).filter(models.Adiantamento.numero.like(f"ADV-{ano}-%")).count()
    return f"ADV-{ano}-{str(count + 1).zfill(4)}"

@router.get("/adiantamentos")
def listar_adiantamentos(db: Session = Depends(get_db), user=Depends(get_current_user)):
    return db.query(models.Adiantamento).order_by(models.Adiantamento.criado_em.desc()).all()

@router.post("/adiantamentos")
def criar_adiantamento(data: AdiantamentoCreate, db: Session = Depends(get_db), user=Depends(get_current_user)):
    a = models.Adiantamento(**data.model_dump(), numero=gerar_num_adiantamento(db), status="Pendente")
    db.add(a)
    db.commit()
    db.refresh(a)
    return a

@router.put("/adiantamentos/{aid}/aprovar")
def aprovar_adiantamento(aid: int, db: Session = Depends(get_db), user=Depends(get_current_user)):
    if user.role not in ["Finance Manager", "Country Director"]:
        raise HTTPException(403, "Sem permissão")
    a = db.query(models.Adiantamento).filter(models.Adiantamento.id == aid).first()
    if not a:
        raise HTTPException(404, "Adiantamento não encontrado")
    a.status = "Aprovado"
    a.aprovado_por_id = user.id
    db.commit()
    return {"mensagem": "Adiantamento aprovado"}

@router.put("/adiantamentos/{aid}/liquidar")
def liquidar_adiantamento(aid: int, valor_liquidado: float, db: Session = Depends(get_db), user=Depends(get_current_user)):
    a = db.query(models.Adiantamento).filter(models.Adiantamento.id == aid).first()
    if not a:
        raise HTTPException(404, "Adiantamento não encontrado")
    a.valor_liquidado = valor_liquidado
    a.status = "Liquidado" if valor_liquidado >= a.valor else "Parcial"
    db.commit()
    return {"mensagem": f"Adiantamento actualizado. Status: {a.status}"}

@router.get("/resumo")
def resumo_tesouraria(db: Session = Depends(get_db), user=Depends(get_current_user)):
    contas = db.query(models.ContaBancaria).filter(models.ContaBancaria.ativa == True).all()
    total_banco = 0
    for c in contas:
        e = db.query(func.sum(models.MovimentoBancario.valor)).filter(
            models.MovimentoBancario.conta_id == c.id, models.MovimentoBancario.tipo == "Entrada"
        ).scalar() or 0
        s = db.query(func.sum(models.MovimentoBancario.valor)).filter(
            models.MovimentoBancario.conta_id == c.id, models.MovimentoBancario.tipo == "Saída"
        ).scalar() or 0
        total_banco += c.saldo_inicial + e - s

    adv_pendentes = db.query(func.sum(models.Adiantamento.valor)).filter(
        models.Adiantamento.status.in_(["Aprovado", "Parcial"])
    ).scalar() or 0

    return {
        "total_banco": total_banco,
        "num_contas": len(contas),
        "adiantamentos_por_liquidar": adv_pendentes,
    }
