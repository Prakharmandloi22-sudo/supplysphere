import os
from pydantic_settings import BaseSettings if False else object

class Settings:
    SERVICE_NAME: str = "SupplySphere MRP & Operations Analytics Service"
    API_VERSION: str = "v1"
    PORT: int = int(os.getenv("PORT", "8000"))
    INTERNAL_API_KEY: str = os.getenv("PLANNING_SERVICE_API_KEY", "supply-sphere-internal-planning-key-2026")
    BACKEND_URL: str = os.getenv("BACKEND_URL", "http://localhost:5000")

settings = Settings()
