from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
import uvicorn
import os

from database import engine, Base
from routers import inventory, images, prices

# Create database tables
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Collectibles Vault API",
    description="AI-powered collectibles inventory management",
    version="1.0.0"
)

# CORS for frontend - allow all origins for RunPod proxy
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["*"],
)

# Include routers
app.include_router(inventory.router, prefix="/api/inventory", tags=["inventory"])
app.include_router(images.router, prefix="/api/images", tags=["images"])
app.include_router(prices.router, prefix="/api/prices", tags=["prices"])

@app.get("/")
async def root():
    return {
        "message": "Collectibles Vault API",
        "docs": "/docs",
        "version": "1.0.0"
    }

@app.get("/health")
async def health():
    return {
        "status": "healthy",
        "database": "connected",
        "llm": "ready"
    }

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)
