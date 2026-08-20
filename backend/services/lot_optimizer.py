from typing import List, Optional
from sqlalchemy.orm import Session
from models import Item, Lot, CategoryEnum
import itertools

class LotOptimizer:
    """Optimizes item groupings for lot sales"""
    
    def __init__(self, db: Session):
        self.db = db
    
    def find_lot_candidates(
        self, 
        min_items: int = 3,
        max_items: int = 20,
        same_category_only: bool = True,
        min_value: float = 10.0,
        max_value: float = 500.0
    ) -> List[List[Item]]:
        """Find items that should be grouped into lots"""
        
        # Get all items not already in lots
        query = self.db.query(Item).filter(
            Item.in_lot == False,
            Item.is_for_sale == True,
            Item.is_sold == False
        )
        
        if same_category_only:
            items_by_category = {}
            for item in query:
                cat = item.category
                if cat not in items_by_category:
                    items_by_category[cat] = []
                items_by_category[cat].append(item)
        else:
            items_by_category = {"all": query.all()}
        
        lot_candidates = []
        
        for category, items in items_by_category.items():
            # Filter by value range
            items = [i for i in items if 
                     i.estimated_value and 
                     min_value <= i.estimated_value <= max_value]
            
            if len(items) < min_items:
                continue
            
            # Group by publisher for better lots
            by_publisher = {}
            for item in items:
                pub = item.publisher or "Unknown"
                if pub not in by_publisher:
                    by_publisher[pub] = []
                by_publisher[pub].append(item)
            
            for publisher, pub_items in by_publisher.items():
                if len(pub_items) >= min_items:
                    # Create lots of optimal size
                    lot_size = min(max_items, len(pub_items))
                    for i in range(0, len(pub_items), lot_size):
                        lot = pub_items[i:i + lot_size]
                        if len(lot) >= min_items:
                            lot_candidates.append(lot)
        
        return lot_candidates
    
    def calculate_lot_value(self, items: List[Item]) -> dict:
        """Calculate optimal lot pricing"""
        individual_total = sum(i.estimated_value or 0 for i in items)
        
        # Discount tiers based on lot size and total value
        if len(items) >= 10:
            discount = 0.30  # 30% off
        elif len(items) >= 5:
            discount = 0.20  # 20% off
        else:
            discount = 0.15  # 15% off
        
        # Adjust discount based on total value
        if individual_total > 200:
            discount += 0.05  # Extra 5% for high-value lots
        
        lot_price = round(individual_total * (1 - discount), 2)
        
        return {
            "individual_total": round(individual_total, 2),
            "discount_percent": round(discount * 100, 1),
            "lot_price": lot_price,
            "savings": round(individual_total - lot_price, 2),
            "item_count": len(items)
        }
    
    def create_lot(self, items: List[Item], name: Optional[str] = None) -> Lot:
        """Create a new lot from items"""
        pricing = self.calculate_lot_value(items)
        
        # Generate lot name if not provided
        if not name:
            categories = set(i.category.value for i in items)
            publishers = set(i.publisher for i in items if i.publisher)
            
            if len(categories) == 1:
                name = f"{categories.pop()} Lot"
            elif publishers:
                name = f"{publishers.pop()} Collection"
            else:
                name = f"Mixed Lot ({len(items)} items)"
        
        lot = Lot(
            name=name,
            description=f"Collection of {len(items)} items",
            individual_total=pricing["individual_total"],
            lot_price=pricing["lot_price"],
            discount_percent=pricing["discount_percent"]
        )
        
        self.db.add(lot)
        self.db.flush()
        
        # Associate items with lot
        for item in items:
            item.lot_id = lot.id
            item.in_lot = True
        
        self.db.commit()
        self.db.refresh(lot)
        
        return lot
    
    def optimize_all_lots(self) -> List[Lot]:
        """Find and create optimal lots from available items"""
        candidates = self.find_lot_candidates()
        created_lots = []
        
        for candidate_items in candidates:
            lot = self.create_lot(candidate_items)
            created_lots.append(lot)
        
        return created_lots

lot_optimizer = None

def get_lot_optimizer(db: Session):
    global lot_optimizer
    if lot_optimizer is None:
        lot_optimizer = LotOptimizer(db)
    return lot_optimizer
