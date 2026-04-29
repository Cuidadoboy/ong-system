from fastapi import APIRouter, Depends
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from sqlalchemy import func
from datetime import datetime
from io import BytesIO
from database import get_db
from auth import get_current_user
import models

router = APIRouter(prefix="/api/relatorios", tags=["Relatórios"])

# ── Excel ─────────────────────────────────────────────
@router.get("/excel/purchase-requests")
def export_prs_excel(db: Session = Depends(get_db), user=Depends(get_current_user)):
    try:
        import openpyxl
        from openpyxl.styles import Font, PatternFill, Alignment
    except ImportError:
        from fastapi import HTTPException
        raise HTTPException(500, "openpyxl não instalado. Execute: pip install openpyxl")

    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "Purchase Requests"

    header_fill = PatternFill(start_color="1E40AF", end_color="1E40AF", fill_type="solid")
    header_font = Font(color="FFFFFF", bold=True)
    cabecalhos = ["Número", "Título", "Projeto", "Solicitante", "Budget Line", "Prioridade", "Valor Est.", "Moeda", "Status", "Data Criação"]

    for col, cab in enumerate(cabecalhos, 1):
        cell = ws.cell(row=1, column=col, value=cab)
        cell.fill = header_fill
        cell.font = header_font
        cell.alignment = Alignment(horizontal="center")

    prs = db.query(models.PurchaseRequest).order_by(models.PurchaseRequest.criado_em.desc()).all()
    for row, pr in enumerate(prs, 2):
        ws.cell(row=row, column=1, value=pr.numero_pr)
        ws.cell(row=row, column=2, value=pr.titulo)
        ws.cell(row=row, column=3, value=pr.projeto.codigo if pr.projeto else "")
        ws.cell(row=row, column=4, value=pr.solicitante.nome if pr.solicitante else "")
        ws.cell(row=row, column=5, value=pr.budget_line or "")
        ws.cell(row=row, column=6, value=pr.prioridade)
        ws.cell(row=row, column=7, value=pr.valor_estimado or 0)
        ws.cell(row=row, column=8, value=pr.moeda)
        ws.cell(row=row, column=9, value=pr.status)
        ws.cell(row=row, column=10, value=pr.criado_em.strftime("%d/%m/%Y") if pr.criado_em else "")

    for col in ws.columns:
        max_len = max((len(str(c.value)) for c in col if c.value), default=10)
        ws.column_dimensions[col[0].column_letter].width = min(max_len + 4, 40)

    buf = BytesIO()
    wb.save(buf)
    buf.seek(0)
    filename = f"purchase_requests_{datetime.now().strftime('%Y%m%d')}.xlsx"
    return StreamingResponse(buf, media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                             headers={"Content-Disposition": f"attachment; filename={filename}"})

@router.get("/excel/despesas")
def export_despesas_excel(db: Session = Depends(get_db), user=Depends(get_current_user)):
    try:
        import openpyxl
        from openpyxl.styles import Font, PatternFill, Alignment
    except ImportError:
        from fastapi import HTTPException
        raise HTTPException(500, "openpyxl não instalado")

    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "Despesas"

    header_fill = PatternFill(start_color="065F46", end_color="065F46", fill_type="solid")
    header_font = Font(color="FFFFFF", bold=True)
    cabecalhos = ["Número", "Descrição", "Tipo", "Budget Line", "Fornecedor", "Referência", "Valor", "Moeda", "Data", "Status"]

    for col, cab in enumerate(cabecalhos, 1):
        cell = ws.cell(row=1, column=col, value=cab)
        cell.fill = header_fill
        cell.font = header_font

    despesas = db.query(models.Despesa).order_by(models.Despesa.data_despesa.desc()).all()
    for row, d in enumerate(despesas, 2):
        ws.cell(row=row, column=1, value=d.numero)
        ws.cell(row=row, column=2, value=d.descricao)
        ws.cell(row=row, column=3, value=d.tipo)
        ws.cell(row=row, column=4, value=d.budget_line.codigo if d.budget_line else "")
        ws.cell(row=row, column=5, value=d.fornecedor.nome if d.fornecedor else "")
        ws.cell(row=row, column=6, value=d.referencia or "")
        ws.cell(row=row, column=7, value=d.valor)
        ws.cell(row=row, column=8, value=d.moeda)
        ws.cell(row=row, column=9, value=d.data_despesa.strftime("%d/%m/%Y") if d.data_despesa else "")
        ws.cell(row=row, column=10, value=d.status)

    total_row = len(despesas) + 2
    ws.cell(row=total_row, column=6, value="TOTAL").font = Font(bold=True)
    ws.cell(row=total_row, column=7, value=sum(d.valor for d in despesas)).font = Font(bold=True)

    for col in ws.columns:
        max_len = max((len(str(c.value)) for c in col if c.value), default=10)
        ws.column_dimensions[col[0].column_letter].width = min(max_len + 4, 40)

    buf = BytesIO()
    wb.save(buf)
    buf.seek(0)
    filename = f"despesas_{datetime.now().strftime('%Y%m%d')}.xlsx"
    return StreamingResponse(buf, media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                             headers={"Content-Disposition": f"attachment; filename={filename}"})

