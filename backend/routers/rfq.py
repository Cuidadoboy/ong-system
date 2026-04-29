from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from datetime import datetime
from database import get_db
from auth import get_current_user
import models, schemas

router = APIRouter(prefix="/api/rfq", tags=["RFQ"])

def gerar_numero_rfq(db: Session):
    ano = datetime.utcnow().year
    count = db.query(models.RFQ).filter(models.RFQ.numero_rfq.like(f"RFQ-{ano}-%")).count()
    return f"RFQ-{ano}-{str(count + 1).zfill(4)}"

@router.get("/", response_model=List[schemas.RFQOut])
def listar(db: Session = Depends(get_db), user=Depends(get_current_user)):
    return db.query(models.RFQ).order_by(models.RFQ.criado_em.desc()).all()

@router.post("/", response_model=schemas.RFQOut)
def criar(data: schemas.RFQCreate, db: Session = Depends(get_db), user=Depends(get_current_user)):
    pr = db.query(models.PurchaseRequest).filter(models.PurchaseRequest.id == data.pr_id).first()
    if not pr:
        raise HTTPException(404, "PR não encontrada")
    if pr.status != "Aprovado":
        raise HTTPException(400, f"Só é possível criar RFQ para PRs aprovadas. Status actual: {pr.status}")
    rfq = models.RFQ(
        **data.model_dump(),
        numero_rfq=gerar_numero_rfq(db),
        criado_por_id=user.id,
        status="Aberto"
    )
    db.add(rfq)
    pr.status = "Em Cotação"
    db.commit()
    db.refresh(rfq)
    return rfq

@router.get("/{rfq_id}", response_model=schemas.RFQOut)
def obter(rfq_id: int, db: Session = Depends(get_db), user=Depends(get_current_user)):
    rfq = db.query(models.RFQ).filter(models.RFQ.id == rfq_id).first()
    if not rfq:
        raise HTTPException(404, "RFQ não encontrado")
    return rfq

@router.put("/{rfq_id}/fechar")
def fechar(rfq_id: int, db: Session = Depends(get_db), user=Depends(get_current_user)):
    rfq = db.query(models.RFQ).filter(models.RFQ.id == rfq_id).first()
    if not rfq:
        raise HTTPException(404, "RFQ não encontrado")
    rfq.status = "Fechado"
    db.commit()
    return {"mensagem": "RFQ fechado com sucesso"}
