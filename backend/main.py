from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from database import engine
import models
from routers import auth, projetos, purchase_requests, fornecedores, rfq, cotacoes, orcamento, tesouraria, rh, seguranca, me, relatorios

models.Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="ONG System - Gestão Financeira e Operacional",
    version="3.0.0",
    description="Procurement • Orçamento • Tesouraria • RH • Segurança Operacional"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(projetos.router)
app.include_router(purchase_requests.router)
app.include_router(fornecedores.router)
app.include_router(rfq.router)
app.include_router(cotacoes.router)
app.include_router(orcamento.router)
app.include_router(tesouraria.router)
app.include_router(rh.router)
app.include_router(seguranca.router)
app.include_router(me.router)
app.include_router(relatorios.router)

@app.get("/")
def root():
    return {"message": "ONG System API v3.0.0", "status": "online", "docs": "/docs"}

@app.on_event("startup")
def seed_dados_iniciais():
    from database import SessionLocal
    from auth import hash_password
    db = SessionLocal()
    try:
        usuarios = [
            ("Administrador", "admin@ong.mz", "Admin@2024", "Country Director"),
            ("Finance Manager", "finance@ong.mz", "Finance@2024", "Finance Manager"),
            ("Procurement Officer", "procurement@ong.mz", "Proc@2024", "Procurement Officer"),
            ("Security Officer", "security@ong.mz", "Sec@2024", "Security Officer"),
        ]
        for nome, email, pwd, role in usuarios:
            if not db.query(models.User).filter(models.User.email == email).first():
                db.add(models.User(nome=nome, email=email, hashed_password=hash_password(pwd), role=role))
        db.commit()
    finally:
        db.close()
