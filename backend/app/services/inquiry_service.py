from typing import List, Optional
from app.repositories import inquiry_repo, product_repo

SHIPPING_FEE = 150


def list_inquiries() -> List[dict]:
    return inquiry_repo.fetch_inquiries()


def calc_estimated_total(unit_price: int, quantity: int) -> int:
    return int(unit_price) * int(quantity) + SHIPPING_FEE


def create_inquiry(payload: dict) -> dict:
    product = product_repo.fetch_product_by_id(payload["product_id"])
    if not product:
        raise ValueError(f"找不到產品編號 {payload['product_id']}")
    if not product["is_active"]:
        raise ValueError(f"產品 {payload['product_id']} 已下架，無法詢價")

    data = dict(payload)
    data["estimated_total"] = calc_estimated_total(product["price"], data["quantity"])
    return inquiry_repo.insert_inquiry(data)


def reply_inquiry(inquiry_id: int, status: str, admin_reply: str) -> Optional[dict]:
    return inquiry_repo.update_inquiry_reply(inquiry_id, status=status, admin_reply=admin_reply)
