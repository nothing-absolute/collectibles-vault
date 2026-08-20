from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from database import get_db
from models import Item, Lot
from schemas import (
    ItemCreate, ItemUpdate, ItemResponse, 
    LotCreate, LotResponse, CategoryEnum
)
from services.lot_optimizer import get_lot_optimizer

router = APIRouter()

@router.get("/items", response_model=List[ItemResponse])
async def get_items(
    category: Optional[CategoryEnum] = None,
    is_for_sale: Optional[bool] = None,
    is_sold: Optional[bool] = None,
    in_lot: Optional[bool] = None,
    min_price: Optional[float] = None,
    max_price: Optional[float] = None,
    sort_by: str = "created_at",
    sort_order: str = "desc",
    limit: int = Query(default=100, le=500),
    offset: int = 0,
    db: Session = Depends(get_db)
):
    """Get all inventory items with filtering"""
    query = db.query(Item)
    
    if category:
        query = query.filter(Item.category == category)
    if is_for_sale is not None:
        query = query.filter(Item.is_for_sale == is_for_sale)
    if is_sold is not None:
        query = query.filter(Item.is_sold == is_sold)
    if in_lot is not None:
        query = query.filter(Item.in_lot == in_lot)
    if min_price is not None:
        query = query.filter(Item.estimated_value >= min_price)
    if max_price is not None:
        query = query.filter(Item.estimated_value <= max_price)
    
    # Sorting
    sort_column = getattr(Item, sort_by, Item.created_at)
    if sort_order == "desc":
        query = query.order_by(sort_column.desc())
    else:
        query = query.order_by(sort_column.asc())
    
    items = query.offset(offset).limit(limit).all()
    return items

@router.get("/items/{item_id}", response_model=ItemResponse)
async def get_item(item_id: int, db: Session = Depends(get_db)):
    """Get a specific item"""
    item = db.query(Item).filter(Item.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    return item

@router.post("/items", response_model=ItemResponse)
async def create_item(item: ItemCreate, db: Session = Depends(get_db)):
    """Create a new inventory item"""
    db_item = Item(**item.model_dump())
    db.add(db_item)
    db.commit()
    db.refresh(db_item)
    return db_item

@router.put("/items/{item_id}", response_model=ItemResponse)
async def update_item(
    item_id: int, 
    item_update: ItemUpdate, 
    db: Session = Depends(get_db)
):
    """Update an inventory item"""
    item = db.query(Item).filter(Item.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    
    update_data = item_update.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(item, key, value)
    
    db.commit()
    db.refresh(item)
    return item

@router.delete("/items/{item_id}")
async def delete_item(item_id: int, db: Session = Depends(get_db)):
    """Delete an inventory item"""
    item = db.query(Item).filter(Item.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    
    db.delete(item)
    db.commit()
    return {"message": "Item deleted"}

@router.get("/items/stats/summary")
async def get_inventory_stats(db: Session = Depends(get_db)):
    """Get inventory statistics"""
    from sqlalchemy import func
    
    stats = db.query(
        Item.category,
        func.count(Item.id).label("count"),
        func.sum(Item.estimated_value).label("total_value"),
        func.avg(Item.estimated_value).label("avg_value")
    ).filter(
        Item.is_sold == False
    ).group_by(Item.category).all()
    
    total_items = sum(s.count for s in stats)
    total_value = sum(s.total_value or 0 for s in stats)
    
    return {
        "total_items": total_items,
        "total_value": round(total_value, 2),
        "by_category": [
            {
                "category": s.category.value if s.category else "unknown",
                "count": s.count,
                "total_value": round(s.total_value or 0, 2),
                "avg_value": round(s.avg_value or 0, 2)
            }
            for s in stats
        ]
    }

# Lot endpoints
@router.get("/lots", response_model=List[LotResponse])
async def get_lots(
    is_for_sale: Optional[bool] = None,
    db: Session = Depends(get_db)
):
    """Get all lots"""
    query = db.query(Lot)
    if is_for_sale is not None:
        query = query.filter(Lot.is_for_sale == is_for_sale)
    return query.all()

@router.post("/lots", response_model=LotResponse)
async def create_lot(lot: LotCreate, db: Session = Depends(get_db)):
    """Create a new lot"""
    optimizer = get_lot_optimizer(db)
    items = db.query(Item).filter(Item.id.in_(lot.item_ids)).all()
    
    if not items:
        raise HTTPException(status_code=400, detail="No items found")
    
    created_lot = optimizer.create_lot(items, lot.name)
    return created_lot

@router.post("/lots/optimize")
async def optimize_lots(db: Session = Depends(get_db)):
    """Automatically optimize and create lots"""
    optimizer = get_lot_optimizer(db)
    lots = optimizer.optimize_all_lots()
    return {"message": f"Created {len(lots)} lots", "lots": lots}

@router.get("/lots/{lot_id}", response_model=LotResponse)
async def get_lot(lot_id: int, db: Session = Depends(get_db)):
    """Get a specific lot"""
    lot = db.query(Lot).filter(Lot.id == lot_id).first()
    if not lot:
        raise HTTPException(status_code=404, detail="Lot not found")
    return lot

@router.post("/lots/{lot_id}/add-items")
async def add_items_to_lot(
    lot_id: int,
    item_ids: List[int],
    db: Session = Depends(get_db)
):
    """Add items to an existing lot"""
    lot = db.query(Lot).filter(Lot.id == lot_id).first()
    if not lot:
        raise HTTPException(status_code=404, detail="Lot not found")
    
    items = db.query(Item).filter(Item.id.in_(item_ids)).all()
    for item in items:
        item.lot_id = lot_id
        item.in_lot = True
    
    # Recalculate lot pricing
    optimizer = get_lot_optimizer(db)
    pricing = optimizer.calculate_lot_value(lot.items + items)
    lot.individual_total = pricing["individual_total"]
    lot.lot_price = pricing["lot_price"]
    lot.discount_percent = pricing["discount_percent"]
    
    db.commit()
    db.refresh(lot)
    return lot
