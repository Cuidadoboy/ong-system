from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import Optional, List
from datetime import datetime
from pydantic import BaseModel
from database import get_db
from auth import get_current_user
import models

router = APIRouter(prefix="/api/me", tags=["M&E"])

# ── Schemas ───────────────────────────────────────────
class IndicadorCreate(BaseModel):
    projeto_id: int
    codigo: str
    nome: str
    descricao: Optional[str] = None
    unidade: str
    meta_total: float
    linha_de_base: float = 0
    frequencia: str = "Trimestral"

class MedicaoCreate(BaseModel):
    indicador_id: int
    valor: float
    data_medicao: datetime
    periodo: Optional[str] = None
    fonte: Optional[str] = None
    observacoes: Optional[str] = None

class AtividadeCreate(BaseModel):
    projeto_id: int
    titulo: str
    descricao: Optional[str] = None
    local: Optional[str] = None
    data_inicio: datetime
    data_fim: Optional[datetime] = None
    num_participantes: int = 0
    num_beneficiarios: int = 0
    status: str = "Planeado"
    responsavel_id: Optional[int] = None
    observacoes: Optional[str] = None

class BeneficiarioCreate(BaseModel):
    projeto_id: int
    nome: str
    sexo: Optional[str] = None
    idade: Optional[int] = None
    distrito: Optional[str] = None
    provincia: Optional[str] = None
    tipo: str = "Directo"

# ── Indicadores ───────────────────────────────────────
@router.get("/indicadores")
def listar_indicadores(projeto_id: int = None, db: Session = Depends(get_db), user=Depends(get_current_user)):
    q = db.query(models.Indicador).filter(models.Indicador.ativo == True)
    if projeto_id:
        q = q.filter(models.Indicador.projeto_id == projeto_id)
    indicadores = q.all()
    resultado = []
    for ind in indicadores:
        realizado = db.query(func.sum(models.MedicaoIndicador.valor)).filter(
            models.MedicaoIndicador.indicador_id == ind.id
        ).scalar() or 0
        progresso = (realizado / ind.meta_total * 100) if ind.meta_total > 0 else 0
        resultado.append({
            "id": ind.id, "codigo": ind.codigo, "nome": ind.nome,
            "descricao": ind.descricao, "unidade": ind.unidade,
            "meta_total": ind.meta_total, "linha_de_base": ind.linha_de_base,
            "frequencia": ind.frequencia, "projeto_id": ind.projeto_id,
            "projeto": {"codigo": ind.projeto.codigo, "nome": ind.projeto.nome} if ind.projeto else None,
            "realizado": realizado, "progresso": round(progresso, 1),
            "num_medicoes": len(ind.medicoes)
        })
    return resultado

@router.post("/indicadores")
def criar_indicador(data: IndicadorCreate, db: Session = Depends(get_db), user=Depends(get_current_user)):
    ind = models.Indicador(**data.model_dump())
    db.add(ind)
    db.commit()
    db.refresh(ind)
    return ind

@router.get("/indicadores/{iid}/medicoes")
def medicoes_indicador(iid: int, db: Session = Depends(get_db), user=Depends(get_current_user)):
    return db.query(models.MedicaoIndicador).filter(
        models.MedicaoIndicador.indicador_id == iid
    ).order_by(models.MedicaoIndicador.data_medicao.desc()).all()

@router.post("/medicoes")
def registar_medicao(data: MedicaoCreate, db: Session = Depends(get_db), user=Depends(get_current_user)):
    ind = db.query(models.Indicador).filter(models.Indicador.id == data.indicador_id).first()
    if not ind:
        raise HTTPException(404, "Indicador não encontrado")
    m = models.MedicaoIndicador(**data.model_dump(), registado_por_id=user.id)
    db.add(m)
    db.commit()
    db.refresh(m)
    return m

# ── Atividades ────────────────────────────────────────
@router.get("/atividades")
def listar_atividades(projeto_id: int = None, db: Session = Depends(get_db), user=Depends(get_current_user)):
    q = db.query(models.AtividadeRealizada)
    if projeto_id:
        q = q.filter(models.AtividadeRealizada.projeto_id == projeto_id)
    return q.order_by(models.AtividadeRealizada.data_inicio.desc()).all()

@router.post("/atividades")
def criar_atividade(data: AtividadeCreate, db: Session = Depends(get_db), user=Depends(get_current_user)):
    a = models.AtividadeRealizada(**data.model_dump())
    db.add(a)
    db.commit()
    db.refresh(a)
    return a

@router.put("/atividades/{aid}/status")
def atualizar_status(aid: int, status: str, db: Session = Depends(get_db), user=Depends(get_current_user)):
    a = db.query(models.AtividadeRealizada).filter(models.AtividadeRealizada.id == aid).first()
    if not a:
        raise HTTPException(404, "Atividade não encontrada")
    a.status = status
    db.commit()
    return {"mensagem": f"Status actualizado para {status}"}

# ── Beneficiários ─────────────────────────────────────
@router.get("/beneficiarios")
def listar_beneficiarios(projeto_id: int = None, db: Session = Depends(get_db), user=Depends(get_current_user)):
    q = db.query(models.Beneficiario).filter(models.Beneficiario.ativo == True)
    if projeto_id:
        q = q.filter(models.Beneficiario.projeto_id == projeto_id)
    return q.all()

@router.post("/beneficiarios")
def registar_beneficiario(data: BeneficiarioCreate, db: Session = Depends(get_db), user=Depends(get_current_user)):
    b = models.Beneficiario(**data.model_dump())
    db.add(b)
    db.commit()
    db.refresh(b)
    return b

@router.get("/beneficiarios/stats/{projeto_id}")
def stats_beneficiarios(projeto_id: int, db: Session = Depends(get_db), user=Depends(get_current_user)):
    bens = db.query(models.Beneficiario).filter(
        models.Beneficiario.projeto_id == projeto_id,
        models.Beneficiario.ativo == True
    ).all()
    total = len(bens)
    masculinos = sum(1 for b in bens if b.sexo == "M")
    femininos = sum(1 for b in bens if b.sexo == "F")
    directos = sum(1 for b in bens if b.tipo == "Directo")
    indirectos = sum(1 for b in bens if b.tipo == "Indirecto")
    por_provincia = {}
    for b in bens:
        if b.provincia:
            por_provincia[b.provincia] = por_provincia.get(b.provincia, 0) + 1
    return {
        "total": total, "masculinos": masculinos, "femininos": femininos,
        "directos": directos, "indirectos": indirectos,
        "por_provincia": [{"provincia": k, "total": v} for k, v in sorted(por_provincia.items(), key=lambda x: -x[1])]
    }

# ── Dashboard M&E ─────────────────────────────────────
@router.get("/dashboard")
def dashboard_me(db: Session = Depends(get_db), user=Depends(get_current_user)):
    total_indicadores = db.query(models.Indicador).filter(models.Indicador.ativo == True).count()
    total_atividades = db.query(models.AtividadeRealizada).count()
    atividades_concluidas = db.query(models.AtividadeRealizada).filter(models.AtividadeRealizada.status == "Concluído").count()
    total_beneficiarios = db.query(models.Beneficiario).filter(models.Beneficiario.ativo == True).count()
    return {
        "total_indicadores": total_indicadores,
        "total_atividades": total_atividades,
        "atividades_concluidas": atividades_concluidas,
        "total_beneficiarios": total_beneficiarios,
    }
