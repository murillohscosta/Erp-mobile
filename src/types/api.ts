export type RoleName = 'ADMIN' | 'GESTOR' | 'OPERADOR';

export type PermissionName =
  | 'USER_READ' | 'USER_CREATE' | 'USER_UPDATE' | 'USER_DELETE'
  | 'ROLE_READ' | 'ROLE_ASSIGN'
  | 'AUDIT_READ' | 'REPORT_READ' | 'SALES_OPERATE'
  | 'CATEGORY_READ' | 'CATEGORY_CREATE' | 'CATEGORY_UPDATE' | 'CATEGORY_DELETE'
  | 'SUPPLIER_READ' | 'SUPPLIER_CREATE' | 'SUPPLIER_UPDATE' | 'SUPPLIER_DELETE'
  | 'CUSTOMER_READ' | 'CUSTOMER_CREATE' | 'CUSTOMER_UPDATE' | 'CUSTOMER_DELETE'
  | 'PRODUCT_READ' | 'PRODUCT_CREATE' | 'PRODUCT_UPDATE' | 'PRODUCT_DELETE'
  | 'STOCK_MOVE'
  | 'ORDER_READ' | 'ORDER_CREATE' | 'ORDER_UPDATE' | 'ORDER_CANCEL' | 'ORDER_INVOICE';

// ─── Auth ────────────────────────────────────────────────────────────────────

export interface AuthUserSummary {
  id: string;
  email: string;
  name: string;
  roles: RoleName[];
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: 'Bearer';
  expiresIn: number;
  user: AuthUserSummary;
}

export interface RefreshResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: 'Bearer';
  expiresIn: number;
}

export interface LogoutRequest {
  refreshToken: string;
}

// ─── Erros ───────────────────────────────────────────────────────────────────

export type ApiErrorCode =
  | 'VALIDATION_ERROR'
  | 'INVALID_CREDENTIALS'
  | 'ACCOUNT_DISABLED'
  | 'ACCOUNT_LOCKED'
  | 'TOKEN_EXPIRED'
  | 'TOKEN_INVALID'
  | 'REFRESH_TOKEN_EXPIRED'
  | 'INSUFFICIENT_PERMISSIONS'
  | 'RESOURCE_NOT_FOUND'
  | 'RESOURCE_CONFLICT'
  | 'RATE_LIMIT_EXCEEDED'
  | 'INTERNAL_ERROR'
  | 'INSUFFICIENT_STOCK'
  | 'DOCUMENT_INVALID'
  | 'ORDER_NOT_EDITABLE'
  | 'INVALID_TRANSITION';

export interface ApiFieldError {
  field: string;
  message: string;
}

export interface ApiErrorResponse {
  timestamp: string;
  status: number;
  error: string;
  code: ApiErrorCode | string;
  message: string;
  path: string;
  fieldErrors?: ApiFieldError[];
}

// ─── Paginação ───────────────────────────────────────────────────────────────

export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

// ─── Endereço ────────────────────────────────────────────────────────────────

export interface Address {
  street: string | null;
  number: string | null;
  complement: string | null;
  district: string | null;
  city: string | null;
  state: string | null;
  zipCode: string | null;
}

export interface AddressRequest {
  street?: string;
  number?: string;
  complement?: string;
  district?: string;
  city?: string;
  state?: string;
  zipCode?: string;
}

// ─── Category ────────────────────────────────────────────────────────────────

