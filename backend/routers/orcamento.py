from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import List
from datetime import datetime
from database import get_db
from auth import get_current_user
import models, schemas

router = APIRouter(prefix="/api/orcamento", tags=["Orçamento"])

def gerar_numero_despesa(db: Session):
    ano = datetime.utcnow().year
    count = db.query(models.Despesa).filter(models.Despesa.numero.like(f"EXP-{ano}-%")).count()
    return f"EXP-{ano}-{str(count + 1).zfill(4)}"

# ── Budget Lines ──────────────────────────────────────
@router.get("/budget-lines/", response_model=List[schemas.BudgetLineOut])
def listar_budget_lines(projeto_id: int = None, db: Session = Depends(get_db), user=Depends(get_current_user)):
    q = db.query(models.BudgetLine)
    if projeto_id:
        q = q.filter(models.BudgetLine.projeto_id == projeto_id)
    return q.all()

@router.post("/budget-lines/", response_model=schemas.BudgetLineOut)
def criar_budget_line(data: schemas.BudgetLineCreate, db: Session = Depends(get_db), user=Depends(get_current_user)):
    if user.role not in ["Finance Manager", "Country Director"]:
        raise HTTPException(403, "Sem permissão")
    bl = models.BudgetLine(**data.model_dump())
    db.add(bl)
    db.commit()
    db.refresh(bl)
    return bl

# ── Despesas ──────────────────────────────────────────
@router.get("/despesas/", response_model=List[schemas.DespesaOut])
def listar_despesas(db: Session = Depends(get_db), user=Depends(get_current_user)):
    return db.query(models.Despesa).order_by(models.Despesa.data_despesa.desc()).all()

@router.post("/despesas/", response_model=schemas.DespesaOut)
def registar_despesa(data: schemas.DespesaCreate, db: Session = Depends(get_db), user=Depends(get_current_user)):
    despesa = models.Despesa(
        **data.model_dump(),
        numero=gerar_numero_despesa(db),
        registado_por_id=user.id,
        status="Pendente"
    )
    db.add(despesa)
    db.commit()
    db.refresh(despesa)
    return despesa

@router.put("/despesas/{did}/aprovar")
def aprovar_despesa(did: int, db: Session = Depends(get_db), user=Depends(get_current_user)):
    if user.role not in ["Finance Manager", "Country Director"]:
        raise HTTPException(403, "Sem permissão")
    d = db.query(models.Despesa).filter(models.Despesa.id == did).first()
    if not d:
        raise HTTPException(404, "Despesa não encontrada")
    d.status = "Aprovado"
    d.aprovado_por_id = user.id
    db.commit()
    return {"mensagem": "Despesa aprovada"}

# ── Relatório orçamental ──────────────────────────────
@router.get("/relatorio/{projeto_id}")
def relatorio_orcamental(projeto_id: int, db: Session = Depends(get_db), user=Depends(get_current_user)):
    projeto = db.query(models.Projeto).filter(models.Projeto.id == projeto_id).first()
    if not projeto:
        raise HTTPException(404, "Projeto não encontrado")

    budget_lines = db.query(models.BudgetLine).filter(models.BudgetLine.projeto_id == projeto_id).all()
    linhas = []
    total_aprovado = 0
    total_executado = 0

    for bl in budget_lines:
        executado = db.query(func.sum(models.Despesa.valor)).filter(
            models.Despesa.budget_line_id == bl.id,
            models.Despesa.status == "Aprovado"
        ).scalar() or 0
        saldo = bl.valor_aprovado - executado
        burn_rate = (executado / bl.valor_aprovado * 100) if bl.valor_aprovado > 0 else 0
        total_aprovado += bl.valor_aprovado
        total_executado += executado
        linhas.append({
            "id": bl.id,
            "codigo": bl.codigo,
            "descricao": bl.descricao,
            "valor_aprovado": bl.valor_aprovado,
            "executado": executado,
            "saldo": saldo,
            "burn_rate": round(burn_rate, 1),
            "moeda": bl.moeda,
        })

    return {
        "projeto": {"id": projeto.id, "codigo": projeto.codigo, "nome": projeto.nome, "doador": projeto.doador},
        "orcamento_total": projeto.orcamento_total,
        "total_aprovado_budget": total_aprovado,
        "total_executado": total_executado,
        "saldo_total": total_aprovado - total_executado,
        "burn_rate_geral": round((total_executado / total_aprovado * 100) if total_aprovado > 0 else 0, 1),
        "linhas": linhas,
    }
