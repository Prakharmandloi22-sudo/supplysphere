from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .config import settings
from .routes import router as planning_router

app = FastAPI(
    title=settings.SERVICE_NAME,
    version=settings.API_VERSION,
    description="Python FastAPI Service for MRP, Reorder Points, Demand Forecasting, and Operations Analytics"
)

# CORS middleware for Next.js frontend and Express backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(planning_router)

@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "service": settings.SERVICE_NAME,
        "version": settings.API_VERSION
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("planning_analytics.main:app", host="0.0.0.0", port=settings.PORT, reload=True)
