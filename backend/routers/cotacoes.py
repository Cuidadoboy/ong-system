from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from database import get_db
from auth import get_current_user
import models, schemas

router = APIRouter(prefix="/api/cotacoes", tags=["Cotações"])

@router.get("/rfq/{rfq_id}", response_model=List[schemas.CotacaoOut])
def listar_por_rfq(rfq_id: int, db: Session = Depends(get_db), user=Depends(get_current_user)):
    return db.query(models.Cotacao).filter(models.Cotacao.rfq_id == rfq_id).all()

@router.post("/", response_model=schemas.CotacaoOut)
def registar_cotacao(data: schemas.CotacaoCreate, db: Session = Depends(get_db), user=Depends(get_current_user)):
    rfq = db.query(models.RFQ).filter(models.RFQ.id == data.rfq_id).first()
    if not rfq:
        raise HTTPException(404, "RFQ não encontrado")
    fornecedor = db.query(models.Fornecedor).filter(models.Fornecedor.id == data.fornecedor_id).first()
    if not fornecedor:
        raise HTTPException(404, "Fornecedor não encontrado")

    cotacao_data = data.model_dump(exclude={"itens"})
    cotacao = models.Cotacao(**cotacao_data)
    db.add(cotacao)
    db.flush()

    for item_data in data.itens:
        item = models.CotacaoItem(**item_data.model_dump(), cotacao_id=cotacao.id)
        db.add(item)

    db.commit()
    db.refresh(cotacao)
    return cotacao

@router.put("/{cotacao_id}/selecionar")
def selecionar_cotacao(cotacao_id: int, db: Session = Depends(get_db), user=Depends(get_current_user)):
    if user.role not in ["Finance Manager", "Country Director", "Procurement Officer"]:
        raise HTTPException(403, "Sem permissão")
    cotacao = db.query(models.Cotacao).filter(models.Cotacao.id == cotacao_id).first()
    if not cotacao:
        raise HTTPException(404, "Cotação não encontrada")

    # Desselecionar todas as outras do mesmo RFQ
    db.query(models.Cotacao).filter(
        models.Cotacao.rfq_id == cotacao.rfq_id,
        models.Cotacao.id != cotacao_id
    ).update({"selecionada": False})

    cotacao.selecionada = True

    # Fechar o RFQ e atualizar a PR
    rfq = db.query(models.RFQ).filter(models.RFQ.id == cotacao.rfq_id).first()
    if rfq:
        rfq.status = "Adjudicado"
        pr = db.query(models.PurchaseRequest).filter(models.PurchaseRequest.id == rfq.pr_id).first()
        if pr:
            pr.status = "Concluído"

    db.commit()
    return {"mensagem": f"Cotação de {cotacao.fornecedor.nome} selecionada com sucesso"}

@router.get("/comparacao/{rfq_id}")
def comparar_cotacoes(rfq_id: int, db: Session = Depends(get_db), user=Depends(get_current_user)):
    rfq = db.query(models.RFQ).filter(models.RFQ.id == rfq_id).first()
    if not rfq:
        raise HTTPException(404, "RFQ não encontrado")
    cotacoes = db.query(models.Cotacao).filter(models.Cotacao.rfq_id == rfq_id).all()
    if not cotacoes:
        return {"rfq": rfq.numero_rfq, "cotacoes": [], "recomendacao": None}

    menor = min(cotacoes, key=lambda c: c.valor_total)
    resultado = []
    for c in cotacoes:
        diff = ((c.valor_total - menor.valor_total) / menor.valor_total * 100) if menor.valor_total > 0 else 0
        resultado.append({
            "id": c.id,
            "fornecedor": c.fornecedor.nome,
            "valor_total": c.valor_total,
            "moeda": c.moeda,
            "prazo_entrega_dias": c.prazo_entrega_dias,
            "condicoes_pagamento": c.condicoes_pagamento,
            "selecionada": c.selecionada,
            "diferenca_percentual": round(diff, 2),
            "melhor_preco": c.id == menor.id,
        })
    resultado.sort(key=lambda x: x["valor_total"])
    return {
        "rfq": rfq.numero_rfq,
        "titulo": rfq.titulo,
        "total_cotacoes": len(cotacoes),
        "cotacoes": resultado,
        "recomendacao": menor.fornecedor.nome,
    }
