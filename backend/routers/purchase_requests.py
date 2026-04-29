from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from datetime import datetime
from database import get_db
from auth import get_current_user
import models, schemas

router = APIRouter(prefix="/api/purchase-requests", tags=["Purchase Requests"])

def gerar_numero_pr(db: Session):
    ano = datetime.utcnow().year
    count = db.query(models.PurchaseRequest).filter(
        models.PurchaseRequest.numero_pr.like(f"PR-{ano}-%")
    ).count()
    return f"PR-{ano}-{str(count + 1).zfill(4)}"

@router.get("/", response_model=List[schemas.PROut])
def listar_prs(db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    query = db.query(models.PurchaseRequest)
    if current_user.role == "Procurement Officer":
        query = query.filter(models.PurchaseRequest.solicitante_id == current_user.id)
    return query.order_by(models.PurchaseRequest.criado_em.desc()).all()

@router.post("/", response_model=schemas.PROut)
def criar_pr(data: schemas.PRCreate, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    projeto = db.query(models.Projeto).filter(models.Projeto.id == data.projeto_id).first()
    if not projeto:
        raise HTTPException(status_code=404, detail="Projeto não encontrado")

    pr_data = data.model_dump(exclude={"itens"})
    pr = models.PurchaseRequest(
        **pr_data,
        numero_pr=gerar_numero_pr(db),
        solicitante_id=current_user.id,
        status="Pendente"
    )
    db.add(pr)
    db.flush()

    for item_data in data.itens:
        item = models.PRItem(**item_data.model_dump(), pr_id=pr.id)
        db.add(item)

    db.commit()
    db.refresh(pr)
    return pr

@router.get("/{pr_id}", response_model=schemas.PROut)
def obter_pr(pr_id: int, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    pr = db.query(models.PurchaseRequest).filter(models.PurchaseRequest.id == pr_id).first()
    if not pr:
        raise HTTPException(status_code=404, detail="PR não encontrado")
    return pr

@router.put("/{pr_id}/aprovacao", response_model=schemas.PROut)
def aprovar_rejeitar_pr(
    pr_id: int,
    dados: schemas.PRAprovacao,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    if current_user.role not in ["Finance Manager", "Country Director", "Project Manager"]:
        raise HTTPException(status_code=403, detail="Sem permissão para aprovar/rejeitar")
    pr = db.query(models.PurchaseRequest).filter(models.PurchaseRequest.id == pr_id).first()
    if not pr:
        raise HTTPException(status_code=404, detail="PR não encontrado")
    if pr.status not in ["Pendente"]:
        raise HTTPException(status_code=400, detail=f"PR com status '{pr.status}' não pode ser aprovado/rejeitado")

    pr.status = dados.status
    pr.aprovado_por_id = current_user.id
    pr.data_aprovacao = datetime.utcnow()
    pr.observacao_aprovacao = dados.observacao
    db.commit()
    db.refresh(pr)
    return pr

@router.get("/dashboard/resumo")
def resumo_dashboard(db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    total = db.query(models.PurchaseRequest).count()
    pendentes = db.query(models.PurchaseRequest).filter(models.PurchaseRequest.status == "Pendente").count()
    aprovados = db.query(models.PurchaseRequest).filter(models.PurchaseRequest.status == "Aprovado").count()
    rejeitados = db.query(models.PurchaseRequest).filter(models.PurchaseRequest.status == "Rejeitado").count()
    return {
        "total": total,
        "pendentes": pendentes,
        "aprovados": aprovados,
        "rejeitados": rejeitados
    }