@router.get("/excel/fornecedores")
def export_fornecedores_excel(db: Session = Depends(get_db), user=Depends(get_current_user)):
    try:
        import openpyxl
        from openpyxl.styles import Font, PatternFill
    except ImportError:
        from fastapi import HTTPException
        raise HTTPException(500, "openpyxl não instalado")

    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "Fornecedores"
    header_fill = PatternFill(start_color="7C3AED", end_color="7C3AED", fill_type="solid")
    cabecalhos = ["Nome", "NUIT", "Categoria", "Contacto", "Email", "Telefone", "Endereço"]
    for col, cab in enumerate(cabecalhos, 1):
        cell = ws.cell(row=1, column=col, value=cab)
        cell.fill = header_fill
        cell.font = Font(color="FFFFFF", bold=True)
    fornecedores = db.query(models.Fornecedor).filter(models.Fornecedor.ativo == 1).all()
    for row, f in enumerate(fornecedores, 2):
        for col, val in enumerate([f.nome, f.nuit or "", f.categoria or "", f.contacto or "", f.email or "", f.telefone or "", f.endereco or ""], 1):
            ws.cell(row=row, column=col, value=val)
    for col in ws.columns:
        max_len = max((len(str(c.value)) for c in col if c.value), default=10)
        ws.column_dimensions[col[0].column_letter].width = min(max_len + 4, 40)
    buf = BytesIO()
    wb.save(buf)
    buf.seek(0)
    return StreamingResponse(buf, media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                             headers={"Content-Disposition": f"attachment; filename=fornecedores_{datetime.now().strftime('%Y%m%d')}.xlsx"})

