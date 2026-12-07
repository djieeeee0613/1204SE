from typing import Literal, Optional
from pydantic import BaseModel, Field


class ProductOut(BaseModel):
    id: str
    name: str
    category: str
    price: int
    specs: str
    image_url: str
    is_active: bool


class ProductUpdate(BaseModel):
    price: Optional[int] = Field(default=None, ge=0)
    is_active: Optional[bool] = None


class InquiryCreate(BaseModel):
    customer_name: str = Field(..., min_length=1, max_length=100)
    company: str = Field(..., min_length=1, max_length=120)
    email: str = Field(..., min_length=3, max_length=120)
    product_id: str
    quantity: int = Field(..., ge=1)
    estimated_total: int = Field(default=0, ge=0)
    notes: str = Field(default="", max_length=1000)


class InquiryReplyUpdate(BaseModel):
    status: Literal["待處理", "報價中", "已回覆", "已結案"]
    admin_reply: str = ""


class InquiryOut(BaseModel):
    id: int
    customer_name: str
    company: str
    email: str
    product_id: str
    product_name: str = ""
    quantity: int
    estimated_total: int
    notes: str
    status: str
    admin_reply: str
    created_at: str


class LoginRequest(BaseModel):
    username: str
    password: str


class UserOut(BaseModel):
    username: str
    display_name: str
    role: str
