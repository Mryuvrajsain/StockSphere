from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, List
import requests
import os
import math

app = FastAPI(title="Inventory AI Forecasting Service", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

BACKEND_INTERNAL_URL = os.environ.get("BACKEND_INTERNAL_URL", "http://backend:8000/api/v1")
SERVICE_API_KEY = os.environ.get("SERVICE_API_KEY", "")

class ForecastRequest(BaseModel):
    organization_id: str
    location_id: Optional[str] = None
    product_ids: Optional[List[str]] = None

@app.get("/health")
def health_check():
    return {"status": "healthy", "service": "ai-forecasting"}

@app.post("/forecast/reorder-suggestions")
def get_reorder_suggestions(payload: ForecastRequest):
    org_id = payload.organization_id
    headers = {"X-Organization-Id": org_id}
    if SERVICE_API_KEY:
        headers["X-Service-Key"] = SERVICE_API_KEY

    try:
        # Fetch stock items
        params = {}
        if payload.location_id:
            params['location'] = payload.location_id
        
        stock_res = requests.get(f"{BACKEND_INTERNAL_URL}/inventory/stock-items/", headers=headers, params=params, timeout=5)
        if stock_res.status_code != 200:
            # Fallback mock for offline/test mode if backend not reachable
            return {"suggestions": []}
            
        stock_items = stock_res.json().get('results', [])
        
        # Fetch ledger entries for sales shipments
        ledger_res = requests.get(f"{BACKEND_INTERNAL_URL}/inventory/ledger/", headers=headers, params={'reason': 'so_ship'}, timeout=5)
        ledger_entries = ledger_res.json().get('results', []) if ledger_res.status_code == 200 else []

    except Exception as e:
        return {"suggestions": []}

    # Aggregate sales consumption per product over 30 days
    sales_map = {}
    for entry in ledger_entries:
        sku = entry.get('sku')
        delta = abs(entry.get('delta', 0))
        sales_map[sku] = sales_map.get(sku, 0) + delta

    suggestions = []
    LEAD_TIME_DAYS = 7
    SAFETY_STOCK = 10

    for item in stock_items:
        sku = item.get('sku')
        product_name = item.get('product_name')
        current_stock = item.get('quantity_on_hand', 0)
        
        # Compute moving average daily consumption
        total_sold = sales_map.get(sku, 15) # default baseline for demo
        avg_daily = round(total_sold / 30.0, 2)
        
        if avg_daily > 0:
            days_until_stockout = math.floor(current_stock / avg_daily)
        else:
            days_until_stockout = 999

        target_level = math.ceil(avg_daily * LEAD_TIME_DAYS + SAFETY_STOCK)
        suggested_qty = max(0, target_level - current_stock)

        if days_until_stockout <= 10 or current_stock <= item.get('threshold', 10):
            suggestions.append({
                "product_variant_id": item.get('product_variant'),
                "sku": sku,
                "product_name": product_name,
                "location_name": item.get('location_name'),
                "current_stock": current_stock,
                "avg_daily_consumption": avg_daily,
                "days_until_stockout": days_until_stockout,
                "suggested_reorder_qty": max(suggested_qty, 20)
            })

    return {"suggestions": suggestions}