# ── PDF ───────────────────────────────────────────────
@router.get("/pdf/orcamento/{projeto_id}")
def pdf_orcamento(projeto_id: int, db: Session = Depends(get_db), user=Depends(get_current_user)):
    try:
        from reportlab.lib.pagesizes import A4
        from reportlab.lib import colors
        from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
        from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
        from reportlab.lib.units import cm
    except ImportError:
        from fastapi import HTTPException
        raise HTTPException(500, "reportlab não instalado. Execute: pip install reportlab")

    projeto = db.query(models.Projeto).filter(models.Projeto.id == projeto_id).first()
    if not projeto:
        from fastapi import HTTPException
        raise HTTPException(404, "Projeto não encontrado")

    budget_lines = db.query(models.BudgetLine).filter(models.BudgetLine.projeto_id == projeto_id).all()

    buf = BytesIO()
    doc = SimpleDocTemplate(buf, pagesize=A4, topMargin=2*cm, bottomMargin=2*cm, leftMargin=2*cm, rightMargin=2*cm)
    styles = getSampleStyleSheet()
    story = []

    titulo_style = ParagraphStyle("titulo", parent=styles["Title"], fontSize=16, textColor=colors.HexColor("#1E40AF"), spaceAfter=6)
    sub_style = ParagraphStyle("sub", parent=styles["Normal"], fontSize=10, textColor=colors.grey, spaceAfter=12)
    section_style = ParagraphStyle("section", parent=styles["Heading2"], fontSize=12, textColor=colors.HexColor("#1E40AF"), spaceBefore=12, spaceAfter=6)

    story.append(Paragraph("ONG System — Relatório Orçamental", titulo_style))
    story.append(Paragraph(f"Gerado em: {datetime.now().strftime('%d/%m/%Y às %H:%M')}", sub_style))
    story.append(Spacer(1, 0.3*cm))

    story.append(Paragraph("Informações do Projeto", section_style))
    proj_data = [
        ["Código", projeto.codigo, "Nome", projeto.nome],
        ["Doador", projeto.doador, "Orçamento Total", f"{projeto.orcamento_total:,.2f} MZN"],
    ]
    proj_table = Table(proj_data, colWidths=[3*cm, 6*cm, 3*cm, 6*cm])
    proj_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (0, -1), colors.HexColor("#EFF6FF")),
        ("BACKGROUND", (2, 0), (2, -1), colors.HexColor("#EFF6FF")),
        ("FONTNAME", (0, 0), (0, -1), "Helvetica-Bold"),
        ("FONTNAME", (2, 0), (2, -1), "Helvetica-Bold"),
        ("FONTSIZE", (0, 0), (-1, -1), 9),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#BFDBFE")),
        ("PADDING", (0, 0), (-1, -1), 6),
    ]))
    story.append(proj_table)
    story.append(Spacer(1, 0.5*cm))

    story.append(Paragraph("Budget Lines", section_style))
    cabecalhos = [["Código", "Descrição", "Aprovado (MZN)", "Executado (MZN)", "Saldo (MZN)", "Burn Rate"]]
    total_aprov = 0
    total_exec = 0
    linhas_dados = []

    for bl in budget_lines:
        exec_val = db.query(func.sum(models.Despesa.valor)).filter(
            models.Despesa.budget_line_id == bl.id, models.Despesa.status == "Aprovado"
        ).scalar() or 0
        saldo = bl.valor_aprovado - exec_val
        burn = (exec_val / bl.valor_aprovado * 100) if bl.valor_aprovado > 0 else 0
        total_aprov += bl.valor_aprovado
        total_exec += exec_val
        linhas_dados.append([bl.codigo, bl.descricao, f"{bl.valor_aprovado:,.2f}", f"{exec_val:,.2f}", f"{saldo:,.2f}", f"{burn:.1f}%"])

    saldo_total = total_aprov - total_exec
    burn_geral = (total_exec / total_aprov * 100) if total_aprov > 0 else 0
    linhas_dados.append(["TOTAL", "", f"{total_aprov:,.2f}", f"{total_exec:,.2f}", f"{saldo_total:,.2f}", f"{burn_geral:.1f}%"])

    table_data = cabecalhos + linhas_dados
    bl_table = Table(table_data, colWidths=[2.5*cm, 6*cm, 3.2*cm, 3.2*cm, 3.2*cm, 2.2*cm])
    bl_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#1E40AF")),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("FONTNAME", (0, -1), (-1, -1), "Helvetica-Bold"),
        ("BACKGROUND", (0, -1), (-1, -1), colors.HexColor("#DBEAFE")),
        ("FONTSIZE", (0, 0), (-1, -1), 8),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#BFDBFE")),
        ("ROWBACKGROUNDS", (0, 1), (-1, -2), [colors.white, colors.HexColor("#F8FAFF")]),
        ("ALIGN", (2, 0), (-1, -1), "RIGHT"),
        ("PADDING", (0, 0), (-1, -1), 5),
    ]))
    story.append(bl_table)

    doc.build(story)
    buf.seek(0)
    filename = f"orcamento_{projeto.codigo}_{datetime.now().strftime('%Y%m%d')}.pdf"
    return StreamingResponse(buf, media_type="application/pdf",
                             headers={"Content-Disposition": f"attachment; filename={filename}"})

@router.get("/pdf/procurement")
def pdf_procurement(db: Session = Depends(get_db), user=Depends(get_current_user)):
    try:
        from reportlab.lib.pagesizes import A4
        from reportlab.lib import colors
        from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
        from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
        from reportlab.lib.units import cm
    except ImportError:
        from fastapi import HTTPException
        raise HTTPException(500, "reportlab não instalado. Execute: pip install reportlab")

    buf = BytesIO()
    doc = SimpleDocTemplate(buf, pagesize=A4, topMargin=2*cm, bottomMargin=2*cm, leftMargin=2*cm, rightMargin=2*cm)
    styles = getSampleStyleSheet()
    story = []

    titulo_style = ParagraphStyle("t", parent=styles["Title"], fontSize=16, textColor=colors.HexColor("#1E40AF"))
    sub_style = ParagraphStyle("s", parent=styles["Normal"], fontSize=9, textColor=colors.grey, spaceAfter=12)

    story.append(Paragraph("ONG System — Relatório de Procurement", titulo_style))
    story.append(Paragraph(f"Gerado em: {datetime.now().strftime('%d/%m/%Y às %H:%M')}", sub_style))
    story.append(Spacer(1, 0.5*cm))

    prs = db.query(models.PurchaseRequest).order_by(models.PurchaseRequest.criado_em.desc()).all()
    cab = [["Número PR", "Título", "Projeto", "Valor Est.", "Status"]]
    linhas = []
    for pr in prs:
        linhas.append([pr.numero_pr, pr.titulo[:35], pr.projeto.codigo if pr.projeto else "", f"{pr.valor_estimado or 0:,.2f} {pr.moeda}", pr.status])

    table = Table(cab + linhas, colWidths=[3*cm, 6.5*cm, 3*cm, 3.5*cm, 3*cm])
    table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#1E40AF")),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("FONTSIZE", (0, 0), (-1, -1), 8),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#F8FAFF")]),
        ("PADDING", (0, 0), (-1, -1), 5),
    ]))
    story.append(table)
    doc.build(story)
    buf.seek(0)
    return StreamingResponse(buf, media_type="application/pdf",
                             headers={"Content-Disposition": f"attachment; filename=procurement_{datetime.now().strftime('%Y%m%d')}.pdf"})

