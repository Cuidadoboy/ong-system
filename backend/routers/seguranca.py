from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import Optional
from datetime import datetime
from pydantic import BaseModel
from database import get_db
from auth import get_current_user
import models

router = APIRouter(prefix="/api/seguranca", tags=["Segurança Operacional"])

# ── Schemas ───────────────────────────────────────────
class TravelCreate(BaseModel):
    destino: str
    origem: str
    data_partida: datetime
    data_retorno: datetime
    finalidade: str
    meios_transporte: Optional[str] = None
    projeto_id: Optional[int] = None
    nivel_risco: str = "Baixo"
    observacoes: Optional[str] = None

class IncidenteCreate(BaseModel):
    titulo: str
    descricao: str
    local: str
    data_incidente: datetime
    tipo: str
    severidade: str = "Baixa"
    pessoas_afetadas: int = 0
    staff_envolvido: Optional[str] = None
    acoes_tomadas: Optional[str] = None

# ── Travel Requests ───────────────────────────────────
def gerar_num_travel(db):
    ano = datetime.utcnow().year
    count = db.query(models.TravelRequest).filter(models.TravelRequest.numero.like(f"TR-{ano}-%")).count()
    return f"TR-{ano}-{str(count + 1).zfill(4)}"

@router.get("/travel-requests")
def listar_travels(db: Session = Depends(get_db), user=Depends(get_current_user)):
    q = db.query(models.TravelRequest)
    if user.role not in ["Security Officer", "Country Director", "Finance Manager"]:
        q = q.filter(models.TravelRequest.solicitante_id == user.id)
    return q.order_by(models.TravelRequest.criado_em.desc()).all()

@router.post("/travel-requests")
def criar_travel(data: TravelCreate, db: Session = Depends(get_db), user=Depends(get_current_user)):
    if data.data_retorno < data.data_partida:
        raise HTTPException(400, "Data de retorno não pode ser anterior à partida")
    t = models.TravelRequest(
        **data.model_dump(),
        numero=gerar_num_travel(db),
        solicitante_id=user.id,
        status="Pendente"
    )
    db.add(t)
    db.commit()
    db.refresh(t)
    return t

@router.put("/travel-requests/{tid}/aprovar")
def aprovar_travel(tid: int, aprovado: bool, observacao: str = "", db: Session = Depends(get_db), user=Depends(get_current_user)):
    if user.role not in ["Security Officer", "Country Director"]:
        raise HTTPException(403, "Sem permissão")
    t = db.query(models.TravelRequest).filter(models.TravelRequest.id == tid).first()
    if not t:
        raise HTTPException(404, "Travel Request não encontrado")
    t.status = "Aprovado" if aprovado else "Rejeitado"
    t.aprovado_por_id = user.id
    t.observacoes = observacao or t.observacoes
    db.commit()
    return {"mensagem": f"Travel Request {'aprovado' if aprovado else 'rejeitado'}"}

# ── Incidentes ────────────────────────────────────────
def gerar_num_incidente(db):
    ano = datetime.utcnow().year
    count = db.query(models.IncidenteSeguranca).filter(models.IncidenteSeguranca.numero.like(f"INC-{ano}-%")).count()
    return f"INC-{ano}-{str(count + 1).zfill(4)}"

@router.get("/incidentes")
def listar_incidentes(db: Session = Depends(get_db), user=Depends(get_current_user)):
    return db.query(models.IncidenteSeguranca).order_by(models.IncidenteSeguranca.data_incidente.desc()).all()

@router.post("/incidentes")
def reportar_incidente(data: IncidenteCreate, db: Session = Depends(get_db), user=Depends(get_current_user)):
    inc = models.IncidenteSeguranca(
        **data.model_dump(),
        numero=gerar_num_incidente(db),
        reportado_por_id=user.id,
        status="Aberto"
    )
    db.add(inc)
    db.commit()
    db.refresh(inc)
    return inc

@router.put("/incidentes/{iid}/fechar")
def fechar_incidente(iid: int, db: Session = Depends(get_db), user=Depends(get_current_user)):
    if user.role not in ["Security Officer", "Country Director"]:
        raise HTTPException(403, "Sem permissão")
    inc = db.query(models.IncidenteSeguranca).filter(models.IncidenteSeguranca.id == iid).first()
    if not inc:
        raise HTTPException(404, "Incidente não encontrado")
    inc.status = "Fechado"
    db.commit()
    return {"mensagem": "Incidente encerrado"}

@router.get("/dashboard")
def dashboard_seguranca(db: Session = Depends(get_db), user=Depends(get_current_user)):
    travels_pendentes = db.query(models.TravelRequest).filter(models.TravelRequest.status == "Pendente").count()
    incidentes_abertos = db.query(models.IncidenteSeguranca).filter(models.IncidenteSeguranca.status == "Aberto").count()
    incidentes_criticos = db.query(models.IncidenteSeguranca).filter(
        models.IncidenteSeguranca.severidade.in_(["Alta", "Crítica"]),
        models.IncidenteSeguranca.status == "Aberto"
    ).count()
    return {
        "travels_pendentes": travels_pendentes,
        "incidentes_abertos": incidentes_abertos,
        "incidentes_criticos": incidentes_criticos,
    }
