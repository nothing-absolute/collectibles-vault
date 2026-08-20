from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from typing import Optional
from database import get_db
from models import Item
from services.ebay_api import ebay_service
from schemas import PriceEstimate

router = APIRouter()

@router.get("/estimate/{item_id}")
async def get_price_estimate(
    item_id: int,
    db: Session = Depends(get_db)
):
    """Get price estimate for a specific item"""
    item = db.query(Item).filter(Item.id == item_id).first()
    if not item:
        return {"error": "Item not found"}
    
    # Use existing query or generate one
    query = item.ebay_query or f"{item.publisher or ''} {item.name} {item.issue_number or ''}".strip()
    
    estimate = await ebay_service.get_sold_prices(query, category=item.category)
    
    # Update item with latest price
    item.last_sold_price = estimate.get("average_price")
    item.price_source = estimate.get("source", "unknown")
    db.commit()
    
    return estimate

@router.get("/search")
async def search_prices(
    query: str,
    category: Optional[str] = None,
    limit: int = Query(default=20, le=50)
):
    """Search for prices by query"""
    estimate = await ebay_service.get_sold_prices(query, category=category, limit=limit)
    return estimate

@router.post("/refresh-all")
async def refresh_all_prices(db: Session = Depends(get_db)):
    """Refresh price estimates for all items"""
    items = db.query(Item).filter(Item.is_sold == False).all()
    updated = 0
    
    for item in items:
        try:
            query = item.ebay_query or f"{item.publisher or ''} {item.name} {item.issue_number or ''}".strip()
            estimate = await ebay_service.get_sold_prices(query, category=item.category)
            
            item.last_sold_price = estimate.get("average_price")
            item.price_source = estimate.get("source", "unknown")
            updated += 1
        except Exception as e:
            print(f"Error updating {item.name}: {e}")
    
    db.commit()
    return {"message": f"Updated prices for {updated} items"}

@router.get("/category-averages")
async def get_category_averages(db: Session = Depends(get_db)):
    """Get average prices by category"""
    from sqlalchemy import func
    
    results = db.query(
        Item.category,
        func.count(Item.id).label("count"),
        func.avg(Item.estimated_value).label("avg_value"),
        func.sum(Item.estimated_value).label("total_value")
    ).filter(
        Item.is_sold == False
    ).group_by(Item.category).all()
    
    return [
        {
            "category": r.category.value if r.category else "unknown",
            "count": r.count,
            "average_price": round(float(r.avg_value or 0), 2),
            "total_value": round(float(r.total_value or 0), 2)
        }
        for r in results
    ]