export interface Category {
  id: string;
  name: string;
  description: string | null;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CategorySummary {
  id: string;
  name: string;
}

export interface CreateCategoryRequest {
  name: string;
  description?: string;
}

export interface UpdateCategoryRequest {
  name: string;
  description?: string;
  active: boolean;
}

// ─── Supplier ────────────────────────────────────────────────────────────────

export interface Supplier {
  id: string;
  companyName: string;
  tradeName: string | null;
  cnpj: string;
  email: string | null;
  phone: string | null;
  active: boolean;
  address: Address | null;
  createdAt: string;
  updatedAt: string;
}

export interface SupplierSummary {
  id: string;
  companyName: string;
  cnpj: string;
}

export interface CreateSupplierRequest {
  companyName: string;
  tradeName?: string;
  cnpj: string;
  email?: string;
  phone?: string;
  address?: AddressRequest;
}

export interface UpdateSupplierRequest extends CreateSupplierRequest {
  active: boolean;
}

// ─── Customer ────────────────────────────────────────────────────────────────

export type DocumentType = 'CPF' | 'CNPJ';

export interface Customer {
  id: string;
  name: string;
  documentType: DocumentType;
  document: string;
  email: string | null;
  phone: string | null;
  active: boolean;
  address: Address | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateCustomerRequest {
  name: string;
  documentType: DocumentType;
  document: string;
  email?: string;
  phone?: string;
  address?: AddressRequest;
}

export interface UpdateCustomerRequest extends CreateCustomerRequest {
  active: boolean;
}

// ─── Product ─────────────────────────────────────────────────────────────────

export interface Product {
  id: string;
  sku: string;
  name: string;
  description: string | null;
  unit: string;
  costPrice: number;
  salePrice: number;
  currentStock: number;
  minimumStock: number;
  lowStock: boolean;
  active: boolean;
  category: CategorySummary | null;
  supplier: SupplierSummary | null;
  createdAt: string;
  updatedAt: string;
}

export interface ProductSummary {
  id: string;
  sku: string;
  name: string;
}

export interface CreateProductRequest {
  sku: string;
  name: string;
  description?: string;
  unit: string;
  costPrice?: number;
  salePrice: number;
  minimumStock?: number;
  categoryId?: string;
  supplierId?: string;
}

export interface UpdateProductRequest {
  sku: string;
  name: string;
  description?: string;
  unit: string;
  costPrice?: number;
  salePrice: number;
  minimumStock?: number;
  active: boolean;
  categoryId?: string;
  supplierId?: string;
}

// ─── StockMovement ───────────────────────────────────────────────────────────

export type StockMovementType = 'ENTRADA' | 'SAIDA' | 'AJUSTE';

export interface StockMovement {
  id: string;
  product: ProductSummary;
  type: StockMovementType;
  quantity: number;
  previousStock: number;
  newStock: number;
  reason: string | null;
  referenceDocument: string | null;
  createdAt: string;
  createdBy: string | null;
}

export interface CreateStockMovementRequest {
  productId: string;
  type: StockMovementType;
  quantity: number;
  reason?: string;
  referenceDocument?: string;
}

// ─── Order ───────────────────────────────────────────────────────────────────

export type OrderStatus = 'RASCUNHO' | 'CONFIRMADO' | 'FATURADO' | 'CANCELADO';

export interface CustomerSummary {
  id: string;
  name: string;
  document: string;
}

export interface OrderItem {
  id: string;
  product: ProductSummary;
  quantity: number;
  unitPrice: number;
  subtotal: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  customer: CustomerSummary;
  status: OrderStatus;
  notes: string | null;
  subtotal: number;
  discount: number;
  total: number;
  items: OrderItem[];
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
  invoicedAt: string | null;
  cancelledAt: string | null;
  cancellationReason: string | null;
}

export interface OrderSummary {
  id: string;
  orderNumber: string;
  customer: CustomerSummary;
  status: OrderStatus;
  total: number;
  createdAt: string;
}

export interface CreateOrderRequest {
  customerId: string;
  notes?: string;
  discount?: number;
}

export interface AddOrderItemRequest {
  productId: string;
  quantity: number;
  unitPrice: number;
}

export interface UpdateOrderItemRequest {
  quantity: number;
  unitPrice: number;
}

export interface UpdateOrderRequest {
  notes?: string;
  discount?: number;
}

export interface CancelOrderRequest {
  reason: string;
}

// ─── Reports ─────────────────────────────────────────────────────────────────

export interface DashboardDto {
  orders: {
    total: number;
    thisMonth: number;
    byStatus: Record<OrderStatus, number>;
  };
  revenue: {
    thisMonth: number;
    lastMonth: number;
    total: number;
  };
  averageTicket: number;
  inventory: {
    totalProducts: number;
    lowStockCount: number;
    totalValue: number;
  };
  customers: {
    total: number;
    newThisMonth: number;
  };
  topProducts: Array<{
    productId: string;
    name: string;
    sku: string;
    totalUnitsSold: number;
    totalRevenue: number;
  }>;
  topCustomers: Array<{
    customerId: string;
    name: string;
    document: string;
    totalOrders: number;
    totalSpent: number;
  }>;
}

export interface InventoryReportDto {
  summary: {
    totalProducts: number;
    activeProducts: number;
    lowStockCount: number;
    outOfStockCount: number;
    totalValue: number;
  };
  lowStockProducts: Array<{
    productId: string;
    name: string;
    sku: string;
    currentStock: number;
    minStock: number;
    categoryName: string | null;
    supplierName: string | null;
  }>;
  stockByCategory: Array<{
    categoryName: string;
    productCount: number;
    totalValue: number;
  }>;
}
