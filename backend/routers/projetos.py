from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from database import get_db
from auth import get_current_user
import models, schemas

router = APIRouter(prefix="/api/projetos", tags=["Projetos"])

@router.get("/", response_model=List[schemas.ProjetoOut])
def listar_projetos(db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    return db.query(models.Projeto).filter(models.Projeto.ativo == 1).all()

@router.post("/", response_model=schemas.ProjetoOut)
def criar_projeto(data: schemas.ProjetoCreate, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    if current_user.role not in ["Finance Manager", "Country Director"]:
        raise HTTPException(status_code=403, detail="Sem permissão para criar projetos")
    existing = db.query(models.Projeto).filter(models.Projeto.codigo == data.codigo).first()
    if existing:
        raise HTTPException(status_code=400, detail="Código de projeto já existe")
    projeto = models.Projeto(**data.model_dump())
    db.add(projeto)
    db.commit()
    db.refresh(projeto)
    return projeto

@router.get("/{projeto_id}", response_model=schemas.ProjetoOut)
def obter_projeto(projeto_id: int, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    projeto = db.query(models.Projeto).filter(models.Projeto.id == projeto_id).first()
    if not projeto:
        raise HTTPException(status_code=404, detail="Projeto não encontrado")
    return projeto