# ── Dashboard Executivo ───────────────────────────────
@router.get("/dashboard-executivo")
def dashboard_executivo(db: Session = Depends(get_db), user=Depends(get_current_user)):
    projetos = db.query(models.Projeto).filter(models.Projeto.ativo == 1).all()
    total_orcamento = sum(p.orcamento_total for p in projetos)

    total_despesas_aprovadas = db.query(func.sum(models.Despesa.valor)).filter(
        models.Despesa.status == "Aprovado"
    ).scalar() or 0

    prs_total = db.query(models.PurchaseRequest).count()
    prs_pendentes = db.query(models.PurchaseRequest).filter(models.PurchaseRequest.status == "Pendente").count()
    prs_aprovados = db.query(models.PurchaseRequest).filter(models.PurchaseRequest.status == "Aprovado").count()

    total_beneficiarios = db.query(models.Beneficiario).filter(models.Beneficiario.ativo == True).count()
    total_staff = db.query(models.Funcionario).filter(models.Funcionario.ativo == True).count()

    incidentes_abertos = db.query(models.IncidenteSeguranca).filter(models.IncidenteSeguranca.status == "Aberto").count()
    travels_pendentes = db.query(models.TravelRequest).filter(models.TravelRequest.status == "Pendente").count()

    adiantamentos_por_liquidar = db.query(func.sum(models.Adiantamento.valor)).filter(
        models.Adiantamento.status.in_(["Aprovado", "Parcial"])
    ).scalar() or 0

    # Despesas por mês (últimos 6 meses)
    from datetime import timedelta
    despesas_por_mes = []
    for i in range(5, -1, -1):
        from dateutil.relativedelta import relativedelta
        try:
            data_ref = datetime.utcnow() - relativedelta(months=i)
        except Exception:
            data_ref = datetime.utcnow()
        mes = data_ref.month
        ano = data_ref.year
        total_mes = db.query(func.sum(models.Despesa.valor)).filter(
            func.strftime("%m", models.Despesa.data_despesa) == f"{mes:02d}",
            func.strftime("%Y", models.Despesa.data_despesa) == str(ano),
            models.Despesa.status == "Aprovado"
        ).scalar() or 0
        despesas_por_mes.append({"mes": f"{mes:02d}/{ano}", "total": total_mes})

    # PRs por status
    prs_por_status = [
        {"status": "Pendente", "total": prs_pendentes},
        {"status": "Aprovado", "total": prs_aprovados},
        {"status": "Rejeitado", "total": db.query(models.PurchaseRequest).filter(models.PurchaseRequest.status == "Rejeitado").count()},
        {"status": "Concluído", "total": db.query(models.PurchaseRequest).filter(models.PurchaseRequest.status == "Concluído").count()},
    ]

    # Burn rate por projeto
    burn_por_projeto = []
    for p in projetos[:5]:
        bls = db.query(models.BudgetLine).filter(models.BudgetLine.projeto_id == p.id).all()
        total_bl = sum(bl.valor_aprovado for bl in bls)
        exec_total = 0
        for bl in bls:
            exec_total += db.query(func.sum(models.Despesa.valor)).filter(
                models.Despesa.budget_line_id == bl.id, models.Despesa.status == "Aprovado"
            ).scalar() or 0
        burn = (exec_total / total_bl * 100) if total_bl > 0 else 0
        burn_por_projeto.append({"projeto": p.codigo, "burn_rate": round(burn, 1), "executado": exec_total, "aprovado": total_bl})

    return {
        "financas": {
            "total_orcamento": total_orcamento,
            "total_despesas_aprovadas": total_despesas_aprovadas,
            "burn_rate_geral": round((total_despesas_aprovadas / total_orcamento * 100) if total_orcamento > 0 else 0, 1),
            "adiantamentos_por_liquidar": adiantamentos_por_liquidar,
        },
        "procurement": {
            "prs_total": prs_total,
            "prs_pendentes": prs_pendentes,
            "prs_aprovados": prs_aprovados,
        },
        "operacoes": {
            "total_projetos": len(projetos),
            "total_staff": total_staff,
            "total_beneficiarios": total_beneficiarios,
            "incidentes_abertos": incidentes_abertos,
            "travels_pendentes": travels_pendentes,
        },
        "graficos": {
            "despesas_por_mes": despesas_por_mes,
            "prs_por_status": prs_por_status,
            "burn_por_projeto": burn_por_projeto,
        }
    }
