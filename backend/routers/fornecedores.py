from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from database import get_db
from auth import get_current_user
import models, schemas

router = APIRouter(prefix="/api/fornecedores", tags=["Fornecedores"])

@router.get("/", response_model=List[schemas.FornecedorOut])
def listar(db: Session = Depends(get_db), user=Depends(get_current_user)):
    return db.query(models.Fornecedor).filter(models.Fornecedor.ativo == 1).all()

@router.post("/", response_model=schemas.FornecedorOut)
def criar(data: schemas.FornecedorCreate, db: Session = Depends(get_db), user=Depends(get_current_user)):
    if data.nuit:
        existe = db.query(models.Fornecedor).filter(models.Fornecedor.nuit == data.nuit).first()
        if existe:
            raise HTTPException(400, "NUIT já registado")
    f = models.Fornecedor(**data.model_dump())
    db.add(f)
    db.commit()
    db.refresh(f)
    return f

@router.get("/{fid}", response_model=schemas.FornecedorOut)
def obter(fid: int, db: Session = Depends(get_db), user=Depends(get_current_user)):
    f = db.query(models.Fornecedor).filter(models.Fornecedor.id == fid).first()
    if not f:
        raise HTTPException(404, "Fornecedor não encontrado")
    return f

@router.put("/{fid}", response_model=schemas.FornecedorOut)
def atualizar(fid: int, data: schemas.FornecedorCreate, db: Session = Depends(get_db), user=Depends(get_current_user)):
    f = db.query(models.Fornecedor).filter(models.Fornecedor.id == fid).first()
    if not f:
        raise HTTPException(404, "Fornecedor não encontrado")
    for k, v in data.model_dump().items():
        setattr(f, k, v)
    db.commit()
    db.refresh(f)
    return f
