from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime
from pydantic import BaseModel
from database import get_db
from auth import get_current_user
import models

router = APIRouter(prefix="/api/rh", tags=["Recursos Humanos"])

# ── Schemas ───────────────────────────────────────────
class FuncionarioCreate(BaseModel):
    nome: str
    cargo: str
    departamento: Optional[str] = None
    data_admissao: datetime
    data_fim_contrato: Optional[datetime] = None
    tipo_contrato: str = "Efectivo"
    salario_base: float
    moeda: str = "MZN"
    nuit: Optional[str] = None
    inss: Optional[str] = None
    telefone: Optional[str] = None
    email: Optional[str] = None

class TimesheetCreate(BaseModel):
    funcionario_id: int
    projeto_id: Optional[int] = None
    mes: int
    ano: int
    dias_trabalhados: float
    horas_normais: float = 0
    horas_extra: float = 0
    percentagem_projeto: float = 100
    observacoes: Optional[str] = None

class FeriasCreate(BaseModel):
    funcionario_id: int
    data_inicio: datetime
    data_fim: datetime
    tipo: str = "Férias Anuais"
    motivo: Optional[str] = None

# ── Funcionários ──────────────────────────────────────
def gerar_num_func(db):
    ano = datetime.utcnow().year
    count = db.query(models.Funcionario).count()
    return f"FUNC-{ano}-{str(count + 1).zfill(4)}"

@router.get("/funcionarios")
def listar(db: Session = Depends(get_db), user=Depends(get_current_user)):
    return db.query(models.Funcionario).filter(models.Funcionario.ativo == True).all()

@router.post("/funcionarios")
def criar(data: FuncionarioCreate, db: Session = Depends(get_db), user=Depends(get_current_user)):
    if user.role not in ["Finance Manager", "Country Director"]:
        raise HTTPException(403, "Sem permissão")
    f = models.Funcionario(**data.model_dump(), numero_funcionario=gerar_num_func(db))
    db.add(f)
    db.commit()
    db.refresh(f)
    return f

@router.get("/funcionarios/{fid}")
def obter(fid: int, db: Session = Depends(get_db), user=Depends(get_current_user)):
    f = db.query(models.Funcionario).filter(models.Funcionario.id == fid).first()
    if not f:
        raise HTTPException(404, "Funcionário não encontrado")
    return f

# ── Timesheets ────────────────────────────────────────
@router.get("/timesheets")
def listar_timesheets(db: Session = Depends(get_db), user=Depends(get_current_user)):
    return db.query(models.Timesheet).order_by(models.Timesheet.ano.desc(), models.Timesheet.mes.desc()).all()

@router.post("/timesheets")
def criar_timesheet(data: TimesheetCreate, db: Session = Depends(get_db), user=Depends(get_current_user)):
    existe = db.query(models.Timesheet).filter(
        models.Timesheet.funcionario_id == data.funcionario_id,
        models.Timesheet.mes == data.mes,
        models.Timesheet.ano == data.ano,
        models.Timesheet.projeto_id == data.projeto_id
    ).first()
    if existe:
        raise HTTPException(400, "Timesheet já existe para este período e projecto")
    t = models.Timesheet(**data.model_dump(), status="Rascunho")
    db.add(t)
    db.commit()
    db.refresh(t)
    return t

@router.put("/timesheets/{tid}/submeter")
def submeter_timesheet(tid: int, db: Session = Depends(get_db), user=Depends(get_current_user)):
    t = db.query(models.Timesheet).filter(models.Timesheet.id == tid).first()
    if not t:
        raise HTTPException(404, "Timesheet não encontrado")
    t.status = "Submetido"
    db.commit()
    return {"mensagem": "Timesheet submetido para aprovação"}

@router.put("/timesheets/{tid}/aprovar")
def aprovar_timesheet(tid: int, db: Session = Depends(get_db), user=Depends(get_current_user)):
    if user.role not in ["Finance Manager", "Country Director", "Project Manager"]:
        raise HTTPException(403, "Sem permissão")
    t = db.query(models.Timesheet).filter(models.Timesheet.id == tid).first()
    if not t:
        raise HTTPException(404, "Timesheet não encontrado")
    t.status = "Aprovado"
    t.aprovado_por_id = user.id
    db.commit()
    return {"mensagem": "Timesheet aprovado"}

# ── Férias / Leave ────────────────────────────────────
@router.get("/ferias")
def listar_ferias(db: Session = Depends(get_db), user=Depends(get_current_user)):
    return db.query(models.SolicitacaoFerias).order_by(models.SolicitacaoFerias.criado_em.desc()).all()

@router.post("/ferias")
def solicitar_ferias(data: FeriasCreate, db: Session = Depends(get_db), user=Depends(get_current_user)):
    delta = (data.data_fim - data.data_inicio).days + 1
    f = models.SolicitacaoFerias(**data.model_dump(), dias_solicitados=delta, status="Pendente")
    db.add(f)
    db.commit()
    db.refresh(f)
    return f

@router.put("/ferias/{fid}/aprovar")
def aprovar_ferias(fid: int, aprovado: bool, observacao: str = "", db: Session = Depends(get_db), user=Depends(get_current_user)):
    if user.role not in ["Finance Manager", "Country Director"]:
        raise HTTPException(403, "Sem permissão")
    f = db.query(models.SolicitacaoFerias).filter(models.SolicitacaoFerias.id == fid).first()
    if not f:
        raise HTTPException(404, "Solicitação não encontrada")
    f.status = "Aprovado" if aprovado else "Rejeitado"
    f.aprovado_por_id = user.id
    f.observacao_aprovacao = observacao
    db.commit()
    return {"mensagem": f"Férias {'aprovadas' if aprovado else 'rejeitadas'}"}

@router.get("/dashboard")
def dashboard_rh(db: Session = Depends(get_db), user=Depends(get_current_user)):
    total_staff = db.query(models.Funcionario).filter(models.Funcionario.ativo == True).count()
    ferias_pendentes = db.query(models.SolicitacaoFerias).filter(models.SolicitacaoFerias.status == "Pendente").count()
    timesheets_pendentes = db.query(models.Timesheet).filter(models.Timesheet.status == "Submetido").count()
    from sqlalchemy import func as f
    massa_salarial = db.query(f.sum(models.Funcionario.salario_base)).filter(models.Funcionario.ativo == True).scalar() or 0
    return {
        "total_staff": total_staff,
        "ferias_pendentes": ferias_pendentes,
        "timesheets_pendentes": timesheets_pendentes,
        "massa_salarial_mensal": massa_salarial,
    }
