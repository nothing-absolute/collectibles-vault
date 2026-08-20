import httpx
from typing import Optional, List
import os
from datetime import datetime, timedelta

class EbayPriceService:
    def __init__(self):
        self.app_id = os.getenv("EBAY_APP_ID", "")
        self.base_url = "https://svcs.ebay.com/services/search/FindingService/v1"
        
        # eBay category IDs for collectibles
        self.categories = {
            "comics": 63,  # Comic Books
            "action_figure": 246,  # Action Figures
            "trading_card": 183077,  # Collectible Card Games
            "sports_card": 261328,  # Sports Trading Cards
            "technology": 293,  # Consumer Electronics
            "video_game": 139971,  # Video Games
        }
    
    async def get_sold_prices(
        self, 
        query: str, 
        category: Optional[str] = None,
        limit: int = 20
    ) -> dict:
        """Get recent sold prices for an item"""
        
        if not self.app_id:
            # Return mock data if no API key
            return self._get_mock_data(query)
        
        params = {
            "OPERATION-NAME": "findCompletedItems",
            "SERVICE-VERSION": "1.0.0",
            "SECURITY-APPNAME": self.app_id,
            "RESPONSE-DATA-FORMAT": "JSON",
            "REST-PAYLOAD": "",
            "keywords": query,
            "sortOrder": "EndTimeSoonest",
            "itemFilter(0).name": "SoldItemsOnly",
            "itemFilter(0).value": "true",
            "paginationInput.entriesPerPage": str(limit),
        }
        
        category_id = self.categories.get(category)
        if category_id:
            params["categoryId"] = str(category_id)
        
        try:
            async with httpx.AsyncClient(timeout=30.0) as client:
                response = await client.get(self.base_url, params=params)
                data = response.json()
            
            # Parse eBay response
            search_result = data.get("findItemsByKeywordsResponse", [{}])[0]
            items = search_result.get("searchResult", [{}])[0].get("item", [])
            
            prices = []
            for item in items:
                try:
                    price_info = {
                        "title": item.get("title", [""])[0],
                        "price": float(item.get("sellingStatus", [{}])[0].get(
                            "currentPrice", [{}]
                        )[0].get("__value__", 0)),
                        "currency": item.get("sellingStatus", [{}])[0].get(
                            "currentPrice", [{}]
                        )[0].get("@currencyId", "USD"),
                        "condition": item.get("condition", [{}])[0].get(
                            "conditionDisplayName", ["Unknown"]
                        )[0] if item.get("condition") else "Unknown",
                        "url": item.get("viewItemURL", [""])[0],
                        "sold_date": item.get("listingInfo", [{}])[0].get(
                            "endTime", [""])[0],
                    }
                    prices.append(price_info)
                except (IndexError, KeyError, TypeError):
                    continue
            
            if not prices:
                return self._get_mock_data(query)
            
            price_values = [p["price"] for p in prices]
            avg_price = sum(price_values) / len(price_values)
            
            return {
                "query": query,
                "average_price": round(avg_price, 2),
                "min_price": round(min(price_values), 2),
                "max_price": round(max(price_values), 2),
                "median_price": round(sorted(price_values)[len(price_values) // 2], 2),
                "sold_count": len(prices),
                "recent_sales": prices[:10],
                "source": "ebay"
            }
            
        except Exception as e:
            print(f"eBay API error: {e}")
            return self._get_mock_data(query)
    
    def _get_mock_data(self, query: str) -> dict:
        """Return mock data for development/testing"""
        return {
            "query": query,
            "average_price": 15.99,
            "min_price": 5.00,
            "max_price": 29.99,
            "median_price": 14.50,
            "sold_count": 0,
            "recent_sales": [],
            "source": "mock",
            "note": "Set EBAY_APP_ID for real data"
        }

ebay_service = EbayPriceService()
